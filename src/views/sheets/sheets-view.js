// src/views/sheets/sheets-view.js
// Sheet generation & print UI (P2.3): template selection, 1-up/2-up, preview,
// and print/export via the sheet-renderer Canvas2D pipeline.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import sheetRenderer from '../../services/sheet-renderer.js';
import { getAllPresets } from '../../services/standard-sheets.js';
import { listTemplates, renderTemplate } from '../../services/sheet-templates.js';
import { downloadSheetPdf } from '../../services/sheet-pdf.js';

export default class SheetsView extends View {
  render() {
    this._build();
    this.examId = this.ctx.query?.examId;
    this._currentPreset = null;
    this._previewCanvas = null;
    this._previewCtx = null;

    if (this.examId) {
      void this._loadExamIdentity();
      void this._loadPresets();
    } else {
      this.app.toast?.('Missing examId');
      this.app.routeTo('/exams');
    }
    return this.root;
  }

  _build() {
    this.root = this.createElement('article', { class: 'view' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, [t('sheet.generate')]),
        this.backLink(`/exams/detail?id=${this.examId}`),
      ]),
      this.createElement('div', { class: 'view__body' }, [
        this.createElement('div', { class: 'sheets-layout' }, [
          this.createElement('div', { class: 'sheets-config card' }, [
            this.createElement('h2', {}, [t('sheet.template')]),
            this.createElement('div', { class: 'preset-select' }, [
              this.createElement('label', { class: 'field__label' }, [t('sheet.selectPreset')]),
              this.createElement('select', {
                class: 'field__control',
                id: 'preset-select',
                'aria-label': t('sheet.selectPreset'),
              }, [
                this.createElement('option', { value: '' }, [t('list.loading')]),
              ]),
            ]),
            this.createElement('div', { class: 'layout-select' }, [
              this.createElement('label', { class: 'field__label' }, [t('sheet.layout')]),
              this.createElement('div', { class: 'radio-group' }, [
                this.createElement('label', { class: 'radio-label' }, [
                  this.createElement('input', { type: 'radio', name: 'layout', value: '1up', checked: true }),
                  t('sheet.layout1up'),
                ]),
                this.createElement('label', { class: 'radio-label' }, [
                  this.createElement('input', { type: 'radio', name: 'layout', value: '2up' }),
                  t('sheet.layout2up'),
                ]),
              ]),
            ]),
            this.createElement('div', { class: 'copies-select' }, [
              this.createElement('label', { class: 'field__label' }, [t('sheet.count')]),
              this.createElement('input', {
                class: 'field__control',
                type: 'number',
                id: 'copies-count',
                min: 1,
                max: 100,
                value: 1,
                'aria-label': t('sheet.count'),
              }),
            ]),
            this.createElement('div', { class: 'form-actions' }, [
              this.createElement('button', {
                class: 'btn btn--primary',
                id: 'preview-btn',
              }, [t('sheet.preview')]),
              this.createElement('button', {
                class: 'btn',
                id: 'print-btn',
              }, [t('sheet.print')]),
              this.createElement('button', {
                class: 'btn',
                id: 'export-btn',
              }, [t('sheet.export')]),
              this.createElement('button', {
                class: 'btn',
                id: 'export-pdf-btn',
              }, [t('sheet.exportPdf')]),
            ]),
          ]),
          this.createElement('div', { class: 'sheets-preview card' }, [
            this.createElement('h2', {}, [t('sheet.previewTitle')]),
            this.createElement('div', { class: 'canvas-wrapper' }, [
              this.createElement('canvas', { id: 'sheet-canvas' }),
            ]),
            this.createElement('p', { id: 'preview-status', class: 'help-text' }, [t('sheet.noPreview')]),
          ]),
        ]),
      ]),
    ]);

    this._previewCanvas = this.root.querySelector('#sheet-canvas');
    this._previewCtx = this._previewCanvas.getContext('2d');

    const previewBtn = this.root.querySelector('#preview-btn');
    const printBtn = this.root.querySelector('#print-btn');
    const exportBtn = this.root.querySelector('#export-btn');
    const exportPdfBtn = this.root.querySelector('#export-pdf-btn');

    previewBtn?.addEventListener('click', () => this._renderPreview());
    printBtn?.addEventListener('click', () => this._printSheet());
    exportBtn?.addEventListener('click', () => this._exportPng());
    exportPdfBtn?.addEventListener('click', () => this._exportPdf());
  }

  async _loadExamIdentity() {
    try {
      const exams = await this.app.getAllExams();
      const exam = (exams || []).find((e) => e.id === this.examId);
      this._examInstituteName = exam?.instituteName || 'Zedu';
      this._examInstituteLogo = exam?.instituteLogo || null;
      this._examTestId = exam?.expectedTestId || null;
      if (this._examInstituteLogo) {
        // Preload the logo so the synchronous canvas render can draw it.
        const img = new Image();
        img.src = this._examInstituteLogo;
        this._examLogoImage = img;
        img.onload = () => this._renderPreview();
      }
    } catch {
      this._examInstituteName = 'Zedu';
    }
  }

  async _loadPresets() {
    const presetSelect = this.root.querySelector('#preset-select');
    if (!presetSelect) return;
    presetSelect.innerHTML = '';

    try {
      // Unified catalogue: original EVB presets + Addmen-style ADM templates.
      const templates = listTemplates();
      this._templatesByKey = new Map(templates.map((tp) => [tp.key, tp]));

      for (const tp of templates) {
        const opt = this.createElement('option', { value: tp.key }, [
          t('sheet.presetLabel', { id: tp.displayName, count: tp.questionCount }),
        ]);
        presetSelect.appendChild(opt);
      }

      if (templates.length > 0) {
        this._currentPreset = templates[0].key;
        presetSelect.value = this._currentPreset;
      }

      presetSelect.addEventListener('change', () => {
        this._currentPreset = presetSelect.value;
        this._renderPreview();
      });

      if (this._currentPreset) {
        await this._renderPreview();
      }
    } catch (err) {
      presetSelect.textContent = `Error loading presets: ${err.message}`;
    }
  }

  _getSelectedLayout() {
    const checked = this.root.querySelector('input[name="layout"]:checked');
    return checked?.value === '2up' ? '2up' : '1up';
  }

  _getCopies() {
    const input = this.root.querySelector('#copies-count');
    return Math.max(1, Math.min(100, Number(input?.value ?? 1)));
  }

  _renderPreview() {
    const statusEl = this.root.querySelector('#preview-status');
    if (!statusEl || !this._currentPreset || !this._previewCtx) return;

    const entry = this._templatesByKey ? this._templatesByKey.get(this._currentPreset) : null;
    if (!entry) {
      statusEl.textContent = t('sheet.invalidPreset');
      return;
    }

    try {
      const layout = this._getSelectedLayout();
      const ctx = this._previewCtx;

      if (entry.family === 'EVB' && layout === '2up') {
        // Existing EVB two-up path is preserved unchanged.
        const preset = getAllPresets()[entry.presetId];
        sheetRenderer.renderSheet2Up(ctx, {
          preset,
          examId: this.examId,
          topRollNumber: '001',
          bottomRollNumber: '002',
        });
      } else {
        // 1-up (both families) via the unified facade. Institution identity is
        // read from the active exam profile when available.
        const instituteName = this._examInstituteName || 'Zedu';
        renderTemplate(ctx, this._currentPreset, {
          examId: this.examId,
          rollNumber: '001',
          instituteName,
          title: 'OMR ANSWER SHEET',
          logo: this._examLogoImage || null,
          testId: this._examTestId,
        });
      }

      statusEl.textContent = t('sheet.previewLayout', { preset: entry.displayName, layout });
    } catch (err) {
      statusEl.textContent = `Error: ${err.message}`;
    }
  }

  _printSheet() {
    if (!this._previewCanvas) {
      this.app.toast?.('No preview to print');
      return;
    }

    try {
      const imgData = this._previewCanvas.toDataURL('image/png');
      const win = window.open('', '_blank');
      if (!win) {
        this.app.toast?.('Popup blocked. Please allow popups.');
        return;
      }

      win.document.write(`
        <!DOCTYPE html>
        <html>
        <head><title>${t('sheet.print')}</title>
        <style>
          body { margin: 0; padding: 0; display: flex; justify-content: center; align-items: center; }
          img { max-width: 100%; }
          @media print {
            body { margin: 0; padding: 0; }
            img { max-width: 100%; }
          }
        </style></head>
        <body onload="window.print(); window.close();">
          <img src="${imgData}" />
        </body>
        </html>
      `);
      win.document.close();
    } catch (err) {
      this.app.toast?.(`Print error: ${err.message}`);
    }
  }

  _exportPng() {
    if (!this._previewCanvas) {
      this.app.toast?.(t('sheet.noPreviewExport'));
      return;
    }

    try {
      const link = document.createElement('a');
      link.download = `sheet-${this.examId}-${this._currentPreset}.png`;
      link.href = this._previewCanvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      this.app.toast?.(`Export error: ${err.message}`);
    }
  }

  _exportPdf() {
    if (!this._previewCanvas) {
      this.app.toast?.(t('sheet.noPreviewExport'));
      return;
    }
    try {
      downloadSheetPdf(
        this._previewCanvas,
        `sheet-${this.examId}-${this._currentPreset}.pdf`,
        { title: `Zedu sheet ${this._currentPreset}` },
      );
    } catch (err) {
      this.app.toast?.(`PDF export error: ${err.message}`);
    }
  }
}
