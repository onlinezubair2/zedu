// records/roll.js
// Roll key handling for the register (D-034).
//
// The canonical roll key is the six-digit right-justified string. Longer
// institutional IDs (barcodes) are accepted and mapped through an
// `externalId` column; a payload that cannot be mapped becomes an
// identity-review item (roll-format-mismatch).

export const ROLL_KEY_LENGTH = 6;

export class RollError extends Error {
  constructor({ roll, message }) {
    super(message ?? `Invalid roll key: ${roll}`);
    this.name = 'RollError';
    this.roll = roll;
  }
}

// Canonicalize a roll key to its six-digit right-justified form.
// Accepts numbers or numeric strings of up to six digits.
export function canonicalRoll(roll) {
  if (roll === undefined || roll === null) {
    throw new RollError({ roll, message: 'Roll key is required' });
  }
  const raw = typeof roll === 'number' ? String(roll) : String(roll).trim();
  if (!/^\d+$/.test(raw)) {
    throw new RollError({ roll, message: `Roll key must be numeric: ${roll}` });
  }
  if (raw.length > ROLL_KEY_LENGTH) {
    throw new RollError({ roll, message: `Roll key exceeds ${ROLL_KEY_LENGTH} digits: ${roll}` });
  }
  return raw.padStart(ROLL_KEY_LENGTH, '0');
}

// Map a longer external ID (e.g. an institutional barcode) to its canonical
// roll key, returning { roll, externalId }. A numeric payload within the
// six-digit range is returned with null externalId (no external mapping).
export function mapRoll(roll) {
  const raw = String(roll ?? '').trim();
  if (!/^\d+$/.test(raw)) {
    throw new RollError({ roll, message: `Roll key must be numeric: ${roll}` });
  }
  // Longer external IDs: the canonical roll is the right-most six digits, and
  // the full barcode is preserved as the externalId.
  if (raw.length > ROLL_KEY_LENGTH) {
    return { roll: raw.slice(-ROLL_KEY_LENGTH), externalId: raw };
  }
  // Within the canonical range: no external mapping required.
  return { roll: raw.padStart(ROLL_KEY_LENGTH, '0'), externalId: null };
}

// Identity-review flag: true when a payload is numeric but longer than the
// canonical roll key (i.e. an external ID that needs an explicit mapping).
export function isRollFormatMismatch(roll) {
  const raw = String(roll ?? '').trim();
  return /^\d+$/.test(raw) && raw.length > ROLL_KEY_LENGTH;
}
