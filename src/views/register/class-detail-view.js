// src/views/register/class-detail-view.js
// Class detail (P0.5): a class header (name, semester, section), the roster of
// students, and a link into the register grid. The class is identified by the
// classId query param: /register/class?classId=<id>.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { registerPage, section, emptyState, button } from './register-ui.js';

export default class ClassDetailView extends View {
  render() {
    const { article, actions, body } = registerPage({ title: t('register.class') });

    const classId = this.ctx.query.classId;
    if (!classId) {
      body.append(emptyState(t('register.classes.empty')));
      return article;
    }

    this._actions = actions;
    void this.load(classId, body);
    return article;
  }

  async load(classId, body) {
    const records = this.app.records;
    if (!records) {
      body.append(emptyState(t('register.classes.empty')));
      return;
    }

    try {
      const [klass, students] = await Promise.all([
        records.getClass(classId),
        records.getStudentsByClass(classId),
      ]);

    if (!klass) {
      body.append(emptyState(t('register.classes.empty')));
      return;
    }

    const subtitle = `${t('register.classes.semester')}: ${klass.semester ?? '—'} · ${t('register.classes.section')}: ${klass.section ?? '—'}`;
    this._actions.appendChild(button(t('register.class.open'), 'btn', () =>
      this.app.routeTo(`/register/register?classId=${encodeURIComponent(classId)}`),
    ));
    this._actions.appendChild(button(t('register.import.title'), 'btn btn--primary', () =>
      this.app.routeTo(`/register/import?classId=${encodeURIComponent(classId)}`),
    ));

    const header = this.createElement('header', { class: 'register__detail' }, [
      this.createElement('h1', {}, [String(klass.name)]),
      this.createElement('p', { class: 'register__subtitle' }, [subtitle]),
    ]);
    body.append(header);

    if (students.length === 0) {
      body.append(section(t('register.class.students'), [emptyState(t('register.class.studentsEmpty'))]));
      return;
    }

    const rows = students.map((student) => {
      // Prefer First + Last Name when both are present; else fall back to Name.
      const displayName = (student.firstName || student.lastName)
        ? `${student.firstName ?? ''} ${student.lastName ?? ''}`.trim()
        : String(student.name ?? '');
      return this.createElement('tr', {}, [
        this.createElement('td', {}, [String(student.roll ?? student.id)]),
        this.createElement('td', {}, [displayName]),
        this.createElement('td', {}, [
          this.createElement('a', {
            class: 'register__card',
            href: `/register/profile?roll=${encodeURIComponent(student.id)}`,
          }, [t('register.profile')]),
        ]),
      ]);
    });

    const table = this.createElement('table', { class: 'register__table register__roster' }, [
      this.createElement('thead', {}, [
        this.createElement('tr', {}, [
          this.createElement('th', {}, [t('register.form.roll')]),
          this.createElement('th', {}, [t('register.form.name')]),
          this.createElement('th', {}, [t('register.profile.enrolments')]),
        ]),
      ]),
      this.createElement('tbody', {}, rows),
    ]);
    body.append(section(t('register.class.students'), [table]));
    } catch (err) {
      body.append(emptyState(`Error: ${err.message}`));
    }
  }
}
