// src/views/register/import-view.js
// Class-scoped bulk student import (Task 10, extended for XLSX templates).
// Supports CSV and XLSX. Shows a Download Template control (CSV / XLSX), lets
// the teacher pick a file, previews parsed rows with per-row status
// (ready/skipped/duplicate/failed), and persists valid rows in one transaction
// through the App controller. The preview is generated client-side by
// classifyStudentsCsv / classifyStudentsXlsx, so the view never writes to
// IndexedDB directly (D-034: existing rolls are never overwritten).

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { registerPage, section, emptyState, button } from './register-ui.js';
import {
  classifyStudentsCsv, classifyStudentsXlsx, detectStudentFormat,
} from '../../services/import-students.js';
import {
  buildStudentTemplateCsv, buildStudentTemplateXlsx,
} from '../../services/student-template.js';
import { downloadBlob } from '../../services/download.js';

// Optional columns shown in the preview only when at least one row has a value.
const OPTIONAL_COLUMNS = [
  { field: 'section', key: 'register.import.colSection' },
  { field: 'gender', key: 'register.import.colGender' },
  { field: 'fatherName', key: 'register.import.colFather' },
  { field: 'fatherWhatsapp', key: 'register.import.colWhatsapp' },
  { field: 'guardianEmail', key: 'register.import.colEmail' },
];

export default class ImportView extends View {
  constructor(app, ctx) {
    super(app, ctx);
    this._classId = ctx.query.classId;
    this._fileInput = null;
    this._result = null;
    this._importing = false;
    this._knownClassIds = null;
  }

  render() {
    const { article, actions, body } = registerPage({ title: t('register.import.title') });
    this._actions = actions;
    this._body = body;

    const back = button(t('action.back'), 'btn', () => {
      const classId = this.ctx.query.classId;
      if (classId) {
        this.app.routeTo(`/register/class?classId=${encodeURIComponent(classId)}`);
      } else {
        this.app.routeTo('/register?tab=classes');
      }
    });
    back.dataset.role = 'back';
    this._actions.appendChild(back);

    if (!this._classId) {
      body.append(emptyState(t('register.import.required')));
      return article;
    }

    void this._load();
    return article;
  }

  async _load() {
    this._preview = this.createElement('div', { class: 'register__import-preview' });
    this._body.appendChild(this._preview);

    // Format dropdown + Download Template (mirrors question-import-view).
    const formatSelect = this.createElement('select', { class: 'field__control' }, [
      this.createElement('option', { value: 'csv' }, [t('register.import.templateCsv')]),
      this.createElement('option', { value: 'xlsx' }, [t('register.import.templateXlsx')]),
    ]);
    const downloadBtn = button(t('register.import.downloadTemplate'), 'btn', () => {
      void this._downloadTemplate(formatSelect.value);
    });
    downloadBtn.dataset.role = 'download-template';

    const input = this.createElement('input', {
      type: 'file',
      accept: '.csv,.xlsx',
      class: 'field__control register__import-file',
    });
    input.style.display = 'none';
    input.dataset.role = 'csv-file';
    this._fileInput = input;
    input.addEventListener('change', () => this._handleFile(input));

    const choose = button(t('register.import.chooseFileAny'), 'btn btn--primary', () => {
      input.click();
    });
    choose.dataset.role = 'choose-file';

    this._preview.appendChild(
      section('register.import.upload', [
        this.createElement('p', { class: 'register__import-help' }, [
          t('register.import.supportedTypes'),
          ' ',
          t('register.import.instructions'),
        ]),
        this.createElement('div', { class: 'register__import-toolbar' }, [
          this.createElement('div', { class: 'field' }, [
            this.createElement('label', { class: 'field__label' }, [t('register.import.downloadTemplate')]),
            formatSelect,
          ]),
          downloadBtn,
        ]),
        input,
        choose,
      ]),
    );
  }

  async _downloadTemplate(format) {
    try {
      if (format === 'xlsx') {
        const buf = await buildStudentTemplateXlsx();
        downloadBlob(new Blob([buf], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        }), 'student-template.xlsx');
      } else {
        downloadBlob(buildStudentTemplateCsv(), 'student-template.csv', 'text/csv;charset=utf-8;');
      }
    } catch (err) {
      this.app.toast?.(`${t('register.import.error')} ${err.message}`);
    }
  }

  // Cache the set of known class ids so a row's Class (name or id) can be
  // validated against the register. Matches both the class id and its name.
  async _knownClassIds() {
    const records = this.app.records;
    if (!records) return { ids: null, byName: new Map() };
    if (this._knownClassIds) return this._knownClassIds;
    let classes = [];
    try {
      classes = await records.getClasses();
    } catch {
      classes = [];
    }
    const ids = new Set();
    const byName = new Map();
    for (const c of classes || []) {
      ids.add(String(c.id));
      if (c.name) byName.set(String(c.name).trim().toLowerCase(), String(c.id));
    }
    this._knownClassIds = { ids, byName };
    return this._knownClassIds;
  }

  async _handleFile(input) {
    const file = input.files?.[0];
    if (!file) return;
    const format = detectStudentFormat(file.name);
    try {
      if (format === 'xlsx') {
        const bytes = new Uint8Array(await file.arrayBuffer());
        await this._renderPreviewFromXlsx(bytes, file.name);
      } else {
        const text = await file.text();
        await this._renderPreview(text, file.name);
      }
    } catch (err) {
      this.app.toast?.(`${t('error.csv')} ${err.message}`);
    } finally {
      input.value = '';
    }
  }

  // Resolve a row's Class value to a known class id (id or case-insensitive
  // name). Returns { ids: Set, byName: Map } for the classifier.
  async _classContext() {
    return this._knownClassIds();
  }

  async _renderPreview(csvText, fileName) {
    const records = this.app.records;
    if (!records) return;

    let existing;
    try {
      existing = (await records.getStudentsByClass(this._classId)).map((s) => s.id);
    } catch (err) {
      this.app.toast?.(`Error: ${err.message}`);
      return;
    }

    let result;
    try {
      const { ids, byName } = await this._classContext();
      result = classifyStudentsCsv(csvText, existing, { classId: this._classId, knownClassIds: ids, classNameToId: byName });
    } catch (err) {
      this.app.toast?.(`${t('error.csv')} ${err.message}`);
      return;
    }

    this._result = result;
    this._renderBody(result, fileName);
  }

  async _renderPreviewFromXlsx(bytes, fileName) {
    const records = this.app.records;
    if (!records) return;

    let existing;
    try {
      existing = (await records.getStudentsByClass(this._classId)).map((s) => s.id);
    } catch (err) {
      this.app.toast?.(`Error: ${err.message}`);
      return;
    }

    let result;
    try {
      const { ids, byName } = await this._classContext();
      result = await classifyStudentsXlsx(bytes, existing, { classId: this._classId, knownClassIds: ids, classNameToId: byName });
    } catch (err) {
      this.app.toast?.(`${t('error.csv')} ${err.message}`);
      return;
    }

    this._result = result;
    this._renderBody(result, fileName);
  }

  _renderBody(result, fileName) {
    // Re-add the upload controls so the teacher can swap the file before import.
    const input = this._fileInput;
    const nameRow = this.createElement('p', { class: 'register__import-file-name' }, [
      t('register.import.filename', { name: fileName, count: result.summary.total }),
    ]);
    const choose = button(t('register.import.chooseFileAny'), 'btn', () => input.click());
    this._preview.innerHTML = '';
    this._preview.appendChild(
      section('register.import.upload', [nameRow, input, choose]),
    );

    if (result.summary.imported === 0) {
      this._preview.appendChild(
        this.createElement('p', { class: 'register__empty-note' }, [
          t('register.import.nothingToImport'),
        ]),
      );
      return;
    }

    this._preview.appendChild(this._renderTable(result));

    const importBtn = button(t('register.import.import', { count: result.summary.imported }), 'btn btn--primary', () => {
      this._import(result);
    });
    importBtn.dataset.role = 'import-students';
    importBtn.disabled = this._importing;
    this._preview.appendChild(importBtn);
  }

  _renderTable(result) {
    const allRows = [
      ...result.rows.map((r) => ({ kind: 'ready', item: r, student: r.student || {} })),
      ...result.failed.map((r) => ({ kind: 'failed', item: r })),
      ...result.skipped.map((r) => ({ kind: 'skipped', item: r })),
      ...result.duplicate.map((r) => ({ kind: 'duplicate', item: r })),
    ];

    // Show a First/Last Name pair when any valid row carries them; otherwise a
    // single Name column. Optional metadata columns appear only when present.
    const hasFirstLast = result.rows.some((r) => r.student && (r.student.firstName || r.student.lastName));
    const optionalShown = OPTIONAL_COLUMNS.filter((col) =>
      result.rows.some((r) => r.student && r.student[col.field] !== undefined && r.student[col.field] !== null && r.student[col.field] !== ''));

    const headerCells = [this.createElement('th', {}, [t('register.import.colRoll')])];
    if (hasFirstLast) {
      headerCells.push(this.createElement('th', {}, [t('register.import.colFirstName')]));
      headerCells.push(this.createElement('th', {}, [t('register.import.colLastName')]));
    } else {
      headerCells.push(this.createElement('th', {}, [t('register.import.colName')]));
    }
    for (const col of optionalShown) headerCells.push(this.createElement('th', {}, [t(col.key)]));
    headerCells.push(this.createElement('th', {}, [t('register.import.colStatus')]));

    const rows = allRows.map(({ kind, item, student }) => {
      const cells = [this.createElement('td', {}, [String(item.roll ?? '')])];
      if (hasFirstLast) {
        const s = student || {};
        cells.push(this.createElement('td', {}, [String(s.firstName ?? '')]));
        cells.push(this.createElement('td', {}, [String(s.lastName ?? '')]));
      } else {
        cells.push(this.createElement('td', {}, [String(item.name ?? '')]));
      }
      for (const col of optionalShown) {
        const s = student || {};
        cells.push(this.createElement('td', {}, [String(s[col.field] ?? '')]));
      }
      const statusLabel = kind === 'failed' && item.error === 'unknownClass'
        ? t('register.import.unknownClass')
        : t(`register.import.${kind === 'ready' ? 'ready' : kind}`);
      cells.push(this.createElement('td', { class: `register__import-status register__import-status--${kind}` }, [
        statusLabel,
      ]));
      return this.createElement('tr', {}, cells);
    });

    const thead = this.createElement('thead', [this.createElement('tr', {}, headerCells)]);
    const tbody = this.createElement('tbody', rows);
    const table = this.createElement('table', { class: 'register__import-table' }, [thead, tbody]);

    const summary = this.createElement('p', { class: 'register__import-summary' }, [
      t('register.import.summary', {
        valid: result.summary.imported,
        skipped: result.summary.skipped,
        duplicate: result.summary.duplicate,
        failed: result.summary.failed,
      }),
    ]);
    return this.createElement('div', { class: 'register__import-preview-body' }, [table, summary]);
  }

  async _import(result) {
    if (this._importing) return;
    this._importing = true;
    const records = this.app.records;
    try {
      // Batch-insert the valid rows in one transaction (App.importStudents
      // -> records.putStudents). Roll is the record key, so re-importing the
      // same rows overwrites in place rather than duplicating. The student
      // object now carries the optional fields; putStudents persists them.
      await records.putStudents(this._classId, result.rows.map((r) => r.student));
      this.app.toast?.(t('register.import.done', { count: result.summary.imported }));
      this._reset();
      this.app.routeTo(`/register/class?classId=${encodeURIComponent(this._classId)}`);
    } catch (err) {
      this.app.toast?.(`${t('register.import.error')} ${err.message}`);
      this._importing = false;
    }
  }

  _reset() {
    this._result = null;
    this._importing = false;
    if (this._fileInput) this._fileInput.value = '';
  }
}
