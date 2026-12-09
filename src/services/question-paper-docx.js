// src/services/question-paper-docx.js
// DOCX question-paper renderer (Rev4 G1.2, §10). Consumes an already-finalized
// render model (frozen set maps + content snapshot) and returns a .docx
// (zip/OOXML) byte array. It does NOT read IndexedDB, call AI, mutate questions,
// shuffle, recompute keys, reorder sections, or reassign identities (§10.3).
//
// Built on `fflate` (already a dependency, MIT) — no new dependency and no
// licence change. Output is a minimal but valid WordprocessingML package with
// the institution snapshot, exam metadata, TEST ID, set number, exact seed, and
// Section-B then Section-C in the stored printed order. No answers are printed.
import { zipSync, strToU8 } from 'fflate';

const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// A paragraph run. `dir` supports RTL ('rtl' adds <w:bidi/> and rtl run).
function para(text, { bold = false, size = null, align = null, rtl = false } = {}) {
  const pPr = [];
  if (align) pPr.push(`<w:jc w:val="${align}"/>`);
  if (rtl) pPr.push('<w:bidi/>');
  const rPr = [];
  if (bold) rPr.push('<w:b/>');
  if (size) rPr.push(`<w:sz w:val="${size}"/><w:szCs w:val="${size}"/>`);
  if (rtl) rPr.push('<w:rtl/>');
  const pPrXml = pPr.length ? `<w:pPr>${pPr.join('')}</w:pPr>` : '';
  const rPrXml = rPr.length ? `<w:rPr>${rPr.join('')}</w:rPr>` : '';
  return `<w:p>${pPrXml}<w:r>${rPrXml}<w:t xml:space="preserve">${esc(text)}</w:t></w:r></w:p>`;
}

function sectionHeading(text) {
  return para(text, { bold: true, size: 28, align: 'center' });
}

/**
 * Render a question paper for one set from a frozen render model.
 * @param {{
 *   institution?: {name?:string}|null,
 *   exam?: {name?:string, className?:string, courseName?:string, maxMarks?:number}|null,
 *   testId: string,
 *   set: string,
 *   seed: number|string,
 *   sections: Array<{ name: string, questions: Array<{
 *      number:number, stem:string, marks:number,
 *      options: Array<{ label:string, text:string }> }> }>,
 *   instructions?: string[],
 * }} model
 * @returns {Uint8Array} .docx bytes
 */
export function renderQuestionPaperDocx(model) {
  const inst = model.institution || {};
  const exam = model.exam || {};
  const body = [];

  // Header: institution name + exam title + metadata line.
  if (inst.name) body.push(para(inst.name, { bold: true, size: 36, align: 'center' }));
  body.push(para(exam.name || 'Examination', { bold: true, size: 32, align: 'center' }));
  const metaParts = [];
  if (exam.className) metaParts.push(exam.className);
  if (exam.courseName) metaParts.push(exam.courseName);
  if (exam.maxMarks !== null && exam.maxMarks !== undefined) metaParts.push(`Max Marks: ${exam.maxMarks}`);
  if (metaParts.length) body.push(para(metaParts.join('  |  '), { align: 'center', rtl: true }));

  // TEST ID and SET number (shared TEST ID across sets).
  body.push(para(`TEST ID: ${model.testId}    SET: ${model.set}`, { bold: true, align: 'center' }));

  // Instructions (student-facing).
  if (model.instructions && model.instructions.length) {
    body.push(para('Instructions', { bold: true }));
    for (const line of model.instructions) body.push(para(`• ${line}`));
  }

  // Sections in stored order (Section-B then Section-C). The renderer must not
  // reorder; it iterates the model exactly as given.
  const questionsAll = [];
  for (const section of model.sections || []) {
    body.push(sectionHeading(section.name));
    for (const q of section.questions || []) {
      // No answers are printed (Rev4 §10.1 #13).
      body.push(para(`${q.number}. ${q.stem}  [${q.marks} mark${q.marks === 1 ? '' : 's'}]`, { rtl: true }));
      const letters = q.options || [];
      for (const o of letters) {
        body.push(para(`   ${o.label}) ${o.text}`, { rtl: true }));
      }
      questionsAll.push(`${q.number}.${q.stem}`);
    }
  }

  // Footer area: exact seed (reproducibility metadata, not a secret).
  body.push(para('', {}));
  body.push(para(`SET ${model.set}  •  SEED ${model.seed}`, { align: 'center', size: 16 }));

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="${W_NS}"><w:body>${body.join('')}
<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr>
</w:body></w:document>`;

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const wordRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>`;

  const files = {
    '[Content_Types].xml': strToU8(contentTypes),
    '_rels/.rels': strToU8(rels),
    'word/document.xml': strToU8(documentXml),
    'word/_rels/document.xml.rels': strToU8(wordRels),
  };
  return zipSync(files, { level: 6 });
}

/**
 * Build the render model for one set from a generation result (Rev4 §10.3).
 * Pure: maps the frozen setMaps + contentSnapshot to a printable model. Never
 * reshuffles; uses the stored questionOrder/optionOrders.
 * @param {object} generation - output of generateExam
 * @param {string} setNumber
 * @param {{institution?:object, exam?:object, instructions?:string[]}} meta
 */
export function buildRenderModel(generation, setNumber, meta = {}) {
  const set = (generation.sets || []).find((s) => s.set === setNumber);
  if (!set) throw new Error(`set not found: ${setNumber}`);
  const byId = new Map((generation.contentSnapshot || []).map((q) => [q.itemId, q]));
  const sections = [];
  let currentSection = null;
  let number = 0;
  for (const itemId of set.questionOrder) {
    const snap = byId.get(itemId);
    if (!snap) continue;
    const secName = snap.section === 'C' ? 'Section-C' : 'Section-B';
    if (!currentSection || currentSection.name !== secName) {
      currentSection = { name: secName, questions: [] };
      sections.push(currentSection);
    }
    number += 1;
    const order = set.optionOrders[itemId] || (snap.options || []).map((o) => o.optionId);
    const options = order.map((optId, i) => {
      const opt = (snap.options || []).find((o) => o.optionId === optId);
      return { label: String.fromCharCode(65 + i), text: opt ? opt.text : '' };
    });
    currentSection.questions.push({ number, stem: snap.stem, marks: snap.marks, options });
  }
  return {
    institution: meta.institution || null,
    exam: meta.exam || null,
    testId: set.testId ?? generation.testId,
    set: set.set,
    seed: set.seed,
    instructions: meta.instructions || [],
    sections,
  };
}

export default { renderQuestionPaperDocx, buildRenderModel };
