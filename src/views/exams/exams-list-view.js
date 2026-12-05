// src/views/exams/exams-list-view.js
// Exams list view (P1.1): displays all exams with create/edit/delete actions.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';

export default class ExamsListView extends View {
  render() {
    this._build();
    void this._loadExams();
    return this.root;
  }

  _build() {
    const header = this.createElement('header', {}, [
      this.createElement('h1', {}, [t('exam.title')]),
      this.createElement('p', { class: 'view__subtitle' }, [t('exam.subtitle')]),
    ]);

    const newBtn = this.createElement('button', {
      class: 'btn btn--primary',
      onClick: () => this.app.routeTo('/exams/create'),
    }, [t('exam.new')]);

    this.root = this.createElement('article', { class: 'view' }, [
      this.createElement('div', { class: 'view__header' }, [header, newBtn]),
      this.createElement('div', { class: 'view__body' }, [
        this.createElement('div', { class: 'exams__list' }, [this.loadingState(t('list.loading'))]),
      ]),
    ]);
  }

  async _loadExams() {
    const listEl = this.root.querySelector('.exams__list');
    if (!listEl) return;

    try {
      const exams = await this.app.getAllExams();
      this._renderList(listEl, exams || []);
    } catch (err) {
      listEl.textContent = `Error: ${err.message}`;
    }
  }

  _renderList(container, exams) {
    container.innerHTML = '';

    if (!exams || exams.length === 0) {
      container.appendChild(this.createElement('p', { class: 'empty-state' }, [t('exam.empty')]));
      return;
    }

    for (const exam of exams) {
      const card = this.createElement('div', {
        class: 'card exam-card clickable',
        onClick: () => this.app.routeTo(`/exams/detail?id=${exam.id}`),
      }, [
        this.createElement('div', { class: 'exam-card__header' }, [
          this.createElement('h3', {}, [exam.name || t('common.unnamed')]),
          this.createElement('span', { class: 'exam-card__marks' }, [t('exam.marksLabel', { max: exam.maxMarks ?? '?' })]),
        ]),
        exam.classId && this.createElement('p', { class: 'exam-card__class' }, [
          t('exam.classIdWithValue', { classId: exam.classId }),
        ]),
        exam.createdAt && this.createElement('p', { class: 'exam-card__date' }, [
          t('exam.createdWithValue', { date: new Date(exam.createdAt).toLocaleDateString() }),
        ]),
        this.createElement('div', { class: 'exam-card__actions' }, [
          this.createElement('button', {
            class: 'btn',
            onClick: (e) => {
              e.stopPropagation();
              this.app.routeTo(`/exams/edit?id=${exam.id}`);
            },
          }, [t('action.edit')]),
          this.createElement('button', {
            class: 'btn btn--danger',
            onClick: (e) => {
              e.stopPropagation();
              this._deleteExam(exam.id, exam.name);
            },
          }, [t('exam.delete')]),
        ]),
      ]);
      container.appendChild(card);
    }
  }

  async _deleteExam(id, name) {
    if (!confirm(t('exam.delete.confirm').replace('{name}', name))) {
      return;
    }
    try {
      await this.app.deleteExam(id);
      this.app.toast(t('exam.deleted'));
      void this._loadExams();
    } catch (err) {
      this.app.toast?.(`Error: ${err.message}`);
    }
  }
}
