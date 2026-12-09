// src/services/sheet-catalogue.js
// Catalogue of every blank sheet template the app can print, with the
// specifications the Sheets page displays next to each download action.
//
// Pure data assembly: no DOM, no DB, no rendering. The view (sheets-view.js)
// turns each entry into a card and renders/downloads the PDF through
// sheet-templates.js + sheet-pdf.js.
//
// D-074: only the ADM family is offered. The legacy EVB family ("Set number
// A-D") is retired and intentionally excluded from the download catalogue.

import { ADM_TEMPLATES } from './adm-sheet.js';

const PAPER = 'A4';

/**
 * Build the blank-sheet catalogue.
 * @returns {Array<{
 *   key: string, family: 'ADM', templateId: string,
 *   displayName: string, questionCount: number, fileName: string,
 *   specs: {
 *     optionCount: number,
 *     paper: string,
 *     rollRows: number|null, rollColumns: number|null, rollDigits: number|null,
 *     testIdDigits: number|null,
 *     setNumberRange: string|null,
 *     answerColumns: number|null,
 *     qr: boolean,
 *     twoUp: boolean,
 *   }
 * }>}
 */
export function buildSheetCatalogue() {
  const entries = [];

  for (const [id, cfg] of Object.entries(ADM_TEMPLATES)) {
    entries.push({
      key: id,
      family: 'ADM',
      templateId: id,
      displayName: cfg.displayName,
      questionCount: cfg.questionCount,
      fileName: `zedu-${id}.pdf`,
      specs: {
        optionCount: cfg.optionCount,
        paper: PAPER,
        rollRows: null,
        rollColumns: null,
        rollDigits: cfg.rollNumberDigits,
        testIdDigits: cfg.testIdDigits,
        setNumberRange: '01–99',
        answerColumns: cfg.answerColumnCount,
        qr: true,
        twoUp: false,
      },
    });
  }

  return entries;
}

export default { buildSheetCatalogue };
