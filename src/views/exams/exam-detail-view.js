// src/views/exams/exam-detail-view.js
// Exam detail view (P1.1): displays exam info and lists answer keys.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { createWorkflowBar } from '../../ui/workflow-bar.js';

export default class ExamDetailView extends View {
  render() {
    this._build();
    const examId = this.ctx.query?.id;
    if (examId) {
      void this._loadDetail(examId);
    } else {
      this.app.routeTo('/exams');
    }
    return this.root;
  }

  _workflowBar(examId) {
    return createWorkflowBar({
      examId,
      current: 'exam',
      onNavigate: (href) => this.app.routeTo(href),
    });
  }

  _build() {
    const examId = this.ctx.query?.id;
    const bar = this._workflowBar(examId);
    this.root = this.createElement('article', { class: 'view' }, [
        this.createElement('header', {}, [
          this.createElement('h1', {}, [t('exam.detail.title')]),
          this.backLink('/exams'),
        ]),
        this.createElement('div', { class: 'view__body' }, [
        bar,
        this.createElement('div', { class: 'exam-detail__info card' }, [this.loadingState(t('list.loading'))]),
        this.createElement('div', { class: 'exam-detail__keys card' }, [this.loadingState(t('list.loading'))]),
      ]),
    ]);
  }

  async _loadDetail(examId) {
    const infoEl = this.root.querySelector('.exam-detail__info');
    const keysEl = this.root.querySelector('.exam-detail__keys');

    try {
      const exams = await this.app.getAllExams();
      const exam = (exams || []).find((e) => e.id === examId);
      if (!exam) {
        infoEl.textContent = t('common.notFound');
        return;
      }

      infoEl.innerHTML = '';
      infoEl.appendChild(this.createElement('h2', {}, [exam.name || t('common.unnamed')]));
      infoEl.appendChild(this.createElement('p', {}, [t('exam.maxMarksWithValue', { max: exam.maxMarks ?? '?' })]));
      if (exam.classId) {
        infoEl.appendChild(this.createElement('p', {}, [t('exam.classIdWithValue', { classId: exam.classId })]));
      }
      if (exam.contextSnapshot && exam.contextSnapshot.context) {
        const c = exam.contextSnapshot.context;
        const parts = [
          c.subjectLabel || c.subjectCode,
          c.academicYear,
          c.semester ? `Sem ${c.semester}` : null,
        ].filter(Boolean);
        if (parts.length) {
          infoEl.appendChild(this.createElement('p', { class: 'exam-detail__context' }, [
            `${t('exam.context')}: ${parts.join(' · ')}`,
          ]));
        }
      }

      const keys = await this.app.listAnswerKeys(examId);
      this._renderKeys(keysEl, keys || [], exam);
    } catch (err) {
      infoEl.textContent = `Error: ${err.message}`;
    }
  }

  _renderKeys(container, keySets, exam) {
    container.innerHTML = '';

    if (!keySets || keySets.length === 0) {
      container.appendChild(this.createElement('div', { class: 'card__header' }, [
        this.createElement('h2', {}, [t('exam.detail.keySection')]),
        this.createElement('button', {
          class: 'btn btn--primary',
          onClick: () => this.app.routeTo(`/scan?examId=${exam.id}`),
        }, [t('exam.detail.scan')]),
        this.createElement('button', {
          class: 'btn',
          onClick: () => this.app.routeTo(`/sheets?examId=${exam.id}`),
        }, [t('sheet.generate')]),
        this.createElement('button', {
          class: 'btn',
          onClick: () => this.app.routeTo(`/exams/import?id=${exam.id}`),
        }, [t('exam.questionImport')]),
        this.createElement('button', {
          class: 'btn',
          onClick: () => this.app.routeTo(`/exams/review?id=${exam.id}`),
        }, [t('exam.questionReview')]),
      this.createElement('button', {
        class: 'btn',
        onClick: () => this.app.routeTo(`/results/analysis?examId=${exam.id}`),
      }, [t('analysis.open')]),
      this.createElement('button', {
        class: 'btn',
        disabled: true,
        title: t('exam.generateExamSoon'),
      }, [t('exam.generateExamSoon')]),
      ]));
      container.appendChild(this.createElement('p', { class: 'empty-state' }, [t('exam.detail.noKeys')]));
      const addBtn = this.createElement('button', {
        class: 'btn',
        onClick: () => this.app.routeTo(`/exams/key?id=${exam.id}`),
      }, [t('exam.detail.addKey')]);
      container.appendChild(addBtn);
      return;
    }

    container.appendChild(this.createElement('div', { class: 'card__header' }, [
      this.createElement('h2', {}, [t('exam.detail.keySection')]),
      this.createElement('button', {
        class: 'btn btn--primary',
        onClick: () => this.app.routeTo(`/scan?examId=${exam.id}`),
      }, [t('exam.detail.scan')]),
      this.createElement('button', {
        class: 'btn',
        onClick: () => this.app.routeTo(`/sheets?examId=${exam.id}`),
      }, [t('sheet.generate')]),
      this.createElement('button', {
        class: 'btn',
        onClick: () => this.app.routeTo(`/exams/import?id=${exam.id}`),
      }, [t('exam.questionImport')]),
      this.createElement('button', {
        class: 'btn',
        onClick: () => this.app.routeTo(`/exams/review?id=${exam.id}`),
      }, [t('exam.questionReview')]),
      this.createElement('button', {
        class: 'btn',
        onClick: () => this.app.routeTo(`/results/analysis?examId=${exam.id}`),
      }, [t('analysis.open')]),
      this.createElement('button', {
        class: 'btn',
        disabled: true,
        title: t('exam.generateExamSoon'),
      }, [t('exam.generateExamSoon')]),
    ]));
    container.appendChild(this.createElement('button', {
      class: 'btn',
      onClick: () => this.app.routeTo(`/exams/key?id=${exam.id}`),
    }, [t('exam.detail.addKey')]));

    const table = this.createElement('table', { class: 'key-list' });
    const thead = this.createElement('thead', {}, [
      this.createElement('tr', {}, [
        this.createElement('th', {}, [t('exam.detail.keySet')]),
        this.createElement('th', {}, [t('exam.detail.keyActions')]),
      ]),
    ]);
    table.appendChild(thead);

    const tbody = this.createElement('tbody');
    for (const key of keySets) {
      const actionsCell = this.createElement('td', {});
      actionsCell.appendChild(this.createElement('button', {
        class: 'btn',
        onClick: () => this.app.routeTo(`/results?examId=${exam.id}`),
      }, [t('exam.detail.viewResults')]));

      tbody.appendChild(this.createElement('tr', {}, [
        this.createElement('td', {}, [key.set || t('common.unnamed')]),
        actionsCell,
      ]));
    }
    table.appendChild(tbody);
    container.appendChild(table);
  }
}
