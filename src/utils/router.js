// src/utils/router.js
// History-based SPA router for EvalBee Clone (P0.4).
//
// Two responsibilities in one module (plan/04 §4.4):
//   - A View base class: views extend it; they build DOM through createElement
//     which enforces the textContent-only rule and tracks listeners for clean
//     teardown.
//   - A Router: route-level dynamic import(), beforeEach guard hooks, a
//     render/destroy lifecycle, and popstate support.
//
// Convention (plan/03 §3.4, README §5): views are constructed with the app
// controller plus a route context, and every UI string comes through t().

import { t } from './i18n.js';

export class View {
  constructor(app, ctx) {
    this.app = app;
    this.ctx = ctx;
    this.root = null;
    this._listeners = [];
  }

  createElement(tag, attrs, children) {
    const el = document.createElement(tag);
    if (attrs) {
      this._applyAttrs(el, attrs);
    }
    if (children) {
      this._appendChildren(el, children);
    }
    return el;
  }

  _appendChildren(el, children) {
    for (const child of children) {
      if (child === null || child === undefined || child === false || child === true) {
        continue;
      }
      if (typeof child === 'string' || typeof child === 'number') {
        el.appendChild(document.createTextNode(String(child)));
      } else if (child instanceof View) {
        const node = child.render?.();
        if (node) {
          el.appendChild(node);
        }
      } else if (Array.isArray(child)) {
        this._appendChildren(el, child);
      } else if (child instanceof Node) {
        el.appendChild(child);
      }
    }
  }

  _applyAttrs(el, attrs) {
    for (const key of Object.keys(attrs)) {
      const value = attrs[key];
      if (value === null || value === undefined || value === false) {
        continue;
      }
      if (key === 'class') {
        el.className = value;
      } else if (key === 'dataset') {
        for (const name of Object.keys(value)) {
          el.dataset[name] = value[name];
        }
      } else if (key === 'style' && typeof value === 'object') {
        for (const name of Object.keys(value)) {
          el.style[name] = value[name];
        }
      } else if (key.startsWith('on') && typeof value === 'function') {
        const event = key.slice(2).toLowerCase();
        this._on(el, event, value);
      } else {
        el.setAttribute(key, value);
      }
    }
  }

  _on(el, event, fn) {
    el.addEventListener(event, fn);
    this._listeners.push(() => el.removeEventListener(event, fn));
  }

  render() {
    throw new Error('render() not implemented');
  }

  destroy() {
    for (const off of this._listeners) {
      off();
    }
    this._listeners.length = 0;
    this.root?.remove();
    this.root = null;
  }

  loadingState(message) {
    return this.createElement('div', { class: 'loading-state' }, [
      this.createElement('span', { class: 'spinner' }),
      message || t('common.loading'),
    ]);
  }

  backLink(href, label) {
    const nav = this.createElement('nav', { class: 'view__back' });
    const link = this.createElement('a', { href }, [label || t('action.back')]);
    this._on(link, 'click', (e) => {
      e.preventDefault();
      this.app.routeTo(href);
    });
    nav.appendChild(link);
    return nav;
  }

  button(labelText, className, onClick) {
    const btn = this.createElement('button', {
      type: 'button',
      class: className,
      onClick,
    }, [labelText]);
    return btn;
  }

  formActions(primaryBtn, cancelBtn) {
    return this.createElement('div', { class: 'form-actions' }, [primaryBtn, cancelBtn]);
  }
}

export class Router {
  constructor({ root, app, routes }) {
    this.root = root;
    this.app = app;
    this._routes = new Map();
    this._beforeHooks = [];
    this._current = null;
    this.currentPath = '';
    // Monotonic token: a navigation started while another is mid-render (e.g.
    // a view redirecting from render() when required context is missing) makes
    // the older navigation abandon before it appends anything.
    this._navToken = 0;
    this._onPopState = this._onPopState.bind(this);
    if (routes) {
      for (const [path, def] of Object.entries(routes)) {
        this._routes.set(path, def);
      }
    }
  }

  addRoute(def) {
    if (!def || !def.path) {
      throw new Error('addRoute: route needs a path');
    }
    this._routes.set(def.path, def);
    return this;
  }

  beforeEach(fn) {
    this._beforeHooks.push(fn);
    return this;
  }

  match(pathname) {
    const def = this._routes.get(pathname);
    return def ? { route: def, pathname } : null;
  }

  _onPopState() {
    const pathname = location.pathname;
    if (pathname === this.currentPath) {
      return;
    }
    void this.navigate(pathname);
  }

  async navigate(path, { replace = false } = {}) {
    // Claim this navigation. Any navigation that started earlier and is still
    // mid-render will see a newer token and abandon before touching the DOM.
    const navToken = ++this._navToken;
    const url = new URL(path, 'https://evalbee.test');
    const pathname = url.pathname;
    const query = Object.fromEntries(url.searchParams.entries());
    const match = this.match(pathname);
    const ctx = {
      params: {},
      query,
      pathname,
      routeName: match ? match.route.name ?? null : null,
      meta: match ? (match.route.meta ?? {}) : {},
      title: match ? (match.route.title ?? match.route.meta?.title) : null,
      route: match ? match.route : null,
    };

    for (const hook of this._beforeHooks) {
      try {
        const decision = await hook(ctx, this);
        if (decision === false) {
          return false;
        }
        if (typeof decision === 'string') {
          this._replaceHistory(decision);
          await this.navigate(decision);
          return true;
        }
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error('[router] beforeEach hook error:', err);
        this.app.toast?.(`${t('error.route')} ${err.message}`);
        return false;
      }
    }

    if (!match) {
      await this._renderNotFound(pathname, { replace });
      return false;
    }

    try {
      if (navToken === this._navToken) {
        await this._destroyCurrent();
      }
      const Component = await this._loadComponent(match.route);
      const view = new Component(this.app, ctx);
      const node = view.render();
      // A view may navigate during render() (e.g. missing required context).
      // If a newer navigation started while this one was rendering, abandon:
      // the newer navigation owns the DOM and _current.
      if (navToken !== this._navToken) return false;
      this.root.appendChild(node);
      this._current = { view, route: match.route, pathname, node };
      this.currentPath = pathname;
      const qs = query && Object.keys(query).length ? `?${new URLSearchParams(query).toString()}` : '';
      if (replace) {
        history.replaceState({}, '', pathname + qs);
      } else {
        history.pushState({}, '', pathname + qs);
      }
      this.app.bus.emit('route:changed', { pathname, ctx });
      return true;
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('[router] navigate error:', err);
      await this._renderNotFound(pathname);
      return false;
    }
  }

  _loadComponent(route) {
    const factory = typeof route.component === 'function' ? route.component : null;
    if (!factory) {
      return route.component ?? route;
    }
    return Promise.resolve(factory()).then((mod) => {
      return mod.default ?? mod.view ?? mod;
    });
  }

  _renderNotFound(pathname, { replace = false } = {}) {
    return this._destroyCurrent().then(async () => {
      try {
        const mod = await import('../views/coming-soon-view.js');
        const Component = mod.default ?? mod.view ?? mod;
        const ctx = {
          params: {},
          query: {},
          pathname,
          routeName: 'not-found',
          meta: {},
          title: '404',
          route: { name: 'not-found', meta: { notFound: true } },
        };
        const view = new Component(this.app, ctx);
        const node = view.render();
        this.root.appendChild(node);
        this._current = { view, route: ctx.route, pathname, node };
        this.currentPath = pathname;
        if (replace) {
          history.replaceState({}, '', pathname);
        } else {
          history.pushState({}, '', pathname);
        }
        this.app.bus.emit('route:changed', { pathname, ctx });
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error('[router] 404 render error:', err);
        this.root.textContent = t('common.notFound');
      }
    });
  }

  _replaceHistory(path) {
    const url = new URL(path, 'https://evalbee.test');
    history.replaceState({}, '', url.pathname + url.search);
  }

  _destroyCurrent() {
    if (this._current) {
      try {
        this._current.view.destroy();
      } catch {
        // ignore teardown errors
      }
      // Views may not expose their root node (e.g. some build DOM elsewhere), so
      // remove the exact node that was appended, guaranteeing no stacking.
      try {
        this._current.node?.remove?.();
      } catch {
        // ignore detach errors
      }
      this._current = null;
    }
    return Promise.resolve();
  }

  start() {
    window.addEventListener('popstate', this._onPopState);
    return this;
  }

  stop() {
    window.removeEventListener('popstate', this._onPopState);
    return this._destroyCurrent();
  }

  destroy() {
    this.stop();
  }
}

export default Router;
