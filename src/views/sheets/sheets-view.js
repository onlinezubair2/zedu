// src/views/sheets/sheets-view.js
// Sheets page. Two modes:
//   - Catalogue (default): lists every blank sheet template with its
//     specifications and a Download-PDF action, so a user can grab a
//     print-ready blank sheet without creating an exam first.
//   - Exam-bound generator (when ?examId= is present): template selection,
//     1-up/2-up, preview, and print/export via the Canvas2D pipeline (P2.3).

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import sheetRenderer from '../../services/sheet-renderer.js';
import { getAllPresets } from '../../services/standard-sheets.js';
import { listTemplates, renderTemplate } from '../../services/sheet-templates.js';
import { downloadSheetPdf } from '../../services/sheet-pdf.js';
import { downloadBlob } from '../../services/download.js';
import {
  ANNUAL_STOCK_LIMITS, ANNUAL_STOCK_TITLE, generateAnnualStock, validateStockGenerationRequest,
} from '../../services/annual-stock.js';
import { buildSheetCatalogue } from '../../services/sheet-catalogue.js';
import { createWorkflowBar } from '../../ui/workflow-bar.js';

export default class SheetsView extends View {
  render() {
    this.examId = this.ctx.query?.examId;
    if (this.examId) {
      this._build();
      this._currentPreset = null;
      void this._loadExamIdentity();
      void this._loadPresets();
    } else {
      this._buildCatalogue();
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
        createWorkflowBar({ examId: this.examId, current: 'sheets', onNavigate: (href) => this.app.routeTo(href) }),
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
                id: 'export-pdf-btn',
              }, [t('sheet.exportPdf')]),
              this.createElement('button', {
                class: 'btn',
                id: 'export-btn',
              }, [t('sheet.export')]),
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

  // -------------------------------------------------------------------------
  // Catalogue mode (no exam): blank sheets with specs + PDF download.
  // -------------------------------------------------------------------------
  _buildCatalogue() {
    const entries = buildSheetCatalogue();
    const defs = this._specDefinitions();
    // Shared specifications (identical for every template) go in one panel; the
    // per-template differences (currently answer columns) stay on each tile.
    const shared = entries.length > 1
      ? defs.filter((d) => {
        const first = d.value(entries[0]);
        if (first === null || first === undefined || first === '') return false;
        return entries.every((e) => d.value(e) === first);
      })
      : [];
    const sharedKeys = new Set(shared.map((d) => d.key));
    const perTile = defs.filter((d) => !sharedKeys.has(d.key));

    const cards = entries.map((entry) => this._catalogueCard(entry, perTile));

    this.root = this.createElement('article', { class: 'view' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, [t('sheet.title')]),
        this.createElement('p', { class: 'home__tagline' }, [t('sheet.subtitle')]),
      ]),
      this.createElement('div', { class: 'view__body' }, [
        this._annualStockPanel(),
        shared.length > 0 ? this._sharedSpecsPanel(shared, entries) : null,
        cards.length === 0
          ? this.createElement('p', { class: 'empty-state' }, [t('sheet.empty')])
          : this.createElement('div', { class: 'sheet-catalogue' }, cards),
      ]),
    ]);
  }

  _annualStockPanel() {
    const templates = listTemplates();
    const select = this.createElement('select', {
      class: 'field__control', id: 'annual-stock-template',
      'aria-label': t('sheet.stock.template'),
    }, templates.map((tp) => this.createElement('option', { value: tp.key }, [
      `${tp.displayName} · ${t('common.questions')}: ${tp.questionCount}`,
    ])));
    const quantity = this.createElement('input', {
      class: 'field__control', type: 'number', id: 'annual-stock-quantity',
      min: String(ANNUAL_STOCK_LIMITS.min), max: String(ANNUAL_STOCK_LIMITS.max),
      value: String(ANNUAL_STOCK_LIMITS.default), 'aria-label': t('sheet.stock.quantity'),
    });
    const status = this.createElement('p', { class: 'help-text', id: 'annual-stock-status', 'aria-live': 'polite' }, [
      t('sheet.stock.ready'),
    ]);
    const previewBtn = this.createElement('button', {
      type: 'button', class: 'btn', id: 'annual-stock-preview',
      onClick: () => this._renderAnnualPreview(),
    }, [t('sheet.stock.preview')]);
    const generateBtn = this.createElement('button', {
      type: 'button', class: 'btn btn--primary', id: 'annual-stock-generate',
      onClick: () => void this._generateAnnualStock(),
    }, [t('sheet.stock.generate')]);
    const preview = this.createElement('canvas', { id: 'annual-stock-preview-canvas', class: 'annual-stock__canvas' });
    this._annualPreviewCanvas = preview;
    this._annualSelect = select;
    this._annualQuantity = quantity;
    this._annualStatus = status;
    this._annualGenerateBtn = generateBtn;
    select.addEventListener('change', () => this._renderAnnualPreview());
    quantity.addEventListener('input', () => {
      status.textContent = t('sheet.stock.previewQuantity', { count: quantity.value || '—' });
    });
    const instructions = this.createElement('ol', { class: 'annual-stock__steps' }, [1, 2, 3, 4, 5].map((n) =>
      this.createElement('li', {}, [t(`sheet.stock.step${n}`)]),
    ));
    void Promise.resolve().then(() => this._renderAnnualPreview());
    return this.createElement('section', { class: 'annual-stock card' }, [
      this.createElement('h2', {}, [t('sheet.stock.title')]),
      this.createElement('p', { class: 'help-text' }, [t('sheet.stock.intro')]),
      this.createElement('div', { class: 'annual-stock__controls form-row' }, [
        this.createElement('div', { class: 'field' }, [
          this.createElement('label', { class: 'field__label' }, [t('sheet.stock.template')]),
          select,
        ]),
        this.createElement('div', { class: 'field' }, [
          this.createElement('label', { class: 'field__label' }, [t('sheet.stock.quantity')]),
          quantity,
          this.createElement('span', { class: 'help-text' }, [t('sheet.stock.quantityHelp', { max: ANNUAL_STOCK_LIMITS.max })]),
        ]),
        this.createElement('div', { class: 'form-actions' }, [previewBtn, generateBtn]),
      ]),
      status,
      this.createElement('div', { class: 'canvas-wrapper annual-stock__preview' }, [preview]),
      this.createElement('div', { class: 'annual-stock__instructions' }, [
        this.createElement('h3', {}, [t('sheet.stock.instructionsTitle')]),
        instructions,
      ]),
    ]);
  }

  _renderAnnualPreview() {
    const canvas = this._annualPreviewCanvas;
    const select = this._annualSelect;
    if (!canvas || !select) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    try {
      const key = select.value;
      renderTemplate(ctx, key, {
        instituteName: 'Zedu',
        title: ANNUAL_STOCK_TITLE,
        logo: null,
        qrEnabled: true,
      });
      const entry = listTemplates().find((tp) => tp.key === key);
      if (this._annualStatus) {
        this._annualStatus.textContent = t('sheet.stock.previewStatus', {
          template: entry?.displayName || key,
          count: this._annualQuantity?.value || ANNUAL_STOCK_LIMITS.default,
        });
      }
    } catch (err) {
      if (this._annualStatus) this._annualStatus.textContent = `${t('sheet.stock.error')} ${err.message}`;
    }
  }

  async _generateAnnualStock() {
    const templateKey = this._annualSelect?.value;
    const rawQuantity = Number(this._annualQuantity?.value);
    const btn = this._annualGenerateBtn;
    if (btn) btn.disabled = true;
    try {
      validateStockGenerationRequest({ templateKey, quantity: rawQuantity });
      if (this._annualStatus) this._annualStatus.textContent = t('sheet.stock.generating');
      const result = await generateAnnualStock({ templateKey, quantity: rawQuantity });
      if (!result.pdfBlob || !result.pdfBlob.size) throw new Error(t('sheet.stock.emptyPdf'));
      downloadBlob(result.pdfBlob, result.fileName);
      if (this._annualStatus) {
        this._annualStatus.textContent = t('sheet.stock.success', {
          sheets: result.generatedSheetCount,
          pages: result.pageCount,
        });
      }
    } catch (err) {
      if (this._annualStatus) this._annualStatus.textContent = `${t('sheet.stock.error')} ${err.message}`;
      this.app.toast?.(`${t('sheet.stock.error')} ${err.message}`);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  // Every catalogue specification as { key, labelKey, value(entry) }. Values are
  // display strings; family is intentionally not shown.
  _specDefinitions() {
    return [
      { key: 'paper', labelKey: 'sheet.spec.paper', value: (e) => e.specs.paper },
      { key: 'options', labelKey: 'sheet.spec.options', value: (e) => e.specs.optionCount },
      { key: 'rollDigits', labelKey: 'sheet.spec.rollDigits', value: (e) => e.specs.rollDigits },
      { key: 'rollGrid', labelKey: 'sheet.spec.rollGrid', value: (e) => (e.specs.rollRows && e.specs.rollColumns ? `${e.specs.rollRows} × ${e.specs.rollColumns}` : null) },
      { key: 'testId', labelKey: 'sheet.spec.testId', value: (e) => e.specs.testIdDigits },
      { key: 'answerColumns', labelKey: 'sheet.spec.answerColumns', value: (e) => e.specs.answerColumns },
      { key: 'setNumber', labelKey: 'sheet.spec.setNumber', value: (e) => e.specs.setNumberRange },
      { key: 'qr', labelKey: 'sheet.spec.qr', value: (e) => (e.specs.qr ? t('common.yes') : t('common.no')) },
      { key: 'twoUp', labelKey: 'sheet.spec.twoUp', value: (e) => (e.specs.twoUp ? t('common.yes') : t('common.no')) },
    ];
  }

  _specRow(labelKey, value) {
    if (value === null || value === undefined || value === '') return null;
    return this.createElement('div', { class: 'sheet-spec' }, [
      this.createElement('span', { class: 'sheet-spec__label' }, [t(labelKey)]),
      this.createElement('span', { class: 'sheet-spec__value' }, [String(value)]),
    ]);
  }

  _sharedSpecsPanel(sharedDefs, entries) {
    const rows = sharedDefs.map((d) => this._specRow(d.labelKey, d.value(entries[0]))).filter(Boolean);
    return this.createElement('section', { class: 'sheet-specs-panel card' }, [
      this.createElement('div', { class: 'sheet-specs-panel__head' }, [
        this.createElement('h2', {}, [t('sheet.commonSpecs')]),
        this.createElement('p', { class: 'help-text' }, [t('sheet.commonSpecsHint')]),
      ]),
      this.createElement('div', { class: 'sheet-specs-panel__grid' }, rows),
    ]);
  }

  _catalogueCard(entry, perTileDefs) {
    const specs = perTileDefs
      .map((d) => this._specRow(d.labelKey, d.value(entry)))
      .filter(Boolean);

    const downloadBtn = this.createElement('button', {
      class: 'btn btn--primary',
      type: 'button',
    }, [t('sheet.downloadPdf')]);
    this._on(downloadBtn, 'click', () => {
      void this._downloadBlankSheet(entry, downloadBtn);
    });

    const head = this.createElement('div', { class: 'sheet-card__head' }, [
      this.createElement('h2', { class: 'sheet-card__title' }, [entry.displayName]),
    ]);

    return this.createElement('div', { class: 'sheet-card card' }, [
      head,
      specs.length > 0 ? this.createElement('div', { class: 'sheet-card__specs' }, specs) : null,
      this.createElement('div', { class: 'sheet-card__actions' }, [downloadBtn]),
    ]);
  }

  async _downloadBlankSheet(entry, btn) {
    const original = btn.textContent;
    btn.disabled = true;
    btn.textContent = t('sheet.generating');
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      renderTemplate(ctx, entry.key, {
        examId: entry.templateId,
        rollNumber: '',
        instituteName: 'Zedu',
        title: 'OMR ANSWER SHEET',
        logo: null,
        testId: null,
      });
      downloadSheetPdf(canvas, entry.fileName, { title: entry.displayName });
    } catch (err) {
      this.app.toast?.(`PDF export error: ${err.message}`);
    } finally {
      btn.disabled = false;
      btn.textContent = original;
    }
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
