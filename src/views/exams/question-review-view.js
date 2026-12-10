// src/views/exams/question-review-view.js
// Teacher question review (Rev4 Q1.4). Lists the exam's pending/approved/
// rejected questions, lets the teacher accept / reject / bulk-accept-clean, and
// shows validation + source provenance. Extends View; mutations via app.*.
//
// Conventions: textContent only; route-level lazy import.
import { View } from '../../utils/router.js';
import { createWorkflowBar } from '../../ui/workflow-bar.js';
import { t } from '../../utils/i18n.js';

const STATUS_FILTERS = ['all', 'pending', 'approved', 'rejected'];

export default class QuestionReviewView extends View {
  render() {
    this.examId = this.ctx.query?.id || null;
    this.questions = [];
    this.filter = 'all';
    if (!this.examId) {
      this.app.toast?.(t('questions.import.noExam'));
      void this.app.routeTo('/exams');
      return this.createElement('div');
    }
    this.root = this.createElement('article', { class: 'view question-review__view' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, [t('questions.review.title')]),
        this.backLink(`/exams/detail?id=${this.examId}`),
      ]),
      this.createElement('div', { class: 'view__body' }, [
        createWorkflowBar({ examId: this.examId, current: 'exam', onNavigate: (href) => this.app.routeTo(href) }),
        this._progressBar(),
        this._filterBar(),
        this.createElement('div', { id: 'q-review-actions', class: 'q-review__bulk' }),
        this.createElement('div', { id: 'q-review-list', class: 'q-review__list' }, [this.loadingState(t('list.loading'))]),
      ]),
    ]);
    void this._load();
    return this.root;
  }

  _progressBar() {
    this._progressEl = this.createElement('div', { class: 'q-review__progress' });
    return this._progressEl;
  }

  _filterBar() {
    const bar = this.createElement('div', { class: 'q-review__filters' });
    for (const f of STATUS_FILTERS) {
      bar.appendChild(this.createElement('button', {
        type: 'button', class: `btn btn--ghost q-review__filter${f === this.filter ? ' is-active' : ''}`,
        onClick: () => { this.filter = f; this._renderList(); },
      }, [f]));
    }
    this._filterBarEl = bar;
    return bar;
  }

  async _load() {
    try {
      this.questions = await this.app.getQuestionsByExam(this.examId) || [];
      this._renderBulk();
      this._renderProgress();
      this._renderList();
    } catch (err) {
      const list = this.root.querySelector('#q-review-list');
      if (list) list.textContent = `Error: ${err.message}`;
    }
  }

  _renderProgress() {
    if (!this._progressEl) return;
    const counts = { pending: 0, approved: 0, rejected: 0 };
    for (const q of this.questions) counts[q.status] = (counts[q.status] || 0) + 1;
    this._progressEl.textContent = `${t('questions.review.title')}: `
      + `approved ${counts.approved || 0} / pending ${counts.pending || 0} / rejected ${counts.rejected || 0}`
      + ` (total ${this.questions.length})`;
  }

  _renderBulk() {
    const box = this.root.querySelector('#q-review-actions');
    if (!box) return;
    box.textContent = '';
    const cleanPending = this.questions.filter((q) => q.status === 'pending');
    if (cleanPending.length === 0) return;
    box.appendChild(this.createElement('button', {
      type: 'button', class: 'btn btn--primary',
      onClick: () => this._bulkAccept(cleanPending),
    }, [`Accept all pending (${cleanPending.length})`]));
  }

  _renderList() {
    const list = this.root.querySelector('#q-review-list');
    if (!list) return;
    list.textContent = '';
    const shown = this.filter === 'all'
      ? this.questions
      : this.questions.filter((q) => q.status === this.filter);
    if (shown.length === 0) {
      list.appendChild(this.createElement('p', { class: 'empty-state' }, [`No ${this.filter} questions.`]));
      return;
    }
    for (const q of shown) list.appendChild(this._questionRow(q));
  }

  _questionRow(q) {
    const row = this.createElement('div', { class: `card q-review__item q-review__item--${q.status}`, dir: 'auto' });
    const stem = this.createElement('p', { class: 'q-review__stem' }, [q.stem || '(no stem)']);
    const meta = this.createElement('p', { class: 'q-review__meta help-text' }, [
      `${q.type} · ${q.status}${q.section ? ' · Section ' + q.section : ''}${q.rev ? ' · rev ' + q.rev : ''}`,
    ]);
    const options = this.createElement('ul', { class: 'q-review__options' });
    const answerIds = new Set(q.answerOptionIds || []);
    for (const o of q.options || []) {
      const isAns = answerIds.has(o.optionId);
      options.appendChild(this.createElement('li', { class: isAns ? 'is-answer' : '' }, [
        `${o.defaultLabel ? o.defaultLabel + '. ' : ''}${o.text}${isAns ? ' ✓' : ''}`,
      ]));
    }

    const actions = this.createElement('div', { class: 'form-actions' }, [
      this.createElement('button', {
        type: 'button', class: 'btn btn--primary', disabled: q.status === 'approved',
        onClick: () => this._setStatus(q, 'approved'),
      }, ['Accept']),
      this.createElement('button', {
        type: 'button', class: 'btn', disabled: q.status === 'rejected',
        onClick: () => this._setStatus(q, 'rejected'),
      }, ['Reject']),
      this.createElement('button', {
        type: 'button', class: 'btn btn--ghost', disabled: q.status !== 'rejected',
        onClick: () => this._setStatus(q, 'pending'),
      }, ['Undo']),
    ]);

    row.appendChild(stem);
    row.appendChild(meta);
    if ((q.options || []).length) row.appendChild(options);
    row.appendChild(actions);
    return row;
  }

  async _setStatus(q, status) {
    try {
      // Reuse persistence (rev bump happens for approved-content edits only;
      // a status-only change keeps content). createQuestion validates + saves.
      await this.app.createQuestion({ ...q, status });
      await this._load();
    } catch (err) {
      this.app.toast?.(`Update failed: ${err.message}`);
    }
  }

  async _bulkAccept(pending) {
    try {
      for (const q of pending) await this.app.createQuestion({ ...q, status: 'approved' });
      this.app.toast?.(`Accepted ${pending.length} question(s).`);
      await this._load();
    } catch (err) {
      this.app.toast?.(`Bulk accept failed: ${err.message}`);
    }
  }
}
