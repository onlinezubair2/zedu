// src/views/settings-view.js
// Settings page for EvalBee Clone (P0.4): UI language, theme, grade bands,
// marking defaults, and the storage status (unblocks the P0.2 criterion that
// navigator.storage.persist() is surfaced here). All state flows through the
// controller's updateSettings() and is persisted via store.setSetting.

import { View } from '../utils/router.js';
import { t } from '../utils/i18n.js';
import { AVAILABLE_LOCALES, localeLabel } from '../i18n/locales.js';

export default class SettingsView extends View {
  render() {
    this._build();
    void this.refreshStorage();
    return this.root;
  }

  _build() {
    const body = [
      this._localeField(),
      this._themeField(),
      this._markingSection(),
      this._bandsSection(),
      this._storageSection(),
    ];
    this.root = this.createElement('article', { class: 'view settings' }, [
      this.createElement('header', {}, [this.createElement('h1', {}, t('settings.title'))]),
      this.createElement('div', { class: 'settings__body' }, body),
    ]);
  }

  _localeField() {
    const select = document.createElement('select');
    select.className = 'field__control';
    select.setAttribute('aria-label', t('settings.locale'));
    for (const locale of AVAILABLE_LOCALES) {
      const option = document.createElement('option');
      option.value = locale;
      option.textContent = localeLabel(locale);
      if (locale === this.app.settings.locale) {
        option.selected = true;
      }
      select.appendChild(option);
    }
    select.addEventListener('change', () => {
      void this.app.updateSettings({ locale: select.value });
    });
    return this._section('settings.locale', select);
  }

  _themeField() {
    const select = document.createElement('select');
    select.className = 'field__control';
    select.setAttribute('aria-label', t('settings.theme'));
    for (const mode of ['light', 'dark']) {
      const option = document.createElement('option');
      option.value = mode;
      option.textContent = t(`settings.theme.${mode}`);
      if (mode === this.app.settings.theme) {
        option.selected = true;
      }
      select.appendChild(option);
    }
    select.addEventListener('change', () => {
      this.app.ui.setTheme(select.value);
      void this.app.updateSettings({ theme: select.value });
    });
    return this._section('settings.theme', select);
  }

  _markingSection() {
    const marking = this.app.settings.marking;
    const controls = {};
    for (const field of ['correct', 'wrong', 'unanswered']) {
      const control = document.createElement('input');
      control.type = 'number';
      control.className = 'field__control';
      control.value = String(marking[field] ?? 0);
      control.setAttribute('aria-label', t(`settings.marking.${field}`));
      controls[field] = control;
    }
    const table = this.createElement('table', { class: 'bands__table grid grid--3' }, [
      this._numberRow('settings.marking.correct', controls.correct),
      this._numberRow('settings.marking.wrong', controls.wrong),
      this._numberRow('settings.marking.unanswered', controls.unanswered),
    ]);
    const save = this.button(t('settings.marking.save'), 'btn btn--primary', () => {
      void this.app.updateSettings({
        marking: {
          correct: Number(controls.correct.value),
          wrong: Number(controls.wrong.value),
          unanswered: Number(controls.unanswered.value),
        },
      });
    });
    return this._section('settings.marking', [table, save]);
  }

  _numberRow(labelKey, control) {
    return this.createElement('tr', {}, [
      this.createElement('td', {}, [t(labelKey)]),
      this.createElement('td', {}, [control]),
    ]);
  }

  _bandsSection() {
    const grid = this.createElement('table', { class: 'bands__table grid grid--3' });
    const add = this.button(t('settings.bands.add'), 'btn', () => {
      const bands = [...(this.app.settings.gradeBands ?? [])];
      bands.push({ min: 0, max: 0, label: '' });
      void this.app.updateSettings({ gradeBands: bands });
      this._refreshBands();
    });
    const save = this.button(t('settings.bands.save'), 'btn btn--primary', () => this._commitBands());
    this._bandsGrid = grid;
    this._refreshBands();
    return this._section('settings.bands', [grid, add, save]);
  }

  _refreshBands() {
    if (!this._bandsGrid) {
      return;
    }
    for (const child of this._bandsGrid.querySelectorAll('tr')) {
      child.remove();
    }
    const rows = (this.app.settings.gradeBands ?? []).map((band) => this._bandRow(band));
    for (const row of rows) {
      this._bandsGrid.appendChild(row);
    }
  }

  _bandRow(band) {
    const min = this._bandInput('number', band.min ?? 0, t('settings.bands.min'));
    const max = this._bandInput('number', band.max ?? 0, t('settings.bands.max'));
    const label = this._bandInput('text', band.label ?? '', t('settings.bands.label'));
    const remove = this.button('−', 'btn btn--ghost', () => {
      const bands = (this.app.settings.gradeBands ?? []).filter((item) => item !== band);
      void this.app.updateSettings({ gradeBands: bands });
      this._refreshBands();
    });
    return this.createElement('tr', {}, [
      this.createElement('td', {}, [min]),
      this.createElement('td', {}, [max]),
      this.createElement('td', {}, [label]),
      this.createElement('td', {}, [remove]),
    ]);
  }

  _bandInput(type, value, label) {
    const input = document.createElement('input');
    input.type = type;
    input.className = 'field__control';
    input.value = String(value ?? '');
    input.setAttribute('aria-label', label);
    return input;
  }

  _commitBands() {
    const rows = this._bandsGrid?.querySelectorAll('tr') ?? [];
    const bands = Array.from(rows).map((row) => {
      const inputs = row.querySelectorAll('input');
      return {
        min: Number(inputs[0].value),
        max: Number(inputs[1].value),
        label: inputs[2].value,
      };
    });
    void this.app.updateSettings({ gradeBands: bands });
  }

  _storageSection() {
    const status = document.createElement('div');
    status.className = 'settings__status';
    status.textContent = t('settings.status');
    const persist = this.button(t('settings.persist'), 'btn', () => this._requestPersistence());
    this._storageEl = status;
    return this._section('settings.status', [status, persist]);
  }

  async _requestPersistence() {
    try {
      const ok = await this.app.requestStoragePersistence();
      this.app.toast(ok ? t('settings.persist') : t('common.none'));
      await this.refreshStorage();
    } catch (err) {
      this.app.toast?.(`Storage request failed: ${err.message}`);
    }
  }

  async refreshStorage() {
    try {
      const info = await this.app.storageAlert();
      if (!this._storageEl) {
        return;
      }
      const severity = info.severity === 'warning'
        ? t('settings.status.severity.warning')
        : t('settings.status.severity.ok');
      const quota = info.quotaPercent !== null
        ? `${Math.round(info.quotaPercent * 100)}%`
        : '—';
      this._storageEl.textContent = `${t('settings.status')} · ${severity} · ${t('settings.status.quota')}: ${quota}`;
    } catch (err) {
      if (this._storageEl) {
        this._storageEl.textContent = `${t('error.generic')}: ${err.message}`;
      }
    }
  }

  _section(labelKey, control) {
    const fields = Array.isArray(control) ? control : [control];
    return this.createElement('div', { class: 'field' }, [
      this.createElement('label', { class: 'field__label' }, [t(labelKey)]),
      this.createElement('div', { class: 'field__control-wrap' }, fields),
    ]);
  }

}
