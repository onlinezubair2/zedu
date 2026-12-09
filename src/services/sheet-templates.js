// src/services/sheet-templates.js
// Unified sheet-template facade. Presents the two sheet families through one
// API so the UI can list and render either kind without special-casing:
//   - 'EVB'  : the original presets (standard-sheets.js + sheet-renderer.js)
//   - 'ADM'  : Addmen-style universal family (adm-sheet.js + adm-renderer.js)
//
// Each family keeps its own id/geometry; this module only unifies listing and
// rendering dispatch. Existing EVB behaviour is untouched.
//
// Convention: pure dispatch; no DOM/DB.

import { getAllPresets, getPresetById } from './standard-sheets.js';
import sheetRenderer from './sheet-renderer.js';
import admSheet from './adm-sheet.js';
import admRenderer from './adm-renderer.js';

export const FAMILIES = { EVB: 'EVB', ADM: 'ADM' };

// D-074: the legacy EVB family (its "Set number A-D" paper-set block) is
// retired. It is no longer offered anywhere in the UI (catalogue or exam
// generation) but stays renderable/resolvable so any already-generated sheets
// remain printable and decodable.
export const ENABLED_FAMILIES = { EVB: false, ADM: true };

// Full template list (all families), used for key resolution.
function listAllTemplates() {
  const entries = [];

  for (const [presetId, preset] of Object.entries(getAllPresets())) {
    entries.push({
      key: preset.templateId,
      family: FAMILIES.EVB,
      presetId,
      templateId: preset.templateId,
      displayName: `${presetId} — ${preset.questionCount} Questions (A-D)`,
      questionCount: preset.questionCount,
      supports2Up: Boolean(preset.print?.['2-up']?.enabled),
    });
  }

  for (const [templateId, cfg] of Object.entries(admSheet.ADM_TEMPLATES)) {
    entries.push({
      key: templateId,
      family: FAMILIES.ADM,
      presetId: null,
      templateId,
      displayName: cfg.displayName,
      questionCount: cfg.questionCount,
      supports2Up: false,
    });
  }

  // Group by family then by question count for a stable order.
  const famOrder = { EVB: 0, ADM: 1 };
  return entries.sort((a, b) =>
    (famOrder[a.family] - famOrder[b.family]) || (a.questionCount - b.questionCount),
  );
}

// Build the unified catalogue: one entry per SELECTABLE template (enabled
// families only). key = unique selector key (we use the template id).
export function listTemplates() {
  return listAllTemplates().filter((entry) => ENABLED_FAMILIES[entry.family] !== false);
}

export function getTemplate(key) {
  return listAllTemplates().find((t) => t.key === key) || null;
}

/**
 * Render a template by key onto a Canvas2D context.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} key - template id (see listTemplates)
 * @param {{rollNumber?:string, examId?:string, instituteName?:string, title?:string, logo?:Image|null}} [opts]
 * @returns {{ family:string, qrPayload:string }}
 */
export function renderTemplate(ctx, key, opts = {}) {
  const entry = getTemplate(key);
  if (!entry) throw new Error(`Unknown template: ${key}`);

  if (entry.family === FAMILIES.EVB) {
    const preset = getPresetById(entry.presetId);
    const meta = sheetRenderer.renderSheet1Up(ctx, {
      preset,
      examId: opts.examId || '',
      rollNumber: opts.rollNumber || '',
      ...(opts.metadataValues ? { metadataValues: opts.metadataValues } : {}),
    });
    return { family: FAMILIES.EVB, qrPayload: meta.qrPayload };
  }

  const geo = admSheet.buildAdmGeometry(entry.templateId);
  const meta = admRenderer.renderAdmSheet(ctx, geo, {
    instituteName: opts.instituteName,
    title: opts.title,
    logo: opts.logo,
    testId: opts.testId,
    qrEnabled: opts.qrEnabled,
    setNumber: opts.setNumber,
  });
  return { family: FAMILIES.ADM, qrPayload: meta.qrPayload };
}

/**
 * Return the coordinate map for a template (ADM only; EVB maps are produced by
 * the existing geometry helpers). Throws for EVB, whose map is not modelled
 * here.
 * @param {string} key
 * @returns {object}
 */
export function getTemplateMap(key) {
  const entry = getTemplate(key);
  if (!entry) throw new Error(`Unknown template: ${key}`);
  if (entry.family === FAMILIES.ADM) {
    return admSheet.buildAdmGeometry(entry.templateId);
  }
  throw new Error(`Coordinate map export is only implemented for ADM templates (got ${entry.family})`);
}

export default {
  FAMILIES,
  listTemplates,
  getTemplate,
  renderTemplate,
  getTemplateMap,
};
