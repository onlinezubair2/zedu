// src/views/coming-soon-view.js
// Placeholder view for features still under construction (P0.4). Shared by
// the exams/sheets/results routes and used as the 404 fallback.

import { View } from '../utils/router.js';
import { t } from '../utils/i18n.js';

export default class ComingSoonView extends View {
  render() {
    const title = this.ctx.title || this.ctx.meta?.title || this.ctx.routeName || '';

    this.root = this.createElement('section', { class: 'coming' }, [
      title !== '' ? this.createElement('h2', { class: 'coming__title' }, title) : this.createElement('h2', { class: 'coming__title' }, t('common.comingSoon')),
      this.createElement('p', { class: 'coming__text' }, t('common.comingSoon')),
    ]);

    return this.root;
  }
}
