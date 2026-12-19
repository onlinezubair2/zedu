// P0.8 Stage 1 digital-reference measurement harness.
// Digital page-scale alignment only. No marker detection, no camera metadata,
// no physical DPI acceptance gate. Bubble sampling and fill thresholds are the
// same values used by the physical Stage 1 harness.
const params = new URLSearchParams(location.search);
const imageUrl = params.get('image');
const geometryUrl = params.get('geometry') || '/geometry.json';
const statusEl = document.getElementById('status');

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
  const gray = grayscale(imageData);
  const threshold = otsu(gray);

  const pageWidth = geometry.pageMm?.width || 210;
  const pageHeight = geometry.pageMm?.height || 297;
  const expectedRatio = pageWidth / pageHeight;
  const actualRatio = canvas.width / canvas.height;
  const ratioError = Math.abs(actualRatio - expectedRatio) / expectedRatio;
  const scaleX = canvas.width / pageWidth;
  const scaleY = canvas.height / pageHeight;
  const pixelsPerMm = (scaleX + scaleY) / 2;
  const effectiveDpiDiagnostic = pixelsPerMm * 25.4;
  const alignmentSupported = ratioError <= 0.02;

  const bubbles = [];
  let allRegionsInside = true;
  if (alignmentSupported) {
    for (const bubble of geometry.bubbles) {
      const innerR = bubble.radiusMm * 0.7;
      const outerR = bubble.radiusMm * 1.08;
      const centerPx = { x: bubble.centerMm.x * scaleX, y: bubble.centerMm.y * scaleY };
      const boxFor = (radiusMm) => {
        const left = Math.max(0, Math.floor((bubble.centerMm.x - radiusMm) * scaleX));
        const right = Math.min(canvas.width - 1, Math.ceil((bubble.centerMm.x + radiusMm) * scaleX));
        const top = Math.max(0, Math.floor((bubble.centerMm.y - radiusMm) * scaleY));
        const bottom = Math.min(canvas.height - 1, Math.ceil((bubble.centerMm.y + radiusMm) * scaleY));
        const inside = (bubble.centerMm.x - radiusMm) * scaleX >= 0
          && (bubble.centerMm.x + radiusMm) * scaleX <= canvas.width - 1
          && (bubble.centerMm.y - radiusMm) * scaleY >= 0
          && (bubble.centerMm.y + radiusMm) * scaleY <= canvas.height - 1;
        return { left, right, top, bottom, inside };
      };
      const innerBox = boxFor(innerR);
      const outerBox = boxFor(outerR);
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
      if (!innerBox.inside || !outerBox.inside) allRegionsInside = false;
      bubbles.push({
        index: bubble.index,
        label: bubble.label,
        centerPx,
        fillRatio,
        ringDarkRatio,
        outlinePresent: ringDarkRatio > 0.01,
        regionInside: innerBox.inside && outerBox.inside,
        decision,
      });
    }
  }

  return {
    ok: true,
    image: { url: imageUrl, width: canvas.width, height: canvas.height },
    alignmentMode: 'digital-page-scale',
    alignmentSupported,
    alignmentReason: alignmentSupported ? null : `image aspect ratio ${actualRatio.toFixed(4)} differs from A4 ${expectedRatio.toFixed(4)} by more than 2%`,
    pageMm: { width: pageWidth, height: pageHeight },
    imageAspectRatio: actualRatio,
    pageAspectRatio: expectedRatio,
    aspectRatioError: ratioError,
    scaleX,
    scaleY,
    pixelsPerMm,
    effectiveDpiDiagnostic,
    markerDetectionUsed: false,
    cameraMetadata: null,
    otsuThreshold: threshold,
    allRegionsInside,
    bubbles,
  };
}

run().then((result) => {
  window.__result = result;
  statusEl.textContent = result.alignmentSupported ? 'Done.' : 'Alignment unsupported.';
}).catch((error) => {
  window.__error = String(error && error.stack ? error.stack : error);
  statusEl.textContent = `Error: ${error}`;
});
