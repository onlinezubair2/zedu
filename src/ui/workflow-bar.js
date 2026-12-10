// src/ui/workflow-bar.js
// Shared exam-workflow navigation bar (UI only). It presents the existing
// exam stages in a consistent order and highlights the current one:
//   Exam -> Prepare Sheets -> Scan Sheets -> Review Scans -> Results
//
// It is a navigation aid, not a progress engine: it never infers completion and
// never changes routes. "Review Scans" is disabled whenever the caller does not
// have a live review context (ctx.state.result), because /scan/review depends on
// navigation context and cannot be opened cold.
//
// Convention: DOM built with document.createElement + textContent; every string
// goes through t(); no services, DB or route semantics are touched.

import { t } from '../utils/i18n.js';

/**
 * Build the exam workflow bar.
 * @param {object} opts
 * @param {string} opts.examId - current exam id (required; returns null if absent)
 * @param {'exam'|'sheets'|'scan'|'review'|'results'} opts.current
 * @param {boolean} [opts.hasReviewContext] - whether a live review result exists
 * @param {(href:string)=>void} [opts.onNavigate] - optional router navigation
 * @returns {HTMLElement|null}
 */
export function createWorkflowBar({ examId, current, hasReviewContext = false, onNavigate } = {}) {
  if (!examId) return null;

  const stages = [
    { id: 'exam', labelKey: 'workflow.exam', href: `/exams/detail?id=${examId}` },
    { id: 'sheets', labelKey: 'workflow.prepareSheets', href: `/sheets?examId=${examId}` },
    { id: 'scan', labelKey: 'workflow.scanSheets', href: `/scan?examId=${examId}` },
    { id: 'review', labelKey: 'workflow.reviewScans', href: `/scan/review?examId=${examId}`, needsContext: true },
    { id: 'results', labelKey: 'workflow.results', href: `/results?examId=${examId}` },
  ];

  const nav = document.createElement('nav');
  nav.className = 'workflow-bar';
  nav.setAttribute('aria-label', t('workflow.label'));

  const ol = document.createElement('ol');
  ol.className = 'workflow-bar__list';

  let stepNumber = 0;
  for (const stage of stages) {
    stepNumber += 1;
    const li = document.createElement('li');
    li.className = 'workflow-bar__item';

    const isCurrent = stage.id === current;
    const disabled = stage.needsContext && !hasReviewContext;

    const node = document.createElement(disabled || isCurrent ? 'span' : 'a');
    node.className = 'workflow-bar__step';
    if (isCurrent) {
      node.classList.add('is-active');
      node.setAttribute('aria-current', 'step');
    }
    if (disabled) {
      node.classList.add('is-disabled');
      node.setAttribute('aria-disabled', 'true');
    }
    if (node.tagName === 'A') {
      node.setAttribute('href', stage.href);
      node.addEventListener('click', (event) => {
        if (typeof onNavigate === 'function') {
          event.preventDefault();
          onNavigate(stage.href);
        }
      });
    }

    const index = document.createElement('span');
    index.className = 'workflow-bar__index';
    index.textContent = String(stepNumber);
    index.setAttribute('aria-hidden', 'true');

    const text = document.createElement('span');
    text.className = 'workflow-bar__label';
    text.textContent = t(stage.labelKey);

    node.append(index, text);
    li.appendChild(node);
    ol.appendChild(li);
  }

  nav.appendChild(ol);
  return nav;
}

export default { createWorkflowBar };
