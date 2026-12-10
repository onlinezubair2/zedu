// src/views/exams/exam-key-view.js
// Answer Key view (P1.1, overhauled to the canonical model).
//
// Uses the shared services:
//  - buildAnswerKeyTemplateCsv / buildAnswerKeyTemplateXlsx (answer-key-template.js)
//  - buildAiPrompt (answer-key-import.js)
//  - extractAnswerKey (answer-key-import.js) — CSV and XLSX
//  - createAnswerKeyEditor (components/answer-key-editor.js) — the canonical
//    editable grid (QNo / Correct Answer / Remove + set + Test ID). Every
//    question is MCQ_4; the answer-sheet column equals QNo. Negative marking
//    lives on the exam metadata, not the key (D-075). Marks/section/subject are
//    NOT on the answer key; they belong on the question source (/exams/import).
//
// Imported metadata (meta{}) is read-only here (edit it in the XLSX and
// re-import). Legacy keys that still carry marks/section/subject are stripped on
// load with a one-time migration notice.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { downloadBlob } from '../../services/download.js';
import {
  buildAnswerKeyTemplateCsv, buildAnswerKeyTemplateXlsx,
} from '../../services/answer-key-template.js';
import { buildAiPrompt, extractAnswerKey } from '../../services/answer-key-import.js';
import { createAnswerKeyEditor } from '../../components/answer-key-editor.js';
import { createWorkflowBar } from '../../ui/workflow-bar.js';

export default class ExamKeyView extends View {
  render() {
    this.examId = this.ctx.query?.id;
    this._editor = null;
    this._migrationNoticeShown = false;
    this._build();
    if (this.examId) {
      void this._loadKeys();
    } else {
      this.app.toast?.(t('error.examIdRequired'));
      this.app.routeTo('/exams');
    }
    return this.root;
  }

  _build() {
    this.root = this.createElement('article', { class: 'view' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, [t('exam.key.title')]),
        this.backLink(`/exams/detail?id=${this.examId}`),
      ]),
      this.createElement('div', { class: 'view__body' }, [
        createWorkflowBar({ examId: this.examId, current: 'exam', onNavigate: (href) => this.app.routeTo(href) }),
        this._uploadSection(),
        this.createElement('div', { class: 'key-editor' }, [this.loadingState(t('list.loading'))]),
      ]),
    ]);
  }

  _uploadSection() {
    const formatSelect = this.createElement('select', { class: 'field__control' }, [
      this.createElement('option', { value: 'csv' }, [t('exam.key.templateCsv')]),
      this.createElement('option', { value: 'xlsx' }, [t('exam.key.templateXlsx')]),
    ]);
    const downloadBtn = this.createElement('button', {
      type: 'button', class: 'btn', onClick: () => this._downloadTemplate(formatSelect.value),
    }, [t('exam.key.downloadTemplate')]);

    const promptBtn = this.createElement('button', {
      type: 'button', class: 'btn', onClick: () => this._copyAiPrompt(),
    }, [t('exam.key.copyPrompt')]);

    const fileInput = this.createElement('input', {
      class: 'hidden', type: 'file', accept: '.csv,.xlsx', id: 'key-file-input',
      'aria-label': t('exam.key.upload'),
    });
    fileInput.addEventListener('change', () => this._handleFile(fileInput));
    const chooseBtn = this.createElement('button', {
      type: 'button', class: 'btn btn--primary', onClick: () => fileInput.click(),
    }, [t('exam.key.chooseFile')]);

    // Keep the AI prompt text in the DOM (hidden) so _copyAiPrompt can read it.
    this._promptText = buildAiPrompt();

    return this.createElement('div', { class: 'card' }, [
      this.createElement('p', { class: 'help-text' }, [t('exam.key.csvHelp')]),
      this.createElement('div', { class: 'form-actions' }, [
        this.createElement('div', { class: 'field' }, [
          this.createElement('label', { class: 'field__label' }, [t('exam.key.downloadTemplate')]),
          formatSelect,
        ]),
        downloadBtn,
        promptBtn,
        chooseBtn,
        fileInput,
      ]),
      this.createElement('p', { class: 'help-text' }, [t('exam.key.supportedTypes')]),
    ]);
  }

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
    } catch (err) {
      this.app.toast?.(`${t('error.saveKey')} ${err.message}`);
    }
  }

  async _copyAiPrompt() {
    const prompt = this._promptText || buildAiPrompt();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(prompt);
        this.app.toast?.(t('exam.key.promptCopied'));
      } else {
        this._legacyCopy(prompt);
        this.app.toast?.(t('exam.key.promptCopied'));
      }
    } catch {
      try {
        this._legacyCopy(prompt);
        this.app.toast?.(t('exam.key.promptCopied'));
      } catch {
        this.app.toast?.(t('exam.key.promptCopyFailed'));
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

  async _handleFile(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    try {
      const format = /\.xlsx?$/i.test(file.name) ? 'xlsx' : 'csv';
      let payload;
      if (format === 'csv') {
        payload = { name: file.name, format, text: await file.text() };
      } else {
        payload = { name: file.name, format, bytes: new Uint8Array(await file.arrayBuffer()) };
      }
      const preview = await extractAnswerKey(payload);
      const errors = preview.issues.filter((i) => i.severity === 'error');
      if (errors.length > 0) {
        this.app.toast?.(`${t('error.csv')} ${errors[0].message}`);
      }
      if (!preview.sets || preview.sets.length === 0) {
        this.app.toast?.(t('exam.key.keyNotFound'));
        return;
      }
      this._renderEditor(preview.sets);
    } catch (err) {
      this.app.toast?.(`${t('error.csv')} ${err.message}`);
    } finally {
      input.value = '';
    }
  }

  async _loadKeys() {
    const editorEl = this.root.querySelector('.key-editor');
    if (!editorEl) return;
    try {
      let keySets = await this.app.listAnswerKeys(this.examId);
      // Strip legacy marks/section/subject fields (no longer part of the
      // canonical answer key). Show a one-time notice if any were present.
      const hadLegacy = this._stripLegacyFields(keySets);
      if (hadLegacy && !this._migrationNoticeShown) {
        this._migrationNoticeShown = true;
        this.app.toast?.(t('exam.key.migrationNotice'));
      }
      if (!keySets || keySets.length === 0) {
        editorEl.textContent = t('exam.detail.noKeys');
        return;
      }
      this._renderEditor(keySets);
    } catch (err) {
      editorEl.textContent = `Error: ${err.message}`;
    }
  }

  // Remove marks / section / subject from question rows (legacy schema). Returns
  // true when anything was stripped.
  _stripLegacyFields(keySets) {
    let changed = false;
    for (const set of keySets || []) {
      for (const q of set.questions || []) {
        for (const f of ['marks', 'section', 'subject']) {
          if (q[f] !== undefined) { delete q[f]; changed = true; }
        }
      }
    }
    return changed;
  }

  _renderEditor(sets) {
    const editorEl = this.root.querySelector('.key-editor');
    if (!editorEl) return;
    editorEl.innerHTML = '';

    this._allSets = sets;
    this._editor = createAnswerKeyEditor({ sets, t });

    const actions = this.createElement('div', { class: 'form-actions' }, [
      this.createElement('button', {
        type: 'button', class: 'btn btn--primary', onClick: () => this._saveAllSets(),
      }, [t('exam.key.saveKey')]),
      this.createElement('button', {
        type: 'button', class: 'btn', onClick: () => this.app.routeTo(`/exams/detail?id=${this.examId}`),
      }, [t('action.cancel')]),
    ]);

    editorEl.append(this._editor.el, this._metadataPanel(sets), actions);
  }

  // Read-only metadata panel: shows non-empty meta for questions that have it.
  _metadataPanel(sets) {
    const container = this.createElement('div', { class: 'card key-metadata' });
    const withMeta = [];
    for (const set of sets || []) {
      for (const q of set.questions || []) {
        if (q.meta && typeof q.meta === 'object' && Object.keys(q.meta).length > 0) {
          withMeta.push({ set: set.set, id: q.id, meta: q.meta });
        }
      }
    }
    container.appendChild(this.createElement('h2', {}, [t('exam.key.metadata')]));
    if (withMeta.length === 0) {
      container.appendChild(this.createElement('p', { class: 'help-text' }, [t('exam.key.metadataEmpty')]));
      return container;
    }
    const labels = {
      topic: 'exam.key.colTopic',
      subtopic: 'exam.key.colSubtopic',
      chapter: 'exam.key.colChapter',
      difficulty: 'exam.key.colDifficulty',
      bloomClass: 'exam.key.colBloom',
      knowledgeDimension: 'exam.key.colKnowledge',
      tag7: 'exam.key.colTag',
      tag8: 'exam.key.colTag',
      tag9: 'exam.key.colTag',
      tag10: 'exam.key.colTag',
    };
    for (const entry of withMeta) {
      const dl = this.createElement('dl', { class: 'key-metadata__entry' });
      dl.appendChild(this.createElement('dt', {}, [`Set ${entry.set} · Q${entry.id}`]));
      for (const [key, value] of Object.entries(entry.meta)) {
        const dd = this.createElement('dd', {}, [
          `${labels[key] ? t(labels[key]) + ': ' : key + ': '}${String(value)}`,
        ]);
        dl.appendChild(dd);
      }
      container.appendChild(dl);
    }
    return container;
  }

  async _saveAllSets() {
    if (!this.examId || !this._editor) return;
    const check = this._editor.validate();
    if (!check.ok) {
      this.app.toast?.(check.errors[0]);
      return;
    }
    const sets = this._editor.getSets();
    const hasQuestions = sets.some((s) => s.questions && s.questions.length > 0);
    if (!hasQuestions) {
      this.app.toast?.(t('exam.validation.atLeastOneQuestion'));
      return;
    }
    try {
      await this.app.updateAnswerKeysForExam(this.examId, sets);
    } catch (err) {
      this.app.toast?.(`${t('error.saveKey')} ${err.message}`);
      return;
    }
    this.app.toast(t('exam.key.uploaded'));
    this.app.routeTo(`/exams/detail?id=${this.examId}`);
  }
}
