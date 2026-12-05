// src/views/home-view.js
// Home page for EvalBee Clone (P0.4): identity + quick links into the
// feature routes. Links navigate client-side via app.routeTo().

import { View } from '../utils/router.js';
import { t } from '../utils/i18n.js';

const LINKS = [
  { href: '/scan', label: 'home.scan' },
  { href: '/exams', label: 'nav.exams' },
  { href: '/sheets', label: 'nav.sheets' },
  { href: '/results', label: 'nav.results' },
];

export default class HomeView extends View {
  render() {
    const cards = LINKS.map((link) => {
      const card = this.createElement('a', {
        class: 'card',
        href: link.href,
      }, [
        this.createElement('h3', {}, t(link.label)),
      ]);
      this._on(card, 'click', (event) => {
        event.preventDefault();
        this.app.routeTo(link.href);
      });
      return card;
    });

    this.root = this.createElement('section', { class: 'home' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, t('app.name')),
        this.createElement('p', { class: 'home__tagline' }, t('app.tagline')),
      ]),
      this.createElement('div', { class: 'link-grid' }, cards),
    ]);

    return this.root;
  }
}
