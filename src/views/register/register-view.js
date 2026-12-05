// src/views/register/register-view.js
// Student register (P0.5): per-class roster with client-side search (name or
// roll) plus pagination. Page size is configurable (10/25/50 per page), stored
// in localStorage, and searching/changing page size resets page to 1. Class id
// from the classId query param: /register/register?classId=<id>.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { registerPage, registerSubNav, section, emptyState, statusSelect } from './register-ui.js';

const PAGE_SIZES = [10, 25, 50];
const DEFAULT_PAGE_SIZE = 25;
const PAGE_SIZE_STORE = 'register:pageSize';

// Pure helpers (DOM-free so they can be unit-tested).

// Filter students by a case-insensitive match against name or roll.
export function filterStudents(students, query) {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return students.slice();
  return students.filter((student) => {
    const name = String(student.name ?? '').toLowerCase();
    const roll = String(student.roll ?? student.id ?? '').toLowerCase();
    return name.includes(q) || roll.includes(q);
  });
}

// Slice a (possibly filtered) student list onto a page. The page is clamped to
// [1, pageCount], and pageCount is 1 for an empty list. Returns the visible rows
// plus the totals the toolbar needs.
export function paginateStudents(students, query, page, pageSize) {
  const total = students.length;
  const pageCount = total === 0 ? 1 : Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), pageCount);
  const rows = students.slice((safePage - 1) * pageSize, safePage * pageSize);
  return { rows, total, page: safePage, pageCount };
}

export default class RegisterView extends View {
  render() {
    const { article, body } = registerPage({
      title: t('register.register'),
      subtitle: t('register.register.subtitle'),
    });
    body.append(registerSubNav({
      routeTo: (href) => this.app.routeTo(href),
      current: this.ctx.routeName,
    }));

    this._pageSize = this._loadPageSize();
    this._search = '';
    this._page = 1;
    this._students = [];
    this._enrolments = [];
    this._content = this.createElement('div', { class: 'register__content' });
    body.append(this._content);

    const classId = this.ctx.query.classId;
    if (!classId) {
      this._content.append(emptyState(t('register.register.noEnrolments')));
      return article;
    }
    void this.load(classId);
    return article;
  }

  _loadPageSize() {
    let raw = null;
    try { raw = localStorage.getItem(PAGE_SIZE_STORE); } catch { raw = null; }
    const value = raw ? Number(raw) : NaN;
    return PAGE_SIZES.includes(value) ? value : DEFAULT_PAGE_SIZE;
  }

  _savePageSize(size) {
    this._pageSize = size;
    try { localStorage.setItem(PAGE_SIZE_STORE, String(size)); } catch { /* best effort */ }
  }

  async load(classId) {
    const records = this.app.records;
    if (!records) {
      this._content.append(emptyState(t('register.register.noEnrolments')));
      return;
    }
    try {
      const [students, enrolments] = await Promise.all([
        records.getStudentsByClass(classId),
        records.getEnrolments(),
      ]);
      this._students = students || [];
      this._enrolments = enrolments || [];
      this._page = 1;
      this._render();
    } catch (err) {
      this._content.append(emptyState(`Error: ${err.message}`));
    }
  }

  _render() {
    const filtered = filterStudents(this._students, this._search);
    const { rows, total, pageCount } = paginateStudents(filtered, null, this._page, this._pageSize);
    this._content.replaceChildren();
    this._content.append(this._toolbar(total, pageCount));
    if (rows.length === 0) {
      const message = filtered.length === 0
        ? t('register.class.studentsEmpty')
        : t('register.register.noMatch', { query: this._search.trim() });
      this._content.append(emptyState(message));
      return;
    }
    const body = this.createElement('tbody', {}, rows.map((student) =>
      this.createElement('tr', {}, [
        this.createElement('td', {}, [String(student.name ?? '')]),
        this.createElement('td', {}, [this.registrationCell(student, this._enrolments)]),
      ])));
    const table = this.createElement('table', { class: 'register__table register__grid' }, [
      this.createElement('thead', {}, [
        this.createElement('tr', {}, [
          this.createElement('th', {}, [t('register.form.name')]),
          this.createElement('th', {}, [t('register.register.status')]),
        ])]),
      body,
    ]);
    this._content.append(section(t('register.register'), [table]));
  }

  registrationCell(student, enrolments) {
    const my = enrolments.filter((enrolment) => enrolment.studentId === student.id);
    if (my.length === 0) {
      return this.createElement('td', { class: 'register__cell-empty' }, [t('register.profile.noEnrolments')]);
    }
    const cells = my.map((enrolment) =>
      statusSelect({
        current: enrolment.status,
        onChange: (status) => void this.app.updateEnrolmentStatus(student.roll, enrolment.subjectId, status),
      }));
    return this.createElement('td', { class: 'register__cell-enrolments' }, cells);
  }

  _toolbar(total, pageCount) {
    return this.createElement('div', { class: 'register__toolbar' }, [
      this._searchInput(),
      this._pagination(total, pageCount),
    ]);
  }

  _searchInput() {
    const input = this.createElement('input', {
      type: 'search',
      class: 'register__search',
      placeholder: t('register.register.searchPlaceholder'),
      'aria-label': t('register.register.search'),
      value: this._search,
    });
    this._on(input, 'input', () => {
      this._search = input.value;
      this._page = 1;
      this._render();
    });
    return input;
  }

  _pageSizeSelect() {
    const select = this.createElement('select', { class: 'register__pageSize' });
    PAGE_SIZES.forEach((size) => {
      const option = this.createElement('option', { value: String(size) }, [String(size)]);
      if (size === this._pageSize) option.selected = true;
      select.append(option);
    });
    select.value = String(this._pageSize);
    this._on(select, 'change', () => {
      const size = Number(select.value);
      this._savePageSize(size);
      this._page = 1;
      this._render();
    });
    return select;
  }

  _pagination(total, pageCount) {
    const info = this.createElement('span', {
      class: 'register__page-info',
    }, [t('register.register.pageInfo', { page: this._page, pages: pageCount })]);
    const prev = this.button(t('register.register.prevPage'), 'register__page-btn', () => {
      this._goPage(this._page - 1);
    });
    const next = this.button(t('register.register.nextPage'), 'register__page-btn', () => {
      this._goPage(this._page + 1);
    });
    const sizeSelect = this._pageSizeSelect();
    const label = this.createElement('span', { class: 'register__pageSizeLabel' }, [t('register.register.pageSize')]);
    const pageSizeWrap = this.createElement('label', { class: 'register__pageSizeWrap' }, [label, sizeSelect]);
    const count = this.createElement('span', { class: 'register__rowCount' }, [t('register.register.rowCount', { count: total })]);

    prev.disabled = this._page <= 1;
    next.disabled = this._page >= pageCount;

    return this.createElement('div', { class: 'register__pagination' }, [prev, info, next, pageSizeWrap, count]);
  }

  _goPage(page) {
    this._page = page;
    this._render();
  }
}
