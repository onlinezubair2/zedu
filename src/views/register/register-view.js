// src/views/register/register-view.js
// Student register (P0.5): for a class, list each enrolled student together with
// their subjects and a status <select> per enrolment. Changes call
// app.updateEnrolmentStatus(roll, subjectId, status). Class is identified by the
// classId query param: /register/register?classId=<id>.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { registerPage, registerSubNav, section, emptyState, statusSelect } from './register-ui.js';

export default class RegisterView extends View {
  render() {
    const { article, body } = registerPage({
      title: t('register.register'),
      subtitle: t('register.register.subtitle'),
    });

    const subNav = registerSubNav({ routeTo: (href) => this.app.routeTo(href), current: this.ctx.routeName });
    body.append(subNav);

    const classId = this.ctx.query.classId;
    if (!classId) {
      body.append(emptyState(t('register.register.noEnrolments')));
      return article;
    }

    void this.load(classId, body);
    return article;
  }

  async load(classId, body) {
    const records = this.app.records;
    if (!records) {
      body.append(emptyState(t('register.register.noEnrolments')));
      return;
    }

    try {
      const [students, enrolments] = await Promise.all([
        records.getStudentsByClass(classId),
        records.getEnrolments(),
      ]);

    if (students.length === 0) {
      body.append(section(t('register.register'), [emptyState(t('register.class.studentsEmpty'))]));
      return;
    }

    const rows = students.map((student) =>
      this.createElement('tr', {}, [
        this.createElement('td', {}, [String(student.name ?? '')]),
        this.createElement('td', {}, [
          this.registrationCell(student, enrolments),
        ]),
      ]),
    );

    const table = this.createElement('table', { class: 'register__table register__grid' }, [
      this.createElement('thead', {}, [
        this.createElement('tr', {}, [
          this.createElement('th', {}, [t('register.form.name')]),
          this.createElement('th', {}, [t('register.register.status')]),
        ]),
      ]),
      this.createElement('tbody', {}, rows),
    ]);

    body.append(section(t('register.register'), [table]));
    } catch (err) {
      body.append(emptyState(`Error: ${err.message}`));
    }
  }

  registrationCell(student, enrolments) {
    const my = enrolments.filter((enrolment) => enrolment.studentId === student.id);

    if (my.length === 0) {
      return this.createElement('td', { class: 'register__cell-empty' }, [t('register.profile.noEnrolments')]);
    }

    const cells = my.map((enrolment) =>
      statusSelect({
        current: enrolment.status,
        onChange: (status) =>
          void this.app.updateEnrolmentStatus(student.roll, enrolment.subjectId, status),
      }),
    );

    return this.createElement('td', { class: 'register__cell-enrolments' }, cells);
  }
}
