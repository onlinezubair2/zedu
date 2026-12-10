// Analysis dashboard (P1.5, plan/05 §5.5).
//
// Reads the persisted results for one exam and computes per-item difficulty,
// discrimination and flags through the existing `item-analytics` service. The
// view also shows the score distribution, ranking table and a wrong-key banner.
// All calculations stay in the existing pure services; this view only adapts
// the persisted result shape (`totalScore` / `questionScores`) to the shape the
// analytics service expects (`total.score` / `outcomes[]`).

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { computeItemStats } from '../../services/item-analytics.js';
import { OUTCOMES } from '../../services/scoring.js';
import { buildReportModels } from '../../services/report-model.js';
import { computeTopicAnalytics } from '../../services/topic-analytics.js';
import { buildCsv } from '../../utils/helpers.js';
import { downloadBlob } from '../../services/download.js';
import { createWorkflowBar } from '../../ui/workflow-bar.js';

const STATE_TO_OUTCOME = {
  correct: OUTCOMES.CORRECT,
  wrong: OUTCOMES.INCORRECT,
  incorrect: OUTCOMES.INCORRECT,
  unanswered: OUTCOMES.UNATTEMPTED,
  unattempted: OUTCOMES.UNATTEMPTED,
  invalid: OUTCOMES.INVALID,
  'partial-correct': OUTCOMES.PARTIAL_CORRECT,
  'numeric-match': OUTCOMES.NUMERIC_MATCH,
  subjective: OUTCOMES.SUBJECTIVE,
};

// Adapt persisted results to the analytics service's input contract.
export function toAnalyticsResults(results) {
  return (results || []).map((result) => {
    const outcomes = (result.questionScores || result.outcomes || []).map((row) => ({
      questionId: row.questionId,
      set: result.setId ?? row.set ?? '',
      outcome: row.outcome ?? STATE_TO_OUTCOME[row.state] ?? row.state ?? null,
    }));
    return {
      ...result,
      total: { score: result.totalScore ?? result.total?.score ?? 0 },
      outcomes,
    };
  });
}

export function buildAnalysisModel(results, keySets) {
  const analyticsResults = toAnalyticsResults(results);
  const stats = computeItemStats(analyticsResults, { keySet: { sets: keySets || [] } });
  const items = (stats.items || []).map((item) => ({
    ...item,
    difficulty: item.difficulty === null ? null : Number(item.difficulty),
    discrimination: item.discrimination === null ? null : Number(item.discrimination),
  }));
  return {
    items,
    excludedCount: stats.excludedCount || 0,
    results: results || [],
  };
}

export function scoreDistribution(results) {
  const buckets = Array.from({ length: 10 }, (_, i) => ({
    min: i * 10,
    max: i === 9 ? 100 : i * 10 + 9.999,
    label: i === 9 ? '90-100' : `${i * 10}-${i * 10 + 9}`,
    count: 0,
  }));
  for (const result of results || []) {
    const percent = Number(result.percentage ?? result.totalPercent ?? 0);
    const index = Math.min(9, Math.max(0, Math.floor(percent / 10)));
    buckets[index].count += 1;
  }
  return buckets;
}

export function summaryStats(results) {
  const scores = (results || []).map((r) => Number(r.totalScore ?? r.total ?? 0));
  if (scores.length === 0) return { count: 0, mean: 0, median: 0, top: 0, pending: 0 };
  const sorted = scores.slice().sort((a, b) => a - b);
  const mean = scores.reduce((sum, value) => sum + value, 0) / scores.length;
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  return {
    count: scores.length,
    mean,
    median,
    top: sorted[sorted.length - 1],
    pending: (results || []).filter((r) => r.status !== 'complete').length,
  };
}

export function filterItemsBySet(items, setId) {
  if (!setId || setId === 'all') return items || [];
  return (items || []).filter((item) => String(item.set) === String(setId));
}

export function sortItems(items, key = 'questionId', direction = 'asc') {
  const dir = direction === 'desc' ? -1 : 1;
  return (items || []).slice().sort((a, b) => {
    const av = a[key];
    const bv = b[key];
    if (av === bv) return 0;
    if (av === null || av === undefined) return 1;
    if (bv === null || bv === undefined) return -1;
    if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
    return String(av).localeCompare(String(bv)) * dir;
  });
}

export function analysisCsv(items) {
  const header = ['question', 'set', 'attempts', 'correct', 'difficulty', 'discrimination', 'flags'];
  const rows = (items || []).map((item) => [
    item.questionId,
    item.set,
    item.attempts ?? 0,
    item.correct ?? 0,
    item.difficulty ?? '',
    item.discrimination ?? '',
    (item.flags || []).join(';'),
  ]);
  return buildCsv([header, ...rows], { bom: true });
}

function formatNumber(value, digits = 3) {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits) : '—';
}

export default class AnalysisView extends View {
  render() {
    this.examId = this.ctx.query?.examId;
    this.results = [];
    this.keySets = [];
    this.items = [];
    this.excludedCount = 0;
    this.sortKey = 'questionId';
    this.sortDirection = 'asc';
    this.setFilter = 'all';
    this._build();
    if (this.examId) {
      void this._load();
    } else {
      this.app.toast?.(t('analysis.noExam'));
      this.app.routeTo('/exams');
    }
    return this.root;
  }

  _build() {
    this._infoEl = this.createElement('div', { class: 'card analysis__summary' }, [this.loadingState(t('list.loading'))]);
    this._wrongKeyEl = this.createElement('div', { class: 'analysis__wrong-key' });
    this._distributionEl = this.createElement('div', { class: 'card' });
    this._topicsEl = this.createElement('div', { class: 'card analysis__topics' });
    this._rankingEl = this.createElement('div', { class: 'card' });
    this._itemsEl = this.createElement('div', { class: 'card analysis__items' });

    this.root = this.createElement('article', { class: 'view analysis' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, [t('analysis.title')]),
        this.backLink(this.examId ? `/exams/detail?id=${this.examId}` : '/exams'),
      ]),
      this.createElement('div', { class: 'view__body' }, [
        createWorkflowBar({ examId: this.examId, current: 'results', onNavigate: (href) => this.app.routeTo(href) }),
        this._infoEl,
        this._wrongKeyEl,
        this._distributionEl,
        this._topicsEl,
        this._rankingEl,
        this._itemsEl,
      ]),
    ]);
  }

  async _load() {
    try {
      const exams = await this.app.getAllExams();
      this.exam = (exams || []).find((exam) => exam.id === this.examId) || null;
      if (!this.exam) {
        this._infoEl.textContent = t('common.notFound');
        return;
      }
      this.results = (await this.app.getAllResults(this.examId)) || [];
      this.keySets = (await this.app.listAnswerKeys(this.examId)) || [];
      const model = buildAnalysisModel(this.results, this.keySets);
      this.items = model.items;
      this.excludedCount = model.excludedCount;
      const reportModels = buildReportModels({ exam: this.exam, results: this.results, keySets: this.keySets });
      this.topicAnalytics = computeTopicAnalytics(reportModels);
      this._renderSummary();
      this._renderWrongKeyBanner();
      this._renderDistribution();
      this._renderTopics();
      this._renderRanking();
      this._renderItems();
    } catch (err) {
      this._infoEl.textContent = `${t('analysis.loadError')} ${err.message}`;
    }
  }

  _renderSummary() {
    const summary = summaryStats(this.results);
    this._infoEl.textContent = '';
    this._infoEl.appendChild(this.createElement('h2', {}, [this.exam?.name || t('common.unnamed')]));
    const grid = this.createElement('div', { class: 'analysis__stats grid grid--4' }, [
      this._stat(t('analysis.students'), String(summary.count)),
      this._stat(t('analysis.mean'), summary.mean.toFixed(2)),
      this._stat(t('analysis.median'), summary.median.toFixed(2)),
      this._stat(t('analysis.top'), summary.top.toFixed(2)),
    ]);
    this._infoEl.appendChild(grid);
    const meta = [
      `${t('analysis.excluded')}: ${this.excludedCount}`,
      `${t('analysis.pending')}: ${summary.pending}`,
      `${t('analysis.items')}: ${this.items.length}`,
    ];
    this._infoEl.appendChild(this.createElement('p', { class: 'help-text' }, [meta.join(' · ')]));
  }

  _stat(label, value) {
    return this.createElement('div', { class: 'analysis__stat' }, [
      this.createElement('span', { class: 'analysis__stat-label' }, [label]),
      this.createElement('strong', {}, [value]),
    ]);
  }

  _renderWrongKeyBanner() {
    const flagged = this.items.filter((item) => (item.flags || []).includes('wrong-key-suspect'));
    this._wrongKeyEl.textContent = '';
    if (flagged.length === 0) return;
    this._wrongKeyEl.appendChild(this.createElement('div', { class: 'analysis__wrong-key-body' }, [
      this.createElement('strong', {}, [t('analysis.wrongKeyTitle')]),
      this.createElement('span', {}, [` ${t('analysis.wrongKeyBody', { count: flagged.length })}`]),
    ]));
    const jump = this.createElement('button', {
      type: 'button', class: 'btn btn--ghost',
      onClick: () => {
        const first = flagged[0];
        const node = this.root.querySelector(`#item-${first.set}-${first.questionId}`);
        node?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
        node?.classList.add('analysis__row--highlight');
      },
    }, [t('analysis.jumpToItem')]);
    this._wrongKeyEl.appendChild(jump);
  }

  _renderDistribution() {
    this._distributionEl.textContent = '';
    this._distributionEl.appendChild(this.createElement('h2', {}, [t('analysis.distribution')]));
    const rows = scoreDistribution(this.results).map((bucket) => this.createElement('tr', {}, [
      this.createElement('td', {}, [bucket.label]),
      this.createElement('td', {}, [String(bucket.count)]),
    ]));
    this._distributionEl.appendChild(this.createElement('table', { class: 'score-table' }, [
      this.createElement('thead', {}, [
        this.createElement('tr', {}, [
          this.createElement('th', {}, [t('analysis.percentRange')]),
          this.createElement('th', {}, [t('analysis.students')]),
        ]),
      ]),
      this.createElement('tbody', {}, rows),
    ]));
  }

  _renderTopics() {
    this._topicsEl.textContent = '';
    this._topicsEl.appendChild(this.createElement('h2', {}, [t('analysis.topics')]));
    const topics = this.topicAnalytics?.topics || [];
    if (topics.length === 0) {
      this._topicsEl.appendChild(this.createElement('p', { class: 'empty-state' }, [t('analysis.noTopics')]));
      return;
    }
    this._topicsEl.appendChild(this.createElement('p', { class: 'help-text' }, [
      t('analysis.topicsHelp', {
        students: this.topicAnalytics.eligibleCount,
        pending: this.topicAnalytics.pendingCount,
        unclassified: this.topicAnalytics.unclassifiedQuestions,
      }),
    ]));
    const rows = topics.map((topic) => this.createElement('tr', {}, [
      this.createElement('td', {}, [topic.topicName]),
      this.createElement('td', {}, [String(topic.maximumMarks ?? '—')]),
      this.createElement('td', {}, [topic.classAveragePercentage === null ? '—' : `${topic.classAveragePercentage.toFixed(1)}%`]),
      this.createElement('td', {}, [topic.topStudentPercentage === null ? '—' : `${topic.topStudentPercentage.toFixed(1)}%`]),
      this.createElement('td', {}, [String(topic.topStudentRollNumber ?? '—')]),
      this.createElement('td', {}, [String(topic.studentsIncluded ?? 0)]),
    ]));
    this._topicsEl.appendChild(this.createElement('table', { class: 'score-table' }, [
      this.createElement('thead', {}, [
        this.createElement('tr', {}, [
          this.createElement('th', {}, [t('analysis.topic')]),
          this.createElement('th', {}, [t('analysis.maxMarks')]),
          this.createElement('th', {}, [t('analysis.classAverage')]),
          this.createElement('th', {}, [t('analysis.topScore')]),
          this.createElement('th', {}, [t('analysis.topRoll')]),
          this.createElement('th', {}, [t('analysis.students')]),
        ]),
      ]),
      this.createElement('tbody', {}, rows),
    ]));
    const bars = this.createElement('div', { class: 'analysis__topic-bars' });
    for (const topic of topics) {
      if (topic.classAveragePercentage === null) continue;
      bars.appendChild(this.createElement('div', { class: 'analysis__topic-bar' }, [
        this.createElement('span', { class: 'analysis__topic-name' }, [topic.topicName]),
        this.createElement('span', { class: 'analysis__bar-track' }, [
          this.createElement('span', {
            class: 'analysis__bar-fill',
            style: { width: `${Math.max(0, Math.min(100, topic.classAveragePercentage))}%` },
          }),
        ]),
        this.createElement('span', { class: 'analysis__bar-value' }, [`${topic.classAveragePercentage.toFixed(1)}%`]),
      ]));
    }
    this._topicsEl.appendChild(bars);
  }

  _renderRanking() {
    this._rankingEl.textContent = '';
    this._rankingEl.appendChild(this.createElement('h2', {}, [t('analysis.ranking')]));
    const sorted = (this.results || []).slice().sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
    const rows = sorted.map((result) => this.createElement('tr', {}, [
      this.createElement('td', {}, [String(result.rank ?? '—')]),
      this.createElement('td', {}, [String(result.rollNumber ?? '')]),
      this.createElement('td', {}, [String(result.studentName ?? '')]),
      this.createElement('td', {}, [`${result.totalScore ?? 0}/${result.maxMarks ?? '?'}`]),
      this.createElement('td', {}, [String(result.grade ?? '—')]),
      this.createElement('td', {}, [`${Number(result.percentage ?? 0).toFixed(2)}%`]),
    ]));
    this._rankingEl.appendChild(this.createElement('table', { class: 'score-table' }, [
      this.createElement('thead', {}, [
        this.createElement('tr', {}, [
          this.createElement('th', {}, [t('analysis.rank')]),
          this.createElement('th', {}, [t('analysis.roll')]),
          this.createElement('th', {}, [t('analysis.name')]),
          this.createElement('th', {}, [t('analysis.score')]),
          this.createElement('th', {}, [t('analysis.grade')]),
          this.createElement('th', {}, [t('analysis.percent')]),
        ]),
      ]),
      this.createElement('tbody', {}, rows),
    ]));
  }

  _renderItems() {
    this._itemsEl.textContent = '';
    const header = this.createElement('div', { class: 'analysis__items-header' }, [
      this.createElement('h2', {}, [t('analysis.itemAnalysis')]),
      this._setFilterControl(),
      this._sortControl(),
      this._exportButton(),
    ]);
    this._itemsEl.appendChild(header);

    const visible = sortItems(filterItemsBySet(this.items, this.setFilter), this.sortKey, this.sortDirection);
    if (visible.length === 0) {
      this._itemsEl.appendChild(this.createElement('p', { class: 'empty-state' }, [t('analysis.noItems')]));
      return;
    }
    const body = visible.map((item) => this._itemRow(item));
    this._itemsEl.appendChild(this.createElement('div', { class: 'analysis__table-wrap' }, [
      this.createElement('table', { class: 'score-table analysis__table' }, [
        this.createElement('thead', {}, [
          this.createElement('tr', {}, [
            this.createElement('th', {}, [t('analysis.question')]),
            this.createElement('th', {}, [t('analysis.set')]),
            this.createElement('th', {}, [t('analysis.attempts')]),
            this.createElement('th', {}, [t('analysis.correct')]),
            this.createElement('th', {}, [t('analysis.difficulty')]),
            this.createElement('th', {}, [t('analysis.discrimination')]),
            this.createElement('th', {}, [t('analysis.flags')]),
          ]),
        ]),
        this.createElement('tbody', {}, body),
      ]),
    ]));
  }

  _setFilterControl() {
    const select = this.createElement('select', { class: 'field__control analysis__filter' });
    select.appendChild(this.createElement('option', { value: 'all' }, [t('analysis.allSets')]));
    for (const set of [...new Set(this.items.map((item) => item.set))]) {
      select.appendChild(this.createElement('option', { value: set }, [`${t('analysis.set')} ${set}`]));
    }
    select.value = this.setFilter;
    this._on(select, 'change', () => {
      this.setFilter = select.value;
      this._renderItems();
    });
    return select;
  }

  _sortControl() {
    const select = this.createElement('select', { class: 'field__control analysis__filter' });
    for (const [value, label] of [
      ['questionId', t('analysis.question')],
      ['difficulty', t('analysis.difficulty')],
      ['discrimination', t('analysis.discrimination')],
    ]) {
      select.appendChild(this.createElement('option', { value }, [label]));
    }
    select.value = this.sortKey;
    this._on(select, 'change', () => {
      this.sortKey = select.value;
      this._renderItems();
    });
    const direction = this.createElement('button', {
      type: 'button', class: 'btn btn--ghost',
      onClick: () => {
        this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
        this._renderItems();
      },
    }, [this.sortDirection === 'asc' ? '↑' : '↓']);
    return this.createElement('div', { class: 'analysis__sort' }, [select, direction]);
  }

  _exportButton() {
    return this.createElement('button', {
      type: 'button', class: 'btn',
      onClick: () => {
        const visible = sortItems(filterItemsBySet(this.items, this.setFilter), this.sortKey, this.sortDirection);
        downloadBlob(new Blob([analysisCsv(visible)], { type: 'text/csv;charset=utf-8;' }), `analysis-${this.examId}.csv`);
      },
    }, [t('analysis.exportCsv')]);
  }

  _itemRow(item) {
    const row = this.createElement('tr', { id: `item-${item.set}-${item.questionId}` }, [
      this.createElement('td', {}, [String(item.questionId)]),
      this.createElement('td', {}, [String(item.set ?? '')]),
      this.createElement('td', {}, [String(item.attempts ?? 0)]),
      this.createElement('td', {}, [String(item.correct ?? 0)]),
      this.createElement('td', {}, [formatNumber(item.difficulty)]),
      this.createElement('td', {}, [formatNumber(item.discrimination)]),
      this.createElement('td', {}, (item.flags || []).map((flag) => this.createElement('span', { class: 'analysis__flag' }, [flag]))),
    ]);
    if ((item.flags || []).includes('wrong-key-suspect')) row.classList.add('analysis__row--wrong');
    return row;
  }
}
