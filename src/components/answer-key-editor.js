// src/components/answer-key-editor.js
// Editable answer-key grid (Quick Scan answer-key workflow).
//
// Renders one or more canonical answer-key sets into an editable table:
//   Question ID | Type | Correct Answer | Sheet Column | Remove
// plus per-set controls (set selector, Test ID, negative marking). Edits are held
// in a working copy; the caller decides when to persist (Save) or throw away
// (Discard). Switching sets preserves unsaved edits in memory, so nothing is
// silently lost.
//
// Convention: DOM built with createElement + textContent only. Pure UI — all
// persistence goes back through the caller (the view), which uses the library.

import { BUILTIN_QUESTION_TYPES } from '../utils/types.js';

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

    // Set selector + metadata controls
    const setSelect = document.createElement('select');
    setSelect.className = 'field__control';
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

    const testIdInput = input('text', set.testId ?? '', { placeholder: '000-999' });
    testIdInput.addEventListener('input', () => {
      set.testId = testIdInput.value.trim() === '' ? null : testIdInput.value.trim();
      markDirty();
    });

    const negToggle = document.createElement('input');
    negToggle.type = 'checkbox';
    negToggle.checked = !!set.negative;
    negToggle.addEventListener('change', () => {
      set.negative = negToggle.checked;
      markDirty();
    });

    const negValue = input('number', set.negativeValue ?? '', { step: '0.01', min: '0' });
    negValue.addEventListener('input', () => {
      const v = negValue.value.trim();
      set.negativeValue = v === '' ? null : Number(v);
      markDirty();
    });

    const controls = document.createElement('div');
    controls.className = 'ak-editor__controls set-controls';
    controls.appendChild(field(t('quickScan.editSet'), setSelect));
    controls.appendChild(field('Test ID', testIdInput));
    controls.appendChild(field(t('exam.key.negativeLabel'), negToggle));
    controls.appendChild(field(t('exam.key.negativeValue'), negValue));
    root.appendChild(controls);

    // Header
    const header = document.createElement('div');
    header.className = 'key-table-header grid grid--6';
    for (const label of [
      t('quickScan.editQuestion'), t('quickScan.editType'),
      t('quickScan.editAnswer'), t('quickScan.editColumn'), '', '',
    ]) {
      const cell = document.createElement('div');
      cell.textContent = label;
      header.appendChild(cell);
    }
    root.appendChild(header);

    // Rows
    const rows = document.createElement('div');
    rows.className = 'key-table-rows';
    set.questions.forEach((q, qi) => {
      rows.appendChild(renderRow(set, q, qi));
    });
    root.appendChild(rows);

    // Add question
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'btn';
    addBtn.textContent = t('quickScan.addQuestion');
    addBtn.addEventListener('click', () => {
      const nextId = (set.questions.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) || 0) + 1;
      const nextCol = (set.questions.reduce((m, x) => Math.max(m, Number(x.answerSheetColumn) || 0), 0) || 0) + 1;
      set.questions.push({ id: nextId, type: 'MCQ_4', answerSheetColumn: nextCol, answer: '' });
      markDirty();
      render();
    });
    const addWrap = document.createElement('div');
    addWrap.className = 'form-actions';
    addWrap.appendChild(addBtn);
    root.appendChild(addWrap);
  }

  function renderRow(set, q, qi) {
    const row = document.createElement('div');
    row.className = 'key-table-row grid grid--6';

    const idInput = input('number', q.id, { min: '1', step: '1' });
    idInput.addEventListener('input', () => {
      q.id = idInput.value === '' ? '' : Number(idInput.value);
      markDirty();
    });

    const typeSelect = document.createElement('select');
    typeSelect.className = 'field__control';
    for (const typeName of BUILTIN_QUESTION_TYPES) {
      const opt = document.createElement('option');
      opt.value = typeName;
      opt.textContent = typeName;
      if (typeName === q.type) opt.selected = true;
      typeSelect.appendChild(opt);
    }
    typeSelect.addEventListener('change', () => {
      q.type = typeSelect.value;
      markDirty();
    });

    const answerInput = input('text', q.answer ?? '');
    answerInput.addEventListener('input', () => {
      q.answer = answerInput.value;
      markDirty();
    });

    const colInput = input('number', q.answerSheetColumn, { min: '1', step: '1' });
    colInput.addEventListener('input', () => {
      q.answerSheetColumn = colInput.value === '' ? '' : Number(colInput.value);
      markDirty();
    });

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn btn--ghost';
    removeBtn.textContent = t('quickScan.remove');
    removeBtn.addEventListener('click', () => {
      set.questions.splice(qi, 1);
      markDirty();
      render();
    });

    row.appendChild(idInput);
    row.appendChild(typeSelect);
    row.appendChild(answerInput);
    row.appendChild(colInput);
    row.appendChild(document.createElement('div'));
    row.appendChild(removeBtn);
    return row;
  }

  function input(type, value, extra = {}) {
    const el = document.createElement('input');
    el.type = type;
    el.className = 'field__control';
    el.value = value === null || value === undefined ? '' : String(value);
    for (const [k, v] of Object.entries(extra)) el.setAttribute(k, v);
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
        if (!Number.isInteger(idNum) || idNum < 1) errors.push(`Invalid question id "${q.id}".`);
        const colNum = Number(q.answerSheetColumn);
        if (!Number.isInteger(colNum) || colNum < 1) errors.push(`Q${q.id}: invalid sheet column.`);
        if (!BUILTIN_QUESTION_TYPES.includes(q.type)) errors.push(`Q${q.id}: unknown type "${q.type}".`);
        if (idsInSet.has(idNum)) errors.push(`Set ${set.set}: duplicate id ${idNum}.`);
        idsInSet.add(idNum);
        if (q.answer !== undefined && q.answer !== null && String(q.answer).trim() !== ''
          && /^MCQ_(\d+)$/.test(q.type)) {
          const maxLetter = Number(/^MCQ_(\d+)$/.exec(q.type)[1]);
          const ans = String(q.answer).trim().toUpperCase();
          if (/^[A-Z]/.test(ans) && ans.charCodeAt(0) - 64 > maxLetter) {
            errors.push(`Q${q.id}: answer ${q.answer} exceeds ${q.type} options.`);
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
