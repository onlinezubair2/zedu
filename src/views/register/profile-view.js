// src/views/register/profile-view.js
// Student profile (P0.5): a student's enrolments with a status <select> per
// enrolment. The student is identified by the roll query param:
// /register/profile?roll=XXXXXX.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { registerPage, section, emptyState, statusSelect } from './register-ui.js';

export default class ProfileView extends View {
  render() {
    const { article, actions, body } = registerPage({ title: t('register.profile') });

    if (this.ctx.routeName === 'register/profile') {
      actions.appendChild(this.backButton());
    }

    const roll = this.ctx.query.roll;
    if (!roll) {
      body.append(emptyState(t('register.profile.noEnrolments')));
      return article;
    }

    void this.load(roll, body);
    return article;
  }

  backButton() {
    return this.button(t('register.profile.back'), 'btn', () => this.app.routeTo('/register/classes'));
  }

  button(labelText, className, onClick) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = className;
    el.textContent = labelText;
    el.addEventListener('click', onClick);
    return el;
  }

  async load(roll, body) {
    const records = this.app.records;
    if (!records) {
      body.append(emptyState(t('register.profile.noEnrolments')));
      return;
    }

    try {
      const [student, enrolments, subjects] = await Promise.all([
        records.getStudent(roll),
        records.getEnrolments(),
        records.getSubjects(),
      ]);

    if (!student) {
      body.append(emptyState(t('register.profile.noEnrolments')));
      return;
    }

    const subjectsById = new Map();
    for (const subject of subjects) {
      subjectsById.set(subject.id, subject);
    }

    const my = enrolments.filter((enrolment) => enrolment.studentId === student.id);

    // Read-only student details (optional import fields shown when present).
    const detailRows = [
      { key: 'register.import.colName', value: student.name },
      { key: 'register.import.colFirstName', value: student.firstName },
      { key: 'register.import.colLastName', value: student.lastName },
      { key: 'register.import.colSection', value: student.section },
      { key: 'register.import.colGender', value: student.gender },
      { key: 'register.import.colFather', value: student.fatherName },
      { key: 'register.import.colWhatsapp', value: student.fatherWhatsapp },
      { key: 'register.import.colEmail', value: student.guardianEmail },
    ].filter((r) => r.value !== undefined && r.value !== null && String(r.value).trim() !== '');

    if (detailRows.length > 0) {
      const dl = this.createElement('table', { class: 'register__table register__student-detail' }, [
        this.createElement('tbody', {}, detailRows.map((r) => this.createElement('tr', {}, [
          this.createElement('th', {}, [t(r.key)]),
          this.createElement('td', {}, [String(r.value)]),
        ]))),
      ]);
      body.append(section(t('register.profile'), [dl]));
    }

    if (my.length === 0) {
      body.append(section(t('register.profile.enrolments'), [emptyState(t('register.profile.noEnrolments'))]));
      return;
    }

    const rows = my.map((enrolment) => {
      const subject = subjectsById.get(enrolment.subjectId);
      const label = subject ? `${subject.name} (${subject.id})` : String(enrolment.subjectId);
      return this.createElement('tr', {}, [
        this.createElement('td', {}, [label]),
        this.createElement('td', {}, [
          statusSelect({
            current: enrolment.status,
            onChange: (status) =>
              void this.app.updateEnrolmentStatus(student.roll, enrolment.subjectId, status),
          }),
        ]),
      ]);
    });

    const table = this.createElement('table', { class: 'register__table register__enrolments' }, [
      this.createElement('thead', {}, [
        this.createElement('tr', {}, [
          this.createElement('th', {}, [t('register.subjects.title')]),
          this.createElement('th', {}, [t('register.register.status')]),
        ]),
      ]),
      this.createElement('tbody', {}, rows),
    ]);

    body.append(section(t('register.profile.enrolments'), [table]));
    } catch (err) {
      body.append(emptyState(`Error: ${err.message}`));
    }
  }
}
