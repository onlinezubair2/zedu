// src/components/answer-key-editor.js
// Compact editable answer-key grid (Quick Scan / exam-key workflow).
//
// D-075: every question is MCQ_4 and the answer-sheet column equals QNo. The
// editor shows one compact cell per question (QNo input + answer selector +
// remove) arranged in a responsive multi-column grid, so a 100–200 question key
// no longer consumes the whole page. Per-set controls are the set selector and
// the Test ID (negative marking is an exam setting).
//
// Edits are held in a working copy; the caller decides when to persist (Save) or
// throw away (Discard). Switching sets preserves unsaved edits in memory.
//
// Convention: DOM built with createElement + textContent only. Pure UI — all
// persistence goes back through the caller (the view).

import { QUESTION_TYPES } from '../utils/types.js';

const DEFAULT_TYPE = QUESTION_TYPES.MCQ_4;
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

let uid = 0;

/**
 * @param {object} opts
 * @param {Array} opts.sets - canonical sets (deep-cloned internally)
 * @param {(set:string)=>string} opts.t - i18n translate function
 * @param {()=>void} [opts.onDirty] - called whenever the working copy changes
 * @returns {{
 *   el: HTMLElement,
 *   getSets: ()=>Array,
 *   isDirty: ()=>boolean,
 *   reset: (sets:Array)=>void,
 *   validate: ()=>{ok:boolean, errors:Array<string>},
 *   clearDirty: ()=>void
 * }}
 */
export function createAnswerKeyEditor(opts) {
  const id = `ake-${++uid}`;
  const t = opts.t;
  let working = clone(opts.sets || []);
  let dirty = false;
  let activeSetIndex = 0;
  const onDirty = opts.onDirty || (() => {});

  const root = document.createElement('div');
  root.className = 'ak-editor';
  root.id = id;

  function clone(sets) {
    return JSON.parse(JSON.stringify(sets || []));
  }
  function markDirty() {
    dirty = true;
    onDirty();
  }

  function render() {
    root.textContent = '';
    if (working.length === 0) {
      root.appendChild(text('p', 'help-text', t('quickScan.noKeysToEdit')));
      return;
    }
    if (activeSetIndex >= working.length) activeSetIndex = 0;
    const set = working[activeSetIndex];

    // Normalise any legacy question loaded from storage to the MCQ_4 model.
    for (const q of set.questions || []) {
      q.type = DEFAULT_TYPE;
      q.answerSheetColumn = Number(q.id) >= 1 ? Number(q.id) : q.answerSheetColumn;
    }

    // Set selector + Test ID controls
    const setSelect = document.createElement('select');
    setSelect.className = 'field__control';
    setSelect.setAttribute('aria-label', t('quickScan.editSet'));
    working.forEach((s, i) => {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = `${t('quickScan.editSet')} ${s.set}${s.testId ? ' / ' + s.testId : ''}`;
      if (i === activeSetIndex) opt.selected = true;
      setSelect.appendChild(opt);
    });
    setSelect.addEventListener('change', () => {
      activeSetIndex = Number(setSelect.value);
      render(); // preserves `working` (unsaved edits kept)
    });

    const testIdInput = input('text', set.testId ?? '', { placeholder: '000-999', 'aria-label': 'Test ID' });
    testIdInput.addEventListener('input', () => {
      set.testId = testIdInput.value.trim() === '' ? null : testIdInput.value.trim();
      markDirty();
    });

    const controls = document.createElement('div');
    controls.className = 'ak-editor__controls set-controls';
    controls.appendChild(field(t('quickScan.editSet'), setSelect));
    controls.appendChild(field('Test ID', testIdInput));
    root.appendChild(controls);

    // Compact multi-column question grid.
    const grid = document.createElement('div');
    grid.className = 'ak-grid';
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', t('quickScan.editTitle'));
    set.questions.forEach((q, qi) => {
      grid.appendChild(renderCell(set, q, qi));
    });
    root.appendChild(grid);

    // Add question
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn';
    addBtn.textContent = t('quickScan.addQuestion');
    addBtn.addEventListener('click', () => {
      const nextId = (set.questions.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) || 0) + 1;
      set.questions.push({ id: nextId, type: DEFAULT_TYPE, answerSheetColumn: nextId, answer: '' });
      markDirty();
      render();
    });
    const addWrap = document.createElement('div');
    addWrap.className = 'form-actions ak-add-row';
    addWrap.appendChild(addBtn);
    root.appendChild(addWrap);
  }

  function renderCell(set, q, qi) {
    const cell = document.createElement('div');
    cell.className = 'ak-cell';
    cell.setAttribute('data-qno', String(q.id));

    const label = document.createElement('span');
    label.className = 'ak-cell__prefix';
    label.textContent = 'Q';
    label.setAttribute('aria-hidden', 'true');

    const idInput = input('number', q.id, { min: '1', step: '1', class: 'field__control ak-cell__qno', 'aria-label': t('quickScan.editQuestion') });
    idInput.addEventListener('input', () => {
      q.id = idInput.value === '' ? '' : Number(idInput.value);
      q.answerSheetColumn = q.id; // column always follows the question number
      markDirty();
    });

    const answerSelect = document.createElement('select');
    answerSelect.className = 'field__control ak-cell__answer';
    answerSelect.setAttribute('aria-label', `${t('quickScan.editAnswer')} Q${q.id}`);
    const blank = document.createElement('option');
    blank.value = '';
    blank.textContent = '—';
    answerSelect.appendChild(blank);
    for (const letter of OPTION_LETTERS) {
      const opt = document.createElement('option');
      opt.value = letter;
      opt.textContent = letter;
      answerSelect.appendChild(opt);
    }
    // Preserve a legacy/non-standard answer value so it is never silently lost.
    const current = q.answer === undefined || q.answer === null ? '' : String(q.answer);
    if (current !== '' && !OPTION_LETTERS.includes(current.toUpperCase())) {
      const legacy = document.createElement('option');
      legacy.value = current;
      legacy.textContent = current;
      answerSelect.appendChild(legacy);
    }
    answerSelect.value = current;
    answerSelect.addEventListener('change', () => {
      q.answer = answerSelect.value;
      markDirty();
    });

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn btn--ghost ak-cell__remove';
    removeBtn.textContent = '×';
    removeBtn.title = t('quickScan.remove');
    removeBtn.setAttribute('aria-label', `${t('quickScan.remove')} Q${q.id}`);
    removeBtn.addEventListener('click', () => {
      set.questions.splice(qi, 1);
      markDirty();
      render();
    });

    cell.appendChild(label);
    cell.appendChild(idInput);
    cell.appendChild(answerSelect);
    cell.appendChild(removeBtn);
    return cell;
  }

  function input(type, value, extra = {}) {
    const el = document.createElement('input');
    el.type = type;
    const { class: cls, ...attrs } = extra;
    el.className = cls || 'field__control';
    el.value = value === null || value === undefined ? '' : String(value);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  }

  function field(labelText, control) {
    const wrap = document.createElement('div');
    wrap.className = 'field';
    const label = document.createElement('label');
    label.className = 'field__label';
    label.textContent = labelText;
    wrap.appendChild(label);
    wrap.appendChild(control);
    return wrap;
  }

  function text(tag, cls, content) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    el.textContent = content;
    return el;
  }

  function validate() {
    const errors = [];
    for (const set of working) {
      const idsInSet = new Set();
      if (!Array.isArray(set.questions) || set.questions.length === 0) {
        errors.push(`Set ${set.set} has no questions.`);
        continue;
      }
      for (const q of set.questions) {
        const idNum = Number(q.id);
        if (!Number.isInteger(idNum) || idNum < 1) errors.push(`Invalid question number "${q.id}".`);
        if (idsInSet.has(idNum)) errors.push(`Set ${set.set}: duplicate QNo ${idNum}.`);
        idsInSet.add(idNum);
        if (q.answer !== undefined && q.answer !== null && String(q.answer).trim() !== '') {
          const ans = String(q.answer).trim().toUpperCase();
          if (/^[A-Z]/.test(ans) && ans.charCodeAt(0) - 64 > OPTION_LETTERS.length) {
            errors.push(`Q${q.id}: answer ${q.answer} exceeds 4 MCQ options.`);
          }
        }
      }
    }
    return { ok: errors.length === 0, errors };
  }

  render();

  return {
    el: root,
    getSets: () => clone(working),
    isDirty: () => dirty,
    reset: (sets) => { working = clone(sets); activeSetIndex = 0; dirty = false; render(); },
    validate,
    clearDirty: () => { dirty = false; },
  };
}

export default { createAnswerKeyEditor };
