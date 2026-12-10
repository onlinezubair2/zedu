// src/views/home-view.js
// Home page for EvalBee Clone (P0.4): identity + quick links into the
// feature routes. Links navigate client-side via app.routeTo().

import { View } from '../utils/router.js';
import { t } from '../utils/i18n.js';

// The four existing entry points, unchanged. Descriptions are presentation-only.
const LINKS = [
  { href: '/scan', label: 'home.scan', desc: 'home.scanDesc' },
  { href: '/exams', label: 'nav.exams', desc: 'home.examsDesc' },
  { href: '/sheets', label: 'nav.sheets', desc: 'home.sheetsDesc' },
  { href: '/results', label: 'nav.results', desc: 'home.resultsDesc' },
];

export default class HomeView extends View {
  render() {
    const cards = LINKS.map((link) => {
      const card = this.createElement('a', {
        class: 'card home-card',
        href: link.href,
      }, [
        this.createElement('h3', { class: 'home-card__title' }, t(link.label)),
        this.createElement('p', { class: 'home-card__desc' }, t(link.desc)),
      ]);
      this._on(card, 'click', (event) => {
        event.preventDefault();
        this.app.routeTo(link.href);
      });
      return card;
    });

    this.root = this.createElement('section', { class: 'home' }, [
      this.createElement('header', { class: 'home__header' }, [
        this.createElement('h1', {}, t('app.name')),
        this.createElement('p', { class: 'home__tagline' }, t('app.tagline')),
      ]),
      this.createElement('p', { class: 'home__subtitle' }, t('home.subtitle')),
      this.createElement('div', { class: 'link-grid' }, cards),
    ]);

    return this.root;
  }
}
