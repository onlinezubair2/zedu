// src/services/student-template.js
// Downloadable student-import templates (CSV + XLSX). Mirrors the structure of
// question-template.js / answer-key-template.js: one data worksheet plus an
// Instructions worksheet, styled header, frozen header row, autofilter, and
// text-formatted ID/phone columns so leading zeros and dashes survive Excel.
//
// Pure: returns strings/bytes; no DOM, no IndexedDB.
import ExcelJS from 'exceljs';
import { buildCsv } from '../utils/helpers.js';

export const STUDENT_TEMPLATE_COLUMNS = [
  'Student ID', 'Class', 'Section', 'First Name', 'Last Name',
  'Gender', 'Father Name', 'Father Whatsapp', 'Guardian Email',
];

export const STUDENT_TEMPLATE_STARTER_ROWS = [
  ['260801', '8', 'A', 'Ahmed', 'Khan', 'Male', 'Imran Khan', '0300-1234501', 'imran.khan@example.com'],
  ['260802', '8', 'A', 'Fatima', 'Malik', 'Female', 'Tariq Malik', '0301-2345602', 'tariq.malik@example.com'],
  ['260803', '8', 'A', 'Hassan', 'Raza', 'Male', 'Syed Ali Raza', '0302-3456703', 'ali.raza@example.com'],
  ['260804', '8', 'A', 'Ayesha', 'Siddiqui', 'Female', 'Khalid Siddiqui', '0303-4567804', 'khalid.siddiqui@example.com'],
  ['260805', '8', 'A', 'Bilal', 'Ahmed', 'Male', 'Naveed Ahmed', '0304-5678905', 'naveed.ahmed@example.com'],
];

export const STUDENT_TEMPLATE_HELP = [
  ['Column', 'Meaning', 'Notes'],
  ['Student ID', 'Roll number', 'Required. Six-digit canonical form (e.g. 260801). Leading zeros are preserved.'],
  ['Class', 'Class name or id', 'Required. Must match an existing class in the register. If only the class name is given, the importer looks it up.'],
  ['Section', 'Section label', 'Optional. Free-form (e.g. "A").'],
  ['First Name', 'Given name', 'Optional. Combined with Last Name to form the student display name.'],
  ['Last Name', 'Surname', 'Optional.'],
  ['Gender', 'Gender', 'Optional. Free-form.'],
  ['Father Name', "Father's name", 'Optional.'],
  ['Father Whatsapp', 'Father WhatsApp number', 'Optional. Stored as text; leading zeros and dashes are preserved.'],
  ['Guardian Email', 'Guardian email address', 'Optional.'],
  ['', '', ''],
  ['Legacy CSV', 'roll, name, classId', 'A 3-column CSV with these headers still imports unchanged.'],
];

export function buildStudentTemplateCsv() {
  return buildCsv([STUDENT_TEMPLATE_COLUMNS, ...STUDENT_TEMPLATE_STARTER_ROWS]);
}

export async function buildStudentTemplateXlsx() {
  const wb = new ExcelJS.Workbook();

  // Worksheet 1 — Students
  const sheet = wb.addWorksheet('Students');
  sheet.columns = [
    { header: 'Student ID', key: 'studentId', width: 14 },
    { header: 'Class', key: 'class', width: 8 },
    { header: 'Section', key: 'section', width: 8 },
    { header: 'First Name', key: 'firstName', width: 14 },
    { header: 'Last Name', key: 'lastName', width: 14 },
    { header: 'Gender', key: 'gender', width: 10 },
    { header: 'Father Name', key: 'fatherName', width: 22 },
    { header: 'Father Whatsapp', key: 'fatherWhatsapp', width: 18 },
    { header: 'Guardian Email', key: 'guardianEmail', width: 28 },
  ];
  for (const row of STUDENT_TEMPLATE_STARTER_ROWS) {
    sheet.addRow({
      studentId: row[0],
      class: row[1],
      section: row[2],
      firstName: row[3],
      lastName: row[4],
      gender: row[5],
      fatherName: row[6],
      fatherWhatsapp: row[7],
      guardianEmail: row[8],
    });
  }
  // Text format on Student ID and Father Whatsapp so leading zeros/dashes survive.
  sheet.getColumn('studentId').numFmt = '@';
  sheet.getColumn('fatherWhatsapp').numFmt = '@';

  // Header styling — match answer-key-template.js (#FF3498DB).
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3498DB' } };

  // Frozen header + autofilter (9 columns = A..I).
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  sheet.autoFilter = { from: 'A1', to: 'I1' };

  // Worksheet 2 — Instructions
  const help = wb.addWorksheet('Instructions');
  help.columns = [
    { header: 'Column', width: 22 },
    { header: 'Meaning', width: 26 },
    { header: 'Notes', width: 70 },
  ];
  for (const row of STUDENT_TEMPLATE_HELP) help.addRow(row);
  help.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  help.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3498DB' } };
  help.views = [{ state: 'frozen', ySplit: 1 }];

  const buf = await wb.xlsx.writeBuffer();
  return new Uint8Array(buf);
}

export default {
  STUDENT_TEMPLATE_COLUMNS,
  STUDENT_TEMPLATE_STARTER_ROWS,
  STUDENT_TEMPLATE_HELP,
  buildStudentTemplateCsv,
  buildStudentTemplateXlsx,
};
