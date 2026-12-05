// src/views/quick-scan-view.js
// Quick scan (P2.9): the standalone scan-and-grade workflow with a persistent
// answer-key library. Load or enter a key, scan sheets, grade, and show a
// session summary — independent of full exams. Sessions persist on their own.
//
// Convention: extends View; textContent only; mutations via app.

import { View } from '../utils/router.js';
import { t } from '../utils/i18n.js';
import {
  listKeys, importKeysFromCsv, exportKeyToCsv,
} from '../services/answer-key-library.js';
import { scoreResult } from '../services/scoring.js';
import { createBatchKeyContext } from '../services/key-selection.js';
import { intakeStrategy, validateIntake } from '../services/sheet-intake.js';
import { decodeSheet } from '../services/scan-decoder.js';

export default class QuickScanView extends View {
  render() {
    this.currentKey = null;
    this.results = [];
    this._scannedSheets = []; // accumulates decoded sheets across a session

    this.root = this.createElement('article', { class: 'view' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, [t('quickScan.title')]),
        this.backLink('/'),
      ]),
      this.createElement('div', { class: 'view__body' }, [
        this.createElement('div', { class: 'quick-scan card' }, [
          this.createElement('h2', {}, [t('quickScan.key')]),
          this.createElement('div', { class: 'key-library', id: 'key-library' }),
          this.createElement('div', { class: 'form-actions' }, [
            this.createElement('button', { type: 'button', class: 'btn', onClick: () => this._importCsv() }, [t('quickScan.importCsv')]),
            this.createElement('button', { type: 'button', class: 'btn', onClick: () => this._exportCsv() }, [t('quickScan.exportCsv')]),
            this.createElement('input', { type: 'file', accept: '.csv,text/csv', id: 'quick-key-file', class: 'hidden' }),
          ]),
        ]),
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

    const fileInput = this.root.querySelector('#quick-key-file');
    this._on(fileInput, 'change', () => this._onKeyFile(fileInput));

    const scanInput = this.root.querySelector('#quick-scan-file');
    this._on(scanInput, 'change', () => this._onScanFile(scanInput));

    void this._loadLibrary();
    return this.root;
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
        el.appendChild(this.createElement('button', {
          type: 'button', class: 'btn key-item',
          onClick: () => this._selectKey(k),
        }, [`${k.name || k.id} (${k.set || '01'}${k.testId ? ' / ' + k.testId : ''})`]));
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

  _importCsv() {
    this.root.querySelector('#quick-key-file')?.click();
  }

  async _onKeyFile(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const store = this._store();
      const stored = await importKeysFromCsv(store, text, { name: file.name });
      this.app.toast?.(t('quickScan.imported', { count: stored.length }));
      await this._loadLibrary();
    } catch (err) {
      this.app.toast?.(`${t('quickScan.importError')} ${err.message}`);
    }
  }

  _exportCsv() {
    if (!this.currentKey) {
      this.app.toast?.(t('quickScan.selectKeyFirst'));
      return;
    }
    const csv = exportKeyToCsv(this.currentKey);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = this.createElement('a', { href: url, download: `key-${this.currentKey.id}.csv` });
    a.click();
    URL.revokeObjectURL(url);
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
