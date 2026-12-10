// src/services/pdf-intake.js
// PDF page rendering for Quick Scan (multi-page sheet intake). Wraps pdf.js
// (pdfjs-dist, Apache-2.0) so a PDF is treated as a collection of pages, each
// rendered to a pixel buffer suitable for the existing OMR decoder. Rendering is
// kept entirely separate from OMR recognition and never uses a server or the
// network.
//
// The pdf.js module and its worker are imported dynamically so this module can be
// imported in Node (tests) without loading the browser-only PDF engine.

let pdfjsPromise = null;

async function loadPdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      const mod = await import('pdfjs-dist');
      const lib = mod.default ?? mod;
      try {
        // Vite resolves this to a bundled worker asset URL.
        const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
        const workerSrc = workerMod.default ?? workerMod;
        if (workerSrc) lib.GlobalWorkerOptions.workerSrc = workerSrc;
      } catch {
        // If the worker asset cannot be resolved, fall back to pdf.js defaults.
      }
      return lib;
    })();
  }
  return pdfjsPromise;
}

const DEFAULT_DPI = 200;
const MAX_PIXELS = 12_000_000; // guard against pathological page sizes

function scaledViewport(page, dpi) {
  const base = page.getViewport({ scale: 1 });
  let scale = dpi / 72;
  const pixels = base.width * scale * base.height * scale;
  if (pixels > MAX_PIXELS) {
    scale *= Math.sqrt(MAX_PIXELS / pixels);
  }
  return page.getViewport({ scale });
}

function makeCanvas(width, height) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  throw new Error('No canvas available for PDF rendering');
}

/**
 * Open a PDF from bytes and expose its page count and a per-page renderer.
 * @param {Uint8Array|ArrayBuffer} bytes
 * @param {{dpi?:number}} [opts]
 * @returns {Promise<{pageCount:number, renderPage:(pageNumber:number)=>({data:Uint8ClampedArray,width:number,height:number}), destroy:()=>Promise<void>}>}
 */
export async function openPdf(bytes, { dpi = DEFAULT_DPI } = {}) {
  const pdfjs = await loadPdfjs();
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const doc = await pdfjs.getDocument({ data, isEvalSupported: false }).promise;
  const pageCount = doc.numPages;

  return {
    pageCount,
    async renderPage(pageNumber) {
      if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > pageCount) {
        throw new Error(`Page ${pageNumber} is out of range (1-${pageCount})`);
      }
      const page = await doc.getPage(pageNumber);
      try {
        const viewport = scaledViewport(page, dpi);
        const width = Math.max(1, Math.ceil(viewport.width));
        const height = Math.max(1, Math.ceil(viewport.height));
        const canvas = makeCanvas(width, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Could not create a 2D context for PDF rendering');
        await page.render({ canvasContext: ctx, viewport }).promise;
        const image = ctx.getImageData(0, 0, width, height);
        const frame = { data: image.data, width, height };
        // Release the temporary canvas backing store promptly.
        canvas.width = 0;
        canvas.height = 0;
        return frame;
      } finally {
        page.cleanup();
      }
    },
    async destroy() {
      try {
        await doc.destroy();
      } catch {
        // destroy is best-effort
      }
    },
  };
}

export default { openPdf };
