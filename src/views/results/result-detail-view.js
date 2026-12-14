// src/views/results/result-detail-view.js
// Individual student result detail view (P1.2).

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { createWorkflowBar } from '../../ui/workflow-bar.js';
import { buildResultCardPDF, annotationQuestions } from '../../services/reports.js';
import { buildReportModel, buildReportModels } from '../../services/report-model.js';
import { downloadBlob } from '../../services/download.js';
import { studentCardFilename } from '../../services/result-card.js';
import { loadLogoPngDataUrl } from '../../services/branding-image.js';
import { buildResultHTMLCard, toCardResult } from '../../services/delivery-html.js';
import { shareResultFile } from '../../services/share-result.js';
import { drawAnswerSheetAnnotation } from '../../services/report_charts.js';

export default class ResultDetailView extends View {
  render() {
    this._build();
    const resultId = this.ctx.query?.id;
    if (resultId) {
      void this._loadResult(resultId);
    } else {
      this.app.toast?.('Missing resultId parameter');
      this.app.routeTo('/results');
    }
    return this.root;
  }

  _build() {
    this._navExamId = this.ctx.query?.examId || null;
    this.root = this.createElement('article', { class: 'view' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, [t('result.detail')]),
        this.createElement('nav', { class: 'view__back' }, [
          this.backLink(this._navExamId ? `/exams/detail?id=${this._navExamId}` : '/exams'),
        ]),
        this.createElement('nav', { class: 'view__sheet' }, [
          this.buildSheetLink(),
        ]),
      ]),
      this.createElement('div', { class: 'view__body' }, [
        createWorkflowBar({ examId: this._navExamId, current: 'results', onNavigate: (href) => this.app.routeTo(href) }),
        this.createElement('div', { class: 'form-actions' }, [
          this.createElement('button', {
            type: 'button', class: 'btn btn--primary', id: 'download-result-card',
            onClick: () => void this._downloadResultCard(),
          }, [t('result.downloadCard')]),
          this.createElement('button', {
            type: 'button', class: 'btn', id: 'share-result-card',
            onClick: () => void this._shareResultCard(),
          }, [t('result.shareCard')]),
          this.createElement('button', {
            type: 'button', class: 'btn', id: 'export-result-html',
            onClick: () => void this._exportHtmlCard(),
          }, [t('result.export.html')]),
        ]),
        this.createElement('div', { class: 'result-detail__info card' }, [this.loadingState(t('list.loading'))]),
        this.createElement('div', { class: 'result-detail__breakdown card' }, [this.loadingState(t('list.loading'))]),
        this.createElement('div', { class: 'result-detail__review card' }, [this.loadingState(t('list.loading'))]),
      ]),
    ]);
  }

  buildSheetLink() {
    const examId = this._navExamId;
    const href = examId ? `/sheets?examId=${examId}` : '/exams';
    return this.backLink(href, t('result.detail.sheetDetail'));
  }

  _refreshNavLinks() {
    const backNav = this.root.querySelector('.view__back a');
    const sheetNav = this.root.querySelector('.view__sheet a');
    if (backNav) {
      backNav.setAttribute('href', this._navExamId ? `/exams/detail?id=${this._navExamId}` : '/exams');
    }
    if (sheetNav) {
      sheetNav.setAttribute('href', this._navExamId ? `/sheets?examId=${this._navExamId}` : '/exams');
    }
  }

  async _loadResult(resultId) {
    const infoEl = this.root.querySelector('.result-detail__info');
    const breakdownEl = this.root.querySelector('.result-detail__breakdown');
    const reviewEl = this.root.querySelector('.result-detail__review');

    if (!infoEl || !breakdownEl || !reviewEl) return;

    try {
      const result = await this.app.getResult(resultId);
      if (!result) {
        infoEl.textContent = t('common.notFound');
        return;
      }

      this._result = result;
      this._navExamId = this._navExamId || (result.examId || null);
      this._refreshNavLinks();
      this._renderInfo(infoEl, result);
      this._renderBreakdown(breakdownEl, result);
      this._renderReview(reviewEl, result);
    } catch (err) {
      infoEl.textContent = `Error: ${err.message}`;
    }
  }

  async _loadCardContext() {
    const result = this._result;
    if (!result || !this._navExamId) {
      throw new Error(t('result.cardUnavailable'));
    }
    const [exams, results, keySets] = await Promise.all([
      this.app.getAllExams(),
      this.app.getAllResults(this._navExamId),
      this.app.listAnswerKeys(this._navExamId),
    ]);
    const exam = (exams || []).find((e) => e.id === this._navExamId);
    if (!exam) throw new Error(t('common.notFound'));
    return { result, exam, results: results || [], keySets: keySets || [] };
  }

  async _buildCardArtifact() {
    const { result, exam, results, keySets } = await this._loadCardContext();
    const images = await this.app.getSheetImagesByResult(result.id);
    const sheetImage = images[0]
      || (result.sheetId ? (await this.app.getSheetImagesBySheet(result.sheetId))[0] : null)
      || null;
    let models = buildReportModels({ exam, results, keySets });
    const model = buildReportModel({ exam, result, keySets, sheetImage });
    models = models.map((m) => (m.result.id === result.id ? model : m));
    const imageProvider = async (m) => {
      if (m.result.id !== result.id || !sheetImage?.blob || typeof createImageBitmap !== 'function') return null;
      const bitmap = await createImageBitmap(sheetImage.blob);
      return {
        source: bitmap,
        width: sheetImage.width,
        height: sheetImage.height,
        release: () => bitmap.close?.(),
      };
    };
    const logoDataUrl = await loadLogoPngDataUrl();
    const pdf = await buildResultCardPDF({ model, models, imageProvider, logoDataUrl });
    return { bytes: pdf, filename: studentCardFilename(result), result, exam };
  }

  async _downloadResultCard() {
    if (!this._result || !this._navExamId) {
      this.app.toast?.(t('result.cardUnavailable'));
      return;
    }
    const button = this.root.querySelector('#download-result-card');
    if (button) button.disabled = true;
    try {
      const artifact = await this._buildCardArtifact();
      downloadBlob(new Blob([artifact.bytes], { type: 'application/pdf' }), artifact.filename);
      this.app.toast?.(t('result.cardDownloaded'));
    } catch (err) {
      this.app.toast?.(`${t('result.cardError')} ${err.message}`);
    } finally {
      if (button) button.disabled = false;
    }
  }

  async _shareResultCard() {
    if (this._sharing) return;
    if (!this._result || !this._navExamId) {
      this.app.toast?.(t('result.cardUnavailable'));
      return;
    }
    const button = this.root.querySelector('#share-result-card');
    this._sharing = true;
    if (button) button.disabled = true;
    try {
      const artifact = await this._buildCardArtifact();
      const file = new File([artifact.bytes], artifact.filename, { type: 'application/pdf' });
      const outcome = await shareResultFile({
        navigatorRef: typeof navigator !== 'undefined' ? navigator : null,
        file,
        fallback: () => downloadBlob(new Blob([artifact.bytes], { type: 'application/pdf' }), artifact.filename),
      });
      if (outcome.mode === 'shared') this.app.toast?.(t('result.shareDone'));
      else if (outcome.mode === 'downloaded') this.app.toast?.(t('result.shareFallback'));
      else if (outcome.mode === 'cancelled') this.app.toast?.(t('result.shareCancelled'));
      else this.app.toast?.(`${t('result.shareFailed')} ${outcome.code ?? ''}`.trim());
    } catch (err) {
      this.app.toast?.(`${t('result.shareFailed')} ${err.message}`);
    } finally {
      this._sharing = false;
      if (button) button.disabled = false;
    }
  }

  _cardCharts(result, exam) {
    try {
      if (typeof document === 'undefined') return [];
      const questions = annotationQuestions(result);
      if (questions.length === 0) return [];
      const canvas = document.createElement('canvas');
      canvas.width = 720;
      canvas.height = Math.max(160, 60 + Math.ceil(questions.length / 24) * 20);
      drawAnswerSheetAnnotation(canvas, {
        questions,
        totalMarks: result.maxMarks ?? exam.maxMarks ?? 0,
        studentMarks: result.total ?? result.totalScore ?? 0,
        title: 'Bubble Sheet',
      });
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      return dataUrl ? [{ title: 'Bubble Sheet', dataUrl }] : [];
    } catch {
      return [];
    }
  }

  async _exportHtmlCard() {
    if (!this._result || !this._navExamId) {
      this.app.toast?.(t('result.cardUnavailable'));
      return;
    }
    const button = this.root.querySelector('#export-result-html');
    if (button) button.disabled = true;
    try {
      const { result, exam } = await this._loadCardContext();
      const charts = this._cardCharts(result, exam);
      const html = buildResultHTMLCard(toCardResult(result), { exam, charts });
      const filename = studentCardFilename(result).replace(/\.pdf$/i, '.html');
      downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8;' }), filename);
      this.app.toast?.(t('result.htmlCardDone'));
    } catch (err) {
      this.app.toast?.(`${t('result.htmlCardFailed')} ${err.message}`);
    } finally {
      if (button) button.disabled = false;
    }
  }

  _renderInfo(container, result) {
    container.innerHTML = '';

    container.appendChild(this.createElement('h2', {}, [t('result.detail.identity')]));

    const identityItems = [
      { label: t('result.detail.studentName'), value: result.studentName || '?' },
      { label: t('result.detail.rollNumber'), value: result.rollNumber || '?' },
      { label: t('result.detail.sheetId'), value: result.sheetId || '?' },
    ];

    for (const item of identityItems) {
      const row = this.createElement('div', { class: 'identity-row' }, [
        this.createElement('span', { class: 'identity-label' }, [item.label]),
        this.createElement('span', { class: 'identity-value' }, [item.value]),
      ]);
      container.appendChild(row);
    }

    // Score summary
    container.appendChild(this.createElement('hr'));

    const scoreItems = [
      { label: t('result.detail.totalScore'), value: `${result.totalScore ?? 0}` },
      { label: t('result.detail.maxScore'), value: `${result.maxMarks ?? 0} marks` },
      { label: t('result.detail.percentage'), value: `${result.percentage?.toFixed(2) ?? 0}%` },
      { label: t('result.detail.grade'), value: result.grade || '?' },
      { label: t('result.detail.rank'), value: `#${result.rank ?? '?'}` },
      { label: t('result.detail.percentile'), value: `${result.percentile?.toFixed(2) ?? 0}` },
      { label: t('result.detail.status'), value: result.status === 'complete' ? t('result.detail.status.complete') : t('result.detail.status.pending') },
    ];

    for (const item of scoreItems) {
      const row = this.createElement('div', { class: 'score-row' }, [
        this.createElement('span', { class: 'score-label' }, [item.label]),
        this.createElement('span', { class: 'score-value' }, [item.value]),
      ]);
      container.appendChild(row);
    }
  }

  _renderBreakdown(container, result) {
    container.innerHTML = '';
    container.appendChild(this.createElement('h2', {}, [t('result.detail.breakdown')]));

    // Section totals
    if (result.sectionScores && result.sectionScores.length > 0) {
      container.appendChild(this.createElement('h3', {}, [t('result.detail.sectionTotals')]));
      const sectionTable = this.createElement('div', { class: 'score-table' });

      const sectionHeader = this.createElement('div', { class: 'score-table-header grid grid--5' }, [
        this.createElement('div', {}, [t('result.detail.section')]),
        this.createElement('div', {}, [t('result.detail.score')]),
        this.createElement('div', {}, [t('result.detail.max')]),
        this.createElement('div', {}, [t('result.detail.correct')]),
        this.createElement('div', {}, [t('result.detail.wrong')]),
      ]);
      sectionTable.appendChild(sectionHeader);

      for (const sec of result.sectionScores) {
        const row = this.createElement('div', { class: 'score-table-row grid grid--5' }, [
          this.createElement('div', {}, [sec.name || sec.section || 'Section']),
          this.createElement('div', { class: 'score-val' }, [`${sec.score ?? 0}`]),
          this.createElement('div', {}, [`${sec.max ?? 0}`]),
          this.createElement('div', {}, [`${sec.correct ?? 0}`]),
          this.createElement('div', {}, [`${sec.wrong ?? 0}`]),
        ]);
        sectionTable.appendChild(row);
      }
      container.appendChild(sectionTable);
    }

    // Subject totals
    if (result.subjectScores && result.subjectScores.length > 0) {
      container.appendChild(this.createElement('h3', {}, [t('result.detail.subjectTotals')]));
      const subjectTable = this.createElement('div', { class: 'score-table' });

      const subjectHeader = this.createElement('div', { class: 'score-table-header grid grid--5' }, [
        this.createElement('div', {}, [t('result.detail.subject')]),
        this.createElement('div', {}, [t('result.detail.score')]),
        this.createElement('div', {}, [t('result.detail.max')]),
        this.createElement('div', {}, [t('result.detail.attempted')]),
        this.createElement('div', {}, [t('result.detail.unanswered')]),
      ]);
      subjectTable.appendChild(subjectHeader);

      for (const subj of result.subjectScores) {
        const row = this.createElement('div', { class: 'score-table-row grid grid--5' }, [
          this.createElement('div', {}, [subj.name || subj.subject || 'Subject']),
          this.createElement('div', { class: 'score-val' }, [`${subj.score ?? 0}`]),
          this.createElement('div', {}, [`${subj.max ?? 0}`]),
          this.createElement('div', {}, [`${subj.attempted ?? 0}`]),
          this.createElement('div', {}, [`${subj.unanswered ?? 0}`]),
        ]);
        subjectTable.appendChild(row);
      }
      container.appendChild(subjectTable);
    }

    // Per-question breakdown
    if (result.questionScores && result.questionScores.length > 0) {
      container.appendChild(this.createElement('h3', {}, [`${t('exam.key.question')} ${t('result.detail.breakdown')}`]));
      const qTable = this.createElement('div', { class: 'score-table' });

      const qHeader = this.createElement('div', { class: 'score-table-header grid grid--5' }, [
        this.createElement('div', {}, [t('exam.key.question')]),
        this.createElement('div', {}, [t('exam.key.correctAnswer')]),
        this.createElement('div', {}, [result.studentAnswer || 'Answer']),
        this.createElement('div', {}, [t('exam.key.marks')]),
        this.createElement('div', {}, [t('result.detail.status')]),
      ]);
      qTable.appendChild(qHeader);

      for (const qs of result.questionScores) {
        const row = this.createElement('div', { class: 'score-table-row grid grid--5' }, [
          this.createElement('div', {}, [qs.questionId ?? '?']),
          this.createElement('div', {}, [qs.correctAnswer || qs.answerKey || '?']),
          this.createElement('div', {}, [qs.studentAnswer || '?']),
          this.createElement('div', {}, [qs.marks ?? 0]),
          this.createElement('div', {}, [
            qs.state === 'correct' ? t('result.detail.correct') :
            qs.state === 'wrong' ? t('result.detail.wrong') :
            qs.state === 'unanswered' ? t('result.detail.unanswered') :
            qs.state === 'invalid' ? t('result.detail.invalid') : qs.state || '?'
          ]),
        ]);
        qTable.appendChild(row);
      }
      container.appendChild(qTable);
    }
  }

  _renderReview(container, result) {
    container.innerHTML = '';

    const reviewItems = result.reviewItems || [];
    if (reviewItems.length === 0) {
      container.textContent = t('result.detail.noReviewItems');
      return;
    }

    container.appendChild(this.createElement('h2', {}, [t('result.detail.review')]));

    for (const item of reviewItems) {
      const itemEl = this.createElement('div', { class: 'review-item' }, [
        this.createElement('p', {}, [
          `Q${item.questionId}: ${item.reason} - ${item.note || ''}`,
        ]),
        this.createElement('p', { class: 'review-meta' }, [
          `State: ${item.state}`,
          item.reviewedBy ? ` | Reviewed by: ${item.reviewedBy}` : '',
        ]),
      ]);
      container.appendChild(itemEl);
    }
  }
}
