// src/services/sheet-intake.js
// Sheet intake (P2.8): normalize an incoming still (ImageBitmap, ImageData, PDF
// page render, or raw {data,width,height}) into a grayscale buffer the reader
// can sample. Owns orientation handling and format detection; never decodes on
// live video frames (D-021).
//
// Convention: pure helpers; DOM/bitmap conversion is injected so this module is
// testable under Node without a canvas.

/**
 * Normalize a raw pixel buffer to single-byte grayscale.
 * Accepts 1 byte/pixel (gray) or 4 bytes/pixel (RGBA).
 * @param {{data: Uint8Array|Uint8ClampedArray, width:number, height:number}} image
 * @returns {{data: Uint8Array, width:number, height:number}}
 */
export function toGrayscale(image) {
  const { width, height } = image;
  const expected = width * height;
  const src = image.data;
  if (src.length === expected) {
    return { data: src instanceof Uint8Array ? src : new Uint8Array(src), width, height };
  }
  if (src.length === expected * 4) {
    const out = new Uint8Array(expected);
    for (let i = 0; i < expected; i++) {
      const j = i * 4;
      out[i] = Math.round(0.299 * src[j] + 0.587 * src[j + 1] + 0.114 * src[j + 2]);
    }
    return { data: out, width, height };
  }
  throw new Error(
    `sheet-intake: data size ${src.length} is neither ${expected} (gray) nor ${expected * 4} (RGBA)`,
  );
}

/**
 * Describe how a raw file should be read. Files from an input-capture path are
 * oriented with createImageBitmap({imageOrientation:'from-image'}) where
 * supported; otherwise the EXIF tag must be applied before drawing (D-021).
 * This function returns the intended strategy; the caller performs it.
 * @param {{type?:string, name?:string}} file
 * @param {{supportsImageOrientation?:boolean}} caps
 * @returns {{ kind:'image'|'pdf'|'unknown', orientation:'from-image'|'exif', capture:'bitmap' }}
 */
export function intakeStrategy(file, caps = {}) {
  const type = (file && file.type) || '';
  const name = (file && file.name) || '';
  let kind = 'unknown';
  if (type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(name)) kind = 'image';
  else if (type === 'application/pdf' || /\.pdf$/i.test(name)) kind = 'pdf';
  return {
    kind,
    orientation: caps.supportsImageOrientation ? 'from-image' : 'exif',
    capture: 'bitmap',
  };
}

/**
 * Validate an intake against the envelope (single-sheet P2.8; multi-page is
 * P4.1). Returns a named failure reason on rejection.
 * @param {{width:number, height:number, bytes?:number}} info
 * @returns {{ ok:boolean, reason?:string }}
 */
export function validateIntake(info) {
  if (!info || !info.width || !info.height) return { ok: false, reason: 'empty-image' };
  if (info.width < 200 || info.height < 200) return { ok: false, reason: 'image-too-small' };
  const MAX_BYTES = 100 * 1024 * 1024;
  if (typeof info.bytes === 'number' && info.bytes > MAX_BYTES) {
    return { ok: false, reason: 'file-too-large' };
  }
  return { ok: true };
}

export default { toGrayscale, intakeStrategy, validateIntake };
