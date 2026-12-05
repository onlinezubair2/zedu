// src/components/academic-autocomplete.js
// Reusable academic search/select control (integration plan §9). DOM-based,
// accessible (combobox/listbox roles, keyboard navigation), and free of
// academic business rules: it receives candidates, a label function, a filter
// and an explicit onSelect callback. A highlighted suggestion is only a visual
// state until the user explicitly selects it (Enter/click) — never committed by
// typing.
//
// Convention: builds DOM with document.createElement + textContent only.

import { search } from '../services/academic-search.js';

let uid = 0;

/**
 * @param {object} opts
 * @param {Array<object>} opts.candidates
 * @param {(item:object)=>string} opts.labelOf
 * @param {(item:object)=>void} opts.onSelect - committed on explicit selection
 * @param {(item:object)=>boolean} [opts.filter]
 * @param {string} [opts.placeholder]
 * @param {string} [opts.value] - initial display value
 * @param {boolean} [opts.allowCustom] - allow committing the typed text
 * @param {(text:string)=>void} [opts.onCustom]
 * @param {number} [opts.limit]
 * @returns {{ el:HTMLElement, setValue:(v:string)=>void, refresh:()=>void, destroy:()=>void }}
 */
export function createAcademicAutocomplete(opts) {
  const id = `ac-${++uid}`;
  const limit = opts.limit ?? 8;

  const wrapper = document.createElement('div');
  wrapper.className = 'autocomplete';

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'field__control autocomplete__input';
  input.id = id;
  input.autocomplete = 'off';
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-controls', `${id}-list`);
  if (opts.placeholder) input.placeholder = opts.placeholder;
  if (opts.value) input.value = opts.value;

  const list = document.createElement('ul');
  list.className = 'autocomplete__list';
  list.id = `${id}-list`;
  list.setAttribute('role', 'listbox');
  list.hidden = true;

  wrapper.append(input, list);

  let results = [];
  let activeIndex = -1;
  let committed = null;

  function render() {
    list.textContent = '';
    if (results.length === 0) {
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      return;
    }
    results.forEach((r, i) => {
      const li = document.createElement('li');
      li.className = `autocomplete__option${i === activeIndex ? ' is-active' : ''}`;
      li.id = `${id}-opt-${i}`;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', i === activeIndex ? 'true' : 'false');
      li.textContent = r.label;
      li.addEventListener('mousedown', (e) => e.preventDefault());
      li.addEventListener('click', () => commit(r.item));
      list.appendChild(li);
    });
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    if (activeIndex >= 0) input.setAttribute('aria-activedescendant', `${id}-opt-${activeIndex}`);
    else input.removeAttribute('aria-activedescendant');
  }

  function refresh() {
    const q = input.value;
    results = search(opts.candidates || [], q, {
      labelOf: opts.labelOf,
      filter: opts.filter,
      limit,
    });
    activeIndex = results.length ? 0 : -1;
    render();
  }

  function close() {
    results = [];
    activeIndex = -1;
    list.textContent = '';
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }

  function commit(item) {
    committed = item;
    input.value = opts.labelOf(item);
    close();
    opts.onSelect?.(item);
  }

  function commitCustom() {
    const text = input.value.trim();
    if (!text) return;
    committed = null;
    close();
    opts.onCustom?.(text);
  }

  input.addEventListener('input', refresh);
  input.addEventListener('focus', refresh);
  input.addEventListener('blur', () => setTimeout(close, 100));

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      if (!results.length) { refresh(); return; }
      e.preventDefault();
      activeIndex = Math.min(activeIndex + 1, results.length - 1);
      render();
    } else if (e.key === 'ArrowUp') {
      if (!results.length) return;
      e.preventDefault();
      activeIndex = Math.max(activeIndex - 1, 0);
      render();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && results[activeIndex]) commit(results[activeIndex].item);
      else if (opts.allowCustom) commitCustom();
    } else if (e.key === 'Escape') {
      close();
    }
  });

  return {
    el: wrapper,
    setValue(v) { input.value = v ?? ''; },
    refresh,
    get value() { return committed; },
    destroy() { wrapper.remove(); },
  };
}

export default { createAcademicAutocomplete };
