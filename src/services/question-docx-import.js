// src/services/question-docx-import.js
// Narrowly scoped DOCX (OOXML) text extractor for question-source import
// (Rev4 Q1.2, §7.3). Uses `fflate` (already a dependency, MIT) to unzip the
// .docx package and read word/document.xml; no new dependency and no licence
// change. Extracts paragraphs and table rows in document order so question
// boundaries, section headings, option order, Unicode and RTL text are
// preserved. Embedded images are flagged (not silently dropped) by the caller.
//
// Pure: input is bytes, output is an array of text blocks; no DOM/IDB.
import { unzipSync, strFromU8 } from 'fflate';

const DOCX_NS_W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

function decodeXmlEntities(s) {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&amp;/g, '&');
}

// Strip OOXML tags from a run of text, converting <w:tab/> and <w:br/> to
// whitespace, and decode entities. Keeps the visible text only.
function xmlTextToPlain(xml) {
  const withBreaks = xml
    .replace(/<w:tab\b[^>]*\/>/g, ' ')
    .replace(/<w:br\b[^>]*\/>/g, ' ');
  const noTags = withBreaks.replace(/<[^>]+>/g, '');
  return decodeXmlEntities(noTags);
}

/**
 * Extract text blocks (paragraphs and table-cell rows) from a .docx byte array,
 * in document order.
 * @param {Uint8Array|ArrayBuffer} bytes
 * @returns {{ blocks: Array<{text:string, kind:'paragraph'|'table-row', tableIndex?:number, rowIndex?:number}>, hasImages:boolean, issues:Array }}
 */
export function extractDocxText(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let files;
  try {
    files = unzipSync(u8);
  } catch (e) {
    return {
      blocks: [],
      hasImages: false,
      issues: [{ severity: 'error', code: 'docx-corrupt', message: `Not a valid DOCX (zip) file: ${e.message}` }],
    };
  }
  const docEntry = files['word/document.xml'];
  if (!docEntry) {
    return {
      blocks: [],
      hasImages: false,
      issues: [{ severity: 'error', code: 'docx-no-document', message: 'DOCX has no word/document.xml' }],
    };
  }
  const xml = strFromU8(docEntry);

  const issues = [];
  const hasImages = /<w:drawing\b|<w:pict\b/.test(xml)
    || /<w:object\b/.test(xml);
  if (hasImages) {
    issues.push({
      severity: 'warning',
      code: 'docx-image',
      message: 'DOCX contains embedded images/figures; text extracted, image content requires teacher review.',
    });
  }

  const blocks = [];
  // Walk the body sequentially. Tables are detected first; within each table we
  // emit one block per row (cells joined by tabs) so option columns survive in
  // order. Paragraphs outside tables are emitted as paragraph blocks.
  const bodyMatch = /<w:body\b[^>]*>([\s\S]*?)<\/w:body>/.exec(xml);
  const body = bodyMatch ? bodyMatch[1] : xml;

  // Tokenize into top-level <w:tbl> and <w:p> in order using a simple scan.
  const tokenRe = /<w:tbl\b[\s\S]*?<\/w:tbl>|<w:p\b[\s\S]*?<\/w:p>/g;
  let m;
  let tableIndex = -1;
  while ((m = tokenRe.exec(body)) !== null) {
    const chunk = m[0];
    if (chunk.startsWith('<w:tbl')) {
      tableIndex += 1;
      const rowRe = /<w:tr\b[\s\S]*?<\/w:tr>/g;
      let r;
      let rowIndex = -1;
      while ((r = rowRe.exec(chunk)) !== null) {
        rowIndex += 1;
        const cellRe = /<w:tc\b[\s\S]*?<\/w:tc>/g;
        const cells = [];
        let c;
        while ((c = cellRe.exec(r[0])) !== null) {
          cells.push(xmlTextToPlain(c[0]).trim());
        }
        const text = cells.join('\t');
        if (text.trim() !== '') {
          blocks.push({ text, kind: 'table-row', tableIndex, rowIndex });
        }
      }
    } else {
      const text = xmlTextToPlain(chunk).trim();
      if (text !== '') blocks.push({ text, kind: 'paragraph' });
    }
  }

  if (blocks.length === 0) {
    issues.push({ severity: 'error', code: 'docx-empty', message: 'DOCX contained no readable text.' });
  }
  return { blocks, hasImages, issues, namespace: DOCX_NS_W };
}

export default { extractDocxText };
