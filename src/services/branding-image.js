// Convert the institution SVG monogram into a PNG data URL for jsPDF.
// jsPDF does not render SVG directly; this keeps the branding asset single-
// sourced while producing a PDF-safe raster. Browser-only (uses fetch/Image).
export const INSTITUTION_LOGO_PATH = '/assets/zedu-school-monogram.svg';

export async function loadLogoPngDataUrl(url = INSTITUTION_LOGO_PATH, size = 256) {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return null;
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    try {
      const image = new Image();
      image.src = objectUrl;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0, size, size);
      return canvas.toDataURL('image/png');
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return null;
  }
}

export default { INSTITUTION_LOGO_PATH, loadLogoPngDataUrl };
