// P0.8 browser analysis harness (throwaway, outside the repository).
// Runs the production js-aruco2 wrapper on one capture and returns measurements.
import { detectMarkers } from '/shared/analysis/aruco-bundle.js';

const params = new URLSearchParams(location.search);
const imageUrl = params.get('image');
const geometryUrl = params.get('geometry') || '/geometry.json';
const sheetKind = params.get('sheet') || 'all';
const statusEl = document.getElementById('status');

function setStatus(text) {
  statusEl.textContent = text;
}

function solveHomography(src, dst) {
  const rows = [];
  for (let i = 0; i < 4; i += 1) {
    const { x: X, y: Y } = src[i];
    const { x: u, y: v } = dst[i];
    rows.push([X, Y, 1, 0, 0, 0, -X * u, -Y * u, u]);
    rows.push([0, 0, 0, X, Y, 1, -X * v, -Y * v, v]);
  }
  const n = 8;
  const m = rows.map((row) => row.slice());
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let r = col + 1; r < n; r += 1) {
      if (Math.abs(m[r][col]) > Math.abs(m[pivot][col])) pivot = r;
    }
    if (Math.abs(m[pivot][col]) < 1e-12) return null;
    [m[col], m[pivot]] = [m[pivot], m[col]];
    const pv = m[col][col];
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const f = m[r][col] / pv;
      for (let c = col; c <= n; c += 1) m[r][c] -= f * m[col][c];
    }
  }
  return m.map((row, i) => row[n] / row[i]);
}

function applyH(h, x, y) {
  const denom = h[6] * x + h[7] * y + 1;
  if (!denom) return null;
  return {
    x: (h[0] * x + h[1] * y + h[2]) / denom,
    y: (h[3] * x + h[4] * y + h[5]) / denom,
  };
}

function centroid(corners) {
  const sum = corners.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / corners.length, y: sum.y / corners.length };
}

function otsu(gray) {
  const hist = new Uint32Array(256);
  for (let i = 0; i < gray.length; i += 1) hist[gray[i]] += 1;
  const total = gray.length;
  let sum = 0;
  for (let i = 0; i < 256; i += 1) sum += i * hist[i];
  let sumB = 0;
  let wB = 0;
  let best = 0;
  let threshold = 127;
  for (let t = 0; t < 256; t += 1) {
    wB += hist[t];
    if (wB === 0) continue;
    const wF = total - wB;
    if (wF === 0) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > best) {
      best = between;
      threshold = t;
    }
  }
  return threshold;
}

function grayscale(imageData) {
  const { data, width, height } = imageData;
  const gray = new Uint8Array(width * height);
  for (let i = 0; i < gray.length; i += 1) {
    const o = i * 4;
    gray[i] = Math.round(0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2]);
  }
  return gray;
}

async function exifProbe(url) {
  try {
    const blob = await (await fetch(url)).blob();
    const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' });
    const info = { width: bmp.width, height: bmp.height };
    bmp.close?.();
    return info;
  } catch (error) {
    return { error: String(error && error.message ? error.message : error) };
  }
}

async function run() {
  if (!imageUrl) throw new Error('Missing ?image=');
  const geometry = await (await fetch(geometryUrl)).json();
  const img = new Image();
  img.decoding = 'async';
  img.src = imageUrl;
  await img.decode();

  const canvas = document.getElementById('sheet');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

  const detection = await detectMarkers(imageData, { dictionary: geometry.dictionary || 'ARUCO' });
  const byId = new Map((detection.markers || []).map((marker) => [marker.id, marker]));
  const expectedIds = geometry.markerIds || [0, 1, 2, 3];
  const detectedIds = [...byId.keys()].sort((a, b) => a - b);
  const allFour = expectedIds.every((id) => byId.has(id));
  const markerIdsCorrect = allFour && detectedIds.length === expectedIds.length
    && expectedIds.every((id) => byId.get(id));

  const detectedCenters = {};
  for (const id of expectedIds) {
    if (byId.has(id)) detectedCenters[id] = centroid(byId.get(id).corners);
  }

  let homography = null;
  let residualPx = null;
  let residualAt300Dpi = null;
  let effectiveDpi = null;
  let effectiveDpiVertical = null;
  if (allFour) {
    homography = solveHomography(
      expectedIds.map((id) => geometry.markerCentersMm[id]),
      expectedIds.map((id) => detectedCenters[id]),
    );
    if (homography) {
      // Reprojection residual at the sixteen marker corners. The homography is
      // fit on the four detected centres; the corners are an overdetermined check.
      let total = 0;
      let count = 0;
      for (const id of expectedIds) {
        const projected = geometry.markerCornersMm[id].map((corner) => applyH(homography, corner.x, corner.y));
        const detectedCorners = byId.get(id).corners;
        for (const p of projected) {
          let best = Infinity;
          for (const c of detectedCorners) {
            const d = Math.hypot(p.x - c.x, p.y - c.y);
            if (d < best) best = d;
          }
          total += best;
          count += 1;
        }
      }
      residualPx = count ? total / count : null;
      const horiz = Math.hypot(detectedCenters[1].x - detectedCenters[0].x, detectedCenters[1].y - detectedCenters[0].y);
      const vert = Math.hypot(detectedCenters[3].x - detectedCenters[0].x, detectedCenters[3].y - detectedCenters[0].y);
      effectiveDpi = (horiz / geometry.markerCenterDistanceMm.horizontal) * 25.4;
      effectiveDpiVertical = (vert / geometry.markerCenterDistanceMm.vertical) * 25.4;
      residualAt300Dpi = residualPx * (300 / effectiveDpi);
    }
  }

  const gray = grayscale(imageData);
  const threshold = otsu(gray);
  const bubbleResults = [];
  const allRegionsInside = { value: true };
  if (homography && sheetKind !== 'marker') {
    for (const bubble of geometry.bubbles) {
      const boxFor = (radius) => {
        const pts = [
          applyH(homography, bubble.centerMm.x - radius, bubble.centerMm.y - radius),
          applyH(homography, bubble.centerMm.x + radius, bubble.centerMm.y - radius),
          applyH(homography, bubble.centerMm.x + radius, bubble.centerMm.y + radius),
          applyH(homography, bubble.centerMm.x - radius, bubble.centerMm.y + radius),
        ].filter(Boolean);
        const xs = pts.map((p) => p.x);
        const ys = pts.map((p) => p.y);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);
        return {
          left: Math.max(0, Math.floor(minX)),
          right: Math.min(canvas.width - 1, Math.ceil(maxX)),
          top: Math.max(0, Math.floor(minY)),
          bottom: Math.min(canvas.height - 1, Math.ceil(maxY)),
          inside: minX >= 0 && maxX <= canvas.width - 1 && minY >= 0 && maxY <= canvas.height - 1,
        };
      };
      const innerBox = boxFor(bubble.radiusMm * 0.7);
      const outerBox = boxFor(bubble.radiusMm * 1.08);
      let dark = 0;
      let total = 0;
      for (let y = innerBox.top; y <= innerBox.bottom; y += 1) {
        for (let x = innerBox.left; x <= innerBox.right; x += 1) {
          total += 1;
          if (gray[y * canvas.width + x] <= threshold) dark += 1;
        }
      }
      let ringDark = 0;
      let ringTotal = 0;
      for (let y = outerBox.top; y <= outerBox.bottom; y += 1) {
        for (let x = outerBox.left; x <= outerBox.right; x += 1) {
          if (x >= innerBox.left && x <= innerBox.right && y >= innerBox.top && y <= innerBox.bottom) continue;
          ringTotal += 1;
          if (gray[y * canvas.width + x] <= threshold) ringDark += 1;
        }
      }
      const fillRatio = total ? dark / total : 0;
      const ringDarkRatio = ringTotal ? ringDark / ringTotal : 0;
      const decision = fillRatio >= 0.14 ? 'filled' : (fillRatio <= 0.09 ? 'empty' : 'review');
      if (!innerBox.inside || !outerBox.inside) allRegionsInside.value = false;
      bubbleResults.push({
        index: bubble.index,
        label: bubble.label,
        centerPx: applyH(homography, bubble.centerMm.x, bubble.centerMm.y),
        fillRatio,
        ringDarkRatio,
        outlinePresent: ringDarkRatio > 0.01,
        regionInside: innerBox.inside && outerBox.inside,
        decision,
        expectedFilled: bubble.filled,
        correct: (bubble.filled && decision === 'filled') || (!bubble.filled && decision === 'empty'),
      });
    }
  }

  return {
    ok: detection.status === 'ready',
    image: { url: imageUrl, width: canvas.width, height: canvas.height },
    library: detection.library,
    detectionStatus: detection.status,
    detectionError: detection.error || null,
    detectedIds,
    markerIdsCorrect,
    allFourMarkers: allFour,
    residualPx,
    residualAt300Dpi,
    effectiveDpi,
    effectiveDpiVertical,
    markerCenterDistancePx: effectiveDpi ? {
      horizontal: effectiveDpi * geometry.markerCenterDistanceMm.horizontal / 25.4,
      vertical: effectiveDpiVertical * geometry.markerCenterDistanceMm.vertical / 25.4,
    } : null,
    otsuThreshold: threshold,
    homographyAvailable: Boolean(homography),
    allRegionsInside: allRegionsInside.value,
    bubbles: bubbleResults,
    exif: await exifProbe(imageUrl),
  };
}

run().then((result) => {
  window.__result = result;
  setStatus('Done.');
}).catch((error) => {
  window.__error = String(error && error.stack ? error.stack : error);
  setStatus('Error: ' + error);
});

