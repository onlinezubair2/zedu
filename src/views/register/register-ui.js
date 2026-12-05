// src/views/register/register-ui.js
// Shared DOM helpers for the P0.5 register views (plan/04 §4.5). Keeps every
// register view to a few lines of content and a consistent page frame, section
// headers, sub-navigation and status <select> controls. Views never write to
// IndexedDB; they read this.app.records and mutate through the controller.

import { t } from '../../utils/i18n.js';
import { ENROLMENT_STATUSES } from '../../db/evalbee-records.js';

export function statusKey(status) {
  return `register.status.${status}`;
}

export function registerPage({ title, subtitle }) {
  const header = document.createElement('header');
  header.className = 'register__header';

  const titleEl = document.createElement('h1');
  titleEl.className = 'register__title';
  titleEl.textContent = title;

  header.append(titleEl);

  if (subtitle) {
    const subtitleEl = document.createElement('p');
    subtitleEl.className = 'register__subtitle';
    subtitleEl.textContent = subtitle;
    header.append(subtitleEl);
  }

  const actions = document.createElement('div');
  actions.className = 'register__actions';

  const body = document.createElement('div');
  body.className = 'register__body';

  const article = document.createElement('article');
  article.className = 'view register';
  header.append(actions);
  article.append(header, body);

  return { article, actions, body };
}

export function registerSubNav({ routeTo, current }) {
  const items = [
    { routeName: 'register/dashboard', href: '/register', labelKey: 'register.dashboard' },
    { routeName: 'register/classes', href: '/register/classes', labelKey: 'register.classes' },
    { routeName: 'register/register', href: '/register/register', labelKey: 'register.register' },
    { routeName: 'register/subjects', href: '/register/subjects', labelKey: 'register.subjects' },
  ];

  const nav = document.createElement('nav');
  nav.className = 'register__nav';

  for (const item of items) {
    const link = document.createElement('a');
    link.className = 'register__nav-link';
    link.href = item.href;
    link.textContent = t(item.labelKey);
    if (current === item.routeName) {
      link.classList.add('is-active');
    }
    link.addEventListener('click', (event) => {
      event.preventDefault();
      routeTo(item.href);
    });
    nav.append(link);
  }

  return nav;
}

export function section(titleKey, nodes) {
  const el = document.createElement('section');
  el.className = 'register__section';

  if (titleKey) {
    const heading = document.createElement('h2');
    heading.className = 'register__section-title';
    heading.textContent = t(titleKey);
    el.append(heading);
  }

  if (nodes) {
    if (Array.isArray(nodes)) {
      el.append(...nodes);
    } else {
      el.append(nodes);
    }
  }

  return el;
}

export function emptyState(text) {
  const el = document.createElement('p');
  el.className = 'register__empty';
  el.textContent = text;
  return el;
}

export function statusSelect({ current, onChange }) {
  const select = document.createElement('select');
  select.className = 'field__control register__status';

  for (const status of ENROLMENT_STATUSES) {
    const option = document.createElement('option');
    option.value = status;
    option.textContent = t(statusKey(status));
    if (status === current) {
      option.selected = true;
    }
    select.append(option);
  }

  if (typeof onChange === 'function') {
    select.addEventListener('change', () => onChange(select.value));
  }

  return select;
}

export function button(labelText, className, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.textContent = labelText;
  button.addEventListener('click', onClick);
  return button;
}
