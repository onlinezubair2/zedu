// src/views/register/subjects-view.js
// Subjects list (P0.5): the seeded Pharm.D. curriculum, grouped by semester,
// showing each subject's code, name and credits. Reads this.app.records.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { registerPage, registerSubNav, section, emptyState } from './register-ui.js';

export default class SubjectsView extends View {
  render() {
    const { article, body } = registerPage({
      title: t('register.subjects'),
      subtitle: t('register.subjects.subtitle'),
    });

    const subNav = registerSubNav({ routeTo: (href) => this.app.routeTo(href), current: this.ctx.routeName });
    body.append(subNav);

    void this.load(body);
    return article;
  }

  async load(body) {
    const records = this.app.records;
    if (!records) {
      body.append(emptyState(t('register.subjects.subtitle')));
      return;
    }

    const subjects = await records.getSubjects();
    if (subjects.length === 0) {
      body.append(section(t('register.subjects'), [emptyState(t('register.subjects.subtitle'))]));
      return;
    }

    const grouped = new Map();
    for (const subject of subjects) {
      const semesterNumber = Number(subject.semesterNumber ?? 0);
      if (!grouped.has(semesterNumber)) {
        grouped.set(semesterNumber, []);
      }
      grouped.get(semesterNumber).push(subject);
    }

    const semesters = [...grouped.keys()].sort((a, b) => a - b);
    const semestersNodes = semesters.map((semesterNumber) =>
      this.semesterColumn(semesterNumber, grouped.get(semesterNumber)),
    );

    body.append(section(t('register.subjects'), semestersNodes));
  }

  semesterColumn(semesterNumber, semesterSubjects) {
    const title = t('register.subjects.semester', { number: semesterNumber });
    return this.createElement('div', { class: 'register__semester' }, [
      this.createElement('h3', { class: 'register__semester-title' }, [title]),
      this.createElement('ul', { class: 'register__subject-list' }, semesterSubjects.map((subject) =>
        this.createElement('li', { class: 'register__subject' }, [
          this.createElement('span', { class: 'register__subject-code' }, [String(subject.id ?? subject.code)]),
          this.createElement('span', { class: 'register__subject-name' }, [String(subject.name ?? '')]),
          this.createElement('span', { class: 'register__subject-credits' }, [
            t('register.subjects.credits', { credits: subject.credits ?? '—' }),
          ]),
        ]),
      )),
    ]);
  }
}
