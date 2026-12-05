// src/views/scan/scan-diagnostics-view.js
// Per-sheet decode diagnostics (P2.8): marker count, illumination class,
// reprojection error, held-out residual, non-planar flag. Designed to make the
// predecessor's invisible failures visible.
//
// Convention: extends View; textContent only.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';

export default class ScanDiagnosticsView extends View {
  render() {
    this.root = this.createElement('article', { class: 'view' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, [t('diagnostics.title')]),
        this.backLink('/results'),
      ]),
      this.createElement('div', { class: 'view__body' }, [
        this.createElement('div', { class: 'diagnostics', id: 'diagnostics-body' }),
      ]),
    ]);

    this._renderDiagnostics();
    return this.root;
  }

  _renderDiagnostics() {
    const body = this.root.querySelector('#diagnostics-body');
    if (!body) return;
    const diag = (this.ctx && this.ctx.state && this.ctx.state.diagnostics) || this._diag || null;

    if (!diag) {
      body.appendChild(this.createElement('p', { class: 'empty-state' }, [t('diagnostics.none')]));
      return;
    }

    const rows = [
      [t('diagnostics.markers'), String(diag.markerCount ?? '-')],
      [t('diagnostics.illumination'), diag.illumination ? (diag.illumination.uniform ? t('diagnostics.uniform') : t('diagnostics.nonUniform')) : '-'],
      [t('diagnostics.reprojection'), diag.reprojectionError !== null && diag.reprojectionError !== undefined ? Number(diag.reprojectionError).toFixed(2) : '-'],
      [t('diagnostics.heldOut'), diag.heldOutError !== null && diag.heldOutError !== undefined ? Number(diag.heldOutError).toFixed(2) : '-'],
      [t('diagnostics.nonPlanar'), diag.nonPlanar ? t('common.yes') : t('common.no')],
      [t('diagnostics.threshold'), diag.threshold !== null && diag.threshold !== undefined ? String(diag.threshold) : '-'],
    ];

    const table = this.createElement('table', { class: 'diagnostics__table register__table' }, [
      this.createElement('tbody', {}, rows.map(([k, v]) =>
        this.createElement('tr', {}, [
          this.createElement('th', {}, [k]),
          this.createElement('td', {}, [v]),
        ]),
      )),
    ]);
    body.appendChild(table);
  }

  setDiagnostics(diag) {
    this._diag = diag;
    return this;
  }
}
