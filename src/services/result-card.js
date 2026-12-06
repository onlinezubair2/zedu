// src/services/result-card.js
// P4.3 (plan/08 §8.3): the per-student result card file contract.
//
// The per-student PDF export (reports.js buildPerStudentPDFs) and the delivery
// manifest (delivery.js buildManifestCSV) must agree on exactly one filename per
// result. Keeping the extension and naming rule in a single module means the
// manifest's cardFilename always names a file the ZIP actually produced — there
// is no second, silently diverging copy of the rule.
//
// Convention (plan/03 §3.4): pure functions only.

export const CARD_FILE_EXTENSION = 'pdf';

// A stable, filesystem-friendly identifier for the card format. The extension is
// part of the contract so a manifest row and a ZIP entry share one string.
export const CARD_FILE_FORMAT = `result-card/${CARD_FILE_EXTENSION}`;

// Build the per-student card filename for a result, matching the per-student PDF
// export exactly. Non-alphanumerics in the name are stripped and runs of spaces
// collapse to a single underscore so the manifest entry resolves to a real file.
export function studentCardFilename(result) {
  const name = (result.studentName ?? 'Student').replace(/[^a-zA-Z0-9 ]/g, '').replace(/\s+/g, '_');
  return `result_${name}_${result.rollNumber ?? 'unknown'}.${CARD_FILE_EXTENSION}`;
}

export default {
  studentCardFilename,
  CARD_FILE_EXTENSION,
  CARD_FILE_FORMAT,
};
