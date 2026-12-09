// src/views/quick-scan-view.js
// Quick scan (P2.9): the standalone scan-and-grade workflow with a persistent
// answer-key library. Load or enter a key, scan sheets, grade, and show a
// session summary — independent of full exams. Sessions persist on their own.
//
// Convention: extends View; textContent only; mutations via app.

import { View } from '../utils/router.js';
import { t } from '../utils/i18n.js';
import {
  listKeys, exportKeyToCsv, saveKey, deleteKey,
} from '../services/answer-key-library.js';
import { scoreResult } from '../services/scoring.js';
import { createBatchKeyContext } from '../services/key-selection.js';
import { intakeStrategy, validateIntake } from '../services/sheet-intake.js';
import { decodeSheet } from '../services/scan-decoder.js';
import { downloadBlob } from '../services/download.js';
import {
  buildAnswerKeyTemplateCsv, buildAnswerKeyTemplateXlsx,
} from '../services/answer-key-template.js';
import { extractAnswerKey, detectFormat, buildAiPrompt } from '../services/answer-key-import.js';
import { createAnswerKeyEditor } from '../components/answer-key-editor.js';

export default class QuickScanView extends View {
  render() {
    this.currentKey = null;
    this.results = [];
    this._scannedSheets = []; // accumulates decoded sheets across a session
    this._pendingFile = null;
    this._pendingPreview = null;
    this._editingKey = null;

    this.root = this.createElement('article', { class: 'view' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, [t('quickScan.title')]),
        this.backLink('/'),
      ]),
      this.createElement('div', { class: 'view__body' }, [
        this._answerKeyCard(),
        this.createElement('div', { class: 'quick-scan card' }, [
          this.createElement('h2', {}, [t('quickScan.scan')]),
          this.createElement('p', { class: 'help-text' }, [t('quickScan.scanIntro')]),
          this.createElement('div', { class: 'form-actions' }, [
            this.createElement('button', { type: 'button', class: 'btn btn--primary', onClick: () => this._startCamera() }, [t('scan.startCamera')]),
            this.createElement('button', { type: 'button', class: 'btn', onClick: () => this._pickScanFile() }, [t('scan.chooseFile')]),
            this.createElement('input', { type: 'file', accept: 'image/*', capture: 'environment', id: 'quick-scan-file', class: 'hidden' }),
          ]),
          this.createElement('video', { id: 'quick-scan-preview', class: 'scan-preview', autoplay: true, playsinline: true }),
          this.createElement('div', { id: 'quick-scan-status', class: 'help-text' }),
        ]),
        this.createElement('div', { class: 'quick-scan-results card' }, [
          this.createElement('h2', {}, [t('quickScan.summary')]),
          this.createElement('div', { id: 'quick-summary' }, [this.loadingState(t('list.loading'))]),
        ]),
      ]),
    ]);

    const scanInput = this.root.querySelector('#quick-scan-file');
    this._on(scanInput, 'change', () => this._onScanFile(scanInput));

    void this._loadLibrary();
    return this.root;
  }

  // Answer Key card: template download, import workflow, AI prompt, saved keys.
  _answerKeyCard() {
    const templateSelect = this.createElement('select', { class: 'field__control', id: 'ak-template-format' }, [
      this.createElement('option', { value: 'csv' }, [t('quickScan.templateCsv')]),
      this.createElement('option', { value: 'xlsx' }, [t('quickScan.templateXlsx')]),
    ]);
    const templateBtn = this.createElement('button', {
      type: 'button', class: 'btn', onClick: () => this._downloadTemplate(templateSelect.value),
    }, [t('quickScan.downloadTemplate')]);

    const fileInput = this.createElement('input', {
      type: 'file', accept: '.csv,.xlsx', id: 'quick-key-file', class: 'hidden',
    });
    this._on(fileInput, 'change', () => this._onKeyFileChosen(fileInput));

    const chooseBtn = this.createElement('button', {
      type: 'button', class: 'btn', onClick: () => fileInput.click(),
    }, [t('quickScan.chooseFile')]);

    const filenameEl = this.createElement('span', { class: 'ak-filename', id: 'ak-filename' }, [t('quickScan.noFileChosen')]);

    const importBtn = this.createElement('button', {
      type: 'button', class: 'btn btn--primary', id: 'ak-import-btn', disabled: true,
      onClick: () => this._runImport(),
    }, [t('quickScan.importContinue')]);

    const promptBtn = this.createElement('button', {
      type: 'button', class: 'btn', onClick: () => this._copyAiPrompt(),
    }, [t('quickScan.copyAiPrompt')]);

    const editBtn = this.createElement('button', {
      type: 'button', class: 'btn', id: 'ak-edit-btn', onClick: () => this._openEditor(),
    }, [t('quickScan.viewEdit')]);

    return this.createElement('div', { class: 'quick-scan card ak-workflow' }, [
      this.createElement('h2', {}, [t('quickScan.key')]),

      // Saved keys list
      this.createElement('div', { class: 'key-library', id: 'key-library' }),

      // Template download row
      this.createElement('div', { class: 'ak-toolbar' }, [
        this.createElement('div', { class: 'field' }, [
          this.createElement('label', { class: 'field__label' }, [t('quickScan.downloadTemplate')]),
          templateSelect,
        ]),
        templateBtn,
        this.createElement('span', { class: 'ak-spacer' }),
        editBtn,
        promptBtn,
      ]),

      // Import workflow row
      this.createElement('div', { class: 'ak-import-row' }, [
        chooseBtn,
        filenameEl,
        importBtn,
      ]),
      this.createElement('p', { class: 'help-text' }, [t('quickScan.supportedTypes'), ' ', t('quickScan.importIntro')]),

      // Preview / editor mount points
      this.createElement('div', { id: 'ak-preview-mount' }),
      this.createElement('div', { id: 'ak-editor-mount' }),

      fileInput,
    ]);
  }

  async _loadLibrary() {
    const el = this.root.querySelector('#key-library');
    if (!el) return;
    try {
      const store = this._store();
      if (!store) return;
      const keys = await listKeys(store);
      this._allKeys = keys || [];
      el.textContent = '';
      if (!keys || keys.length === 0) {
        el.appendChild(this.createElement('p', { class: 'empty-state' }, [t('quickScan.noKeys')]));
        return;
      }
      for (const k of keys) {
        const item = this.createElement('span', { class: 'key-item-row' }, [
          this.createElement('button', {
            type: 'button', class: 'btn key-item',
            onClick: () => this._selectKey(k),
          }, [`${k.name || k.id} (${k.set || '01'}${k.testId ? ' / ' + k.testId : ''})`]),
          this.createElement('button', {
            type: 'button', class: 'btn btn--ghost key-item-export',
            onClick: () => this._exportKey(k),
          }, [t('quickScan.exportCsv')]),
        ]);
        el.appendChild(item);
      }
    } catch (err) {
      el.textContent = `Error: ${err.message}`;
    }
  }

  _store() {
    return this.app.store;
  }

  _selectKey(k) {
    this.currentKey = k;
    this.app.toast?.(t('quickScan.keyLoaded', { name: k.name || k.id }));
  }

  _exportKey(k) {
    try {
      const csv = exportKeyToCsv(k);
      downloadBlob(csv, `key-${k.id}.csv`, 'text/csv;charset=utf-8;');
    } catch (err) {
      this.app.toast?.(`${t('quickScan.importError')} ${err.message}`);
    }
  }

  // ── Template download ──────────────────────────────────────────────────────
  async _downloadTemplate(format) {
    try {
      if (format === 'xlsx') {
        const buf = await buildAnswerKeyTemplateXlsx();
        downloadBlob(new Blob([buf], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }), 'answer-key-template.xlsx');
      } else {
        downloadBlob(buildAnswerKeyTemplateCsv(), 'answer-key-template.csv', 'text/csv;charset=utf-8;');
      }
      this.app.toast?.(t('quickScan.importIntro'));
    } catch (err) {
      this.app.toast?.(`${t('quickScan.importError')} ${err.message}`);
    }
  }

  // ── AI prompt ──────────────────────────────────────────────────────────────
  async _copyAiPrompt() {
    const prompt = buildAiPrompt();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(prompt);
      } else {
        this._legacyCopy(prompt);
      }
      this.app.toast?.(t('quickScan.promptCopied'));
    } catch {
      try {
        this._legacyCopy(prompt);
        this.app.toast?.(t('quickScan.promptCopied'));
      } catch {
        this.app.toast?.(t('quickScan.promptCopyFailed'));
      }
    }
  }

  _legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand && document.execCommand('copy');
    ta.remove();
    if (!ok) throw new Error('copy failed');
  }

  // ── Import: choose file → parse → preview → confirm ────────────────────────
  _onKeyFileChosen(input) {
    const file = input.files && input.files[0];
    const nameEl = this.root.querySelector('#ak-filename');
    const importBtn = this.root.querySelector('#ak-import-btn');
    if (!file) {
      this._pendingFile = null;
      if (nameEl) nameEl.textContent = t('quickScan.noFileChosen');
      if (importBtn) importBtn.disabled = true;
      return;
    }
    this._pendingFile = file;
    if (nameEl) nameEl.textContent = file.name;
    if (importBtn) importBtn.disabled = false;
    // Clear any prior preview.
    const mount = this.root.querySelector('#ak-preview-mount');
    if (mount) mount.textContent = '';
  }

  async _runImport() {
    if (!this._pendingFile) return;
    const file = this._pendingFile;
    const format = detectFormat(file.name);
    const mount = this.root.querySelector('#ak-preview-mount');
    if (mount) mount.textContent = t('list.loading');

    try {
      let input;
      if (format === 'csv') {
        input = { name: file.name, format, text: await file.text() };
      } else {
        const buf = await file.arrayBuffer();
        input = { name: file.name, format, bytes: new Uint8Array(buf) };
      }
      const preview = await extractAnswerKey(input);
      this._pendingPreview = preview;
      this._renderPreview(file, preview);
    } catch (err) {
      if (mount) mount.textContent = '';
      this.app.toast?.(`${t('quickScan.importError')} ${err.message}`);
    }
  }

  _renderPreview(file, preview) {
    const mount = this.root.querySelector('#ak-preview-mount');
    if (!mount) return;
    mount.textContent = '';

    const errors = preview.issues.filter((i) => i.severity === 'error');
    const warnings = preview.issues.filter((i) => i.severity === 'warning');
    const infos = preview.issues.filter((i) => i.severity === 'info');

    const stats = this.createElement('div', { class: 'ak-preview__summary' }, [
      this._stat(t('quickScan.previewFile'), file.name),
      this._stat(t('quickScan.previewFormat'), preview.format || '?'),
      this._stat(t('quickScan.previewSets'), String(preview.counts.sets)),
      this._stat(t('quickScan.previewQuestions'), String(preview.counts.questions)),
      this._stat(t('quickScan.previewErrors'), String(errors.length)),
      this._stat(t('quickScan.previewWarnings'), String(warnings.length)),
    ]);

    const issueList = this.createElement('div', { class: 'ak-issues' });
    const shown = [...errors, ...warnings, ...infos];
    for (const issue of shown) {
      issueList.appendChild(this.createElement('div', { class: `ak-issue ak-issue--${issue.severity}` }, [
        this.createElement('span', { class: 'ak-issue__sev' }, [
          issue.severity === 'error' ? t('quickScan.issueError')
            : issue.severity === 'warning' ? t('quickScan.issueWarning') : t('quickScan.issueInfo'),
        ]),
        issue.message,
      ]));
    }

    const canSave = preview.ok && errors.length === 0;
    const saveBtn = this.createElement('button', {
      type: 'button', class: 'btn btn--primary', disabled: !canSave,
      onClick: () => this._confirmImport(file, preview),
    }, [t('quickScan.confirmImport')]);
    const cancelBtn = this.createElement('button', {
      type: 'button', class: 'btn', onClick: () => {
        mount.textContent = '';
        this._pendingPreview = null;
        const input = this.root.querySelector('#quick-key-file');
        if (input) input.value = '';
        this._onKeyFileChosen(input);
      },
    }, [t('quickScan.cancelImport')]);

    const actions = this.createElement('div', { class: 'form-actions' }, [saveBtn, cancelBtn]);

    const block = this.createElement('div', { class: 'ak-preview card' }, [
      this.createElement('h3', {}, [t('quickScan.preview')]),
      stats,
      issueList,
      canSave ? null : this.createElement('p', { class: 'help-text' }, [t('quickScan.importFailedNoSave')]),
      actions,
    ]);
    mount.appendChild(block);
  }

  _stat(label, value) {
    return this.createElement('div', { class: 'ak-preview__stat' }, [
      this.createElement('span', {}, [label]),
      this.createElement('strong', {}, [value]),
    ]);
  }

  async _confirmImport(file, preview) {
    const store = this._store();
    if (!store) return;
    try {
      // Duplicate detection: an existing key with the same set + testId.
      const existing = await listKeys(store);
      const clashes = [];
      for (const set of preview.sets) {
        const match = (existing || []).find((k) => (k.set || '01') === set.set
          && (k.testId ?? null) === (set.testId ?? null));
        if (match) clashes.push({ set, match });
      }
      let replace = false;
      if (clashes.length > 0) {
        const choice = await this._askDuplicate(clashes.length);
        if (choice === 'cancel') return;
        replace = choice === 'replace';
        if (replace) {
          for (const c of clashes) await deleteKey(store, c.match.id);
        }
      }

      const stored = [];
      for (const set of preview.sets) {
        const saved = await saveKey(store, {
          name: file.name,
          set: set.set,
          testId: set.testId,
          negative: set.negative,
          negativeValue: set.negativeValue,
          questions: set.questions,
        });
        stored.push(saved);
      }
      this.app.toast?.(t('quickScan.savedToLibrary', { count: stored.length }));
      this._pendingPreview = null;
      const mount = this.root.querySelector('#ak-preview-mount');
      if (mount) mount.textContent = '';
      const input = this.root.querySelector('#quick-key-file');
      if (input) { input.value = ''; this._onKeyFileChosen(input); }
      await this._loadLibrary();
      this._openEditor();
    } catch (err) {
      this.app.toast?.(`${t('quickScan.saveFailed')} ${err.message}`);
    }
  }

  // Minimal duplicate prompt using existing modal if available, else confirm().
  async _askDuplicate(count) {
    const msg = `${t('quickScan.duplicateFound')} (${count})`;
    if (this.app.showMessage) {
      const res = await this.app.showMessage({
        title: t('quickScan.duplicateFound'),
        message: msg,
        actions: [
          { label: t('quickScan.duplicateReplace'), value: 'replace' },
          { label: t('quickScan.duplicateKeepBoth'), value: 'keep' },
          { label: t('quickScan.cancelImport'), value: 'cancel' },
        ],
      });
      return res || 'cancel';
    }
    if (typeof window !== 'undefined' && window.confirm) {
      return window.confirm(msg) ? 'replace' : 'keep';
    }
    return 'keep';
  }

  // ── Editor ─────────────────────────────────────────────────────────────────
  _openEditor() {
    const mount = this.root.querySelector('#ak-editor-mount');
    if (!mount) return;
    mount.textContent = '';
    void (async () => {
      const store = this._store();
      if (!store) return;
      const keys = await listKeys(store);
      if (!keys || keys.length === 0) {
        this.app.toast?.(t('quickScan.noKeysToEdit'));
        return;
      }
      // Group saved keys into editable sets (deep copies in the editor).
      const sets = keys.map((k) => ({
        id: k.id,
        set: k.set || '01',
        testId: k.testId ?? null,
        negative: !!k.negative,
        negativeValue: k.negativeValue ?? null,
        questions: (k.questions || []).map((q) => ({ ...q })),
      }));
      this._editingKey = keys[0];
      const editor = createAnswerKeyEditor({
        sets,
        t,
        onDirty: () => {},
      });
      const saveBtn = this.createElement('button', {
        type: 'button', class: 'btn btn--primary', onClick: () => this._saveEditor(editor),
      }, [t('quickScan.saveChanges')]);
      const discardBtn = this.createElement('button', {
        type: 'button', class: 'btn', onClick: () => this._discardEditor(editor),
      }, [t('quickScan.discardChanges')]);
      const closeBtn = this.createElement('button', {
        type: 'button', class: 'btn btn--ghost', onClick: () => {
          if (!editor.isDirty() || this._confirmDiscard()) mount.textContent = '';
        },
      }, [t('quickScan.close')]);
      const actions = this.createElement('div', { class: 'form-actions' }, [saveBtn, discardBtn, closeBtn]);

      mount.appendChild(this.createElement('div', { class: 'card' }, [
        this.createElement('h3', {}, [t('quickScan.editTitle')]),
        editor.el,
        actions,
      ]));
      this._editor = editor;
    })();
  }

  _confirmDiscard() {
    if (typeof window !== 'undefined' && window.confirm) {
      return window.confirm(t('quickScan.unsavedWarning'));
    }
    return true;
  }

  async _saveEditor(editor) {
    const check = editor.validate();
    if (!check.ok) {
      this.app.toast?.(`${t('quickScan.editInvalid')} ${check.errors[0] || ''}`);
      return;
    }
    const store = this._store();
    if (!store) return;
    try {
      // Persist each edited set. Reuse the original id when present (update),
      // otherwise save a new key. Keys removed from the grid are left untouched
      // unless explicitly discarded by re-import.
      const sets = editor.getSets();
      const existing = await listKeys(store);
      for (const set of sets) {
        const match = (existing || []).find((k) => k.id === set.id)
          || (existing || []).find((k) => (k.set || '01') === set.set
            && (k.testId ?? null) === (set.testId ?? null));
        await saveKey(store, {
          id: match?.id,
          name: match?.name || set.id || `Edited ${set.set}`,
          set: set.set,
          testId: set.testId,
          negative: set.negative,
          negativeValue: set.negativeValue,
          questions: set.questions,
        });
      }
      editor.clearDirty();
      this.app.toast?.(t('quickScan.editSaved'));
      await this._loadLibrary();
    } catch (err) {
      this.app.toast?.(`${t('quickScan.saveFailed')} ${err.message}`);
    }
  }

  _discardEditor(editor) {
    if (editor.isDirty() && !this._confirmDiscard()) return;
    const mount = this.root.querySelector('#ak-editor-mount');
    if (mount) mount.textContent = '';
    void this._openEditor();
  }

  _pickScanFile() {
    this.root.querySelector('#quick-scan-file')?.click();
  }

  _status() {
    return this.root.querySelector('#quick-scan-status');
  }

  async _startCamera() {
    const statusEl = this._status();
    const video = this.root.querySelector('#quick-scan-preview');
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error(t('scan.noCamera'));
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      video.srcObject = stream;
      this._stream = stream;
      if (typeof window !== 'undefined' && 'ImageCapture' in window) {
        this._imageCapture = new window.ImageCapture(stream.getVideoTracks()[0]);
        const btn = this.createElement('button', {
          type: 'button', class: 'btn btn--primary', onClick: () => this._captureStill(),
        }, [t('scan.capture')]);
        if (statusEl) { statusEl.textContent = ''; statusEl.appendChild(btn); }
      } else {
        if (statusEl) statusEl.textContent = t('scan.useFile');
      }
    } catch (err) {
      if (statusEl) statusEl.textContent = `${t('scan.cameraError')} ${err.message}`;
    }
  }

  async _captureStill() {
    try {
      const blob = await this._imageCapture.takePhoto();
      const file = new File([blob], 'capture.jpg', { type: 'image/jpeg' });
      await this._processScanFile(file);
    } catch (err) {
      const statusEl = this._status();
      if (statusEl) statusEl.textContent = `${t('scan.captureError')} ${err.message}`;
    }
  }

  async _onScanFile(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    await this._processScanFile(file);
    input.value = '';
  }

  async _processScanFile(file) {
    const statusEl = this._status();
    const strategy = intakeStrategy(file, {
      supportsImageOrientation: typeof createImageBitmap === 'function',
    });
    if (statusEl) statusEl.textContent = t('scan.reading');

    if (typeof createImageBitmap !== 'function' || typeof OffscreenCanvas === 'undefined') {
      if (statusEl) statusEl.textContent = t('scan.unsupported');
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
        if (statusEl) statusEl.textContent = `${t('scan.rejected')} ${check.reason}`;
        return;
      }

      const decoded = await decodeSheet({ data: img.data, width: img.width, height: img.height });
      if (!decoded.ok || !decoded.result) {
        const reason = decoded.reviewItems?.[0]?.reason || decoded.outcome || 'decode-error';
        if (statusEl) statusEl.textContent = `${t('scan.decodeFailed')} ${reason}`;
        return;
      }

      const result = decoded.result;
      if (!this._allKeys || this._allKeys.length === 0) {
        if (statusEl) statusEl.textContent = `${t('scan.decoded', { count: result.reads.length })} ${t('scan.noKey')}`;
        return;
      }

      // Accumulate this sheet into the session, then re-grade the whole batch so
      // the expected TEST ID (majority) and every score stay consistent.
      if (!Array.isArray(this._scannedSheets)) this._scannedSheets = [];
      this._scannedSheets.push({
        reads: result.reads,
        setNumber: result.setNumber,
        testId: result.testId,
        identity: result.rollNumber || result.testId || null,
        sheetId: `sheet-${Date.now()}-${this._scannedSheets.length + 1}`,
      });
      const graded = this.gradeSheets(this._scannedSheets);

      const last = this.results[this.results.length - 1] || {};
      const matched = last.matchedSet ? `set ${last.matchedSet}` : t('quickScan.noSetMatch');
      let msg = t('quickScan.gradedOne', {
        score: last.total?.score ?? 0,
        max: last.total?.max ?? 0,
        set: matched,
      });
      if (last.testIdMismatch) {
        msg += ` ${t('quickScan.testIdWarn', { got: last.readTestId || '?', expected: graded.expectedTestId || '?' })}`;
      }
      if (statusEl) statusEl.textContent = msg;
    } catch (err) {
      if (statusEl) statusEl.textContent = `${t('scan.decodeError')} ${err.message}`;
    }
  }

  /**
   * Grade a batch of read sheets. The batch is one exam (one TEST ID), so the
   * expected TEST ID is learned by majority; the key is then chosen by each
   * sheet's SET# within that exam's keys. A mis-written TEST ID is flagged but
   * still graded by SET# (never blocked, never switched to another exam). When
   * no key exists for a sheet's SET#, it falls back to the first key and is
   * flagged in the row.
   * @param {Array<{reads:Array, setNumber?:string|null, testId?:string|null, identity?:string|null}>} sheets
   * @param {Array} [keys] - candidate keys (defaults to this._allKeys)
   * @returns {{ graded:number, rows:Array, expectedTestId:string|null, testIdMismatches:number }}
   */
  gradeSheets(sheets, keys) {
    const candidateKeys = keys || this._allKeys || (this.currentKey ? [this.currentKey] : []);
    if (!candidateKeys.length) return { graded: 0, rows: [], expectedTestId: null, testIdMismatches: 0 };
    const list = sheets || [];
    // Pass 1: observe every TEST ID so the batch's expected ID is stable.
    const ctx = createBatchKeyContext(candidateKeys);
    for (const sheet of list) ctx.observe({ testId: sheet.testId });
    // Pass 2: grade each sheet by its SET#, scoped to the batch's exam.
    const rows = [];
    let testIdMismatches = 0;
    for (const sheet of list) {
      const selection = ctx.select({ set: sheet.setNumber, testId: sheet.testId });
      if (selection.testIdMismatch) testIdMismatches++;
      // scoreResult expects an array of sets (or {sets}); wrap the single key.
      const scored = scoreResult({ reads: sheet.reads, keySet: [selection.key] });
      rows.push({
        ...scored,
        sheetId: sheet.sheetId ?? null,
        identity: sheet.identity ?? sheet.testId ?? null,
        readTestId: sheet.testId ?? null,
        keySetId: selection.key?.id ?? null,
        matchedSet: selection.matchedSet,
        notice: selection.notice,
        testIdMismatch: selection.testIdMismatch,
      });
    }
    this.results = rows;
    this._expectedTestId = ctx.expectedTestId();
    this._renderSummary(rows);
    return { graded: rows.length, rows, expectedTestId: this._expectedTestId, testIdMismatches };
  }

  _renderSummary(rows) {
    const el = this.root.querySelector('#quick-summary');
    if (!el) return;
    el.textContent = '';
    if (!rows.length) {
      el.appendChild(this.createElement('p', { class: 'empty-state' }, [t('quickScan.noResults')]));
      return;
    }
    const table = this.createElement('table', { class: 'register__table' }, [
      this.createElement('thead', {}, [
        this.createElement('tr', {}, [
          this.createElement('th', {}, [t('quickScan.sheet')]),
          this.createElement('th', {}, [t('quickScan.set')]),
          this.createElement('th', {}, [t('quickScan.testId')]),
          this.createElement('th', {}, [t('quickScan.score')]),
        ]),
      ]),
      this.createElement('tbody', {}, rows.map((r, i) =>
        this.createElement('tr', {}, [
          this.createElement('td', {}, [String(r.identity || r.sheetId || i + 1)]),
          this.createElement('td', {}, [r.matchedSet || (r.notice ? t('quickScan.noSetMatch') : '—')]),
          this.createElement('td', {}, [r.testIdMismatch
            ? t('quickScan.testIdMismatch', { got: r.readTestId || '?', expected: this._expectedTestId || '?' })
            : (r.readTestId || '—')]),
          this.createElement('td', {}, [`${r.total?.score ?? 0}/${r.total?.max ?? 0}`]),
        ]),
      )),
    ]);
    el.appendChild(table);
  }

  destroy() {
    if (this._stream) {
      for (const track of this._stream.getTracks()) track.stop();
      this._stream = null;
    }
    if (typeof super.destroy === 'function') super.destroy();
  }
}
