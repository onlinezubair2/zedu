// src/views/register/classes-view.js
// Classes list (P0.5): every class in the register, with its semester, section
// and student count, plus an inline form to add a class. Opening a class link
// navigates to /register/class?classId=<id>.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { registerPage, registerSubNav, section, emptyState, button } from './register-ui.js';

export default class ClassesView extends View {
  render() {
    const { article, actions, body } = registerPage({
      title: t('register.classes'),
      subtitle: t('register.classes.subtitle'),
    });

    body.append(registerSubNav({ routeTo: (href) => this.app.routeTo(href), current: this.ctx.routeName }));
    this._actions = actions;
    void this.load(body);
    return article;
  }

  async load(body) {
    if (!this._content) {
      this._content = this.createElement('div', { class: 'register__content' });
      body.append(this._content);
    } else {
      this._content.replaceChildren();
    }

    const records = this.app.records;
    if (!records) {
      this._content.append(emptyState(t('register.classes.empty')));
      return;
    }

    const [classes, students] = await Promise.all([records.getClasses(), records.getStudents()]);
    const counts = new Map();
    for (const student of students) {
      counts.set(student.classId, (counts.get(student.classId) ?? 0) + 1);
    }

    const cards = classes.map((klass) =>
      this.classCard(klass, (counts.get(klass.id) ?? 0)),
    );
    this._content.append(section(t('register.classes'), cards.length ? cards : [emptyState(t('register.classes.empty'))]));

    if (!this._form && this._actions) {
      this._form = this.buildForm();
      this._form.hidden = true;
      this._actions.appendChild(button(t('register.form.addClass'), 'btn', () => this.toggleForm()));
      body.append(this._form);
    }
  }

  classCard(klass, studentCount) {
    const card = this.createElement('a', {
      class: 'register__card card',
      href: `/register/class?classId=${encodeURIComponent(klass.id)}`,
    }, [
      this.createElement('div', { class: 'register__card-title' }, [String(klass.name)]),
      this.createElement('div', { class: 'register__card-meta' }, [
        `${t('register.classes.semester')}: ${klass.semester ?? '—'} · ${t('register.classes.section')}: ${klass.section ?? '—'}`,
      ]),
      this.createElement('div', { class: 'register__card-count' }, [
        `${t('register.classes.students')}: ${studentCount}`,
      ]),
    ]);
    this._on(card, 'click', (event) => {
      event.preventDefault();
      this.app.routeTo(card.href);
    });
    return card;
  }

  buildForm() {
    const name = document.createElement('input');
    name.type = 'text';
    name.className = 'field__control';
    name.placeholder = t('register.form.name');
    name.setAttribute('aria-label', t('register.form.name'));

    const semester = document.createElement('input');
    semester.type = 'number';
    semester.min = '1';
    semester.max = '8';
    semester.className = 'field__control';
    semester.placeholder = t('register.classes.semester');
    semester.setAttribute('aria-label', t('register.classes.semester'));

    const sectionInput = document.createElement('input');
    sectionInput.type = 'text';
    sectionInput.className = 'field__control';
    sectionInput.placeholder = t('register.classes.section');
    sectionInput.setAttribute('aria-label', t('register.classes.section'));

    const add = button(t('register.form.addClass'), 'btn btn--primary', () => {
      if (!name.value.trim()) {
        this.app.toast?.(t('register.validation.nameRequired'));
        name.focus();
        return;
      }
      void this.app.addClass({
        name: name.value,
        semester: semester.value ? Number(semester.value) : null,
        section: sectionInput.value || null,
      }).then(() => {
        name.value = '';
        semester.value = '';
        sectionInput.value = '';
        void this.load(this._content.parentNode);
      });
    });
    return this.createElement('form', {
      class: 'register__form',
      onsubmit: (event) => event.preventDefault(),
    }, [name, semester, sectionInput, add]);
  }

  toggleForm() {
    if (this._form) {
      this._form.hidden = !this._form.hidden;
    }
  }
}
