// src/utils/branding.js
// Central branding constants for Zedu (D-036).
// All user-facing brand strings read from here; no brand-name literal appears
// elsewhere in the codebase outside this module and the t() catalogs.
//
// D-036 scope: display layer only. Internal identifiers (IndexedDB database
// names `EvalBeeClone` / `EvalBeeRecords`, the QR payload token `EVB1`, and
// the immutable template IDs `EVB-S*` / `EVB-M*`) are deliberately NOT changed
// here; see D-036 and Appendix H of the audit programme.

export const BRAND = {
  NAME: 'Zedu',
  FULL_NAME: 'Zedu',
  TAGLINE: 'Local-first OMR examination grading',
  OWNER: 'Dr. Muhammad Zubair',
  FOOTER: 'Zedu — local-first OMR grading',
  SHORT_NAME: 'Zedu', // mirrors manifest.json short_name
};

// Display names for sheet presets. The internal ID and QR payload stay EVB-*;
// the UI shows the display name. D-026 immutable template IDs are respected.
export const PRESET_DISPLAY_NAMES = {
  'EVB-S25': 'Zedu Standard 25',
  'EVB-S50': 'Zedu Standard 50',
  'EVB-S75': 'Zedu Standard 75',
  'EVB-S100': 'Zedu Standard 100',
  'EVB-S125': 'Zedu Standard 125',
  'EVB-S150': 'Zedu Standard 150',
  'EVB-S175': 'Zedu Standard 175',
  'EVB-S200': 'Zedu Standard 200',
  'EVB-M300': 'Zedu Multi-page 300',
  'EVB-M400': 'Zedu Multi-page 400',
  'EVB-M500': 'Zedu Multi-page 500',
};

// Fallback: if a preset ID is not in the map, show the ID as-is so the UI stays
// safe if a future preset is added before the map is updated.
export function presetDisplayName(id) {
  return PRESET_DISPLAY_NAMES[id] ?? id;
}

export default { BRAND, PRESET_DISPLAY_NAMES, presetDisplayName };
