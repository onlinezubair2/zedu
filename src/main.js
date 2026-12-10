// src/main.js
// EvalBee Clone · app entrypoint (P0.4).
//
// Boots the router/controller (createApp) and builds the top navigation from
// the same route registry the router uses. Navigation is client-side: link
// clicks call router.navigate() instead of doing a full page load, and the
// active link is refreshed on every route:changed event (plan/04 §4.4).

import './app.css';
import { createApp } from './app.js';
import { t } from './utils/i18n.js';
import { BRAND } from './utils/branding.js';
import { isActiveHref } from './ui/nav-active.js';

const NAV = [
  { href: '/', label: 'nav.home' },
  { href: '/register', label: 'nav.register' },
  { href: '/exams', label: 'nav.exams' },
  { href: '/sheets', label: 'nav.sheets' },
  { href: '/scan', label: 'scan.title' },
  { href: '/results', label: 'nav.results' },
  { href: '/teacher/profile', label: 'teacher.title' },
  { href: '/settings', label: 'nav.settings' },
];

function buildNav(app) {
  const nav = document.createElement('nav');
  nav.className = 'topnav';
  nav.setAttribute('aria-label', 'Main');

  const brand = document.createElement('a');
  brand.className = 'topnav__brand';
  brand.href = '/';
  brand.textContent = BRAND.NAME;
  brand.addEventListener('click', (event) => {
    event.preventDefault();
    if (app.router) {
      app.router.navigate('/');
    }
  });
  nav.appendChild(brand);

  const links = NAV.map((item) => {
    const link = document.createElement('a');
    link.className = 'topnav__link';
    link.href = item.href;
    link.textContent = t(item.label);
    link._navHref = item.href;
    link.addEventListener('click', (event) => {
      event.preventDefault();
      if (app.router) {
        app.router.navigate(item.href);
      }
    });
    return link;
  });

  for (const link of links) nav.appendChild(link);

  const setActive = (path) => {
    for (const link of links) {
      link.classList.toggle('is-active', isActiveHref(link._navHref, path));
    }
  };

  return { nav, setActive };
}

async function main() {
  const app = await createApp({ root: document.getElementById('app-host') });
  const { nav, setActive } = buildNav(app);
  document.body.insertBefore(nav, document.getElementById('app-host'));

  app.bus.on('route:changed', () => {
    setActive(location.pathname);
  });
  setActive(location.pathname);

  document.dispatchEvent(new Event('app:ready'));
  window.dispatchEvent(new Event('app:ready'));

  // Register the service worker in production only.
  // Service workers require HTTPS or localhost.
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn('[PWA] Service worker registration failed:', error);
    }
  }
}

main();
