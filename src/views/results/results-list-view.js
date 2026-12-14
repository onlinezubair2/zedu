// src/views/results/results-list-view.js
// Results list view (P1.2): displays graded results for an exam.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { gateResults, buildClassResultsPDF, buildExcel, buildJSON, buildPerStudentPDFs, buildStudentCardPDF } from '../../services/reports.js';
import { buildReportModels } from '../../services/report-model.js';
import { buildAnalysisModel } from './analysis-view.js';
import { downloadBlob } from '../../services/download.js';
import { loadLogoPngDataUrl } from '../../services/branding-image.js';
import { buildSISCsv, evaluateSISExport, sisFileName } from '../../services/sis-export.js';
import { buildManifestCSV, findDuplicateCardFilenames, rosterEmailsFromStudents } from '../../services/delivery.js';
import {
  buildDeliveryPayload,
  buildRelayConfirmationText,
  evaluateRelayConfig,
  newBatchId,
  postDelivery,
  relayConfigFromSettings,
} from '../../services/delivery-relay.js';
import { studentCardFilename } from '../../services/result-card.js';
import { createWorkflowBar } from '../../ui/workflow-bar.js';

export default class ResultsListView extends View {
  render() {
    this._build();
    this.examId = this.ctx.query?.examId;
    if (this.examId) {
      void this._loadResults();
    } else {
      this.app.toast?.('Missing examId parameter');
      this.app.routeTo('/exams');
    }
    return this.root;
  }

  _build() {
    const examId = this.ctx.query?.examId;
    this.root = this.createElement('article', { class: 'view' }, [
this.createElement('header', {}, [
          this.createElement('h1', {}, [t('results.title')]),
           this.backLink(`/exams/detail?id=${this.ctx.query?.examId}`),
        ]),
        this.createElement('div', { class: 'view__body' }, [
        createWorkflowBar({ examId, current: 'results', onNavigate: (href) => this.app.routeTo(href) }),
        this.createElement('div', { class: 'form-actions' }, [
          this.createElement('button', {
            type: 'button', class: 'btn',
            onClick: () => this.app.routeTo(`/results/analysis?examId=${this.examId}`),
          }, [t('result.analysis')]),
          this.createElement('button', {
            type: 'button', class: 'btn btn--primary', id: 'export-class-pdf',
            onClick: () => void this._exportClassPdf(),
          }, [t('result.export.classPdf')]),
          this.createElement('button', {
            type: 'button', class: 'btn', id: 'export-results-excel',
            onClick: () => void this._exportExcel(),
          }, [t('result.export.excel')]),
          this.createElement('button', {
            type: 'button', class: 'btn', id: 'export-results-json',
            onClick: () => void this._exportJson(),
          }, [t('result.export.json')]),
          this.createElement('button', {
            type: 'button', class: 'btn', id: 'export-results-zip',
            onClick: () => void this._exportStudentZip(),
          }, [t('result.export.perStudent')]),
          this.createElement('button', {
            type: 'button', class: 'btn', id: 'export-delivery-manifest',
            onClick: () => void this._exportManifest(),
          }, [t('result.delivery.manifest')]),
          this.createElement('button', {
            type: 'button', class: 'btn', id: 'relay-delivery',
            onClick: () => void this._relayDelivery(),
          }, [t('result.relay.send')]),
          this.createElement('select', { class: 'field__control hidden', id: 'sis-class-filter', 'aria-label': t('result.sis.class') }, [
            this.createElement('option', { value: '' }, [t('result.sis.allClasses')]),
          ]),
          this.createElement('button', {
            type: 'button', class: 'btn', id: 'export-sis', disabled: true,
            onClick: () => void this._exportSis(),
          }, [t('result.sis.export')]),
        ]),
        this.createElement('p', { class: 'help-text', id: 'sis-status', 'aria-live': 'polite' }, [t('result.sis.loading')]),
        this.createElement('div', { class: 'results-list card' }, [this.loadingState(t('list.loading'))]),
      ]),
    ]);
  }

  async _loadResults() {
    const listEl = this.root.querySelector('.results-list');
    if (!listEl) return;

    try {
      const [results, keySets, exams, classes] = await Promise.all([
        this.app.getAllResults(this.examId),
        this.app.listAnswerKeys(this.examId),
        this.app.getAllExams(),
        this.app.getClasses ? this.app.getClasses() : Promise.resolve([]),
      ]);
      this._results = results || [];
      this._keySets = keySets || [];
      this._exam = (exams || []).find((exam) => exam.id === this.examId) || null;
      this._classes = classes || [];
      listEl.innerHTML = '';

      if (!results || results.length === 0) {
        listEl.textContent = t('result.empty');
        this._refreshSisState();
        return;
      }

      // Sort by rank
      const sorted = (results || []).sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));

      const table = this._buildTable(sorted);
      listEl.appendChild(table);
      this._bindSisClassFilter();
      this._refreshSisState();
    } catch (err) {
      listEl.textContent = `Error: ${err.message}`;
    }
  }

  _resultClassId(result) {
    return result?.identitySnapshot?.classId ?? result?.classId ?? this._exam?.classId ?? null;
  }

  _classLabel(classId) {
    const record = (this._classes || []).find((klass) => String(klass.id) === String(classId));
    return record?.name || String(classId);
  }

  _bindSisClassFilter() {
    const select = this.root.querySelector('#sis-class-filter');
    if (!select || this._sisBound) return;
    this._sisBound = true;
    select.addEventListener('change', () => this._refreshSisState());
  }

  _refreshSisState() {
    const button = this.root.querySelector('#export-sis');
    const status = this.root.querySelector('#sis-status');
    const select = this.root.querySelector('#sis-class-filter');
    if (!button || !status || !select) return;
    const results = this._results || [];
    const exam = this._exam;
    if (!exam) {
      button.disabled = true;
      status.textContent = t('result.sis.unavailable');
      return;
    }
    const classes = [...new Set(results.map((result) => this._resultClassId(result)).filter(Boolean))];
    if (classes.length > 1) {
      const current = select.value;
      select.textContent = '';
      select.appendChild(this.createElement('option', { value: '' }, [t('result.sis.allClasses')]));
      for (const classId of classes) {
        select.appendChild(this.createElement('option', { value: classId }, [this._classLabel(classId)]));
      }
      select.value = classes.includes(current) ? current : '';
      select.classList.remove('hidden');
    } else {
      select.classList.add('hidden');
      select.value = '';
    }
    const classId = select.value || null;
    const evaluation = evaluateSISExport({ results, exam, students: [], classId });
    if (evaluation.ok) {
      button.disabled = false;
      status.textContent = t('result.sis.ready', { count: evaluation.selected });
    } else {
      button.disabled = true;
      if (evaluation.code === 'pending-review') {
        status.textContent = t('result.sis.pending', { complete: evaluation.complete ?? 0, pending: evaluation.pending ?? 0 });
      } else if (evaluation.code === 'no-results') {
        status.textContent = t('result.sis.noResults');
      } else {
        status.textContent = t('result.sis.unavailable');
      }
    }
  }

  async _exportSis() {
    const button = this.root.querySelector('#export-sis');
    const status = this.root.querySelector('#sis-status');
    if (button) button.disabled = true;
    if (status) status.textContent = t('result.sis.exporting');
    try {
      const { exam, results } = await this._exportContext();
      const students = this.app.getStudents ? await this.app.getStudents() : [];
      const classId = this.root.querySelector('#sis-class-filter')?.value || null;
      const built = buildSISCsv({ results, exam, students, classId });
      downloadBlob(new Blob([built.csv], { type: 'text/csv;charset=utf-8;' }), sisFileName(exam.id, built.fileSuffix));
      this.app.toast?.(t('result.sis.done', { count: built.rowCount }));
    } catch (err) {
      this.app.toast?.(`${t('result.sis.error')} ${err.message}`);
    } finally {
      if (button) button.disabled = false;
      this._refreshSisState();
    }
  }

  async _exportContext() {
    const exams = await this.app.getAllExams();
    const exam = (exams || []).find((e) => e.id === this.examId);
    if (!exam) throw new Error(t('common.notFound'));
    const results = this._results || await this.app.getAllResults(this.examId);
    const keySets = this._keySets || await this.app.listAnswerKeys(this.examId);
    return { exam, results: results || [], keySets: keySets || [] };
  }

  async _exportExcel() {
    const button = this.root.querySelector('#export-results-excel');
    if (button) button.disabled = true;
    try {
      const { exam, results } = await this._exportContext();
      const buffer = await buildExcel(results, exam);
      downloadBlob(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `results-${this.examId}.xlsx`);
      this.app.toast?.(t('result.export.done'));
    } catch (err) {
      this.app.toast?.(`${t('result.export.failed')} ${err.message}`);
    } finally {
      if (button) button.disabled = false;
    }
  }

  async _exportJson() {
    const button = this.root.querySelector('#export-results-json');
    if (button) button.disabled = true;
    try {
      const { exam, results } = await this._exportContext();
      const text = buildJSON(results, exam);
      downloadBlob(new Blob([text], { type: 'application/json;charset=utf-8;' }), `results-${this.examId}.json`);
      this.app.toast?.(t('result.export.done'));
    } catch (err) {
      this.app.toast?.(`${t('result.export.failed')} ${err.message}`);
    } finally {
      if (button) button.disabled = false;
    }
  }

  async _exportStudentZip() {
    const button = this.root.querySelector('#export-results-zip');
    if (button) button.disabled = true;
    try {
      const { exam, results, keySets } = await this._exportContext();
      const duplicates = findDuplicateCardFilenames(gateResults(results).complete);
      if (duplicates.length > 0) {
        throw new Error(t('result.delivery.duplicateCards', { files: duplicates.join(', ') }));
      }
      const key = keySets[0]?.questions?.map((question) => question.answer) ?? [];
      const zip = await buildPerStudentPDFs(results, exam, { key });
      downloadBlob(new Blob([zip], { type: 'application/zip' }), `result-cards-${this.examId}.zip`);
      this.app.toast?.(t('result.export.done'));
    } catch (err) {
      this.app.toast?.(`${t('result.export.failed')} ${err.message}`);
    } finally {
      if (button) button.disabled = false;
    }
  }

  async _exportManifest() {
    const button = this.root.querySelector('#export-delivery-manifest');
    if (button) button.disabled = true;
    try {
      const { exam, results } = await this._exportContext();
      const { complete, pending } = gateResults(results);
      if (complete.length === 0) throw new Error(t('result.delivery.noComplete'));
      const duplicates = findDuplicateCardFilenames(complete);
      if (duplicates.length > 0) {
        throw new Error(t('result.delivery.duplicateCards', { files: duplicates.join(', ') }));
      }
      const students = this.app.getStudents ? await this.app.getStudents() : [];
      const rosterEmails = rosterEmailsFromStudents(students);
      const csv = buildManifestCSV(results, { exam, rosterEmails });
      downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `delivery-manifest-${this.examId}.csv`);
      if (pending.length > 0) {
        this.app.toast?.(t('result.delivery.manifestDonePending', { complete: complete.length, pending: pending.length }));
      } else {
        this.app.toast?.(t('result.delivery.manifestDone', { count: complete.length }));
      }
    } catch (err) {
      this.app.toast?.(`${t('result.delivery.manifestFailed')} ${err.message}`);
    } finally {
      if (button) button.disabled = false;
    }
  }

  _relayConfig() {
    const settings = this.app.settings ?? (this.app.getState ? this.app.getState() : {});
    return relayConfigFromSettings(settings);
  }

  _confirm(message) {
    if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
      return window.confirm(message);
    }
    return false;
  }

  async _relayDelivery() {
    if (this._relaySending) return;
    const button = this.root.querySelector('#relay-delivery');
    const config = this._relayConfig();
    const evaluation = evaluateRelayConfig(config);
    if (!evaluation.ok) {
      this.app.toast?.(t('result.relay.notReady', { code: evaluation.code }));
      return;
    }
    this._relaySending = true;
    if (button) button.disabled = true;
    try {
      const { exam, results, keySets } = await this._exportContext();
      const { complete } = gateResults(results);
      if (complete.length === 0) throw new Error(t('result.delivery.noComplete'));
      const duplicates = findDuplicateCardFilenames(complete);
      if (duplicates.length > 0) {
        throw new Error(t('result.delivery.duplicateCards', { files: duplicates.join(', ') }));
      }
      const students = this.app.getStudents ? await this.app.getStudents() : [];
      const rosterEmails = rosterEmailsFromStudents(students);
      const key = keySets[0]?.questions?.map((question) => question.answer) ?? [];
      const buildCard = this._buildCardBytes ?? buildStudentCardPDF;
      const items = [];
      for (const result of complete) {
        const cardBytes = await buildCard(result, exam, { key });
        items.push({
          roll: result.rollNumber ?? '',
          name: result.studentName ?? '',
          rosterEmail: rosterEmails[String(result.rollNumber)] ?? result.rosterEmail ?? '',
          exam: exam.name ?? '',
          date: result.createdAt ?? result.date ?? '',
          cardFilename: studentCardFilename(result),
          cardBytes,
        });
      }
      const payload = await buildDeliveryPayload({ batchId: newBatchId(), items });
      const message = buildRelayConfirmationText({ count: items.length, host: evaluation.host });
      if (!this._confirm(message)) {
        this.app.toast?.(t('result.relay.cancelled'));
        return;
      }
      const sent = await postDelivery({ endpoint: evaluation.endpoint, token: config.token, payload });
      if (!sent.ok) {
        this.app.toast?.(t('result.relay.failed', { code: sent.code }));
        return;
      }
      this.app.toast?.(t('result.relay.done', { count: items.length }));
    } catch (err) {
      this.app.toast?.(`${t('result.relay.failed', { code: 'error' })} ${err.message}`);
    } finally {
      this._relaySending = false;
      if (button) button.disabled = false;
    }
  }

  async _exportClassPdf() {
    const button = this.root.querySelector('#export-class-pdf');
    if (!this.examId) return;
    if (button) button.disabled = true;
    try {
      const exams = await this.app.getAllExams();
      const exam = (exams || []).find((e) => e.id === this.examId);
      if (!exam) throw new Error(t('common.notFound'));
      const results = this._results || await this.app.getAllResults(this.examId);
      const keySets = this._keySets || await this.app.listAnswerKeys(this.examId);
      const imagesByResult = new Map();
      for (const result of results || []) {
        const images = await this.app.getSheetImagesByResult(result.id);
        const image = images[0] || null;
        if (image) {
          const { blob, ...metadata } = image;
          void blob;
          imagesByResult.set(result.id, metadata);
        }
      }
      const models = buildReportModels({ exam, results: results || [], keySets: keySets || [], imagesByResult });
      const analysis = buildAnalysisModel(results || [], keySets || []);
      const imageProvider = async (model) => {
        const imageId = model.sheet.imageId;
        if (!imageId || typeof createImageBitmap !== 'function') return null;
        const image = await this.app.getSheetImage(imageId);
        if (!image?.blob) return null;
        const bitmap = await createImageBitmap(image.blob);
        return {
          source: bitmap,
          width: image.width,
          height: image.height,
          release: () => bitmap.close?.(),
        };
      };
      if (button) button.textContent = t('result.classPdfPreparing');
      const logoDataUrl = await loadLogoPngDataUrl();
      const pdf = await buildClassResultsPDF({
        models,
        exam,
        imageProvider,
        logoDataUrl,
        itemStats: analysis,
        onProgress: (progress) => {
          if (button) {
            button.textContent = t('result.classPdfProgress', {
              index: progress.index ?? 0,
              total: progress.total ?? 0,
            });
          }
        },
      });
      downloadBlob(new Blob([pdf], { type: 'application/pdf' }), `class-results-${this.examId}.pdf`);
      this.app.toast?.(t('result.classPdfDownloaded'));
    } catch (err) {
      this.app.toast?.(`${t('result.classPdfError')} ${err.message}`);
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = t('result.export.classPdf');
      }
    }
  }

  _buildTable(results) {
    // Header
    const header = this.createElement('div', { class: 'results-header grid grid--6' }, [
      this.createElement('div', {}, [t('result.rank')]),
      this.createElement('div', {}, [t('result.rollLabel')]),
      this.createElement('div', {}, [t('result.nameLabel')]),
      this.createElement('div', {}, [t('result.totalLabel')]),
      this.createElement('div', {}, [t('result.detail.grade')]),
      this.createElement('div', {}, [t('result.detail.status')]),
    ]);

    // Rows
    const rowsContainer = this.createElement('div', { class: 'results-rows' });

    for (const result of results) {
      const target = `/results/detail?id=${result.id}&examId=${result.examId}`;
      const activate = () => this.app.routeTo(target);
      const row = this.createElement('div', {
        class: 'result-row grid grid--6 clickable',
        tabindex: '0',
        role: 'link',
        'aria-label': `${result.studentName ?? '?'} — ${result.rollNumber ?? '?'}`,
        onClick: activate,
        onKeyDown: (event) => {
          if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
            event.preventDefault();
            activate();
          }
        },
      }, [
        this.createElement('div', { class: 'result-rank' }, [t('result.rankWithValue', { rank: result.rank ?? '?' })]),
        this.createElement('div', {}, [result.rollNumber ?? '?']),
        this.createElement('div', { class: 'result-name' }, [result.studentName ?? '?']),
        this.createElement('div', { class: 'result-score' }, [`${result.totalScore ?? 0}/${result.maxMarks ?? '?'}`]),
        this.createElement('div', {}, [result.grade ?? '?']),
        this.createElement('div', {
          class: `result-status status-${result.status === 'complete' ? 'complete' : 'pending'}`,
        }, [
          result.status === 'complete' ? t('result.detail.status.complete') : t('result.detail.status.pending'),
        ]),
      ]);
      rowsContainer.appendChild(row);
    }

    // Export buttons
    const exportActions = this.createElement('div', { class: 'form-actions' }, [
      this.createElement('button', {
        class: 'btn',
        onClick: () => this._exportCsv(results),
      }, [t('result.export.csv')]),
    ]);

    return this.createElement('div', {}, [header, rowsContainer, exportActions]);
  }

  _exportCsv(results) {
    if (!results || results.length === 0) return;

    const headers = [
      'Rank', 'Roll Number', 'Student Name', 'Score', 'Max Marks',
      'Percentage', 'Grade', 'Status'
    ];
    const { complete } = gateResults(results);
    if (complete.length === 0) return;

    const rows = complete.map((r) => [
      r.rank || '',
      r.rollNumber || '',
      r.studentName || '',
      r.totalScore ?? 0,
      r.maxMarks ?? 0,
      r.percentage?.toFixed(2) || '',
      r.grade || '',
      r.status || '',
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => _escapeCsvCell(cell)).join(','))
      .join('\r\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `results-${this.examId}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}

// Neutralize leading spreadsheet formula characters so a CSV cell that starts
// with `=`, `+`, `-`, `@`, `!`, `$`, `%`, `^`, `&` or `(` cannot be interpreted
// as a formula when the file is opened in Excel/Calc (prevents formula injection
// via student-name / roll-number fields).
export function _escapeCsvCell(cell) {
  const value = String(cell).replace(/"/g, '""');
  if (/^[=+\-@!$%^&()]/.test(value)) {
    return `"'${value}'"`;
  }
  return `"${value}"`;
}
