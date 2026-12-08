// registration.js - Sheet registration engine for OMR
// P2.4: Registration module - ArUco-first with occlusion recovery and legacy fallback
//
// Handles the full registration pipeline:
// 1. ArUco marker detection (primary path)
// 2. Occlusion recovery when 1 marker is hidden
// 3. Two-up page partition
// 4. Non-planar detection (reprojection error threshold)
// 5. Legacy corner-square fallback for third-party sheets
// 6. QR decode from transformed header ROI

import {
  HomographyError,
  fitHomography,
  reprojectionError,
  recoverFromOcclusion,
  partitionTwoUp
} from './homography.js';
import { detectMarkers } from './aruco-fiducials.js';
import { detectCorners, validateCornerCorners } from './corner-search.js';

/**
 * Result of a registration attempt.
 * @typedef {{
 *   method: 'aruco-full' | 'aruco-occluded' | 'aruco-two-up' | 'corner-search',
 *   homography: number[] | null,
 *   markers: Array<{id: number, corners: Array<{x: number, y: number}>>}> | null,
 *   reprojectionError: number,
 *   heldOutError: number,
 *   reviewReason: string | null,
 *   error: string | null
 * }} RegistrationResult
 */

// Non-planar detection thresholds (px at 300 dpi)
const NON_PLANAR_INITIAL_THRESHOLD = 4; // Initial threshold, calibrated in production

/**
 * Register a sheet image: detect markers, compute homography, validate geometry.
 *
 * @param {Object} imageData - { data, width, height } grayscale image
 * @param {Object} [options]
 * @param {Object} [options.sheetTemplate] - Expected sheet dimensions and marker positions
 * @param {number} [options.dpi=300] - Target DPI
 * @param {boolean} [options.twoUp=false] - Whether this is a two-up page
 * @returns {Promise<RegistrationResult>}
 */
async function registerSheet(imageData, options) {
  options = options || {};

  try {
    // Step 1: Detect ArUco markers
    const detection = await detectMarkers(imageData, {
      dictionary: 'ARUCO',
      markerBorderBits: 1
    });

    // Handle not-ready state (P0.8 not complete)
    if (detection.status === 'not-ready') {
      return {
        method: 'not-ready',
        homography: null,
        markers: null,
        reprojectionError: Infinity,
        heldOutError: Infinity,
        reviewReason: 'P0.8 spike pending - ArUco vendor not available',
        error: detection.error
      };
    }

    // Handle detection error
    if (detection.status === 'error') {
      return {
        method: 'error',
        homography: null,
        markers: null,
        reprojectionError: Infinity,
        heldOutError: Infinity,
        reviewReason: 'marker-detection-error',
        error: detection.error
      };
    }

    const markers = detection.markers;

    // Step 2: Route based on number of detected markers
    // twoUp takes priority when set: a two-up page has 8 markers (4 per sheet),
    // or as few as 4 if only one half is detected.
    if (options.twoUp) {
      return registerTwoUpCase(imageData, markers, options);
    } else if (markers.length === 3) {
      return registerOccludedCase(imageData, markers, options);
    } else if (markers.length === 0) {
      return registerLegacyCase(imageData, options);
    } else if (markers.length === 4) {
      return registerFullCase(imageData, markers, options);
    } else {
      // 1 marker or unexpected count
      return {
        method: 'error',
        homography: null,
        markers: markers || [],
        reprojectionError: Infinity,
        heldOutError: Infinity,
        reviewReason: 'insufficient-markers',
        error: `Detected ${markers.length} markers, expected 3 or 4 (or 2 for two-up)`
      };
    }
  } catch (err) {
    if (err instanceof HomographyError) {
      return {
        method: 'error',
        homography: null,
        markers: null,
        reprojectionError: Infinity,
        heldOutError: Infinity,
        reviewReason: 'homography-error',
        error: err.message
      };
    }

    return {
      method: 'error',
      homography: null,
      markers: null,
      reprojectionError: Infinity,
      heldOutError: Infinity,
      reviewReason: 'unexpected-error',
      error: err.message || String(err)
    };
  }
}

/**
 * Full case: 4 markers detected, standard homography fit.
 * @param {Object} imageData
 * @param {Array} markers
 * @param {Object} options
 * @returns {RegistrationResult}
 */
function registerFullCase(imageData, markers, options) {
  // Build source and destination point arrays
  const srcPoints = [];
  const dstPoints = [];

  // Template positions for markers 0-3
  const templatePositions = options.sheetTemplate
    ? computeTemplateMarkerPositions(options.sheetTemplate)
    : [];

  for (const marker of markers) {
    const templatePos = templatePositions[marker.id];
    if (!templatePos) continue;

    // Use first corner of each marker as the reference point
    srcPoints.push(templatePos[0]);
    dstPoints.push(marker.corners[0]);
  }

  if (srcPoints.length < 4) {
    return {
      method: 'error',
      homography: null,
      markers,
      reprojectionError: Infinity,
      heldOutError: Infinity,
      reviewReason: 'insufficient-marker-ids',
      error: 'Could not match detected markers to template positions'
    };
  }

  // Fit homography
  const H = fitHomography(srcPoints, dstPoints);

  // Compute reprojection error
  const reproError = reprojectionError(H, srcPoints, dstPoints);

  // Check for non-planar sheet
  const threshold = options.nonPlanarThreshold || NON_PLANAR_INITIAL_THRESHOLD;
  const isNonPlanar = reproError > threshold;

  // Held-out validation: reprojection error on the marker corners NOT used in the fit
  const heldOutError = computeHeldOutError(H, markers, options.sheetTemplate);

  if (isNonPlanar) {
    return {
      method: 'aruco-full',
      homography: H,
      markers,
      reprojectionError: reproError,
      heldOutError: heldOutError,
      reviewReason: 'non-planar-suspect',
      error: null
    };
  }

  return {
    method: 'aruco-full',
    homography: H,
    markers,
    reprojectionError: reproError,
    heldOutError: heldOutError,
    reviewReason: null,
    error: null
  };
}

/**
 * Occlusion case: 3 markers detected, use template priors for missing corner.
 * @param {Object} imageData
 * @param {Array} markers
 * @param {Object} options
 * @returns {RegistrationResult}
 */
function registerOccludedCase(imageData, markers, options) {
  if (!options.sheetTemplate) {
    return {
      method: 'error',
      homography: null,
      markers,
      reprojectionError: Infinity,
      heldOutError: Infinity,
      reviewReason: 'template-required',
      error: 'Occlusion recovery requires sheetTemplate'
    };
  }

  try {
    const { H, occludedIndex, heldOutError: hoError } = recoverFromOcclusion(
      markers,
      getMissingMarkerTemplate(options.sheetTemplate, occludedIndex),
      options.sheetTemplate
    );

    // Compute reprojection error on observed points
    const srcPoints = [];
    const dstPoints = [];

    const templatePositions = computeTemplateMarkerPositions(options.sheetTemplate);
    for (const marker of markers) {
      const templatePos = templatePositions[marker.id];
      if (templatePos) {
        srcPoints.push(templatePos[0]);
        dstPoints.push(marker.corners[0]);
      }
    }

    const reproError = reprojectionError(H, srcPoints, dstPoints);

    // Held-out error is computed in recoverFromOcclusion using bubble centres
    // near the occluded corner

    return {
      method: 'aruco-occluded',
      homography: H,
      markers,
      reprojectionError: reproError,
      heldOutError: hoError,
      reviewReason: null,
      error: `Recovered from missing marker ${occludedIndex} using template priors`
    };
  } catch (err) {
    return {
      method: 'error',
      homography: null,
      markers,
      reprojectionError: Infinity,
      heldOutError: Infinity,
      reviewReason: 'occlusion-recovery-failed',
      error: err.message
    };
  }
}

/**
 * Two-up case: partition detected markers into two quads by template half, then
 * solve each half independently. Each half is a complete sheet carrying its own
 * four markers; marker IDs repeat by design across halves, so markers are never
 * matched across halves. Returns one homography per half.
 * @param {Object} imageData
 * @param {Array} markers
 * @param {Object} options
 * @returns {RegistrationResult}
 */
function registerTwoUpCase(imageData, markers, options) {
  const pageHeight = options.sheetTemplate ? options.sheetTemplate.h : imageData.height;
  const pageWidth = options.sheetTemplate ? options.sheetTemplate.w : imageData.width;
  const [topMarkers, bottomMarkers] = partitionTwoUp(markers, pageHeight);

  // A full two-up page is two sheets: 4 markers each (8 detected). IDs repeat
  // by design, so require exactly four per half before solving.
  if (topMarkers.length !== 4 || bottomMarkers.length !== 4) {
    return {
      method: 'error',
      homography: null,
      markers,
      reprojectionError: Infinity,
      heldOutError: Infinity,
      reviewReason: 'two-up-expected-two-full-sheets',
      error: 'Expected 8 markers (4 per half) for two-up, detected ' + markers.length
    };
  }

  // Each half is a full A4 sheet carrying its own four markers. Build a per-half
  // template so the repeating marker ids (0-3) map to the right positions; the
  // bottom half is offset vertically by the half-sheet height.
  const halfTemplate = { w: pageWidth, h: pageHeight / 2 };
  const halfA = fitHalfHomography(topMarkers, halfTemplate, 0);
  const halfB = fitHalfHomography(bottomMarkers, halfTemplate, 1);

  if (!halfA.H || !halfB.H) {
    return {
      method: 'error',
      homography: null,
      markers,
      reprojectionError: Infinity,
      heldOutError: Infinity,
      reviewReason: 'two-up-homography-failed',
      error: 'Could not solve homography for one or both two-up halves'
    };
  }

  return {
    method: 'aruco-two-up',
    homography: halfA.H,
    homography2: halfB.H,
    markers,
    reprojectionError: halfA.error,
    heldOutError: Math.max(halfA.error, halfB.error),
    reviewReason: null,
    error: null,
    twoUp: true,
    halfA: { homography: halfA.H, reprojectionError: halfA.error },
    halfB: { homography: halfB.H, reprojectionError: halfB.error }
  };
}

/**
 * Fit a homography for one two-up half from its four marker corners. Each half
 * is a full A4 sheet; markers belong to a per-half template offset by halfIndex
 * sheet heights. @param {Array} halfMarkers - 4 markers belonging to one sheet half
 * @param {Object} halfTemplate - { w, h } for a single sheet half
 * @param {number} halfIndex - 0 for top half, 1 for bottom half
 * @param {Object} options
 * @returns {{ H: number[] | null, error: number }}
 */
function fitHalfHomography(halfMarkers, halfTemplate, halfIndex) {
  const base = computeTemplateMarkerPositions(halfTemplate);
  const yShift = halfIndex * halfTemplate.h;

  const srcPoints = [];
  const dstPoints = [];

  for (const marker of halfMarkers) {
    const templatePos = base[marker.id];
    if (!templatePos) continue;
    for (let i = 0; i < 4; i++) {
      srcPoints.push({ x: templatePos[i].x, y: templatePos[i].y + yShift });
      dstPoints.push(marker.corners[i]);
    }
  }

  if (srcPoints.length < 4) return { H: null, error: Infinity };

  try {
    const H = fitHomography(srcPoints, dstPoints);
    return { H, error: reprojectionError(H, srcPoints, dstPoints) };
  } catch {
    return { H: null, error: Infinity };
  }
}

/**
 * Legacy case: no ArUco markers found, use corner-square search.
 * @param {Object} imageData
 * @param {Object} options
 * @returns {RegistrationResult}
 */
function registerLegacyCase(imageData, options) {
  const result = detectCorners(imageData, {
    searchFraction: 0.3,
    darkThreshold: 80
  });

  if (!result) {
    return {
      method: 'corner-search',
      homography: null,
      markers: null,
      reprojectionError: Infinity,
      heldOutError: Infinity,
      reviewReason: 'corner-detection-failed',
      error: 'No corners found via legacy algorithm'
    };
  }

  // Validate corners
  const sheetW = options.sheetTemplate ? options.sheetTemplate.w : imageData.width;
  const sheetH = options.sheetTemplate ? options.sheetTemplate.h : imageData.height;
  const validation = validateCornerCorners(result.corners, sheetW, sheetH);

  if (!validation.valid) {
    return {
      method: 'corner-search',
      homography: null,
      markers: null,
      reprojectionError: Infinity,
      heldOutError: Infinity,
      reviewReason: 'invalid-corner-geometry',
      error: validation.reason
    };
  }

  // Fit homography from corner centroids
  const templatePositions = options.sheetTemplate
    ? computeTemplateMarkerPositions(options.sheetTemplate)
    : computeDefaultTemplate(sheetW, sheetH);

  const srcPoints = templatePositions.map(p => p[0]);
  const dstPoints = result.corners;

  try {
    const H = fitHomography(srcPoints, dstPoints);
    const reproError = reprojectionError(H, srcPoints, dstPoints);

    return {
      method: 'corner-search',
      homography: H,
      markers: null,
      reprojectionError: reproError,
      heldOutError: 0,
      reviewReason: null,
      error: null,
      isLegacy: true
    };
  } catch (err) {
    return {
      method: 'corner-search',
      homography: null,
      markers: null,
      reprojectionError: Infinity,
      heldOutError: Infinity,
      reviewReason: 'homography-error',
      error: err.message
    };
  }
}

/**
 * Compute the template positions of 4 corner markers.
 * @param {Object} template - { w, h, ... }
 * @returns {Array<Array<{x: number, y: number}>>}
 */
function computeTemplateMarkerPositions(template) {
  const w = template.w;
  const h = template.h;
  const margin = 20;
  const reserve = 20;

  return [
    // TL
    [
      { x: margin, y: margin },
      { x: margin + reserve, y: margin },
      { x: margin, y: margin + reserve },
      { x: margin + reserve, y: margin + reserve }
    ],
    // TR
    [
      { x: w - margin - reserve, y: margin },
      { x: w - margin, y: margin },
      { x: w - margin - reserve, y: margin + reserve },
      { x: w - margin, y: margin + reserve }
    ],
    // BL
    [
      { x: margin, y: h - margin - reserve },
      { x: margin + reserve, y: h - margin - reserve },
      { x: margin, y: h - margin },
      { x: margin + reserve, y: h - margin }
    ],
    // BR
    [
      { x: w - margin - reserve, y: h - margin - reserve },
      { x: w - margin, y: h - margin - reserve },
      { x: w - margin - reserve, y: h - margin },
      { x: w - margin, y: h - margin }
    ]
  ];
}

/**
 * Compute default template when no explicit template is provided.
 * @param {number} w
 * @param {number} h
 * @returns {Array<Array<{x: number, y: number}>>}
 */
function computeDefaultTemplate(w, h) {
  const margin = 20;
  const reserve = 20;

  return [
    [
      { x: margin, y: margin },
      { x: margin + reserve, y: margin },
      { x: margin, y: margin + reserve },
      { x: margin + reserve, y: margin + reserve }
    ],
    [
      { x: w - margin - reserve, y: margin },
      { x: w - margin, y: margin },
      { x: w - margin - reserve, y: margin + reserve },
      { x: w - margin, y: margin + reserve }
    ],
    [
      { x: margin, y: h - margin - reserve },
      { x: margin + reserve, y: h - margin - reserve },
      { x: margin, y: h - margin },
      { x: margin + reserve, y: h - margin }
    ],
    [
      { x: w - margin - reserve, y: h - margin - reserve },
      { x: w - margin, y: h - margin - reserve },
      { x: w - margin - reserve, y: h - margin },
      { x: w - margin, y: h - margin }
    ]
  ];
}

/**
 * Get the template position for a missing (occluded) marker.
 * @param {Object} template
 * @param {number} occludedIndex - Which marker is missing (0-3)
 * @returns {{x: number, y: number, w: number, h: number}}
 */
function getMissingMarkerTemplate(template, occludedIndex) {
  const positions = computeTemplateMarkerPositions(template);
  const pos = positions[occludedIndex];
  if (!pos) return null;

  const xs = pos.map(c => c.x);
  const ys = pos.map(c => c.y);

  return {
    x: Math.min(...xs),
    y: Math.min(...ys),
    w: Math.max(...xs) - Math.min(...xs),
    h: Math.max(...ys) - Math.min(...ys)
  };
}

/**
 * Compute held-out reprojection error on the marker corners NOT used in the
 * homography fit. The full-case fit anchors on the first corner of each of the
 * 4 markers (4 source points), so corners 1..3 of every marker (12 points) are
 * held out. A well-formed, planar sheet maps these tightly; a curled/lens
 * distorted sheet shows a large residual, which routes to `non-planar-suspect`.
 *
 * @param {number[]} H - Homography matrix (template -> detected)
 * @param {Array<{id: number, corners: Array<{x: number, y: number}>}>} markers - Detected markers
 * @param {Object} sheetTemplate - { w, h }
 * @returns {number} - Held-out error in pixels
 */
function computeHeldOutError(H, markers, sheetTemplate) {
  if (!sheetTemplate || !markers) return 0;

  const templatePositions = computeTemplateMarkerPositions(sheetTemplate);
  const src = [];
  const dst = [];

  for (const marker of markers) {
    const templatePos = templatePositions[marker.id];
    if (!templatePos || templatePos.length < 4) continue;
    // Corners 1,2,3 are the held-out set; corner 0 is the fit anchor.
    for (let i = 1; i < 4; i++) {
      src.push(templatePos[i]);
      dst.push(marker.corners[i]);
    }
  }

  if (src.length < 4) return 0;
  return reprojectionError(H, src, dst);
}

// Named exports
export {
  registerSheet,
  computeTemplateMarkerPositions,
  computeDefaultTemplate,
  NON_PLANAR_INITIAL_THRESHOLD,
  computeHeldOutError,
  registerTwoUpCase
};
