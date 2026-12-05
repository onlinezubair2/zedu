// src/views/register/import-view.js
// Class-scoped bulk student import (Task 10): pick a CSV, preview the parsed
// rows with per-row status (ready/skipped/duplicate/failed), and persist the
// valid ones in a single transaction through the App controller. The preview
// is generated client-side by classifyStudentsCsv, so the view never writes
// to IndexedDB directly (D-034: existing rolls are never overwritten).

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { registerPage, section, emptyState, button } from './register-ui.js';
import { classifyStudentsCsv } from '../../services/import-students.js';

export default class ImportView extends View {
  constructor(app, ctx) {
    super(app, ctx);
    this._classId = ctx.query.classId;
    this._fileInput = null;
    this._result = null;
    this._importing = false;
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

    const input = this.createElement('input', {
      type: 'file',
      accept: '.csv,text/csv',
      class: 'field__control register__import-file',
    });
    input.style.display = 'none';
    input.dataset.role = 'csv-file';
    this._fileInput = input;
    input.addEventListener('change', () => this._handleFile(input));

    const choose = button(t('register.import.chooseFile'), 'btn btn--primary', () => {
      input.click();
    });
    choose.dataset.role = 'choose-file';

    this._preview.appendChild(
      section(t('register.import.upload'), [
        this.createElement('p', { class: 'register__import-help' }, [
          t('register.import.instructions'),
        ]),
        input,
        choose,
      ]),
    );
  }

  _handleFile(input) {
    const file = input.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        this._renderPreview(String(reader.result), file.name);
      } catch (err) {
        this.app.toast?.(`${t('error.csv')} ${err.message}`);
      }
    };
    reader.onerror = () => {
      this.app.toast?.(`${t('error.csv')} ${t('register.import.readFailed')}`);
    };
    reader.readAsText(file);
    input.value = '';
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
      result = classifyStudentsCsv(csvText, existing, { classId: this._classId });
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
    const choose = button(t('register.import.chooseFile'), 'btn', () => input.click());
    this._preview.innerHTML = '';
    this._preview.appendChild(
      section(t('register.import.upload'), [nameRow, input, choose]),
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
    const rows = [];
    const push = (kind, item, statusKey) => {
      rows.push(
        this.createElement('tr', [
          this.createElement('td', {}, [String(item.roll ?? '')]),
          this.createElement('td', {}, [String(item.name ?? '')]),
          this.createElement('td', { class: `register__import-status register__import-status--${kind}` }, [
            t(statusKey),
          ]),
        ]),
      );
    };

    for (const r of result.rows) push('ready', r, 'register.import.ready');
    for (const r of result.failed) push('failed', r, 'register.import.failed');
    for (const r of result.skipped) push('skipped', r, 'register.import.skipped');
    for (const r of result.duplicate) push('duplicate', r, 'register.import.duplicate');

    const thead = this.createElement('thead', [
      this.createElement('tr', [
        this.createElement('th', {}, [t('register.import.colRoll')]),
        this.createElement('th', {}, [t('register.import.colName')]),
        this.createElement('th', {}, [t('register.import.colStatus')]),
      ]),
    ]);
    const tbody = this.createElement('tbody', [rows]);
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
      // same rows overwrites in place rather than duplicating.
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
