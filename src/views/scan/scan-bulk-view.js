// Bulk multi-page PDF / image intake (P4.1). One upload becomes many scan
// units (PDF pages or images), processed sequentially through the existing
// decoder, grouped by QR identity, then optionally graded against the linked
// exam's answer key.
//
// The view reuses pdf-intake, scan-batch, batch-scan, scan-decoder, key
// selection, grade-scan and the result/image persistence APIs. It does not
// introduce a second recognition or scoring path.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { validateBulkFile, pdfPageUnits, summarizeBulk, BULK_LIMITS } from '../../services/bulk-intake.js';
import { openPdf } from '../../services/pdf-intake.js';
import { runScanUnits, scanUnitLabel } from '../../services/scan-batch.js';
import { validateIntake, intakeStrategy } from '../../services/sheet-intake.js';
import { decodeSheet } from '../../services/scan-decoder.js';
import {
  createSession, addSheet, recordRead, recordFailure,
  batchTestIdConsensus, SHEET_STATES,
} from '../../services/batch-scan.js';
import { buildResultFromScan } from '../../services/grade-scan.js';
import { selectKeyForSheet } from '../../services/key-selection.js';
import { createWorkflowBar } from '../../ui/workflow-bar.js';

export default class ScanBulkView extends View {
  render() {
    this.examId = this.ctx.query?.examId || null;
    this.session = createSession({ examId: this.examId });
    this._docs = [];
    this._summary = null;
    this._failures = [];

    const body = [
      this.createElement('div', { class: 'card' }, [
        this.createElement('p', { class: 'help-text' }, [t('scan.bulk.intro')]),
        this._fileInput(),
        this.createElement('p', { class: 'help-text' }, [t('scan.bulk.hint')]),
        this.createElement('div', { class: 'form-actions' }, [
          this.createElement('button', {
            type: 'button', class: 'btn btn--primary', id: 'bulk-choose',
            onClick: () => this.root.querySelector('#bulk-file')?.click(),
          }, [t('scan.bulk.choose')]),
        ]),
        this._progressPanel(),
        this.createElement('div', { id: 'bulk-status', class: 'help-text' }),
      ]),
      this.createElement('div', { class: 'card', id: 'bulk-summary' }, [
        this.createElement('p', { class: 'empty-state' }, [t('scan.bulk.noPages')]),
      ]),
      this.createElement('div', { class: 'card', id: 'bulk-groups' }),
    ];
    if (this.examId) {
      body.unshift(createWorkflowBar({ examId: this.examId, current: 'scan', onNavigate: (href) => this.app.routeTo(href) }));
    }

    this.root = this.createElement('article', { class: 'view' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, [t('scan.bulk.title')]),
        this.backLink(this.examId ? `/exams/detail?id=${this.examId}` : '/scan'),
      ]),
      this.createElement('div', { class: 'view__body' }, body),
    ]);
    return this.root;
  }

  _fileInput() {
    const input = this.createElement('input', {
      type: 'file', id: 'bulk-file', class: 'hidden', multiple: true,
      accept: 'application/pdf,image/*,.pdf,.png,.jpg,.jpeg,.webp,.bmp',
    });
    this._on(input, 'change', () => this._onFiles(input));
    return input;
  }

  _progressPanel() {
    return this.createElement('div', { id: 'bulk-progress', class: 'scan-progress hidden' }, [
      this.createElement('p', { class: 'scan-progress__line', id: 'bulk-progress-file' }),
      this.createElement('p', { class: 'scan-progress__line', id: 'bulk-progress-counts' }),
      this.createElement('div', { class: 'scan-progress__track' }, [
        this.createElement('div', { class: 'scan-progress__fill', id: 'bulk-progress-fill' }),
      ]),
    ]);
  }

  _status(text) {
    const el = this.root.querySelector('#bulk-status');
    if (el) el.textContent = text;
  }

  _setProgress({ processed = 0, total = 0, succeeded = 0, failed = 0, label = '' }) {
    const panel = this.root.querySelector('#bulk-progress');
    if (!panel) return;
    panel.classList.remove('hidden');
    const fileEl = this.root.querySelector('#bulk-progress-file');
    const countsEl = this.root.querySelector('#bulk-progress-counts');
    const fillEl = this.root.querySelector('#bulk-progress-fill');
    if (fileEl) fileEl.textContent = label;
    if (countsEl) countsEl.textContent = t('scan.bulk.progress', { processed, total, ok: succeeded, failed });
    if (fillEl) fillEl.style.width = `${total ? Math.round(processed / total * 100) : 0}%`;
  }

  async _onFiles(input) {
    const files = input.files ? Array.from(input.files) : [];
    input.value = '';
    if (files.length === 0) return;
    await this._processFiles(files);
  }

  async _processFiles(files) {
    this._status(t('scan.bulk.preparing'));
    const units = [];
    const setupFailures = [];
    for (let fi = 0; fi < files.length; fi += 1) {
      const file = files[fi];
      const validation = validateBulkFile(file);
      if (!validation.ok) {
        setupFailures.push({ fileName: file.name, reason: validation.reason });
        continue;
      }
      if (validation.kind === 'pdf') {
        try {
          const bytes = new Uint8Array(await file.arrayBuffer());
          const doc = await openPdf(bytes, { dpi: BULK_LIMITS.renderDpi });
          this._docs.push(doc);
          units.push(...pdfPageUnits({ fileName: file.name, pageCount: doc.pageCount, fileIndex: fi + 1 })
            .map((unit) => ({ ...unit, doc })));
        } catch (err) {
          setupFailures.push({ fileName: file.name, reason: `pdf-${err.message}` });
        }
      } else {
        units.push({
          kind: 'image', file, fileName: file.name, fileIndex: fi + 1,
          sheetId: `bulk-${fi + 1}-img`, pageIndex: 1,
        });
      }
    }

    if (units.length === 0) {
      this._failures = setupFailures;
      this._status(t('scan.bulk.noFiles'));
      this._renderSummary();
      return;
    }

    this._setProgress({ processed: 0, total: units.length });
    try {
      const outcome = await runScanUnits(units, async (unit) => this._processUnit(unit), {
        onProgress: ({ processed, total, succeeded, failed, unit }) => {
          this._setProgress({
            processed, total, succeeded, failed: failed + setupFailures.length,
            label: scanUnitLabel(unit),
          });
        },
      });
      this._failures = [...setupFailures, ...outcome.failures];
      if (this.examId) await this._gradeAll();
      this._status(t('scan.bulk.complete', {
        pages: units.length,
        failed: this._failures.length,
      }));
      this._renderSummary();
    } finally {
      for (const doc of this._docs) await doc.destroy();
      this._docs = [];
    }
  }

  async _processUnit(unit) {
    let frame;
    try {
      if (unit.kind === 'pdfPage') frame = await this._renderPdfPage(unit);
      else frame = await this._loadImageData(unit.file);
    } catch (err) {
      recordFailure(this.session, unit.sheetId, `render-${err.message}`);
      return { ok: false, reason: `render-${err.message}` };
    }
    const intake = validateIntake({ width: frame.width, height: frame.height });
    const sheet = addSheet(this.session, {
      sheetId: unit.sheetId, pageIndex: unit.pageIndex || unit.pageNumber || 1,
    });
    if (!intake.ok) {
      recordFailure(this.session, unit.sheetId, intake.reason);
      return { ok: false, reason: intake.reason };
    }
    try {
      const decoded = await decodeSheet({ data: frame.data, width: frame.width, height: frame.height });
      if (!decoded.ok || !decoded.result) {
        const reason = decoded.outcome || 'decode-error';
        recordFailure(this.session, unit.sheetId, reason);
        return { ok: false, reason };
      }
      sheet.identity = decoded.result.rollNumber || decoded.result.testId || null;
      sheet.templateId = decoded.result.templateId || null;
      sheet.homography = decoded.result.diagnostics?.registration?.homography || null;
      sheet.pendingResult = decoded.result;
      sheet.buffered = true;
      recordRead(this.session, unit.sheetId, decoded.result);
      sheet.pendingResult = decoded.result;
      sheet.buffered = true;
      if (this.examId) await this._saveOriginal(unit, frame, sheet);
      return { ok: true, value: sheet };
    } catch (err) {
      recordFailure(this.session, unit.sheetId, `decode-${err.message}`);
      return { ok: false, reason: `decode-${err.message}` };
    }
  }

  async _renderPdfPage(unit) {
    // The openPdf document is attached to each unit as `doc` when units are
    // built; this fallback keeps the method testable with an explicit renderer.
    if (typeof unit.doc?.renderPage !== 'function') throw new Error('PDF renderer unavailable');
    return unit.doc.renderPage(unit.pageNumber);
  }

  async _loadImageData(file) {
    if (typeof createImageBitmap !== 'function' || typeof OffscreenCanvas === 'undefined') {
      throw new Error(t('scan.unsupported'));
    }
    const strategy = intakeStrategy(file, { supportsImageOrientation: true });
    const bitmap = await createImageBitmap(file, strategy.orientation === 'from-image'
      ? { imageOrientation: 'from-image' } : undefined);
    try {
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bitmap, 0, 0);
      const img = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
      canvas.width = 0;
      canvas.height = 0;
      return { data: img.data, width: img.width, height: img.height };
    } finally {
      bitmap.close?.();
    }
  }

  async _saveOriginal(unit, frame, sheet) {
    if (typeof document === 'undefined') return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = frame.width;
      canvas.height = frame.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.putImageData(new ImageData(new Uint8ClampedArray(frame.data), frame.width, frame.height), 0, 0);
      const blob = await new Promise((resolve) => canvas.toBlob((value) => resolve(value), 'image/png'));
      if (!blob) return;
      const imageId = `sheetimg-${unit.sheetId}`;
      await this.app.saveSheetImage({
        id: imageId, sheetId: unit.sheetId, blob, mimeType: 'image/png',
        filename: unit.fileName || 'bulk.png', width: frame.width, height: frame.height,
        capturedAt: Date.now(), resultId: null,
        templateId: sheet.templateId, homography: sheet.homography,
      });
      sheet.imageId = imageId;
    } catch {
      // The result remains usable; the original image is best-effort.
    }
  }

  async _gradingContext() {
    if (!this.examId) return null;
    if (this._gradeCtx) return this._gradeCtx;
    const exams = await this.app.getAllExams();
    const exam = (exams || []).find((e) => e.id === this.examId);
    if (!exam) return null;
    const keys = await this.app.listAnswerKeys(this.examId);
    this._gradeCtx = { exam, keys: keys || null };
    return this._gradeCtx;
  }

  async _gradeAll() {
    const ctx = await this._gradingContext();
    if (!ctx?.keys) {
      this._status(t('scan.noKey'));
      return;
    }
    const buffered = this.session.sheets.filter((s) => s.buffered && s.pendingResult);
    const consensus = batchTestIdConsensus(
      buffered.map((s) => ({ sheetId: s.sheetId, testId: s.pendingResult.testId })),
    );
    const corrections = new Map(consensus.corrections.map((c) => [c.sheetId, c.to]));
    for (const sheet of buffered) {
      if (corrections.has(sheet.sheetId)) sheet.pendingResult.testId = corrections.get(sheet.sheetId);
    }
    let graded = 0;
    for (const sheet of buffered) {
      try {
        const { key } = selectKeyForSheet(ctx.keys, {
          set: sheet.pendingResult.setNumber,
          testId: sheet.pendingResult.testId,
          expectedTestId: ctx.exam.expectedTestId || null,
        });
        const result = buildResultFromScan({
          scan: sheet.pendingResult, keySet: key, exam: ctx.exam, sheetId: sheet.sheetId,
        });
        await this.app.saveScanResult(result);
        sheet.result = result;
        sheet.state = SHEET_STATES.GRADED;
        sheet.buffered = false;
        if (sheet.imageId) {
          await this.app.saveSheetImage({
            id: sheet.imageId, sheetId: sheet.sheetId, resultId: result.id,
            templateId: sheet.templateId, homography: sheet.homography,
          });
        }
        graded += 1;
      } catch (err) {
        sheet.failureReason = err?.name === 'ResultConflictError' ? 'duplicate-result' : `grade-${err.message}`;
        sheet.state = SHEET_STATES.FAILED;
        sheet.buffered = false;
      }
    }
    this._status(t('scan.bulk.graded', { count: graded, total: buffered.length }));
  }

  _renderSummary() {
    const summaryEl = this.root.querySelector('#bulk-summary');
    const groupsEl = this.root.querySelector('#bulk-groups');
    if (!summaryEl || !groupsEl) return;
    const summary = summarizeBulk(this.session.sheets);
    const directGroups = summarizeGroups(this.session.sheets);
    const directIdentified = this.session.sheets.filter((sheet) => Boolean(sheet.identity)).length;
    this._summary = summary;
    summaryEl.textContent = '';
    summaryEl.appendChild(this.createElement('h2', {}, [t('scan.bulk.summary')]));
    const stats = [
      [t('scan.bulk.pages'), summary.pages],
      [t('scan.bulk.groups'), directGroups.length],
      [t('scan.bulk.identified'), directIdentified],
      [t('scan.bulk.review'), this.session.sheets.reduce((sum, sheet) => sum + (sheet.reviewCount || 0), 0)],
      [t('scan.bulk.failed'), this.session.sheets.filter((sheet) => sheet.state === SHEET_STATES.FAILED).length],
      [t('scan.bulk.graded'), this.session.sheets.filter((sheet) => sheet.state === SHEET_STATES.GRADED).length],
    ];
    summaryEl.appendChild(this.createElement('div', { class: 'scan__summary-head grid grid--3' }, stats.map(([label, value]) =>
      this.createElement('div', { class: 'scan__summary-stat' }, [
        this.createElement('strong', {}, [String(value)]),
        this.createElement('span', {}, [label]),
      ]),
    )));
    if (this._failures.length > 0) {
      const list = this.createElement('ul', { class: 'scan-failures__list' });
      for (const failure of this._failures) {
        list.appendChild(this.createElement('li', {}, [
          `${failure.unit ? scanUnitLabel(failure.unit) : failure.fileName || 'file'} — ${failure.reason}`,
        ]));
      }
      summaryEl.appendChild(this.createElement('div', { class: 'scan-failures' }, [
        this.createElement('h3', { class: 'scan-failures__title' }, [t('quickScan.failures')]),
        list,
      ]));
    }

    groupsEl.textContent = '';
    if (this.session.sheets.length === 0) return;
    groupsEl.appendChild(this.createElement('h2', {}, [t('scan.bulk.groups')]));
    for (const group of directGroups) {
      const box = this.createElement('div', { class: 'card' }, [
        this.createElement('h3', {}, [group.identity || t('scan.bulk.unidentified')]),
      ]);
      for (const page of group.pages) {
        box.appendChild(this.createElement('p', { class: 'help-text' }, [
          `${t('scan.bulk.page')} ${page.pageIndex ?? '?'} · ${page.state}${page.failureReason ? ` · ${page.failureReason}` : ''}`,
        ]));
      }
      groupsEl.appendChild(box);
    }
  }

  destroy() {
    for (const doc of this._docs) doc.destroy?.();
    this._docs = [];
    super.destroy();
  }
}

function summarizeGroups(sheets) {
  const map = new Map();
  for (const sheet of sheets) {
    const key = sheet.identity || sheet.sheetId;
    if (!map.has(key)) map.set(key, { identity: sheet.identity || null, pages: [] });
    map.get(key).pages.push(sheet);
  }
  for (const group of map.values()) group.pages.sort((a, b) => (a.pageIndex ?? 0) - (b.pageIndex ?? 0));
  return [...map.values()].sort((a, b) => (a.pages[0]?.pageIndex ?? 0) - (b.pages[0]?.pageIndex ?? 0));
}
