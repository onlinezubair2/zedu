// src/views/scan/scan-view.js
// Camera capture and single-sheet intake (P2.8). Live preview via getUserMedia;
// still capture through ImageCapture.takePhoto() where supported, otherwise a
// file input with `capture` (opens the platform camera). Decode never runs on
// live video frames (D-021): a 1080x1920 frame is ~164 dpi on A4, below the 200
// gate. Recognition runs after a still is captured.
//
// Convention: extends View; textContent only; mutations via app.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { intakeStrategy, validateIntake } from '../../services/sheet-intake.js';
import { addSheet, createSession, SHEET_STATES, batchTestIdConsensus } from '../../services/batch-scan.js';
import { runGates, createAutoCapture, GATES } from '../../services/capture-gates.js';
import { decodeSheet } from '../../services/scan-decoder.js';
import { buildResultFromScan } from '../../services/grade-scan.js';
import { selectKeyForSheet } from '../../services/key-selection.js';
import { buildAnnotationMarks, drawAnnotatedSheet } from '../../services/sheet-annotation.js';
import { createWorkflowBar } from '../../ui/workflow-bar.js';

const STATUS_LABELS = {
  [SHEET_STATES.PENDING]: t('scan.sheetReading'),
  [SHEET_STATES.READING]: t('scan.sheetReading'),
  [SHEET_STATES.READ]: t('scan.sheetGraded'),
  [SHEET_STATES.REVIEW]: t('scan.sheetReview'),
  [SHEET_STATES.GRADED]: t('scan.sheetGraded'),
  [SHEET_STATES.FAILED]: t('scan.sheetFailed'),
};

export default class ScanView extends View {
  render() {
    this.examId = this.ctx.query?.examId || null;
    this.session = createSession({ examId: this.examId });

    const body = this.examId ? [
      createWorkflowBar({ examId: this.examId, current: 'scan', onNavigate: (href) => this.app.routeTo(href) }),
      this._summary(),
      this.createElement('div', { class: 'scan-card card' }, [
        this.createElement('p', { class: 'help-text' }, [t('scan.intro')]),
        this._fileInput(),
        this.createElement('p', { class: 'help-text scan__multi' }, [t('scan.batchHint')]),
        this.createElement('div', { class: 'form-actions' }, [
          this.createElement('button', { type: 'button', class: 'btn btn--primary', id: 'scan-live', onClick: () => this._startCamera() }, [t('scan.startCamera')]),
          this.createElement('button', { type: 'button', class: 'btn', id: 'scan-gallery', onClick: () => this._pickFile() }, [t('scan.chooseFile')]),
        ]),
        this.createElement('video', { id: 'scan-preview', class: 'scan-preview', autoplay: true, playsinline: true }),
        this._gateChips(),
        this.createElement('div', { id: 'scan-status', class: 'help-text' }),
      ]),
      this._sessionsList(),
    ] : [this._scanLanding()];

    this.root = this.createElement('article', { class: 'view' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, [t('scan.title')]),
        this.examId ? this.backLink(`/exams/detail?id=${this.examId}`) : this.backLink('/'),
      ]),
      this.createElement('div', { class: 'view__body' }, body),
    ]);

    if (this.examId) void this._loadExamInfo(this.examId);
    if (typeof this.app.bus?.on === 'function') {
      this._resultUpdatedOff = this.app.bus.on('result:updated', (payload) => {
        void this._onResultUpdated(payload);
      });
    }
    return this.root;
  }

  /**
   * Landing shown on /scan when the teacher has no exam in the URL. The two
   * spec paths (P2.6 Linked scanner, P2.9 standalone quick scan) are offered as
   * two clearly labelled cards so the teacher picks the right flow instead of
   * hitting the old dead-end "no exam selected" message.
   */
  _scanLanding() {
    const option = (titleKey, hintKey, href, labelKey, primary) => {
      const body = this.createElement('div', {}, [
        this.createElement('h3', {}, [t(titleKey)]),
        this.createElement('p', { class: 'scan-landing__hint' }, [t(hintKey)]),
      ]);
      const button = this.createElement('button', {
        class: primary ? 'btn btn--primary' : 'btn',
        onClick: () => this.app.routeTo(href),
      }, [t(labelKey)]);
      return this.createElement('div', { class: 'scan-landing__option card' }, [body, button]);
    };

    return this.createElement('div', { class: 'scan-landing card' }, [
      this.createElement('p', { class: 'help-text' }, [t('scan.intro')]),
      this.createElement('div', { class: 'scan-landing__grid' }, [
        option('scan.landing.linked', 'scan.landing.linkedHint', '/exams', 'scan.landing.linked', true),
        option('scan.landing.bulk', 'scan.landing.bulkHint', '/scan/bulk', 'scan.landing.bulk', false),
        option('scan.landing.quick', 'scan.landing.quickHint', '/quick-scan', 'scan.landing.quick', false),
      ]),
    ]);
  }

  _gateChips() {
    // Live pass/fail chips, one per capture gate (P3.4).
    const labels = {
      [GATES.IN_FRAME]: t('scan.gate.inFrame'),
      [GATES.DPI]: t('scan.gate.dpi'),
      [GATES.BLUR]: t('scan.gate.blur'),
      [GATES.LIGHTING]: t('scan.gate.lighting'),
      [GATES.MARKERS]: t('scan.gate.markers'),
      [GATES.SINGLE_SHEET]: t('scan.gate.singleSheet'),
    };
    const chips = Object.entries(labels).map(([gate, label]) =>
      this.createElement('span', { class: 'gate-chip', 'data-gate': gate, id: `chip-${gate}` }, [label]),
    );
    return this.createElement('div', { class: 'gate-chips', id: 'gate-chips' }, chips);
  }

  /**
   * Evaluate the six gates against the current frame measurements and update
   * the chips + auto-capture. `measurements` is supplied by the capture loop /
   * worker; this method is UI-only and side-effect free beyond the DOM.
   * @param {Object} measurements - see capture-gates.runGates input
   */
  evaluateGates(measurements) {
    const result = runGates(measurements);
    for (const [gate, g] of Object.entries(result.gates)) {
      const chip = this.root.querySelector(`#chip-${gate}`);
      if (chip) {
        chip.classList.toggle('is-pass', g.pass);
        chip.classList.toggle('is-fail', !g.pass);
      }
    }
    this._lastGateResult = result;
    return result;
  }

  /** Enable auto-capture: fires when all gates hold for N consecutive frames. */
  enableAutoCapture(opts = {}) {
    this._autoCapture = createAutoCapture(opts);
  }

  /**
   * Feed one frame's gate result into auto-capture. Returns true when a still
   * should be captured now. Debounces mid-motion captures (P3.4).
   */
  pollAutoCapture(gatePass) {
    if (!this._autoCapture) return false;
    return this._autoCapture.update(gatePass).capture;
  }

  _fileInput() {
    const input = this.createElement('input', {
      type: 'file',
      accept: 'image/*,application/pdf',
      capture: 'environment',
      id: 'scan-file',
      class: 'hidden',
    });
    this._on(input, 'change', () => this._onFile(input));
    return input;
  }

  _pickFile() {
    this.root.querySelector('#scan-file')?.click();
  }

  async _startCamera() {
    const statusEl = this.root.querySelector('#scan-status');
    const video = this.root.querySelector('#scan-preview');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error(t('scan.noCamera'));
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      video.srcObject = stream;
      this._stream = stream;
      // Capture a still through ImageCapture where supported (never decode frames).
      if (typeof window !== 'undefined' && 'ImageCapture' in window) {
        const track = stream.getVideoTracks()[0];
        this._imageCapture = new window.ImageCapture(track);
        const btn = this.createElement('button', {
          type: 'button', class: 'btn btn--primary', onClick: () => this._captureStill(),
        }, [t('scan.capture')]);
        statusEl.textContent = '';
        statusEl.appendChild(btn);
      } else {
        statusEl.textContent = t('scan.useFile');
      }
    } catch (err) {
      statusEl.textContent = `${t('scan.cameraError')} ${err.message}`;
    }
  }

  async _captureStill() {
    try {
      const blob = await this._imageCapture.takePhoto();
      const file = new File([blob], 'capture.jpg', { type: 'image/jpeg' });
      await this._processFile(file);
    } catch (err) {
      this.root.querySelector('#scan-status').textContent = `${t('scan.captureError')} ${err.message}`;
    }
  }

  async _onFile(input) {
    // Scan every selected file in order (many sheets, or one multi-page pick).
    const files = input.files ? Array.from(input.files) : [];
    for (const file of files) {
      // Re-queue the picker so the same input can scan again.
      input.value = '';
      await this._processFile(file);
    }
  }

  async _processFile(file) {
    const statusEl = this.root.querySelector('#scan-status');
    const strategy = intakeStrategy(file, {
      supportsImageOrientation: typeof createImageBitmap === 'function',
    });
    statusEl.textContent = t('scan.reading');

    // Read the still into an ImageData-like buffer through createImageBitmap +
    // an offscreen canvas. Under Node/tests this path is skipped; the view is
    // importable and the services are exercised by their own suites.
    if (typeof createImageBitmap !== 'function' || typeof OffscreenCanvas === 'undefined') {
      statusEl.textContent = t('scan.unsupported');
      return;
    }
    try {
      const bitmap = await createImageBitmap(file, strategy.orientation === 'from-image'
        ? { imageOrientation: 'from-image' }
        : undefined);
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bitmap, 0, 0);
      const img = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
      const check = validateIntake({ width: img.width, height: img.height, bytes: file.size });
      if (!check.ok) {
        statusEl.textContent = `${t('scan.rejected')} ${check.reason}`;
        return;
      }
      const sheetId = `sheet-${Date.now()}-${this.session.sheets.length + 1}`;
      const sheet = addSheet(this.session, { sheetId });
      sheet.state = SHEET_STATES.READING;
      statusEl.textContent = t('scan.reading');

      // Preserve the ORIGINAL scan before recognition. The blob is durable in
      // EvalBeeClone.sheetImages; the in-memory pixels are only used to render
      // the immediate annotated preview and are released afterwards.
      const imageBlob = typeof canvas.convertToBlob === 'function'
        ? await canvas.convertToBlob({ type: 'image/png' }).catch(() => null)
        : null;
      if (imageBlob) {
        const imageId = `sheetimg-${sheetId}`;
        await this.app.saveSheetImage({
          id: imageId,
          sheetId,
          blob: imageBlob,
          mimeType: imageBlob.type || 'image/png',
          filename: file.name || 'scan.png',
          width: img.width,
          height: img.height,
          capturedAt: Date.now(),
          resultId: null,
        });
        sheet.imageId = imageId;
        sheet.imageBlob = imageBlob;
      }

      // Decode with the sheet's own QR-selected reader (map-driven). An
      // unidentified or ambiguous sheet is surfaced for review, never guessed.
      const decoded = await decodeSheet({ data: img.data, width: img.width, height: img.height });
      if (!decoded.ok || !decoded.result) {
        sheet.state = SHEET_STATES.FAILED;
        sheet.failureReason = decoded.outcome || 'decode-error';
        const reason = decoded.reviewItems?.[0]?.reason || decoded.outcome || 'decode-error';
        statusEl.textContent = `${t('scan.decodeFailed')} ${reason}`;
        this._rerender();
        this.app.bus?.emit?.('scan:captured', { file, width: img.width, height: img.height, decoded });
        return;
      }

      sheet.identity = decoded.result.rollNumber || null;
      sheet.reads = decoded.result.reads || [];
      sheet.reviewItems = decoded.result.reviewItems || [];
      sheet.reviewCount = sheet.reviewItems.length;
      sheet.templateId = decoded.result.templateId || null;
      sheet.homography = decoded.result.diagnostics?.registration?.homography || null;
      sheet.state = sheet.reviewCount > 0 ? SHEET_STATES.REVIEW : SHEET_STATES.READ;

      if (sheet.imageId) {
        await this.app.saveSheetImage({
          id: sheet.imageId,
          sheetId,
          templateId: sheet.templateId,
          homography: sheet.homography,
        });
      }

      statusEl.textContent = sheet.state === SHEET_STATES.READ
        ? t('scan.decoded', { count: sheet.reads.length })
        : t('scan.decodedReview', { count: sheet.reviewCount });
      // Buffer the decoded result for the batch boundary: grading (with TEST ID
      // consensus, spec §3) happens on "Grade all", not per sheet.
      sheet.pendingResult = decoded.result;
      sheet.buffered = true;

      // Immediate provisional grade + annotation. This never persists a final
      // result: the batch boundary still reconciles TEST IDs and re-grades.
      try {
        const provisional = await this._provisionalGrade(sheet);
        if (provisional) {
          sheet.provisionalResult = provisional;
          await this._renderAnnotation(sheet, provisional, {
            data: img.data, width: img.width, height: img.height,
          }, true);
        }
      } catch {
        // Keep the decoded sheet; the batch Grade all path remains available.
      }
      this._rerender();
      this.app.bus?.emit?.('scan:captured', { file, width: img.width, height: img.height, decoded });
    } catch (err) {
      statusEl.textContent = `${t('scan.decodeError')} ${err.message}`;
    }
  }

  /**
   * Resolve the exam + answer keys for this session (spec §3 needs them before
   * grading the first sheet of a batch). Returns { exam, keys } or null when
   * there is no exam; keys is null when the exam has no answer key.
   */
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

  async _provisionalGrade(sheet) {
    const ctx = await this._gradingContext();
    if (!ctx || !ctx.keys) return null;
    const { key } = selectKeyForSheet(ctx.keys, {
      set: sheet.pendingResult.setNumber,
      testId: sheet.pendingResult.testId,
      expectedTestId: ctx.exam.expectedTestId || null,
    });
    const result = buildResultFromScan({
      scan: sheet.pendingResult,
      keySet: key,
      exam: ctx.exam,
      sheetId: sheet.sheetId,
    });
    return { ...result, provisional: true };
  }

  async _renderAnnotation(sheet, result, source, provisional) {
    if (!source || typeof document === 'undefined') return;
    const width = source.width;
    const height = source.height;
    if (!width || !height) return;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const marks = buildAnnotationMarks({
      templateId: sheet.templateId,
      homography: sheet.homography,
      questionScores: result.questionScores || [],
      reads: result.reads || [],
      reviewItems: result.reviewItems || [],
    });
    drawAnnotatedSheet(canvas, {
      originalImage: source,
      marks,
      obtainedMarks: result.totalScore ?? null,
      maximumMarks: result.maxMarks ?? null,
      grade: result.grade ?? '',
      status: result.status ?? 'pending-review',
      provisional,
      identity: {
        rollNumber: result.rollNumber || sheet.identity || '',
        examName: this.examInfo?.exam?.name || this._gradeCtx?.exam?.name || '',
        setId: result.setId || sheet.pendingResult?.setNumber || '',
      },
    });
    sheet.annotatedDataUrl = canvas.toDataURL('image/png');
  }

  async _onResultUpdated(payload) {
    const result = payload?.result;
    if (!result?.id) return;
    const sheet = (this.session.sheets || []).find((candidate) => (
      candidate.result?.id === result.id
      || candidate.provisionalResult?.id === result.id
      || candidate.sheetId === result.sheetId
    ));
    if (!sheet) return;
    sheet.result = result;
    sheet.provisionalResult = null;
    sheet.reviewItems = result.reviewItems || sheet.reviewItems || [];
    sheet.reviewCount = sheet.reviewItems.filter((item) => item && item.state !== 'resolved').length;
    sheet.state = sheet.reviewCount > 0 ? SHEET_STATES.REVIEW : SHEET_STATES.GRADED;
    await this._refreshFinalAnnotation(sheet, result);
    const statusEl = this.root.querySelector('#scan-status');
    if (statusEl) statusEl.textContent = t('scan.annotationRefreshed');
    this._rerender();
  }

  async _refreshFinalAnnotation(sheet, result) {
    if (typeof createImageBitmap !== 'function') return;
    try {
      const image = sheet.imageId ? await this.app.getSheetImage(sheet.imageId) : null;
      if (!image?.blob) return;
      const bitmap = await createImageBitmap(image.blob);
      try {
        await this._renderAnnotation(sheet, result, bitmap, false);
      } finally {
        bitmap.close?.();
      }
    } catch {
      // The result is still persisted; the preview is best-effort.
    }
  }

  /**
   * Batch boundary (spec §3): grade every buffered sheet in the session as one
   * pass. TEST IDs are compared across the batch first; a TEST ID that is a
   * one-character edit from the majority is corrected before grading, so a
   * single misread digit never blocks the batch. Pure within the batch — no
   * answers are guessed, only the identifier is reconciled.
   */
  async _gradeAll() {
    const statusEl = this.root.querySelector('#scan-status');
    statusEl.textContent = t('scan.grading');
    const ctx = await this._gradingContext();
    if (!ctx) {
      statusEl.textContent = t('scan.noKey');
      return;
    }
    if (!ctx.keys) {
      statusEl.textContent = t('scan.noKey');
      return;
    }

    const buffered = this.session.sheets.filter(
      (s) => s.buffered && s.pendingResult && (s.state === SHEET_STATES.READ || s.state === SHEET_STATES.REVIEW),
    );
    if (buffered.length === 0) {
      statusEl.textContent = t('scan.gradeAllEmpty');
      return;
    }

    // 1) TEST ID consensus across the batch.
    const consensus = batchTestIdConsensus(
      buffered.map((s) => ({ sheetId: s.sheetId, testId: s.pendingResult.testId })),
    );
    const applied = new Map(consensus.corrections.map((c) => [c.sheetId, c.to]));
    for (const sheet of buffered) {
      if (applied.has(sheet.sheetId)) sheet.pendingResult.testId = applied.get(sheet.sheetId);
    }
    if (consensus.corrections.length > 0) {
      statusEl.textContent = t('scan.testIdCorrected', { count: consensus.corrections.length });
    }

    // 2) Grade each buffered sheet against the exam's key.
    let graded = 0;
    for (const sheet of buffered) {
      try {
        // D-065: pre-seed the exam profile's assigned TEST ID so the batch is
        // scoped to it rather than only inferred from the decoded values.
        const { key, notice, matchedSet } = selectKeyForSheet(ctx.keys, {
          set: sheet.pendingResult.setNumber,
          testId: sheet.pendingResult.testId,
          expectedTestId: ctx.exam.expectedTestId || null,
        });
        const result = buildResultFromScan({
          scan: sheet.pendingResult,
          keySet: key,
          exam: ctx.exam,
          sheetId: sheet.sheetId,
        });
        await this.app.saveScanResult(result);
        sheet.result = result;
        sheet.provisionalResult = null;
        sheet.state = SHEET_STATES.GRADED;
        sheet.buffered = false;
        if (sheet.imageId) {
          await this.app.saveSheetImage({
            id: sheet.imageId,
            sheetId: sheet.sheetId,
            resultId: result.id,
            templateId: sheet.templateId,
            homography: sheet.homography,
          });
        }
        await this._refreshFinalAnnotation(sheet, result);
        graded += 1;
        if (notice === 'set') {
          statusEl.textContent = t('scan.setNoMatch', { set: matchedSet || sheet.pendingResult.setNumber || '?' });
        }
      } catch (err) {
        statusEl.textContent = `${t('scan.gradeError')} ${err.message}`;
        return;
      }
    }
    statusEl.textContent = t('scan.batchGraded', { count: graded, max: buffered.length });
    this._gradedResult = { corrected: consensus.corrections.length };
    this._rerender();
  }

  /** Exam + answer-key summary, so the teacher always knows what is being graded. */
  _summary() {
    const box = this.createElement('div', { class: 'card scan__summary' });
    this._summaryEl = box;
    if (!this.examId) {
      box.appendChild(this.createElement('p', {}, [t('scan.noExam')]));
      box.appendChild(this.createElement('p', {}, [
        this.createElement('a', { href: '/exams' }, [t('scan.noExamLink')]),
      ]));
      return box;
    }
    box.appendChild(this.loadingState(t('list.loading')));
    return box;
  }

  _renderSummary() {
    if (!this._summaryEl) return;
    const { exam, keySets } = this.examInfo;
    this._summaryEl.innerHTML = '';
    if (!exam) {
      this._summaryEl.appendChild(this.createElement('p', {}, [t('scan.noExam')]));
      this._summaryEl.appendChild(this.createElement('p', {}, [
        this.createElement('a', { href: '/exams' }, [t('scan.noExamLink')]),
      ]));
      return;
    }
    this._summaryEl.appendChild(this.createElement('div', { class: 'scan__summary-head' }, [
      this.createElement('h2', {}, [exam.name || t('common.unnamed')]),
    ]));
    const keyLabel = keySets.length ? keySets.map((k) => k.set || '?').join(', ') : '-';
    this._summaryEl.appendChild(this.createElement('p', {}, [
      t('scan.sessionHeader', { exam: exam.name || t('common.unnamed'), key: keyLabel }),
    ]));
    if (keySets.length === 0) {
      this._summaryEl.appendChild(this.createElement('p', { class: 'help-text scan__warn' }, [
        t('scan.keyNotFound'),
      ]));
    }
  }

  /** Running list of sheets scanned in this session, newest first. */
  _sessionsList() {
    const wrap = this.createElement('div', { class: 'card scan__sessions' });
    this._sessionsEl = wrap;
    return wrap;
  }

  _renderSessions() {
    if (!this._sessionsEl) return;
    const sheets = this.session.sheets || [];
    this._sessionsEl.innerHTML = '';
    this._sessionsEl.appendChild(this.createElement('div', { class: 'card__header' }, [
      this.createElement('h2', {}, [t('scan.scanned')]),
    ]));
    if (sheets.length === 0) {
      this._sessionsEl.appendChild(this.createElement('p', { class: 'empty-state' }, [t('scan.noneScanned')]));
      return;
    }
    const buffered = this.session.sheets.filter((s) => s.buffered).length;
    if (this.examId && buffered > 0) {
      this._sessionsEl.appendChild(this.button(
        t('scan.gradeAll', { count: buffered }),
        'btn btn--primary',
        () => void this._gradeAll(),
      ));
    } else {
      const doneLabel = this.examId ? t('scan.viewResults') : t('scan.batchDone');
      this._sessionsEl.appendChild(this.button(doneLabel, 'btn btn--primary', () => this._finish()));
    }
    if (this._gradedResult && this._gradedResult.corrected > 0) {
      this._sessionsEl.appendChild(this.createElement('p', { class: 'help-text scan__corrected' }, [
        t('scan.testIdCorrected', { count: this._gradedResult.corrected }),
      ]));
    }
    const list = this.createElement('ul', { class: 'scan__list' });
    for (let i = sheets.length - 1; i >= 0; i -= 1) {
      list.appendChild(this._sheetRow(sheets[i]));
    }
    this._sessionsEl.appendChild(list);
  }

  _sheetRow(sheet) {
    const li = this.createElement('li', {
      class: 'scan__list-item',
      'data-sheet': sheet.sheetId,
      'data-state': sheet.state,
    });
    const row = this.createElement('div', { class: 'scan__row' }, [
      this.createElement('span', { class: 'scan__sheet-no' }, [`#${sheet.sheetId}`]),
      this.createElement('span', { class: `scan__sheet-status scan__status--${sheet.state}` }, [
        STATUS_LABELS[sheet.state] || sheet.state,
      ]),
    ]);
    const shownResult = sheet.result || sheet.provisionalResult;
    if (shownResult) {
      row.appendChild(this.createElement('span', { class: 'scan__sheet-score' }, [
        `${sheet.provisionalResult ? t('scan.provisional') : t('scan.sheetGraded')}: ${shownResult.totalScore}/${shownResult.maxMarks}`,
      ]));
      if (shownResult.grade) {
        row.appendChild(this.createElement('span', { class: 'scan__sheet-grade' }, [
          sheet.provisionalResult ? t('scan.gradePending') : `${t('scan.grade')}: ${shownResult.grade}`,
        ]));
      }
    }
    if (sheet.reviewCount > 0) {
      row.appendChild(this.createElement('span', { class: 'scan__sheet-reason' }, [
        t('scan.reviewCount', { count: sheet.reviewCount }),
      ]));
    }
    if (sheet.failureReason) {
      row.appendChild(this.createElement('span', { class: 'scan__sheet-reason' }, [
        sheet.failureReason,
      ]));
    }
    if (sheet.annotatedDataUrl) {
      li.appendChild(this.createElement('a', {
        href: sheet.annotatedDataUrl,
        target: '_blank',
        rel: 'noopener',
        class: 'scan__annotation-link',
      }, [
        this.createElement('img', {
          src: sheet.annotatedDataUrl,
          alt: t('scan.annotationAlt'),
          class: 'scan__annotation',
        }),
      ]));
    }
    li.appendChild(row);
    return li;
  }

  /** Update the running session list; a no-op before the first scan completes. */
  _rerender() {
    if (this._sessionsEl) this._renderSessions();
  }

  /** Navigate to results (Linked mode) or just finish the batch (Standalone). */
  _finish() {
    if (this.examId) this.app.routeTo(`/results?examId=${this.examId}`);
  }

  async _loadExamInfo(examId) {
    try {
      const exams = await this.app.getAllExams();
      const exam = (exams || []).find((e) => String(e.id) === String(examId));
      const keySets = (await this.app.listAnswerKeys(examId)) || [];
      this.examInfo = { exam: exam || null, keySets };
      this._renderSummary();
    } catch {
      this._renderSummaryError();
    }
  }

  _renderSummaryError() {
    if (!this._summaryEl) return;
    this._summaryEl.innerHTML = '';
    this._summaryEl.appendChild(this.createElement('p', { class: 'help-text scan__warn' }, [
      t('scan.summaryError'),
    ]));
    this._summaryEl.appendChild(this.createElement('button', {
      type: 'button', class: 'btn', onClick: () => {
        this._summaryEl.innerHTML = '';
        this._summaryEl.appendChild(this.loadingState(t('list.loading')));
        void this._loadExamInfo(this.examId);
      },
    }, [t('common.retry')]));
  }

  destroy() {
    if (this._resultUpdatedOff) {
      this._resultUpdatedOff();
      this._resultUpdatedOff = null;
    }
    if (this._stream) {
      for (const track of this._stream.getTracks()) track.stop();
      this._stream = null;
    }
    super.destroy();
  }
}
