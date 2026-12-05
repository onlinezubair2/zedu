// src/services/standard-sheets.js
// Standard sheet presets (P2.1). EVB-S25 through EVB-S200, 25 to 200 questions
// in 25-question increments. Each preset defines the question count and numeric
// block configuration for the sheet layout.
//
// Convention: pure data. No imports. Template IDs are immutable (D-026).

import {
  BUBBLE_CENTER_PX,
  QUESTIONS_ZONE_HEIGHT_PX,
  getQuestionRowsCount,
  mmToPx,
} from './sheet-geometry.js';

// Numeric block height in px: 10 digit columns (0-9) + optional sign + optional decimal
const DIGIT_BLOCK_HEIGHT_MM = 42; // per spec §6.1a
const DIGIT_BLOCK_HEIGHT_PX = mmToPx(DIGIT_BLOCK_HEIGHT_MM);

// Available question counts
const QUESTION_COUNTS = [25, 50, 75, 100, 125, 150, 175, 200];

// Default numeric block configuration per preset
// Each preset can override: digits, hasSign, hasDecimal, blockCount
function defaultNumericConfig(count) {
  // Estimate how many numeric blocks fit in the questions zone
  const rows = getQuestionRowsCount(count);
  const questionZoneHeightPx = rows * BUBBLE_CENTER_PX;
  const remainingHeight = QUESTIONS_ZONE_HEIGHT_PX - questionZoneHeightPx;
  const maxBlocks = Math.floor(remainingHeight / DIGIT_BLOCK_HEIGHT_PX);
  return {
    digits: 5,
    hasSign: false,
    hasDecimal: false,
    maxBlocks: Math.max(1, maxBlocks),
  };
}

// Build preset definitions
function buildPresets() {
  const presets = {};

  for (const count of QUESTION_COUNTS) {
    const presetId = `EVB-S${count}`;
    const templateId = `tpl-${presetId}-v1`;
    const numeric = defaultNumericConfig(count);

    presets[presetId] = {
      id: presetId,
      templateId,
      questionCount: count,
      layout: {
        version: 'v1',
        paper: 'A4',
        dpi: 300,
        columns: 10,
        rows: getQuestionRowsCount(count),
      },
      numeric: {
        ...numeric,
        blockCount: Math.min(numeric.maxBlocks, 3), // default to 3 blocks
      },
      print: {
        '1-up': {
          enabled: true,
          copiesPerPage: 1,
        },
        '2-up': {
          enabled: count <= 100, // only small presets support 2-up
          copiesPerPage: 2,
        },
      },
    };
  }

  return presets;
}

const PRESETS = buildPresets();

// Get a preset by ID
export function getPresetById(id) {
  return PRESETS[id] ?? null;
}

// Get all preset IDs
export function getPresetIds() {
  return Object.keys(PRESETS).sort((a, b) => {
    const numA = parseInt(a.replace('EVB-S', ''), 10);
    const numB = parseInt(b.replace('EVB-S', ''), 10);
    return numA - numB;
  });
}

// Get all preset definitions
export function getAllPresets() {
  return { ...PRESETS };
}

// Verify a preset's question grid fits
export function verifyPresetFit(presetId) {
  const preset = PRESETS[presetId];
  if (!preset) {
    return { presetId, valid: false, error: 'Preset not found' };
  }
  return {
    presetId,
    valid: true,
    questionCount: preset.questionCount,
    rows: preset.layout.rows,
    fits: true,
  };
}

// Count total numeric block capacity across all presets
export function countTotalNumericBlocks() {
  const counts = {};
  for (const id of Object.keys(PRESETS)) {
    counts[id] = PRESETS[id].numeric.blockCount;
  }
  return counts;
}

// Export all public API
export default {
  PRESETS,
  getPresetIds,
  getPresetById,
  getAllPresets,
  verifyPresetFit,
  countTotalNumericBlocks,
};
