// src/views/teacher/teacher-profile-view.js
// Teacher profile + institutions + teaching assignments (integration plan
// Phase 2). Distinct from /register/profile (the student profile). All reads and
// writes go through the app controller; the view never touches IndexedDB.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { createAcademicAutocomplete } from '../../components/academic-autocomplete.js';

const COUNTRIES = [
  { code: 'PK', label: 'Pakistan' },
  { code: 'IN', label: 'India' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'US', label: 'United States' },
  { code: 'AE', label: 'United Arab Emirates' },
  { code: 'SA', label: 'Saudi Arabia' },
];

export default class TeacherProfileView extends View {
  render() {
    this.teacher = null;
    this.institutions = [];
    this.assignments = [];
    this.subjects = [];

    this.root = this.createElement('article', { class: 'view' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, [t('teacher.title')]),
        this.backLink('/'),
      ]),
      this.createElement('div', { class: 'view__body' }, [
        this.createElement('div', { class: 'teacher-profile card', id: 'teacher-profile' }, [this.loadingState(t('list.loading'))]),
        this.createElement('div', { class: 'teacher-institutions card', id: 'teacher-institutions' }),
        this.createElement('div', { class: 'teacher-assignments card', id: 'teacher-assignments' }),
      ]),
    ]);

    void this._load();
    return this.root;
  }

  async _load() {
    try {
      this.records = this.app.records;
      if (!this.records) {
        this.root.querySelector('#teacher-profile').textContent = t('teacher.noRecords');
        return;
      }
      const [teacher, institutions, assignments, subjects] = await Promise.all([
        this.app.getTeacher(),
        this.app.getInstitutions(),
        this.app.getTeachingAssignments(),
        this.records.getSubjects(),
      ]);
      this.teacher = teacher || { id: 'teacher-primary' };
      this.institutions = institutions || [];
      this.assignments = assignments || [];
      this.subjects = subjects || [];
      this._renderProfile();
      this._renderInstitutions();
      this._renderAssignments();
    } catch (err) {
      this.root.querySelector('#teacher-profile').textContent = `Error: ${err.message}`;
    }
  }

  // --- Profile -------------------------------------------------------------
  _renderProfile() {
    const el = this.root.querySelector('#teacher-profile');
    el.textContent = '';
    el.appendChild(this.createElement('h2', {}, [t('teacher.profile')]));

    const fields = [
      ['displayName', t('teacher.displayName'), this.teacher.displayName || this.teacher.name || ''],
      ['role', t('teacher.role'), this.teacher.role || ''],
      ['designation', t('teacher.designation'), this.teacher.designation || ''],
      ['email', t('teacher.email'), this.teacher.email || ''],
      ['phone', t('teacher.phone'), this.teacher.phone || ''],
    ];
    const inputs = {};
    for (const [key, label, value] of fields) {
      const input = this.createElement('input', {
        class: 'field__control', type: key === 'email' ? 'email' : 'text',
        'aria-label': label, value,
      });
      inputs[key] = input;
      el.appendChild(this.createElement('label', { class: 'field' }, [
        this.createElement('span', { class: 'field__label' }, [label]),
        input,
      ]));
    }

    const save = this.createElement('button', {
      type: 'button', class: 'btn btn--primary', id: 'teacher-save',
      onClick: async () => {
        const profile = {};
        for (const [key, input] of Object.entries(inputs)) profile[key] = input.value.trim();
        try {
          this.teacher = await this.app.saveTeacher({ ...this.teacher, ...profile, id: 'teacher-primary' });
          this.app.toast?.(t('teacher.saved'));
        } catch (err) {
          this.app.toast?.(`${t('teacher.saveError')} ${err.message}`);
        }
      },
    }, [t('action.save')]);
    el.appendChild(this.createElement('div', { class: 'form-actions' }, [save]));
  }

  // --- Institutions --------------------------------------------------------
  _renderInstitutions() {
    const el = this.root.querySelector('#teacher-institutions');
    el.textContent = '';
    el.appendChild(this.createElement('h2', {}, [t('teacher.institutions')]));

    if (this.institutions.length === 0) {
      el.appendChild(this.createElement('p', { class: 'empty-state' }, [t('teacher.noInstitutions')]));
    } else {
      const listEl = this.createElement('ul', { class: 'plain-list' }, this.institutions.map((inst) =>
        this.createElement('li', {}, [
          this.createElement('span', {}, [inst.name || inst.id]),
          this.createElement('span', { class: 'muted' }, [` — ${inst.countryCode || ''} ${inst.verificationStatus || ''}`]),
        ]),
      ));
      el.appendChild(listEl);
    }

    // Add-institution form.
    const nameInput = this.createElement('input', { class: 'field__control', placeholder: t('teacher.institutionName'), 'aria-label': t('teacher.institutionName') });
    const countrySelect = this.createElement('select', { class: 'field__control', 'aria-label': t('teacher.country') },
      COUNTRIES.map((c) => this.createElement('option', { value: c.code }, [c.label])));
    const cityInput = this.createElement('input', { class: 'field__control', placeholder: t('teacher.city'), 'aria-label': t('teacher.city') });

    const addBtn = this.createElement('button', {
      type: 'button', class: 'btn', id: 'add-institution',
      onClick: async () => {
        const name = nameInput.value.trim();
        if (!name) return;
        try {
          await this.app.saveInstitution({
            name,
            countryCode: countrySelect.value,
            countryLabel: COUNTRIES.find((c) => c.code === countrySelect.value)?.label || '',
            city: cityInput.value.trim(),
          });
          nameInput.value = '';
          cityInput.value = '';
          this.institutions = await this.app.getInstitutions();
          this._renderInstitutions();
          this._renderAssignments();
        } catch (err) {
          this.app.toast?.(`${t('teacher.saveError')} ${err.message}`);
        }
      },
    }, [t('teacher.addInstitution')]);

    el.appendChild(this.createElement('div', { class: 'form-row' }, [nameInput, countrySelect, cityInput, addBtn]));
  }

  // --- Assignments ---------------------------------------------------------
  _renderAssignments() {
    const el = this.root.querySelector('#teacher-assignments');
    el.textContent = '';
    el.appendChild(this.createElement('h2', {}, [t('teacher.assignments')]));

    if (this.assignments.length === 0) {
      el.appendChild(this.createElement('p', { class: 'empty-state' }, [t('teacher.noAssignments')]));
    } else {
      const instById = new Map(this.institutions.map((i) => [i.id, i]));
      el.appendChild(this.createElement('ul', { class: 'plain-list' }, this.assignments.map((a) => {
        const ctx = a.academicContext || {};
        const parts = [
          instById.get(a.institutionId)?.name || a.institutionId,
          ctx.subjectLabel || ctx.subjectCode,
          ctx.academicYear,
          ctx.semester ? `Sem ${ctx.semester}` : null,
        ].filter(Boolean);
        return this.createElement('li', {}, [`${a.label} — ${parts.join(' · ')}`]);
      })));
    }

    // Add-assignment form: institution autocomplete + label + subject + year.
    if (this.institutions.length === 0) {
      el.appendChild(this.createElement('p', { class: 'help-text' }, [t('teacher.needInstitution')]));
      return;
    }

    const selected = { institutionId: this.institutions[0].id, subjectCode: '' };
    const instAuto = createAcademicAutocomplete({
      candidates: this.institutions,
      labelOf: (i) => i.name,
      value: this.institutions[0].name,
      placeholder: t('teacher.institution'),
      onSelect: (i) => { selected.institutionId = i.id; },
    });

    const labelInput = this.createElement('input', { class: 'field__control', placeholder: t('teacher.assignmentLabel'), 'aria-label': t('teacher.assignmentLabel') });
    const subjectAuto = createAcademicAutocomplete({
      candidates: this.subjects,
      labelOf: (s) => `${s.code} ${s.name}`,
      placeholder: t('teacher.subject'),
      allowCustom: true,
      onSelect: (s) => { selected.subjectCode = s.code; selected.subjectLabel = s.name; },
      onCustom: (text) => { selected.subjectCode = ''; selected.subjectLabel = text; },
    });
    const yearInput = this.createElement('input', { class: 'field__control', placeholder: t('teacher.academicYear'), 'aria-label': t('teacher.academicYear') });
    const semInput = this.createElement('input', { class: 'field__control', type: 'number', min: 1, max: 12, placeholder: t('teacher.semester'), 'aria-label': t('teacher.semester') });

    const addBtn = this.createElement('button', {
      type: 'button', class: 'btn', id: 'add-assignment',
      onClick: async () => {
        const label = labelInput.value.trim() || subjectAuto ? (labelInput.value.trim() || t('teacher.assignmentLabel')) : '';
        try {
          await this.app.saveTeachingAssignment({
            institutionId: selected.institutionId,
            label,
            academicContext: {
              subjectCode: selected.subjectCode || null,
              subjectLabel: selected.subjectLabel || null,
              academicYear: yearInput.value.trim() || null,
              semester: semInput.value ? Number(semInput.value) : null,
            },
          });
          labelInput.value = '';
          yearInput.value = '';
          semInput.value = '';
          this.assignments = await this.app.getTeachingAssignments();
          this._renderAssignments();
        } catch (err) {
          this.app.toast?.(`${t('teacher.saveError')} ${err.message}`);
        }
      },
    }, [t('teacher.addAssignment')]);

    el.appendChild(this.createElement('div', { class: 'form-row' }, [
      instAuto.el, labelInput, subjectAuto.el, yearInput, semInput, addBtn,
    ]));
  }
}
