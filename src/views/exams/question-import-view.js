// src/views/exams/question-import-view.js
// Question-source import view (Rev4 Q1.2, §7). Extends View; loads exam context
// from the query, lets the teacher download a template, choose a CSV/XLSX/DOCX
// file, preview the canonical questions + issues, and explicitly confirm before
// pending questions are persisted through the App controller.
//
// Conventions: textContent only; mutations via app.*; route-level lazy import.
import { View } from '../../utils/router.js';
import { createWorkflowBar } from '../../ui/workflow-bar.js';
import { t } from '../../utils/i18n.js';
import { downloadBlob } from '../../services/download.js';
import {
  buildQuestionTemplateCsv, buildQuestionTemplateXlsx,
} from '../../services/question-template.js';
import {
  extractQuestions, approvedPreviewQuestions, detectQuestionFormat,
} from '../../services/question-import.js';

export default class QuestionImportView extends View {
  render() {
    this.examId = this.ctx.query?.id || null;
    this._pendingFile = null;
    this._preview = null;
    if (!this.examId) {
      this.app.toast?.(t('questions.import.noExam'));
      void this.app.routeTo('/exams');
      return this.createElement('div');
    }

    this.root = this.createElement('article', { class: 'view question-import__view' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, [t('questions.import.title')]),
        this.backLink(`/exams/detail?id=${this.examId}`),
      ]),
      this.createElement('div', { class: 'view__body' }, [
        createWorkflowBar({ examId: this.examId, current: 'exam', onNavigate: (href) => this.app.routeTo(href) }),
        this.createElement('p', { class: 'help-text' }, [t('questions.import.intro')]),
        this._toolbar(),
        this.createElement('div', { id: 'q-import-preview', class: 'question-import__preview' }),
      ]),
    ]);

    const input = this.root.querySelector('#q-import-file');
    this._on(input, 'change', () => this._onFileChosen(input));
    return this.root;
  }

  _toolbar() {
    const formatSelect = this.createElement('select', { class: 'field__control', id: 'q-template-format' }, [
      this.createElement('option', { value: 'csv' }, [t('questions.import.templateCsv')]),
      this.createElement('option', { value: 'xlsx' }, [t('questions.import.templateXlsx')]),
    ]);
    const downloadBtn = this.createElement('button', {
      type: 'button', class: 'btn', onClick: () => this._downloadTemplate(formatSelect.value),
    }, [t('questions.import.downloadTemplate')]);

    const fileInput = this.createElement('input', {
      type: 'file', accept: '.csv,.xlsx,.docx', id: 'q-import-file', class: 'hidden',
    });
    const chooseBtn = this.createElement('button', {
      type: 'button', class: 'btn', onClick: () => fileInput.click(),
    }, [t('questions.import.chooseFile')]);
    const filenameEl = this.createElement('span', { class: 'q-import__filename' }, [t('questions.import.noFileChosen')]);
    this._filenameEl = filenameEl;

    return this.createElement('div', { class: 'question-import__toolbar' }, [
      this.createElement('div', { class: 'field' }, [
        this.createElement('label', { class: 'field__label' }, [t('questions.import.downloadTemplate')]),
        formatSelect,
      ]),
      downloadBtn,
      this.createElement('span', { class: 'q-import__spacer' }),
      chooseBtn,
      filenameEl,
      fileInput,
    ]);
  }

  async _downloadTemplate(format) {
    try {
      if (format === 'xlsx') {
        const buf = await buildQuestionTemplateXlsx();
        downloadBlob(new Blob([buf], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }), 'question-template.xlsx');
      } else {
        downloadBlob(buildQuestionTemplateCsv(), 'question-template.csv', 'text/csv;charset=utf-8;');
      }
    } catch (err) {
      this.app.toast?.(`${t('questions.import.failed')} ${err.message}`);
    }
  }

  async _onFileChosen(input) {
    const file = input.files && input.files[0];
    const mount = this.root.querySelector('#q-import-preview');
    if (!file) {
      this._pendingFile = null;
      if (this._filenameEl) this._filenameEl.textContent = t('questions.import.noFileChosen');
      if (mount) mount.textContent = '';
      return;
    }
    this._pendingFile = file;
    if (this._filenameEl) this._filenameEl.textContent = file.name;
    if (mount) mount.textContent = t('list.loading');
    try {
      const format = detectQuestionFormat(file.name);
      let bytes;
      let text;
      if (format === 'csv') text = await file.text();
      else bytes = new Uint8Array(await file.arrayBuffer());
      const preview = await extractQuestions({ name: file.name, text, bytes }, { examId: this.examId });
      this._preview = preview;
      this._renderPreview(mount, file, preview);
    } catch (err) {
      if (mount) mount.textContent = '';
      this.app.toast?.(`${t('questions.import.failed')} ${err.message}`);
    }
  }

  _renderPreview(mount, file, preview) {
    mount.textContent = '';
    const errors = preview.issues.filter((i) => i.severity === 'error');
    const warnings = preview.issues.filter((i) => i.severity === 'warning');

    const stat = (label, value) => this.createElement('div', { class: 'q-import__stat' }, [
      this.createElement('span', {}, [label]),
      this.createElement('strong', {}, [String(value)]),
    ]);

    const summary = this.createElement('div', { class: 'q-import__summary' }, [
      stat(t('questions.import.file'), file.name),
      stat(t('questions.import.format'), preview.format || '?'),
      stat(t('questions.import.questions'), preview.counts.total),
      stat(t('questions.import.valid'), preview.counts.valid),
      stat(t('questions.import.errors'), preview.counts.errors),
      stat(t('questions.import.warnings'), preview.counts.warnings),
    ]);

    const sectionInfo = this.createElement('div', { class: 'q-import__sections' }, [
      this.createElement('span', {}, [`${t('questions.import.sectionB')}: ${preview.counts.bySection.B || 0}`]),
      this.createElement('span', {}, [`${t('questions.import.sectionC')}: ${preview.counts.bySection.C || 0}`]),
    ]);

    const issueList = this.createElement('div', { class: 'q-import__issues' });
    for (const issue of [...errors, ...warnings]) {
      issueList.appendChild(this.createElement('div', { class: `q-import__issue q-import__issue--${issue.severity}` }, [
        this.createElement('span', { class: 'q-import__sev' }, [issue.severity]),
        document.createTextNode(issue.message),
      ]));
    }

    const stripped = preview.strippedLabels && preview.strippedLabels.length
      ? this.createElement('p', { class: 'help-text' }, [
        `${t('questions.import.stripped')}: ${preview.strippedLabels.map((s) => `${s.field}="${s.removed}"`).join(', ')}`,
      ])
      : null;

    const canSave = preview.ok && errors.length === 0 && preview.counts.valid > 0;
    const saveBtn = this.createElement('button', {
      type: 'button', class: 'btn btn--primary', disabled: !canSave, id: 'q-import-confirm',
      onClick: () => this._confirm(file, preview),
    }, [t('questions.import.confirm')]);
    const cancelBtn = this.createElement('button', {
      type: 'button', class: 'btn', onClick: () => {
        mount.textContent = '';
        this._preview = null;
        const input = this.root.querySelector('#q-import-file');
        if (input) { input.value = ''; this._onFileChosen(input); }
      },
    }, [t('questions.import.cancel')]);

    const block = this.createElement('div', { class: 'card q-import__card' }, [
      this.createElement('h2', {}, [t('questions.import.preview')]),
      summary,
      sectionInfo,
      issueList,
      stripped,
      canSave ? null : this.createElement('p', { class: 'help-text' }, [t('questions.import.saveBlocked')]),
      this.createElement('div', { class: 'form-actions' }, [saveBtn, cancelBtn]),
    ]);
    mount.appendChild(block);
  }

  async _confirm(file, preview) {
    try {
      const questions = approvedPreviewQuestions(preview).map((q) => ({
        ...q,
        source: { ...(q.source || {}), sourceFileName: file.name },
      }));
      const saved = await this.app.importQuestions(this.examId, questions);
      this.app.toast?.(t('questions.import.saved', { count: saved.length }));
      void this.app.routeTo(`/exams/detail?id=${this.examId}`);
    } catch (err) {
      this.app.toast?.(`${t('questions.import.failed')} ${err.message}`);
    }
  }
}
