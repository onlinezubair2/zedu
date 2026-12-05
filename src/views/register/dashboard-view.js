// src/views/register/dashboard-view.js
// Register dashboard (P0.5): an overview of the register — counts for classes,
// students, subjects and enrolments, plus quick links into the class and
// subject pages. Reads this.app.records; navigation via app.routeTo().

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { registerPage, registerSubNav, section, emptyState } from './register-ui.js';

export default class DashboardView extends View {
  render() {
    const { article, body } = registerPage({
      title: t('register.dashboard'),
      subtitle: t('register.dashboard.tagline'),
    });

    const subNav = registerSubNav({ routeTo: (href) => this.app.routeTo(href), current: this.ctx.routeName });
    body.append(subNav);

    void this.load(body);
    return article;
  }

  async load(body) {
    const records = this.app.records;
    if (!records) {
      body.append(emptyState(t('register.summary.empty')));
      return;
    }

    try {
      const [classes, students, subjects, enrolments] = await Promise.all([
        records.getClasses(),
        records.getStudents(),
        records.getSubjects(),
        records.getEnrolments(),
      ]);

    const stats = [
      ['register.summary.classes', classes.length],
      ['register.summary.students', students.length],
      ['register.summary.subjects', subjects.length],
      ['register.summary.enrolments', enrolments.length],
    ];

    const grid = this.createElement('div', { class: 'register__grid grid grid--4' }, stats.map(([labelKey, count]) =>
      this.createElement('div', { class: 'register__stat card' }, [
        this.createElement('div', { class: 'register__stat-count' }, [String(count)]),
        this.createElement('div', { class: 'register__stat-label' }, [t(labelKey)]),
      ]),
    ));
    body.append(section(t('register.dashboard'), [grid]));

    const quick = this.createElement('div', { class: 'register__grid grid grid--2' }, [
      this.linkCard(t('register.classes'), '/register/classes'),
      this.linkCard(t('register.subjects'), '/register/subjects'),
    ]);
    body.append(section(t('register.quick'), [quick]));
    } catch (err) {
      body.append(emptyState(`Error: ${err.message}`));
    }
  }

  linkCard(labelText, href) {
    const card = this.createElement('a', { class: 'register__card card', href }, [
      this.createElement('h3', {}, [labelText]),
    ]);
    this._on(card, 'click', (event) => {
      event.preventDefault();
      this.app.routeTo(href);
    });
    return card;
  }
}
