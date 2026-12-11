// src/views/scan/scan-review-view.js
// Review queue UI and status gating (P2.7). Shows one review item at a time:
// the question/option, its fill ratio and confidence, the review reason, and
// accept / mark-empty / reject actions with keyboard flow. Also provides the
// audit tab (D-022): a seeded sample of auto-accepted marks for confirmation.
//
// Convention: extends View; textContent only; mutations via app; no innerHTML.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { resolveReviewItem, resultStatus } from '../../services/results.js';
import { REVIEW_REASONS } from '../../services/mark-confidence.js';
import { buildReviewExport, serializeReviewExport, reviewExportFileName } from '../../services/review-export.js';
import { downloadBlob } from '../../services/download.js';
import { createWorkflowBar } from '../../ui/workflow-bar.js';

const REASON_KEY = {
  [REVIEW_REASONS.AMBIGUOUS_MARGIN]: 'review.reason.ambiguousMargin',
  [REVIEW_REASONS.BAND_REVIEW]: 'review.reason.bandReview',
  [REVIEW_REASONS.FAINT_OR_UNREAD]: 'review.reason.faintOrUnread',
  [REVIEW_REASONS.DIFFUSE_OR_SMUDGE]: 'review.reason.diffuseOrSmudge',
  [REVIEW_REASONS.DEGENERATE_THRESHOLD]: 'review.reason.degenerateThreshold',
  [REVIEW_REASONS.NON_PLANAR_SUSPECT]: 'review.reason.nonPlanarSuspect',
  [REVIEW_REASONS.SET_UNKNOWN]: 'review.reason.setUnknown',
  [REVIEW_REASONS.DIGIT_AMBIGUOUS]: 'review.reason.digitAmbiguous',
  [REVIEW_REASONS.DIGIT_GAP]: 'review.reason.digitGap',
  [REVIEW_REASONS.UNATTEMPTED_RATE_OUTLIER]: 'review.reason.unattemptedOutlier',
  [REVIEW_REASONS.NEAR_BLANK_SHEET]: 'review.reason.nearBlankSheet',
  [REVIEW_REASONS.ROLL_FORMAT_MISMATCH]: 'review.reason.rollFormatMismatch',
  [REVIEW_REASONS.MODEL_UNAVAILABLE_OFFLINE]: 'review.reason.modelUnavailable',
};

export default class ScanReviewView extends View {
  render() {
    this.result = this._resultFromContext();
    this.auditLog = [];
    this._navExamId = this.ctx && this.ctx.query ? (this.ctx.query.examId || null) : null;

    this.root = this.createElement('article', { class: 'view' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, [t('review.title')]),
        this.backLink(this._navExamId ? `/results?examId=${this._navExamId}` : '/results'),
        this.createElement('nav', { class: 'view__sheet' }, [
          this.buildSheetLink(),
        ]),
      ]),
      this.createElement('div', { class: 'view__body' }, [
        createWorkflowBar({
          examId: this._navExamId,
          current: 'review',
          hasReviewContext: Boolean(this.result),
          onNavigate: (href) => this.app.routeTo(href),
        }),
        this.createElement('div', { class: 'tabs' }, [
          this._tabButton(t('review.tab.queue'), true, () => this._showQueue()),
          this._tabButton(t('review.tab.audit'), false, () => this._showAudit()),
        ]),
        this.createElement('div', { class: 'review-panel', id: 'review-panel' }),
      ]),
    ]);

    if (!this.result) {
      this._panel().appendChild(
        this.createElement('p', { class: 'empty-state' }, [t('review.noResult')]),
      );
      return this.root;
    }

    this._showQueue();
    return this.root;
  }

  _resultFromContext() {
    // A result can be supplied directly (tests / navigation state) or by id.
    if (this.ctx && this.ctx.state && this.ctx.state.result) return this.ctx.state.result;
    return this._providedResult || null;
  }

  setResult(result) {
    this._providedResult = result;
    return this;
  }

  buildSheetLink() {
    const href = this._navExamId ? `/sheets?examId=${this._navExamId}` : '/exams';
    return this.createElement('a', {
      class: 'link',
      href,
      onClick: (event) => {
        event.preventDefault();
        this.app.routeTo(href);
      },
    }, [t('result.detail.sheetDetail')]);
  }

  _tabButton(label, active, onClick) {
    const btn = this.createElement('button', {
      class: `tab${active ? ' is-active' : ''}`,
      type: 'button',
      onClick,
    }, [label]);
    return btn;
  }

  _panel() {
    return this.root.querySelector('#review-panel');
  }

  _openItems() {
    return (this.result?.reviewItems || []).filter((i) => i && i.state !== 'resolved');
  }

  _showQueue() {
    const panel = this._panel();
    if (!panel) return;
    panel.textContent = '';

    const open = this._openItems();
    if (open.length === 0) {
      panel.appendChild(this.createElement('p', { class: 'empty-state' }, [t('review.allResolved')]));
      this._renderGate(panel);
      return;
    }

    const summary = this.createElement('p', { class: 'review-count' }, [
      t('review.remaining', { count: open.length }),
    ]);
    panel.appendChild(summary);

    for (const item of open) {
      panel.appendChild(this._itemCard(item));
    }
    this._renderGate(panel);
  }

  _itemCard(item) {
    const reasonLabel = REASON_KEY[item.reason] ? t(REASON_KEY[item.reason]) : String(item.reason || '');
    const card = this.createElement('div', { class: 'review-item card' }, [
      this.createElement('div', { class: 'review-item__head' }, [
        this.createElement('strong', {}, [t('review.question', { id: item.questionId ?? '?' })]),
        this.createElement('span', { class: 'review-reason' }, [reasonLabel]),
      ]),
    ]);

    if (item.option) {
      card.appendChild(this.createElement('p', {}, [t('review.option', { option: item.option })]));
    }
    if (typeof item.fillRatio === 'number') {
      card.appendChild(this.createElement('p', {}, [t('review.fill', { fill: item.fillRatio.toFixed(3) })]));
    }
    if (typeof item.confidence === 'number' && item.confidence > 0) {
      card.appendChild(this.createElement('p', {}, [t('review.confidence', { confidence: item.confidence.toFixed(2) })]));
    }

    const actions = this.createElement('div', { class: 'review-item__actions form-actions' }, [
      this._action(t('review.accept'), 'btn btn--primary', () => this._resolve(item, 'accepted')),
      this._action(t('review.markEmpty'), 'btn', () => this._resolve(item, 'marked-empty')),
      this._action(t('review.reject'), 'btn', () => this._resolve(item, 'rejected')),
    ]);
    card.appendChild(actions);
    return card;
  }

  _action(label, cls, onClick) {
    return this.createElement('button', { type: 'button', class: cls, onClick }, [label]);
  }

  async _resolve(item, decision) {
    // Every human decision is logged (metric feed, D-022).
    this.auditLog.push({
      reviewItemId: item.id,
      questionId: item.questionId,
      option: item.option ?? null,
      decision,
      source: 'review',
      at: Date.now(),
    });
    this.result = resolveReviewItem(this.result, item.id);
    try {
      if (this.result?.id && typeof this.app.updateResult === 'function') {
        await this.app.updateResult(this.result);
      }
    } catch (err) {
      this.app.toast?.(`${t('review.saveFailed')} ${err.message}`);
    }
    this.app.bus?.emit?.('review:changed', { reviewItemId: item.id, decision });
    this._showQueue();
  }

  _renderGate(panel) {
    const status = resultStatus(this.result);
    const complete = status === 'complete';
    const gate = this.createElement('div', { class: 'review-gate' }, [
      this.createElement('p', { class: `review-status status-${complete ? 'complete' : 'pending'}` }, [
        complete ? t('review.status.complete') : t('review.status.pending'),
      ]),
    ]);
    const exportBtn = this.createElement('button', {
      type: 'button',
      class: 'btn btn--primary',
      disabled: !complete,
      onClick: () => this._export(),
    }, [t('review.exportAudit')]);
    if (!complete) exportBtn.setAttribute('disabled', 'disabled');
    gate.appendChild(exportBtn);
    panel.appendChild(gate);
  }

  async _resolveExam() {
    const examId = this.result?.examId ?? this._navExamId;
    if (!examId) return { id: null, name: '' };
    try {
      const exams = await this.app.getAllExams?.() ?? [];
      return (exams || []).find((exam) => exam.id === examId) ?? { id: examId, name: '' };
    } catch {
      return { id: examId, name: '' };
    }
  }

  _downloadReviewExport(text, filename) {
    downloadBlob(new Blob([text], { type: 'application/json;charset=utf-8;' }), filename);
  }

  async _export() {
    if (!this.result) {
      this.app.toast?.(t('review.noResult'));
      return;
    }
    if (resultStatus(this.result) !== 'complete') {
      this.app.toast?.(t('review.exportBlocked'));
      return;
    }
    try {
      const exam = await this._resolveExam();
      const payload = buildReviewExport({
        result: this.result,
        exam,
        auditLog: this.auditLog,
      });
      const text = serializeReviewExport(payload);
      const filename = reviewExportFileName({
        examId: payload.exam?.id ?? this.result.examId,
        roll: payload.result?.rollNumber ?? this.result.rollNumber,
      });
      this._downloadReviewExport(text, filename);
      this.app.toast?.(t('review.exported', { filename }));
    } catch (err) {
      this.app.toast?.(`${t('review.exportFailed')} ${err.message}`);
    }
  }

  _showAudit() {
    const panel = this._panel();
    if (!panel) return;
    panel.textContent = '';
    const sampled = (this.result?.reads || []).filter((r) => r && r.auditSample);
    panel.appendChild(this.createElement('p', { class: 'review-count' }, [
      t('review.auditCount', { count: sampled.length }),
    ]));
    for (const r of sampled) {
      panel.appendChild(
        this.createElement('div', { class: 'review-item card' }, [
          this.createElement('strong', {}, [t('review.question', { id: r.questionId ?? '?' })]),
          this.createElement('span', {}, [t('review.option', { option: r.option })]),
          this.createElement('div', { class: 'form-actions' }, [
            this._action(t('review.confirm'), 'btn btn--primary', () => this._audit(r, false)),
            this._action(t('review.correct'), 'btn', () => this._audit(r, true)),
          ]),
        ]),
      );
    }
  }

  _audit(read, corrected) {
    this.auditLog.push({
      questionId: read.questionId,
      option: read.option,
      decision: corrected ? 'corrected' : 'confirmed',
      source: 'audit-sample',
      at: Date.now(),
    });
    this.app.toast?.(t('review.auditLogged'));
  }
}
