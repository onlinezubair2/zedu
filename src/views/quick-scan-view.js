// src/views/quick-scan-view.js
// Quick scan (P2.9): the standalone scan-and-grade workflow with a persistent
// answer-key library. Load or enter a key, scan sheets, grade, and show a
// session summary — independent of full exams. Sessions persist on their own.
//
// Convention: extends View; textContent only; mutations via app.

import { View } from '../utils/router.js';
import { t } from '../utils/i18n.js';
import {
  listKeys, saveKey, deleteKey,
} from '../services/answer-key-library.js';
import { scoreResult } from '../services/scoring.js';
import { createBatchKeyContext } from '../services/key-selection.js';
import { intakeStrategy, validateIntake } from '../services/sheet-intake.js';
import { decodeSheet } from '../services/scan-decoder.js';
import { runScanUnits, scanUnitLabel } from '../services/scan-batch.js';
import { openPdf } from '../services/pdf-intake.js';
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
    this._reviewCount = 0;    // sheets decoded but needing human review
    this._pendingFile = null;
    this._pendingPreview = null;
    this._editingKey = null;
    this._sessionId = this._newSessionId();
    this._identityDecisions = new Map();
    this._promotionStudents = [];
    this._promotionComplete = false;

    this.root = this.createElement('article', { class: 'view' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, [t('quickScan.title')]),
        this.backLink('/'),
      ]),
      this.createElement('div', { class: 'view__body' }, [
        this._prepareKeyCard(),
        this._uploadKeyCard(),
        this.createElement('div', { class: 'quick-scan card' }, [
          this.createElement('h2', {}, [t('quickScan.scan')]),
          this.createElement('p', { class: 'help-text' }, [t('quickScan.scanIntro')]),
          this.createElement('div', { class: 'form-actions' }, [
            this.createElement('button', { type: 'button', class: 'btn btn--primary', onClick: () => this._startCamera() }, [t('scan.startCamera')]),
            this.createElement('button', { type: 'button', class: 'btn', onClick: () => this._pickScanFile() }, [t('scan.chooseFile')]),
            this.createElement('input', {
              type: 'file',
              accept: 'image/*,application/pdf,.pdf,.png,.jpg,.jpeg,.webp,.bmp',
              id: 'quick-scan-file',
              class: 'hidden',
              multiple: true,
            }),
          ]),
          this.createElement('video', { id: 'quick-scan-preview', class: 'scan-preview', autoplay: true, playsinline: true }),
          this._progressPanel(),
          this.createElement('div', { id: 'quick-scan-status', class: 'help-text' }),
          this.createElement('div', { id: 'quick-scan-failures', class: 'scan-failures' }),
        ]),
        this.createElement('div', { class: 'quick-scan-results card' }, [
          this.createElement('h2', {}, [t('quickScan.summary')]),
          this.createElement('div', { id: 'quick-summary' }, [
            this.createElement('p', { class: 'empty-state' }, [t('quickScan.noSession')]),
          ]),
          this._promotionPanel(),
        ]),
      ]),
    ]);

    const scanInput = this.root.querySelector('#quick-scan-file');
    this._on(scanInput, 'change', () => this._onScanFiles(scanInput));

    void this._loadLibrary();
    void this._loadPromotionClasses();
    void this._loadPromotionStudents();
    return this.root;
  }

  // Promote the current graded session into a native exam. Identity matching is
  // performed by the App/service; this view only collects the exam name and an
  // optional class scope.
  _promotionPanel() {
    const defaultName = `Quick Scan ${new Date().toISOString().slice(0, 10)}`;
    this._promoteName = this.createElement('input', {
      type: 'text',
      class: 'field__control',
      id: 'quick-promote-name',
      value: defaultName,
      'aria-label': t('quickScan.examName'),
    });
    this._promoteClass = this.createElement('select', {
      class: 'field__control',
      id: 'quick-promote-class',
      'aria-label': t('quickScan.classLabel'),
    }, [this.createElement('option', { value: '' }, [t('quickScan.allClasses')])]);
    this._on(this._promoteClass, 'change', () => this._clearDecisionsAndRefresh());
    this._promoteButton = this.createElement('button', {
      type: 'button',
      class: 'btn btn--primary',
      id: 'quick-promote-btn',
      onClick: () => this._promoteSession(),
    }, [t('quickScan.promote')]);
    this._promoteStatus = this.createElement('p', {
      class: 'help-text',
      id: 'quick-promote-status',
    });
    this._promoteReview = this.createElement('div', {
      id: 'quick-promote-review',
    });

    return this.createElement('div', { class: 'quick-scan__promote' }, [
      this.createElement('h3', {}, [t('quickScan.promoteTitle')]),
      this.createElement('p', { class: 'help-text' }, [t('quickScan.promoteIntro')]),
      this.createElement('div', { class: 'form-actions' }, [
        this.createElement('label', { class: 'field' }, [
          this.createElement('span', { class: 'field__label' }, [t('quickScan.examName')]),
          this._promoteName,
        ]),
        this.createElement('label', { class: 'field' }, [
          this.createElement('span', { class: 'field__label' }, [t('quickScan.classLabel')]),
          this._promoteClass,
        ]),
        this._promoteButton,
      ]),
      this._promoteStatus,
      this._promoteReview,
    ]);
  }

  _newSessionId() {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    return `quick-scan-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  _promotionInput() {
    return {
      sessionId: this._sessionId,
      name: String(this._promoteName?.value ?? '').trim(),
      classId: String(this._promoteClass?.value ?? '').trim() || null,
      sheets: this._scannedSheets,
      rows: this.results,
      keys: this._allKeys,
      identityDecisions: [...this._identityDecisions.values()],
    };
  }

  async _loadPromotionClasses() {
    if (typeof this.app.getClasses !== 'function') return;
    try {
      const classes = (await this.app.getClasses()) || [];
      for (const klass of classes) {
        this._promoteClass?.appendChild(this.createElement('option', {
          value: String(klass.id),
        }, [String(klass.name ?? klass.id)]));
      }
    } catch {
      // Promotion still works with no class scope; duplicates then stay ambiguous.
    }
  }

  async _loadPromotionStudents() {
    if (typeof this.app.getStudents !== 'function') return;
    try {
      const students = (await this.app.getStudents()) || [];
      this._promotionStudents = [...students].sort((a, b) => {
        const aa = String(a.name ?? `${a.firstName ?? ''} ${a.lastName ?? ''}`).trim();
        const bb = String(b.name ?? `${b.firstName ?? ''} ${b.lastName ?? ''}`).trim();
        return aa.localeCompare(bb);
      });
    } catch {
      this._promotionStudents = [];
    }
  }

  _studentLabel(student) {
    const name = String(student.name ?? `${student.firstName ?? ''} ${student.lastName ?? ''}`).trim();
    const roll = String(student.roll ?? student.id ?? '');
    return name ? `${roll} · ${name}` : roll;
  }

  _clearDecisionsAndRefresh() {
    this._identityDecisions.clear();
    void this._refreshIdentityReview();
  }

  async _refreshIdentityReview() {
    if (!this._promoteReview) return;
    if (!this.results || this.results.length === 0) {
      this._promoteReview.textContent = '';
      return;
    }
    if (typeof this.app.previewQuickScanPromotion !== 'function') return;
    if (this._promotionStudents.length === 0) await this._loadPromotionStudents();
    try {
      const plan = await this.app.previewQuickScanPromotion(this._promotionInput());
      this._renderIdentityReview(plan.outcomes ?? [], true);
    } catch {
      // A preview failure must not block promotion; the write path reports errors.
    }
  }

  _resolveIdentity(sheetId, studentId) {
    const item = (this._lastReviewOutcomes ?? []).find((row) => row.sheetId === sheetId);
    if (!item || !studentId) return;
    this._identityDecisions.set(sheetId, {
      sheetId,
      action: 'resolved',
      studentId,
      decodedIdentity: item.decodedIdentity ?? item.identity ?? null,
      decidedAt: Date.now(),
    });
    void this._refreshIdentityReview();
  }

  _excludeIdentity(sheetId) {
    const item = (this._lastReviewOutcomes ?? []).find((row) => row.sheetId === sheetId);
    if (!item) return;
    this._identityDecisions.set(sheetId, {
      sheetId,
      action: 'excluded',
      decodedIdentity: item.decodedIdentity ?? item.identity ?? null,
      decidedAt: Date.now(),
    });
    void this._refreshIdentityReview();
  }

  _undoDecision(sheetId) {
    this._identityDecisions.delete(sheetId);
    void this._refreshIdentityReview();
  }

  async _promoteSession() {
    if (!this.results || this.results.length === 0) {
      this.app.toast?.(t('quickScan.promoteNoSession'));
      return;
    }
    if (typeof this.app.promoteQuickScanSession !== 'function') {
      this.app.toast?.(t('quickScan.promoteUnavailable'));
      return;
    }

    this._promoteButton.disabled = true;
    this._promoteStatus.textContent = t('quickScan.promoting');
    this._promoteStatus.classList.remove('scan__warn');
    this._promoteReview.textContent = '';

    try {
      const outcome = await this.app.promoteQuickScanSession(this._promotionInput());
      this._promotionComplete = outcome?.complete === true;
      this._renderPromotionOutcome(outcome);
    } catch (err) {
      this._promoteStatus.textContent = `${t('quickScan.promoteFailed')} ${err.message}`;
      this._promoteStatus.classList.add('scan__warn');
      this.app.toast?.(`${t('quickScan.promoteFailed')} ${err.message}`);
    } finally {
      this._promoteButton.disabled = this._promotionComplete;
    }
  }

  _renderPromotionOutcome(outcome) {
    this._promoteStatus.textContent = '';
    this._promoteReview.textContent = '';

    if (!outcome || outcome.created === 0) {
      this._promoteStatus.textContent = t('quickScan.promoteNone');
      this._promoteStatus.classList.add('scan__warn');
      this._renderIdentityReview(outcome?.outcomes ?? [], false);
      return;
    }

    const status = outcome.status ?? outcome.exam?.quickScanPromotionStatus ?? null;
    if (outcome.complete === true || status === 'complete') {
      this._promoteStatus.classList.remove('scan__warn');
      this._promoteStatus.textContent = t('quickScan.promoteDone', {
        created: outcome.created,
      });
    } else if (status === 'pending-review') {
      this._promoteStatus.textContent = t('quickScan.promotePendingReview', {
        count: outcome.state?.openReviewCount ?? 0,
      });
      this._promoteStatus.classList.add('scan__warn');
    } else if (status === 'pending-attachments') {
      this._promoteStatus.textContent = t('quickScan.promotePendingAttachments', {
        count: outcome.state?.pendingAttachmentCount ?? outcome.attachmentErrors?.length ?? 0,
      });
      this._promoteStatus.classList.add('scan__warn');
    } else {
      this._promoteStatus.textContent = t('quickScan.promoteIncomplete');
      this._promoteStatus.classList.add('scan__warn');
    }

    const link = this.createElement('a', {
      class: 'btn',
      href: `/results?examId=${encodeURIComponent(outcome.exam.id)}`,
    }, [t('quickScan.viewExam')]);
    this._promoteStatus.appendChild(document.createTextNode(' '));
    this._promoteStatus.appendChild(link);
    this._renderIdentityReview(outcome.outcomes ?? [], false);
    if (outcome.attachmentErrors?.length) {
      this._promoteReview.appendChild(this.createElement('p', { class: 'help-text scan__warn' }, [
        t('quickScan.promoteAttachmentWarning', { count: outcome.attachmentErrors.length }),
      ]));
    }
  }

  _renderIdentityReview(outcomes, editable) {
    if (!this._promoteReview) return;
    this._promoteReview.textContent = '';
    this._lastReviewOutcomes = outcomes;
    const review = outcomes.filter((item) => item.outcome !== 'matched');

    if (review.length > 0) {
      this._promoteReview.appendChild(this.createElement('h4', {}, [t('quickScan.identityReview')]));
      const headers = [
        this.createElement('th', {}, [t('quickScan.source')]),
        this.createElement('th', {}, [t('quickScan.decodedIdentity')]),
        this.createElement('th', {}, [t('quickScan.identityOutcome')]),
        this.createElement('th', {}, [t('quickScan.identityReason')]),
      ];
      if (editable) headers.push(this.createElement('th', {}, [t('quickScan.identityDecision')]));

      const table = this.createElement('table', { class: 'register__table' }, [
        this.createElement('thead', {}, [this.createElement('tr', {}, headers)]),
        this.createElement('tbody', {}, review.map((item) => {
          const cells = [
            this.createElement('td', {}, [String(item.source || item.sheetId || '—')]),
            this.createElement('td', {}, [String(item.decodedIdentity ?? item.identity ?? '—')]),
            this.createElement('td', {}, [t(`quickScan.identity.${item.outcome}`)]),
            this.createElement('td', {}, [String(item.reason || '—')]),
          ];
          if (editable) cells.push(this._decisionControl(item));
          return this.createElement('tr', {}, cells);
        })),
      ]);
      this._promoteReview.appendChild(table);
    }

    this._renderDecisionList();
  }

  _decisionControl(item) {
    if (item.decision) {
      const label = item.decision.action === 'resolved'
        ? t('quickScan.decisionResolved')
        : t('quickScan.decisionExcluded');
      return this.createElement('td', {}, [
        this.createElement('span', { class: 'help-text' }, [label]),
      ]);
    }

    const select = this.createElement('select', {
      class: 'field__control',
      'aria-label': t('quickScan.chooseStudent'),
    }, [
      this.createElement('option', { value: '' }, [t('quickScan.chooseStudent')]),
      ...this._promotionStudents.map((student) => this.createElement('option', {
        value: String(student.id ?? student.roll),
      }, [this._studentLabel(student)])),
    ]);
    return this.createElement('td', {}, [
      select,
      this.createElement('button', {
        type: 'button',
        class: 'btn',
        onClick: () => this._resolveIdentity(item.sheetId, select.value),
      }, [t('quickScan.resolve')]),
      this.createElement('button', {
        type: 'button',
        class: 'btn btn--ghost',
        onClick: () => this._excludeIdentity(item.sheetId),
      }, [t('quickScan.exclude')]),
    ]);
  }

  _renderDecisionList() {
    if (this._identityDecisions.size === 0) return;
    this._promoteReview.appendChild(this.createElement('h4', {}, [t('quickScan.manualDecisions')]));
    const table = this.createElement('table', { class: 'register__table' }, [
      this.createElement('thead', {}, [
        this.createElement('tr', {}, [
          this.createElement('th', {}, [t('quickScan.decodedIdentity')]),
          this.createElement('th', {}, [t('quickScan.identityDecision')]),
          this.createElement('th', {}, [t('quickScan.student')]),
          this.createElement('th', {}, [t('quickScan.undo')]),
        ]),
      ]),
      this.createElement('tbody', {}, [...this._identityDecisions.values()].map((decision) => {
        const student = this._promotionStudents.find(
          (row) => String(row.id ?? row.roll) === String(decision.studentId),
        );
        return this.createElement('tr', {}, [
          this.createElement('td', {}, [String(decision.decodedIdentity ?? '—')]),
          this.createElement('td', {}, [decision.action === 'resolved'
            ? t('quickScan.decisionResolved') : t('quickScan.decisionExcluded')]),
          this.createElement('td', {}, [student ? this._studentLabel(student) : '—']),
          this.createElement('td', {}, [
            this.createElement('button', {
              type: 'button',
              class: 'btn btn--ghost',
              onClick: () => this._undoDecision(decision.sheetId),
            }, [t('quickScan.undo')]),
          ]),
        ]);
      })),
    ]);
    this._promoteReview.appendChild(table);
  }

  // Box 1: prepare a key (download a template or copy the AI prompt).
  _prepareKeyCard() {
    return this.createElement('div', { class: 'quick-scan card ak-prepare' }, [
      this.createElement('h2', {}, [t('quickScan.prepareTitle')]),
      this.createElement('p', { class: 'help-text' }, [t('quickScan.prepareIntro')]),
      this.createElement('div', { class: 'form-actions' }, [
        this.createElement('button', {
          type: 'button', class: 'btn', id: 'ak-template-xlsx',
          onClick: () => this._downloadTemplate('xlsx'),
        }, [t('quickScan.excelTemplate')]),
        this.createElement('button', {
          type: 'button', class: 'btn', id: 'ak-template-csv',
          onClick: () => this._downloadTemplate('csv'),
        }, [t('quickScan.csvTemplate')]),
        this.createElement('button', {
          type: 'button', class: 'btn', id: 'ak-ai-prompt',
          onClick: () => this._copyAiPrompt(),
        }, [t('quickScan.aiPrompt')]),
      ]),
    ]);
  }

  // Box 2: upload a completed key. Selecting a file starts import immediately.
  _uploadKeyCard() {
    const fileInput = this.createElement('input', {
      type: 'file', accept: '.csv,.xlsx', id: 'quick-key-file', class: 'hidden',
    });
    this._on(fileInput, 'change', () => this._onKeyFileChosen(fileInput));

    const uploadBtn = this.createElement('button', {
      type: 'button', class: 'btn btn--primary', id: 'ak-upload-btn',
      onClick: () => fileInput.click(),
    }, [t('quickScan.uploadKey')]);

    return this.createElement('div', { class: 'quick-scan card ak-upload' }, [
      this.createElement('h2', {}, [t('quickScan.uploadTitle')]),
      this.createElement('p', { class: 'help-text' }, [t('quickScan.uploadIntro')]),
      this.createElement('div', { class: 'form-actions' }, [uploadBtn]),
      this.createElement('p', { class: 'help-text', id: 'ak-upload-status' }, [t('quickScan.noAnswerKey')]),
      this.createElement('div', { class: 'key-library', id: 'key-library' }),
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
        this._setUploadStatus(t('quickScan.noAnswerKey'));
        return;
      }
      this._setUploadStatus(t('quickScan.answerKeyReady'));
      for (const k of keys) {
        const label = this._keyLabel(k);
        el.appendChild(this.createElement('button', {
          type: 'button', class: 'btn btn--ghost key-item',
          title: t('quickScan.editKey'),
          onClick: () => { this._selectKey(k); this._openEditor(); },
        }, [t('quickScan.editKeyLabel', { key: label })]));
      }
    } catch {
      el.textContent = '';
      this._setUploadStatus(t('quickScan.keyLoadError'));
    }
  }

  _store() {
    return this.app.store;
  }

  _keyLabel(k) {
    const set = k.set || '01';
    const setLabel = t('quickScan.setShort', { set });
    return k.testId ? `${setLabel} · ${t('quickScan.testIdShort', { testId: k.testId })}` : setLabel;
  }

  _setUploadStatus(text) {
    const el = this.root.querySelector('#ak-upload-status');
    if (el) el.textContent = text;
  }

  _selectKey(k) {
    this.currentKey = k;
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
      this.app.toast?.(t('quickScan.templateDownloaded'));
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

  // ── Upload: choose file → parse → preview → confirm ───────────────────────
  _onKeyFileChosen(input) {
    const file = input.files && input.files[0];
    const mount = this.root.querySelector('#ak-preview-mount');
    if (mount) mount.textContent = '';
    this._pendingPreview = null;
    if (!file) {
      this._pendingFile = null;
      return;
    }
    this._pendingFile = file;
    // No separate "Import" step: selecting a file starts validation at once.
    void this._runImport();
  }

  async _runImport() {
    if (!this._pendingFile) return;
    const file = this._pendingFile;
    const format = detectFormat(file.name);
    const mount = this.root.querySelector('#ak-preview-mount');
    if (mount) mount.textContent = t('list.loading');
    this._setUploadStatus(t('quickScan.importingKey'));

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
      this._setUploadStatus(`${t('quickScan.importError')} ${err.message}`);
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
    this._setUploadStatus(canSave ? t('quickScan.previewReady') : t('quickScan.previewNeedsFix'));
    const saveBtn = this.createElement('button', {
      type: 'button', class: 'btn btn--primary', disabled: !canSave,
      onClick: () => this._confirmImport(file, preview),
    }, [t('quickScan.confirmImport')]);
    const cancelBtn = this.createElement('button', {
      type: 'button', class: 'btn', onClick: () => {
        mount.textContent = '';
        this._pendingPreview = null;
        this._pendingFile = null;
        const input = this.root.querySelector('#quick-key-file');
        if (input) input.value = '';
        void this._loadLibrary();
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
          questions: set.questions,
        });
        stored.push(saved);
      }
      this.app.toast?.(t('quickScan.savedToLibrary', { count: stored.length }));
      this._pendingPreview = null;
      this._pendingFile = null;
      const mount = this.root.querySelector('#ak-preview-mount');
      if (mount) mount.textContent = '';
      const input = this.root.querySelector('#quick-key-file');
      if (input) input.value = '';
      await this._loadLibrary();
      this._openEditor();
    } catch (err) {
      this._setUploadStatus(`${t('quickScan.saveFailed')} ${err.message}`);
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
      const actions = this.createElement('div', { class: 'form-actions ak-editor__actions' }, [saveBtn, discardBtn, closeBtn]);

      // Collapsible editor: the header stays visible; toggling only hides the
      // body (working copy, active set and dirty state are untouched).
      const body = this.createElement('div', { class: 'ak-editor__body' }, [editor.el, actions]);
      const toggleBtn = this.createElement('button', {
        type: 'button', class: 'btn btn--ghost ak-editor__toggle',
        'aria-expanded': 'true', id: 'ak-editor-toggle',
      }, [t('quickScan.collapse')]);
      this._on(toggleBtn, 'click', () => {
        const collapsed = body.classList.toggle('hidden');
        toggleBtn.textContent = collapsed ? t('quickScan.expand') : t('quickScan.collapse');
        toggleBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      });

      mount.appendChild(this.createElement('div', { class: 'card ak-editor-card' }, [
        this.createElement('div', { class: 'ak-editor__header' }, [
          this.createElement('h3', {}, [t('quickScan.editTitle')]),
          toggleBtn,
        ]),
        body,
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

  _progressPanel() {
    return this.createElement('div', { id: 'quick-scan-progress', class: 'scan-progress hidden' }, [
      this.createElement('p', { class: 'scan-progress__line', id: 'quick-progress-file' }),
      this.createElement('p', { class: 'scan-progress__line', id: 'quick-progress-page' }),
      this.createElement('p', { class: 'scan-progress__line', id: 'quick-progress-counts' }),
      this.createElement('div', { class: 'scan-progress__track' }, [
        this.createElement('div', { class: 'scan-progress__fill', id: 'quick-progress-fill' }),
      ]),
    ]);
  }

  _setProgress({ fileLabel, pageLabel, processed, total, succeeded, failed }) {
    const panel = this.root.querySelector('#quick-scan-progress');
    if (!panel) return;
    panel.classList.remove('hidden');
    const fileEl = this.root.querySelector('#quick-progress-file');
    const pageEl = this.root.querySelector('#quick-progress-page');
    const countsEl = this.root.querySelector('#quick-progress-counts');
    const fillEl = this.root.querySelector('#quick-progress-fill');
    if (fileEl) fileEl.textContent = fileLabel || '';
    if (pageEl) pageEl.textContent = pageLabel || '';
    if (countsEl) {
      countsEl.textContent = t('quickScan.progressCounts', {
        processed: processed ?? 0,
        total: total ?? 0,
        ok: succeeded ?? 0,
        failed: failed ?? 0,
      });
    }
    if (fillEl) {
      const pct = total > 0 ? Math.round(((processed ?? 0) / total) * 100) : 0;
      fillEl.style.width = `${pct}%`;
    }
  }

  _hideProgress(delay = 0) {
    const panel = this.root.querySelector('#quick-scan-progress');
    if (!panel) return;
    const hide = () => panel.classList.add('hidden');
    if (delay > 0) setTimeout(hide, delay); else hide();
  }

  _renderFailures(failures) {
    const el = this.root.querySelector('#quick-scan-failures');
    if (!el) return;
    el.textContent = '';
    if (!failures || failures.length === 0) return;
    el.appendChild(this.createElement('h3', { class: 'scan-failures__title' }, [t('quickScan.failures')]));
    const list = this.createElement('ul', { class: 'scan-failures__list' });
    for (const f of failures) {
      const label = scanUnitLabel(f.unit) || t('quickScan.unknownSource');
      list.appendChild(this.createElement('li', {}, [`${label} — ${f.reason}`]));
    }
    el.appendChild(list);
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
      await this._processScanFiles([file]);
    } catch (err) {
      const statusEl = this._status();
      if (statusEl) statusEl.textContent = `${t('scan.captureError')} ${err.message}`;
    }
  }

  async _onScanFiles(input) {
    const files = input && input.files ? Array.from(input.files) : [];
    if (files.length === 0) return;
    await this._processScanFiles(files);
    input.value = '';
  }

  // Build one scan unit per image file and one unit per PDF page, in selection
  // order (pages ascending). PDFs are opened here so the progress total is known
  // up front; docs are destroyed in the finally block.
  async _buildScanUnits(files, openPdfFn = openPdf) {
    const units = [];
    const setupFailures = [];
    const docs = [];
    for (let fi = 0; fi < files.length; fi += 1) {
      const file = files[fi];
      const strategy = intakeStrategy(file, {
        supportsImageOrientation: typeof createImageBitmap === 'function',
      });
      if (strategy.kind === 'image') {
        units.push({ kind: 'image', file, fileName: file.name, fileIndex: fi + 1, bytes: file.size });
        continue;
      }
      if (strategy.kind === 'pdf') {
        try {
          const bytes = new Uint8Array(await file.arrayBuffer());
          const doc = await openPdfFn(bytes);
          docs.push(doc);
          for (let p = 1; p <= doc.pageCount; p += 1) {
            units.push({ kind: 'pdfPage', doc, fileName: file.name, pageNumber: p, fileIndex: fi + 1 });
          }
        } catch (err) {
          setupFailures.push({
            unit: { fileName: file.name },
            index: -1,
            reason: `${t('quickScan.pdfError')}: ${err.message}`,
          });
        }
        continue;
      }
      setupFailures.push({
        unit: { fileName: file.name },
        index: -1,
        reason: t('quickScan.unsupportedFile'),
      });
    }
    return { units, setupFailures, docs };
  }

  async _processScanFiles(files) {
    const statusEl = this._status();
    if (statusEl) statusEl.textContent = t('scan.reading');

    if (typeof createImageBitmap !== 'function') {
      if (statusEl) statusEl.textContent = t('scan.unsupported');
      return;
    }

    const failuresEl = this.root.querySelector('#quick-scan-failures');
    if (failuresEl) failuresEl.textContent = '';

    const { units, setupFailures, docs } = await this._buildScanUnits(files);
    const total = units.length;
    const totalFiles = files.length;
    let lastFailures = [...setupFailures];

    if (total === 0) {
      this._renderFailures(lastFailures);
      if (statusEl) statusEl.textContent = lastFailures.length ? t('quickScan.scanComplete', { ok: 0, failed: lastFailures.length }) : t('scan.unsupported');
      return;
    }

    this._setProgress({ processed: 0, total, succeeded: 0, failed: setupFailures.length });

    try {
      const outcome = await runScanUnits(units, async (unit) => {
        const frame = unit.kind === 'pdfPage'
          ? await unit.doc.renderPage(unit.pageNumber)
          : await this._loadImageData(unit.file);
        return this._decodeAndAccumulate(frame, unit);
      }, {
        onProgress: ({ processed, succeeded, failed, unit }) => {
          const fileLabel = t('quickScan.progressFile', {
            index: unit.fileIndex || 1,
            total: totalFiles,
            name: unit.fileName || '',
          });
          const pageLabel = unit.pageNumber
            ? t('quickScan.progressPage', { page: unit.pageNumber, pages: unit.doc?.pageCount ?? '?' })
            : '';
          this._setProgress({
            fileLabel,
            pageLabel,
            processed,
            total,
            succeeded,
            failed: failed + setupFailures.length,
          });
        },
      });

      lastFailures = [...setupFailures, ...outcome.failures];
      this._renderFailures(lastFailures);

      // Grade the whole accumulated session once, after every unit is decoded.
      if (this._scannedSheets.length > 0 && this._allKeys && this._allKeys.length > 0) {
        try {
          this.gradeSheets(this._scannedSheets);
        } catch {
          this._renderSummaryError();
        }
      } else if (this._scannedSheets.length === 0 && (!this.results || this.results.length === 0)) {
        this._renderSummaryEmpty();
      }

      if (statusEl) {
        let message = t('quickScan.scanComplete', { ok: outcome.succeeded, failed: lastFailures.length });
        if (this._reviewCount > 0) {
          message += ` ${t('quickScan.reviewNeeded', { count: this._reviewCount })}`;
        }
        statusEl.textContent = message;
      }
      this._setProgress({
        processed: outcome.processed + setupFailures.length,
        total: outcome.processed + setupFailures.length,
        succeeded: outcome.succeeded,
        failed: lastFailures.length,
      });
    } finally {
      for (const doc of docs) await doc.destroy();
    }
  }

  // Load one image file into a pixel buffer, applying EXIF orientation where the
  // browser supports it. Keeps the original filename for the summary.
  async _loadImageData(file) {
    const strategy = intakeStrategy(file, {
      supportsImageOrientation: typeof createImageBitmap === 'function',
    });
    const bitmap = await createImageBitmap(file, strategy.orientation === 'from-image'
      ? { imageOrientation: 'from-image' }
      : undefined);
    try {
      if (typeof OffscreenCanvas === 'undefined') throw new Error(t('scan.unsupported'));
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bitmap, 0, 0);
      const img = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
      canvas.width = 0;
      canvas.height = 0;
      return { data: img.data, width: img.width, height: img.height, bytes: file.size };
    } finally {
      if (typeof bitmap.close === 'function') bitmap.close();
    }
  }

  // Validate + decode one frame and accumulate the decoded sheet. Returns
  // { ok:true, value } or { ok:false, reason }; never throws for a bad sheet.
  async _decodeAndAccumulate(frame, unit) {
    const check = validateIntake({ width: frame.width, height: frame.height, bytes: frame.bytes });
    if (!check.ok) return { ok: false, reason: `${t('scan.rejected')} ${check.reason}` };

    const decoded = await decodeSheet({ data: frame.data, width: frame.width, height: frame.height });
    if (!decoded.ok || !decoded.result) {
      const reason = decoded.outcome || decoded.qr?.reason || decoded.reviewItems?.[0]?.reason || 'decode-error';
      return { ok: false, reason: `${t('scan.decodeFailed')} ${reason}` };
    }
    if (!this._allKeys || this._allKeys.length === 0) {
      return { ok: false, reason: t('scan.noKey') };
    }

    // A decoded sheet may still carry review items (ambiguous marks / unread
    // identity digits). It is accumulated and graded, and the review count is
    // surfaced in the completion message instead of being discarded.
    const result = decoded.result;
    const reviewCount = Array.isArray(result.reviewItems) ? result.reviewItems.length : 0;
    if (reviewCount > 0) this._reviewCount = (this._reviewCount || 0) + 1;
    if (!Array.isArray(this._scannedSheets)) this._scannedSheets = [];
    const source = scanUnitLabel(unit);
    const sheet = {
      reads: result.reads,
      setNumber: result.setNumber,
      testId: result.testId,
      rollNumber: result.rollNumber || null,
      templateId: result.templateId || null,
      studentName: result.studentName || null,
      reviewItems: Array.isArray(result.reviewItems) ? result.reviewItems : [],
      identity: result.rollNumber || result.testId || null,
      source,
      reviewCount,
      sheetId: `sheet-${Date.now()}-${this._scannedSheets.length + 1}`,
    };
    this._scannedSheets.push(sheet);
    return { ok: true, value: sheet };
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
        source: sheet.source ?? null,
        identity: sheet.identity ?? sheet.testId ?? null,
        rollNumber: sheet.rollNumber ?? null,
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
    void this._refreshIdentityReview();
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
          this.createElement('th', {}, [t('quickScan.source')]),
          this.createElement('th', {}, [t('quickScan.identity')]),
          this.createElement('th', {}, [t('quickScan.set')]),
          this.createElement('th', {}, [t('quickScan.testId')]),
          this.createElement('th', {}, [t('quickScan.score')]),
        ]),
      ]),
      this.createElement('tbody', {}, rows.map((r, i) =>
        this.createElement('tr', {}, [
          this.createElement('td', {}, [String(r.source || r.sheetId || i + 1)]),
          this.createElement('td', {}, [String(r.identity || '—')]),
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

  _renderSummaryEmpty() {
    const el = this.root.querySelector('#quick-summary');
    if (!el) return;
    el.textContent = '';
    el.appendChild(this.createElement('p', { class: 'empty-state' }, [t('quickScan.noSession')]));
  }

  _renderSummaryError() {
    const el = this.root.querySelector('#quick-summary');
    if (!el) return;
    el.textContent = '';
    el.appendChild(this.createElement('p', { class: 'help-text scan__warn' }, [
      t('quickScan.summaryError'),
    ]));
    el.appendChild(this.createElement('button', {
      type: 'button', class: 'btn', onClick: () => {
        try {
          this.gradeSheets(this._scannedSheets);
        } catch {
          this._renderSummaryError();
        }
      },
    }, [t('common.retry')]));
  }

  destroy() {
    if (this._stream) {
      for (const track of this._stream.getTracks()) track.stop();
      this._stream = null;
    }
    if (typeof super.destroy === 'function') super.destroy();
  }
}
