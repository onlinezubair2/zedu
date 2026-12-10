// Bulk intake helpers for P4.1 (multi-page PDF batch ingestion).
//
// Pure envelope and grouping helpers. The view owns PDF rendering and OMR;
// this module only validates the upload envelope and turns a decoded batch into
// deterministic sheet groups and summary counts.

export const BULK_LIMITS = {
  maxBytes: 100 * 1024 * 1024, // 100 MB per upload
  minDpi: 75,
  maxDpi: 300,
  renderDpi: 200, // pdf-intake renders at least 200 effective dpi
};

const IMAGE_RE = /\.(png|jpe?g|webp|bmp)$/i;

export function validateBulkFile(file) {
  if (!file) return { ok: false, reason: 'empty-file' };
  const name = String(file.name || '');
  const type = String(file.type || '');
  const size = Number(file.size || 0);
  const isPdf = type === 'application/pdf' || /\.pdf$/i.test(name);
  const isImage = type.startsWith('image/') || IMAGE_RE.test(name);
  if (!isPdf && !isImage) return { ok: false, reason: 'unsupported-file' };
  if (size <= 0) return { ok: false, reason: 'empty-file' };
  if (size > BULK_LIMITS.maxBytes) return { ok: false, reason: 'file-too-large' };
  return { ok: true, kind: isPdf ? 'pdf' : 'image' };
}

/**
 * Build deterministic unit descriptors for one PDF's pages.
 * @param {{fileName:string, pageCount:number, fileIndex:number}} input
 */
export function pdfPageUnits({ fileName, pageCount, fileIndex = 1 }) {
  const units = [];
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    units.push({
      kind: 'pdfPage',
      fileName,
      fileIndex,
      pageNumber,
      sheetId: `bulk-${fileIndex}-p${pageNumber}`,
      pageIndex: pageNumber,
    });
  }
  return units;
}

/**
 * Group decoded sheets by identity and preserve page order. Unidentified pages
 * remain single-page groups keyed by their own sheet id.
 */
export function groupDecodedPages(sheets = []) {
  const byIdentity = new Map();
  for (const sheet of sheets) {
    const key = sheet.identity || sheet.sheetId;
    if (!byIdentity.has(key)) byIdentity.set(key, []);
    byIdentity.get(key).push(sheet);
  }
  const groups = [...byIdentity.entries()].map(([identity, pages]) => ({
    identity,
    identified: Boolean(identity && pages.some((page) => page.identity) && !String(identity).startsWith('bulk-')),
    pages: pages.slice().sort((a, b) => (a.pageIndex ?? 0) - (b.pageIndex ?? 0)),
  }));
  return groups.sort((a, b) => {
    const firstA = a.pages[0]?.pageIndex ?? 0;
    const firstB = b.pages[0]?.pageIndex ?? 0;
    return firstA - firstB;
  });
}

export function summarizeBulk(sheets = []) {
  const groups = groupDecodedPages(sheets);
  const pages = sheets.length;
  const identifiedGroups = groups.filter((g) => g.identified);
  const identifiedPages = identifiedGroups.reduce((sum, g) => sum + g.pages.length, 0);
  const reviewCount = sheets.reduce((sum, s) => sum + (s.reviewCount || 0), 0);
  const failed = sheets.filter((s) => s.state === 'failed').length;
  const graded = sheets.filter((s) => s.state === 'graded').length;
  return {
    pages,
    groups: groups.length,
    identifiedPages,
    identifiedSheets: identifiedGroups.length,
    unidentifiedPages: pages - identifiedPages,
    reviewCount,
    failed,
    graded,
  };
}

export default {
  BULK_LIMITS,
  validateBulkFile,
  pdfPageUnits,
  groupDecodedPages,
  summarizeBulk,
};
