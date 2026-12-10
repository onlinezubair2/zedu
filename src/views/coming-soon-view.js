// src/views/coming-soon-view.js
// Placeholder view for features still under construction (P0.4). Shared by the
// 404 fallback. Presentation-only.

import { View } from '../utils/router.js';
import { t } from '../utils/i18n.js';

export default class ComingSoonView extends View {
  render() {
    this.root = this.createElement('section', { class: 'view coming' }, [
      this.createElement('div', { class: 'coming__panel' }, [
        this.createElement('h2', { class: 'coming__title' }, [t('common.notFoundPage')]),
        this.createElement('p', { class: 'coming__text' }, [t('common.comingSoon')]),
        this.createElement('div', { class: 'form-actions coming__actions' }, [
          this.createElement('button', {
            class: 'btn btn--primary',
            onClick: () => this.app.routeTo('/'),
          }, [t('action.goToHome')]),
        ]),
      ]),
    ]);

    return this.root;
  }
}
