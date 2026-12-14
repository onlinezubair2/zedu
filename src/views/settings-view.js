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
      this._demoSection(),
      this._cohortSection(),
      this._deliverySection(),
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

  _demoSection() {
    const status = document.createElement('div');
    status.className = 'settings__status';
    status.textContent = t('settings.demo.loading');
    this._demoStatusEl = status;

    const load = this.button(t('settings.demo.load'), 'btn btn--primary', () => {
      void this._loadDemoData();
    });
    const verify = this.button(t('settings.demo.verify'), 'btn', () => {
      void this._verifyDemoData();
    });
    const remove = this.button(t('settings.demo.remove'), 'btn btn--ghost', () => {
      void this._removeDemoData();
    });
    const verifyPanel = document.createElement('div');
    verifyPanel.className = 'settings__demo-verify';
    this._demoVerifyEl = verifyPanel;
    const intro = document.createElement('p');
    intro.className = 'help-text';
    intro.textContent = t('settings.demo.loadIntro');
    void this.refreshDemoStatus();
    return this._section('settings.demo', [intro, status, load, verify, remove, verifyPanel]);
  }

  _cohortSection() {
    const status = document.createElement('div');
    status.className = 'settings__status';
    status.textContent = t('settings.cohort.loading');
    this._cohortStatusEl = status;

    const load = this.button(t('settings.cohort.load'), 'btn btn--primary', () => {
      void this._loadIqraCohort();
    });
    const verify = this.button(t('settings.cohort.verify'), 'btn', () => {
      void this._verifyIqraCohort();
    });
    const remove = this.button(t('settings.cohort.remove'), 'btn btn--ghost', () => {
      void this._removeIqraCohort();
    });
    const verifyPanel = document.createElement('div');
    verifyPanel.className = 'settings__demo-verify';
    this._cohortVerifyEl = verifyPanel;
    const intro = document.createElement('p');
    intro.className = 'help-text';
    intro.textContent = t('settings.cohort.intro');
    void this.refreshIqraCohortStatus();
    return this._section('settings.cohort', [intro, status, load, verify, remove, verifyPanel]);
  }

  async _loadIqraCohort() {
    if (!this.app.records) {
      this.app.toast?.(t('settings.cohort.unavailable'));
      return;
    }
    const ok = await this._confirmDemo(t('settings.cohort.loadConfirm'));
    if (!ok) return;
    const status = this._cohortStatusEl;
    if (status) status.textContent = t('settings.cohort.working');
    try {
      const { seedIqraPharmD } = await import('../services/iqra-pharmd-seed.js');
      const report = await seedIqraPharmD({
        records: this.app.records,
        store: this.app.store,
        onStage: (stage) => {
          if (status) status.textContent = t('settings.cohort.stage', { stage: stage.stage });
        },
      });
      this.app.toast?.(t('settings.cohort.loaded', {
        students: report.counts.students,
        sectionA: report.counts.sectionA,
        sectionB: report.counts.sectionB,
        enrolments: report.counts.enrolments,
      }));
      await this.refreshIqraCohortStatus();
      await this._verifyIqraCohort();
      this.app.bus?.emit?.('cohort:loaded', { cohortId: 'iqra-pharmd-s3' });
    } catch (err) {
      if (status) status.textContent = `${t('settings.cohort.failed')} ${err.message}`;
      this.app.toast?.(`${t('settings.cohort.failed')} ${err.message}`);
    }
  }

  async _removeIqraCohort() {
    if (!this.app.records) {
      this.app.toast?.(t('settings.cohort.unavailable'));
      return;
    }
    const ok = await this._confirmDemo(t('settings.cohort.removeConfirm'));
    if (!ok) return;
    const status = this._cohortStatusEl;
    if (status) status.textContent = t('settings.cohort.working');
    try {
      const { removeIqraPharmD } = await import('../services/iqra-pharmd-seed.js');
      const report = await removeIqraPharmD({ records: this.app.records, store: this.app.store });
      if (!report.removed) {
        this.app.toast?.(t('settings.cohort.notLoaded'));
      } else {
        this.app.toast?.(t('settings.cohort.removed', { students: report.counts.students ?? 0 }));
        this.app.bus?.emit?.('cohort:removed', { cohortId: 'iqra-pharmd-s3' });
      }
      await this.refreshIqraCohortStatus();
      if (this._cohortVerifyEl) this._cohortVerifyEl.textContent = '';
    } catch (err) {
      if (status) status.textContent = `${t('settings.cohort.removeFailed')} ${err.message}`;
      this.app.toast?.(`${t('settings.cohort.removeFailed')} ${err.message}`);
    }
  }

  async _verifyIqraCohort() {
    const panel = this._cohortVerifyEl;
    if (!panel) return;
    try {
      const { verifyIqraPharmD } = await import('../services/iqra-pharmd-seed.js');
      const result = await verifyIqraPharmD({ records: this.app.records, store: this.app.store });
      panel.textContent = '';
      if (!result.loaded) {
        panel.appendChild(this.createElement('p', { class: 'help-text' }, [t('settings.cohort.notLoaded')]));
        return;
      }
      const table = this.createElement('table', { class: 'settings__demo-table' });
      table.appendChild(this.createElement('thead', {}, [
        this.createElement('tr', {}, [
          this.createElement('th', {}, [t('settings.demo.check')]),
          this.createElement('th', {}, [t('settings.demo.expected')]),
          this.createElement('th', {}, [t('settings.demo.actual')]),
        ]),
      ]));
      const rows = result.checks.map((check) => this.createElement('tr', { class: check.passed ? 'is-pass' : 'is-fail' }, [
        this.createElement('td', {}, [check.label]),
        this.createElement('td', {}, [String(check.expected)]),
        this.createElement('td', {}, [String(check.actual)]),
      ]));
      table.appendChild(this.createElement('tbody', {}, rows));
      panel.appendChild(table);
      panel.appendChild(this.createElement('p', { class: result.allPassed ? 'help-text' : 'help-text settings__warn' }, [
        result.allPassed ? t('settings.cohort.verified') : t('settings.cohort.incomplete'),
      ]));
      if (result.missingSubjects?.length) {
        panel.appendChild(this.createElement('p', { class: 'help-text settings__warn' }, [
          t('settings.cohort.missingSubjects', { subjects: result.missingSubjects.join(', ') }),
        ]));
      }
    } catch (err) {
      panel.textContent = `${t('settings.cohort.statusError')} ${err.message}`;
    }
  }

  async refreshIqraCohortStatus() {
    const el = this._cohortStatusEl;
    if (!el) return;
    try {
      const { getIqraPharmDStatus } = await import('../services/iqra-pharmd-seed.js');
      const info = await getIqraPharmDStatus({ records: this.app.records, store: this.app.store });
      if (!info.loaded) {
        el.textContent = t('settings.cohort.notLoaded');
        return;
      }
      el.textContent = t('settings.cohort.summary', {
        students: info.counts.students ?? 0,
        sectionA: info.counts.sectionA ?? 0,
        sectionB: info.counts.sectionB ?? 0,
        classes: info.counts.classes ?? 0,
        enrolments: info.counts.enrolments ?? 0,
      });
    } catch (err) {
      el.textContent = `${t('settings.cohort.statusError')} ${err.message}`;
    }
  }

  async _confirmDemo(message) {
    if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
      return window.confirm(message);
    }
    return false;
  }

  async _loadDemoData() {
    if (!this.app.records || !this.app.store) {
      this.app.toast?.(t('settings.demo.unavailable'));
      return;
    }
    const ok = await this._confirmDemo(t('settings.demo.loadConfirm'));
    if (!ok) return;
    const status = this._demoStatusEl;
    if (status) status.textContent = t('settings.demo.working');
    try {
      const { seedDemoSchool } = await import('../services/demo-school-seed.js');
      const report = await seedDemoSchool({
        records: this.app.records,
        store: this.app.store,
        onStage: (stage) => {
          if (status) status.textContent = t('settings.demo.stage', { stage: stage.stage });
        },
      });
      this.app.toast?.(t('settings.demo.loaded', { students: report.counts.students, exams: report.counts.exams }));
      await this.refreshDemoStatus();
      await this._verifyDemoData();
      this.app.bus?.emit?.('demo:loaded', { manifestId: report.manifestId });
    } catch (err) {
      if (status) status.textContent = `${t('settings.demo.failed')} ${err.message}`;
      this.app.toast?.(`${t('settings.demo.failed')} ${err.message}`);
    }
  }

  async _removeDemoData() {
    if (!this.app.records || !this.app.store) {
      this.app.toast?.(t('settings.demo.unavailable'));
      return;
    }
    const ok = await this._confirmDemo(t('settings.demo.removeConfirm'));
    if (!ok) return;
    const status = this._demoStatusEl;
    if (status) status.textContent = t('settings.demo.working');
    try {
      const { removeDemoSchool } = await import('../services/demo-school-seed.js');
      let report = await removeDemoSchool({ records: this.app.records, store: this.app.store });
      if (!report.removed && report.reason === 'edited-demo-records') {
        const force = await this._confirmDemo(t('settings.demo.editedConfirm', { count: report.conflicts.length }));
        if (!force) {
          if (status) status.textContent = t('settings.demo.removeCancelled');
          return;
        }
        report = await removeDemoSchool({ records: this.app.records, store: this.app.store, force: true });
      }
      if (!report.removed) {
        this.app.toast?.(t('settings.demo.notLoaded'));
      } else {
        this.app.toast?.(t('settings.demo.removed', { students: report.counts.students ?? 0 }));
        this.app.bus?.emit?.('demo:removed', { manifestId: report.manifestId });
      }
      await this.refreshDemoStatus();
      if (this._demoVerifyEl) this._demoVerifyEl.textContent = '';
    } catch (err) {
      if (status) status.textContent = `${t('settings.demo.removeFailed')} ${err.message}`;
      this.app.toast?.(`${t('settings.demo.removeFailed')} ${err.message}`);
    }
  }

  async _verifyDemoData() {
    const panel = this._demoVerifyEl;
    if (!panel) return;
    try {
      const { verifyDemoSchool } = await import('../services/demo-school-seed.js');
      const result = await verifyDemoSchool({ records: this.app.records, store: this.app.store });
      panel.textContent = '';
      if (!result.loaded) {
        panel.appendChild(this.createElement('p', { class: 'help-text' }, [t('settings.demo.notLoaded')]));
        return;
      }
      const table = this.createElement('table', { class: 'settings__demo-table' });
      table.appendChild(this.createElement('thead', {}, [
        this.createElement('tr', {}, [
          this.createElement('th', {}, [t('settings.demo.check')]),
          this.createElement('th', {}, [t('settings.demo.expected')]),
          this.createElement('th', {}, [t('settings.demo.actual')]),
        ]),
      ]));
      const rows = result.checks.map((check) => this.createElement('tr', { class: check.passed ? 'is-pass' : 'is-fail' }, [
        this.createElement('td', {}, [check.label]),
        this.createElement('td', {}, [String(check.expected)]),
        this.createElement('td', {}, [String(check.actual)]),
      ]));
      table.appendChild(this.createElement('tbody', {}, rows));
      panel.appendChild(table);
      panel.appendChild(this.createElement('p', { class: result.allPassed ? 'help-text' : 'help-text settings__warn' }, [
        result.allPassed ? t('settings.demo.verified') : t('settings.demo.incomplete'),
      ]));
      if (!result.sourcePack?.available) {
        panel.appendChild(this.createElement('p', { class: 'help-text settings__warn' }, [
          t('settings.demo.sourceMissing'),
        ]));
      } else if (result.sourcePack) {
        panel.appendChild(this.createElement('p', { class: 'help-text' }, [
          t('settings.demo.sourceVerified', {
            students: result.sourcePack.students,
            questions: result.sourcePack.keyQuestions,
          }),
        ]));
      }
      if (result.status !== 'complete') {
        panel.appendChild(this.createElement('p', { class: 'help-text settings__warn' }, [
          t('settings.demo.partial', { stages: (result.completedStages || []).length }),
        ]));
      }
    } catch (err) {
      panel.textContent = `${t('settings.demo.statusError')} ${err.message}`;
    }
  }

  async refreshDemoStatus() {
    const el = this._demoStatusEl;
    if (!el) return;
    try {
      const { getDemoStatus } = await import('../services/demo-school-seed.js');
      const info = await getDemoStatus({ records: this.app.records, store: this.app.store });
      if (!info.loaded) {
        el.textContent = t('settings.demo.notLoaded');
        return;
      }
      el.textContent = t('settings.demo.summary', {
        students: info.counts.students ?? 0,
        classes: info.counts.classes ?? 0,
        exams: info.counts.exams ?? 0,
        results: info.counts.results ?? 0,
      });
    } catch (err) {
      el.textContent = `${t('settings.demo.statusError')} ${err.message}`;
    }
  }

  _deliverySection() {
    const relay = this.app.settings.deliveryRelay ?? {};
    const warning = document.createElement('p');
    warning.className = 'help-text settings__warn';
    warning.textContent = t('settings.relay.warning');

    const enabled = document.createElement('input');
    enabled.type = 'checkbox';
    enabled.id = 'relay-enabled';
    enabled.checked = relay.enabled === true;

    const endpoint = document.createElement('input');
    endpoint.type = 'url';
    endpoint.id = 'relay-endpoint';
    endpoint.className = 'field__control';
    endpoint.placeholder = 'https://relay.example.edu/deliver';
    endpoint.value = relay.endpoint ?? '';
    endpoint.setAttribute('aria-label', t('settings.relay.endpoint'));

    const token = document.createElement('input');
    token.type = 'password';
    token.id = 'relay-token';
    token.className = 'field__control';
    token.autocomplete = 'new-password';
    token.placeholder = t('settings.relay.tokenPlaceholder');
    token.setAttribute('aria-label', t('settings.relay.token'));

    const status = document.createElement('div');
    status.className = 'settings__status';
    status.id = 'relay-status';
    this._relayStatusEl = status;

    const save = this.button(t('settings.relay.save'), 'btn btn--primary', () => {
      void this._saveDeliveryRelay(enabled, endpoint, token);
    });
    const rotate = this.button(t('settings.relay.rotate'), 'btn btn--ghost', () => {
      void this._rotateRelayToken();
    });

    this._refreshRelayStatus();
    return this._section('settings.relay', [
      warning,
      this._checkboxRow('settings.relay.enable', enabled),
      this._deliveryField('settings.relay.endpoint', endpoint),
      this._deliveryField('settings.relay.token', token),
      status,
      save,
      rotate,
    ]);
  }

  _deliveryField(labelKey, control) {
    return this.createElement('div', { class: 'field__control-wrap' }, [
      this.createElement('label', { class: 'field__label' }, [t(labelKey)]),
      control,
    ]);
  }

  _checkboxRow(labelKey, control) {
    return this.createElement('div', { class: 'field__control-wrap' }, [
      this.createElement('label', { class: 'field__label' }, [
        control,
        ` ${t(labelKey)}`,
      ]),
    ]);
  }

  _refreshRelayStatus() {
    if (!this._relayStatusEl) return;
    const relay = this.app.settings.deliveryRelay ?? {};
    const tokenState = relay.token ? t('settings.relay.tokenConfigured') : t('settings.relay.tokenMissing');
    const enabledState = relay.enabled ? t('settings.relay.enabled') : t('settings.relay.disabled');
    this._relayStatusEl.textContent = `${enabledState} · ${tokenState}`;
  }

  async _saveDeliveryRelay(enabled, endpoint, token) {
    const current = this.app.settings.deliveryRelay ?? {};
    const next = {
      enabled: enabled.checked === true,
      endpoint: endpoint.value.trim(),
      token: token.value ? token.value : (current.token ?? ''),
    };
    if (next.enabled) {
      const { evaluateRelayConfig } = await import('../services/delivery-relay.js');
      const evaluation = evaluateRelayConfig(next);
      if (!evaluation.ok) {
        this.app.toast?.(t('settings.relay.invalid', { code: evaluation.code }));
        return;
      }
    }
    await this.app.updateSettings({ deliveryRelay: next });
    token.value = '';
    this._refreshRelayStatus();
    this.app.toast?.(t('settings.relay.saved'));
  }

  async _rotateRelayToken() {
    const current = this.app.settings.deliveryRelay ?? {};
    await this.app.updateSettings({ deliveryRelay: { ...current, token: '' } });
    const token = this.root.querySelector('#relay-token');
    if (token) token.value = '';
    this._refreshRelayStatus();
    this.app.toast?.(t('settings.relay.rotated'));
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
