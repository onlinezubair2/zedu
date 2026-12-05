// src/views/exams/exam-key-view.js
// Answer Key view (P1.1): CSV upload, inline editing, per-set management.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { parseAnswerKeyCsv } from '../../services/answer-key-csv.js';

export default class ExamKeyView extends View {
  render() {
    this._build();
    this.examId = this.ctx.query?.id;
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
        this._uploadSection(),
        this._aiPromptSection(),
        this.createElement('div', { class: 'key-editor' }, [this.loadingState(t('list.loading'))]),
      ]),
    ]);
  }

  _uploadSection() {
    const help = this.createElement('p', { class: 'help-text' }, [t('exam.key.csvHelp')]);

    const fileInput = this.createElement('input', {
      class: 'field__control',
      type: 'file',
      accept: '.csv',
      id: 'key-file-input',
      'aria-label': t('exam.key.upload'),
    });
    fileInput.addEventListener('change', () => this._handleFile(fileInput));

    const downloadBtn = this.createElement('button', {
      type: 'button',
      class: 'btn btn--ghost',
      onClick: () => this._downloadTemplate(),
    }, [t('exam.key.downloadTemplate')]);

    const dropZone = this.createElement('div', { class: 'drop-zone' }, [
      this.createElement('p', {}, [t('exam.key.uploadTitle')]),
      help,
      downloadBtn,
      fileInput,
    ]);

    return this.createElement('div', { class: 'card' }, [dropZone]);
  }

  _downloadTemplate() {
    const header = 'questionId,type,answer,section,subject,marks';
    const sample1 = '1,MCQ_4,A,Section 1,Physics,1';
    const sample2 = '2,MCQ_4,B,Section 1,Physics,1';
    const sample3 = '3,TRUE_FALSE,True,Section 1,Physics,1';
    const sample4 = '4,NUMERICAL,42,Section 2,Chemistry,2';
    const sample5 = '5,SUBJECTIVE,,Section 2,Chemistry,5';
    const csv = [header, sample1, sample2, sample3, sample4, sample5].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'answer-key-template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  _aiPromptSection() {
    const prompt = [
      'I need an answer key CSV for my exam. Please generate it in this exact format with these columns:',
      'questionId,type,answer,section,subject,marks',
      '',
      'Type options: MCQ_4, MCQ_5, MCQ_6, MCQ_7, MCQ_8, MCQ_9, MCQ_10, TRUE_FALSE, NUMERICAL, DECIMAL, SUBJECTIVE',
      '',
      'Exam details:',
      '- Total questions: [enter number]',
      '- Question types needed: [e.g., 30 MCQ_4, 5 TRUE_FALSE, 5 NUMERICAL]',
      '- Sections: [describe sections]',
      '- Subjects: [list subjects]',
      '- Marks per question: [specify]',
      '',
      'Please output ONLY valid CSV rows (no markdown, no code blocks, no extra text).',
    ].join('\n');

    const codeEl = this.createElement('code', { class: 'ai-prompt' }, [prompt]);
    const copyBtn = this.createElement('button', {
      type: 'button',
      class: 'btn btn--ghost',
      onClick: () => this._copyAiPrompt(),
    }, [t('exam.key.copyPrompt')]);

    const container = this.createElement('div', { class: 'card ai-section' }, [
      this.createElement('div', { class: 'card__header' }, [
        this.createElement('h2', {}, [t('exam.key.aiPrompt.title')]),
        copyBtn,
      ]),
      this.createElement('p', { class: 'help-text' }, [t('exam.key.aiPrompt.desc')]),
      this.createElement('div', { class: 'ai-prompt-wrapper' }, [codeEl]),
    ]);

    return container;
  }

  _copyAiPrompt() {
    const codeEl = this.root.querySelector('.ai-prompt');
    if (!codeEl) return;
    navigator.clipboard.writeText(codeEl.textContent).then(() => {
      this.app.toast(t('exam.key.promptCopied'));
    }).catch(() => {
      this.app.toast(t('exam.key.promptCopyFailed'));
    });
  }

  _handleFile(input) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const sets = parseAnswerKeyCsv(reader.result);
        this._renderEditor(sets);
      } catch (err) {
        this.app.toast?.(`${t('error.csv')} ${err.message}`);
      }
    };
    reader.readAsText(file);
    input.value = '';
  }

  async _loadKeys() {
    const editorEl = this.root.querySelector('.key-editor');
    if (!editorEl) return;

    try {
      const keySets = await this.app.listAnswerKeys(this.examId);
      if (!keySets || keySets.length === 0) {
        editorEl.textContent = t('exam.detail.noKeys');
        return;
      }
      this._renderEditor(keySets);
    } catch (err) {
      editorEl.textContent = `Error: ${err.message}`;
    }
  }

  _renderEditor(sets) {
    const editorEl = this.root.querySelector('.key-editor');
    if (!editorEl) return;
    editorEl.innerHTML = '';

    this._currentSet = sets[0]?.set || '01';
    this._allSets = sets;

    const setSelect = this.createElement('select', {
      class: 'field__control',
      onChange: () => this._switchSet(setSelect.value),
    });
    for (const set of sets) {
      const opt = this.createElement('option', { value: set.set }, [set.set]);
      setSelect.appendChild(opt);
    }

    const currentSetObj = sets.find((s) => s.set === this._currentSet) || sets[0] || {};
    const negToggle = this.createElement('input', {
      type: 'checkbox', class: 'key-neg-flag', id: 'key-neg-flag',
    });
    if (currentSetObj.negative) negToggle.checked = true;
    const negAmount = this.createElement('input', {
      type: 'number', step: '0.01', min: '0', class: 'field__control key-neg-value',
      value: currentSetObj.negativeValue === undefined || currentSetObj.negativeValue === null
        ? '0.25' : String(currentSetObj.negativeValue),
      'aria-label': t('exam.key.negativeValue'),
    });

    const setControls = this.createElement('div', { class: 'set-controls' }, [
      this.createElement('div', { class: 'field' }, [
        this.createElement('label', { class: 'field__label' }, [t('exam.key.setLabel')]),
        setSelect,
      ]),
      this.createElement('div', { class: 'field' }, [
        this.createElement('label', { class: 'field__label' }, [t('exam.key.negativeLabel')]),
        negToggle,
      ]),
      this.createElement('div', { class: 'field' }, [
        this.createElement('label', { class: 'field__label' }, [t('exam.key.negativeValue')]),
        negAmount,
      ]),
    ]);
    this._negToggle = negToggle;
    this._negAmount = negAmount;

    const tableContainer = this._buildQuestionTable(sets);

    const actions = this.createElement('div', { class: 'form-actions' }, [
      this.createElement('button', {
        type: 'button',
        class: 'btn btn--primary',
        onClick: () => this._saveAllSets(),
      }, [t('exam.key.saveKey')]),
      this.createElement('button', {
        type: 'button',
        class: 'btn',
        onClick: () => this.app.routeTo(`/exams/detail?id=${this.examId}`),
      }, [t('action.cancel')]),
    ]);

    editorEl.append(setControls, tableContainer, actions);
  }

  _buildQuestionTable(sets) {
    const wrapper = this.createElement('div', { class: 'key-table-wrapper' });

    const headerRow = this.createElement('div', { class: 'key-table-header grid grid--6' }, [
      this.createElement('div', {}, [t('exam.key.question')]),
      this.createElement('div', {}, [t('exam.key.type')]),
      this.createElement('div', {}, [t('exam.key.correctAnswer')]),
      this.createElement('div', {}, [t('exam.key.marks')]),
      this.createElement('div', {}, [t('exam.key.section')]),
      this.createElement('div', {}, [t('exam.key.subject')]),
    ]);

    this._questionsRows = [];
    this._currentSetQuestions = [];

    const firstSet = sets.find((s) => s.set === this._currentSet) || sets[0];
    this._currentSetQuestions = firstSet?.questions || [];

    const rowsContainer = this.createElement('div', { class: 'key-table-rows' });
    for (let i = 0; i < this._currentSetQuestions.length; i++) {
      const q = this._currentSetQuestions[i];
      const row = this._buildQuestionRow(q, i);
      this._questionsRows.push(row);
      rowsContainer.appendChild(row);
    }

    const addRowBtn = this.createElement('button', {
      type: 'button',
      class: 'btn btn--ghost',
      onClick: () => this._addQuestionRow(),
    }, [t('exam.key.addRow')]);

    wrapper.append(headerRow, rowsContainer, addRowBtn);
    return wrapper;
  }

  _buildQuestionRow(q, _index) {
    const row = this.createElement('div', { class: 'key-table-row grid grid--6' });

    const idInput = this.createElement('input', {
      class: 'field__control key-q-id',
      type: 'number',
      value: String(q.id ?? ''),
      'aria-label': t('exam.key.questionId'),
    });

    const typeSelect = this.createElement('select', {
      class: 'field__control key-q-type',
    });
    const types = ['MCQ_4', 'MCQ_5', 'MCQ_6', 'MCQ_7', 'MCQ_8', 'MCQ_9', 'MCQ_10', 'TRUE_FALSE', 'NUMERICAL', 'DECIMAL', 'SUBJECTIVE'];
    for (const type of types) {
      const opt = this.createElement('option', { value: type }, [type]);
      if (q.type === type) opt.selected = true;
      typeSelect.appendChild(opt);
    }

    const answerInput = this.createElement('input', {
      class: 'field__control key-q-answer',
      type: 'text',
      placeholder: t('exam.key.answer.placeholder'),
      value: q.answer ?? '',
      'aria-label': t('exam.key.correctAnswer'),
    });

    const marksInput = this.createElement('input', {
      class: 'field__control key-q-marks',
      type: 'number',
      placeholder: t('exam.key.marks.placeholder'),
      value: String(q.marks ?? ''),
      'aria-label': t('exam.key.marks'),
    });

    const sectionInput = this.createElement('input', {
      class: 'field__control key-q-section',
      type: 'text',
      placeholder: t('exam.key.section.placeholder'),
      value: q.section ?? '',
      'aria-label': t('exam.key.section'),
    });

    const subjectInput = this.createElement('input', {
      class: 'field__control key-q-subject',
      type: 'text',
      placeholder: t('exam.key.subject.placeholder'),
      value: q.subject ?? '',
      'aria-label': t('exam.key.subject'),
    });

    const delBtn = this.createElement('button', {
      type: 'button',
      class: 'btn btn--danger btn--small',
      onClick: () => row.remove(),
    }, [t('exam.key.removeRow')]);

    row.append(idInput, typeSelect, answerInput, marksInput, sectionInput, subjectInput, delBtn);
    return row;
  }

  _addQuestionRow() {
    if (!this._questionsRows || !this._currentSetQuestions) return;
    const maxId = this._currentSetQuestions.reduce((max, q) => Math.max(max, q.id || 0), 0);
    const newQ = { id: maxId + 1, type: 'MCQ_4', answer: '', marks: 0, section: '', subject: '' };
    this._currentSetQuestions.push(newQ);
    const rowsContainer = this.root.querySelector('.key-table-rows');
    const row = this._buildQuestionRow(newQ, this._currentSetQuestions.length - 1);
    rowsContainer?.appendChild(row);
    this._questionsRows.push(row);
  }

  _switchSet(setLabel) {
    const set = this._allSets.find((s) => s.set === setLabel);
    if (!set) return;
    this._currentSet = setLabel;
    this._currentSetQuestions = set.questions || [];

    const rowsContainer = this.root.querySelector('.key-table-rows');
    if (!rowsContainer) return;
    rowsContainer.innerHTML = '';
    this._questionsRows = [];

    for (let i = 0; i < this._currentSetQuestions.length; i++) {
      const q = this._currentSetQuestions[i];
      const row = this._buildQuestionRow(q, i);
      rowsContainer.appendChild(row);
      this._questionsRows.push(row);
    }
  }

  _readQuestionRows() {
    const rows = this.root.querySelectorAll('.key-table-row');
    const questions = [];
    for (const row of rows) {
      const id = Number(row.querySelector('.key-q-id')?.value ?? 0);
      const type = row.querySelector('.key-q-type')?.value ?? 'MCQ_4';
      const answer = row.querySelector('.key-q-answer')?.value ?? '';
      const marks = Number(row.querySelector('.key-q-marks')?.value ?? 0);
      const section = row.querySelector('.key-q-section')?.value ?? '';
      const subject = row.querySelector('.key-q-subject')?.value ?? '';
      questions.push({ id, type, answer, marks, section, subject });
    }
    return questions;
  }

  async _saveAllSets() {
    if (!this.examId) return;

    const currentQuestions = this._readQuestionRows();
    const currentSet = this._allSets.find((s) => s.set === this._currentSet);
    if (currentSet) {
      currentSet.questions = currentQuestions;
      // Persist the per-set negative-marking settings (default 0.25/wrong).
      currentSet.negative = Boolean(this._negToggle && this._negToggle.checked);
      const amount = Number(this._negAmount && this._negAmount.value);
      currentSet.negativeValue = Number.isFinite(amount) && amount >= 0 ? amount : null;
    }

    const hasQuestions = this._allSets.some((s) => s.questions && s.questions.length > 0);
    if (!hasQuestions) {
      this.app.toast?.(t('exam.validation.atLeastOneQuestion'));
      return;
    }

    try {
      await this.app.updateAnswerKeysForExam(this.examId, this._allSets);
    } catch (err) {
      this.app.toast?.(`${t('error.saveKey')} ${err.message}`);
      return;
    }

    this.app.toast(t('exam.key.uploaded'));
    this.app.routeTo(`/exams/detail?id=${this.examId}`);
  }
}
