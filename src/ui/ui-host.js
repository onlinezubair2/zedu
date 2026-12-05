// src/ui/ui-host.js
// Shell surface for EvalBee Clone (P0.4): toasts, modals, and theming.
//
// Conventions enforced here (plan/03 §3.4, README §5):
//   - textContent only; never set innerHTML.
//   - no direct IndexedDB writes.
//   - theming via CSS custom properties (see src/app.css).
//
// The toasts container lives on document.body so it survives navigation
// (views are swapped under a single host element, so a toast inside it would
// be torn down with the view).

import { t } from '../utils/i18n.js';

export class UIHost {
  constructor({ root }) {
    this.root = root;
    this._container = null;
    this._modalEl = null;
  }

  setTheme(mode) {
    const value = mode === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = value;
    return value;
  }

  ensureContainer() {
    if (this._container) {
      return this._container;
    }
    this._container = document.createElement('div');
    this._container.className = 'toasts';
    this._container.setAttribute('role', 'status');
    this._container.setAttribute('aria-live', 'polite');
    document.body.appendChild(this._container);
    return this._container;
  }

  toast(message, opts = {}) {
    const el = document.createElement('div');
    el.className = `toast toast--${opts.level ?? 'info'}`;
    el.setAttribute('role', 'status');
    el.textContent = message;
    this.ensureContainer().appendChild(el);
    const timeout = opts.timeout ?? 4000;
    if (timeout !== 0) {
      setTimeout(() => {
        el.remove();
      }, timeout);
    }
    return el;
  }

  showMessage(opts) {
    const title = opts.title ?? '';
    const message = typeof opts.message === 'string' ? opts.message : opts.message ?? '';
    const onClose = opts.onClose;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn--primary';
    button.textContent = opts.buttonText ?? t('action.close');
    button.addEventListener('click', () => {
      this.hideModal();
    });
    const actions = document.createElement('div');
    actions.className = 'modal__actions';
    actions.appendChild(button);

    const body = document.createElement('div');
    body.className = 'modal__body';
    if (title) {
      body.appendChild(document.createElement('h2'));
      body.children[0].textContent = title;
    }
    body.appendChild(document.createTextNode(message));

    const el = document.createElement('div');
    el.className = 'modal__wrap';
    el.appendChild(document.createElement('div'));
    el.children[0].className = 'modal';
    el.children[0].setAttribute('role', 'dialog');
    el.children[0].setAttribute('aria-modal', 'true');
    el.children[0].appendChild(body);
    el.children[0].appendChild(actions);

    if (this._modalEl) {
      this._modalEl.remove();
      this._modalEl = null;
    }
    this._modalEl = el;
    document.body.appendChild(el);

    return {
      hide: () => {
        this.hideModal();
        if (typeof onClose === 'function') {
          onClose();
        }
      },
      element: el,
    };
  }

  hideModal() {
    if (this._modalEl) {
      this._modalEl.remove();
      this._modalEl = null;
    }
  }
}

export default UIHost;
