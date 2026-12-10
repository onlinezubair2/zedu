// Self-test for P4.1 bulk intake helpers and the bulk view's grouping model.
import { test, check, summary } from './_testkit.mjs';
import {
  BULK_LIMITS, validateBulkFile, pdfPageUnits, groupDecodedPages, summarizeBulk,
} from '../src/services/bulk-intake.js';

test('bulk envelope accepts PDF/images up to 100 MB', () => {
  check('PDF accepted', validateBulkFile({ name: 'x.pdf', type: 'application/pdf', size: 1000 }).ok);
  check('PNG accepted', validateBulkFile({ name: 'x.png', type: 'image/png', size: 1000 }).ok);
  check('JPEG accepted without type', validateBulkFile({ name: 'x.jpg', size: 1000 }).ok);
  check('unknown rejected', validateBulkFile({ name: 'x.txt', type: 'text/plain', size: 10 }).reason === 'unsupported-file');
  check('empty rejected', validateBulkFile({ name: 'x.pdf', type: 'application/pdf', size: 0 }).reason === 'empty-file');
  check('over 100 MB rejected', validateBulkFile({ name: 'x.pdf', type: 'application/pdf', size: BULK_LIMITS.maxBytes + 1 }).reason === 'file-too-large');
});

test('PDF page units are deterministic and ordered', () => {
  const units = pdfPageUnits({ fileName: 'batch.pdf', pageCount: 3, fileIndex: 2 });
  check('three units', units.length === 3);
  check('page numbers ascending', units.map((u) => u.pageNumber).join(',') === '1,2,3');
  check('stable ids', units[0].sheetId === 'bulk-2-p1' && units[2].sheetId === 'bulk-2-p3');
  check('file index retained', units.every((u) => u.fileIndex === 2));
});

test('decoded pages group by identity and preserve page order', () => {
  const sheets = [
    { sheetId: 'b', identity: '92361', pageIndex: 2, state: 'read', reviewCount: 0 },
    { sheetId: 'a', identity: '92361', pageIndex: 1, state: 'read', reviewCount: 0 },
    { sheetId: 'c', identity: null, pageIndex: 3, state: 'failed', reviewCount: 0 },
  ];
  const groups = groupDecodedPages(sheets);
  check('two groups', groups.length === 2);
  check('multi-page group ordered', groups[0].pages[0].sheetId === 'a' && groups[0].pages[1].sheetId === 'b');
  check('identified flag', groups[0].identified === true);
  check('unidentified group', groups[1].identified === false);
});

test('bulk summary counts pages, groups, review, failures and grades', () => {
  const sheets = [
    { sheetId: 'a', identity: '92361', pageIndex: 1, state: 'read', reviewCount: 0 },
    { sheetId: 'b', identity: '92361', pageIndex: 2, state: 'review', reviewCount: 2 },
    { sheetId: 'c', identity: '68579', pageIndex: 3, state: 'graded', reviewCount: 0 },
    { sheetId: 'd', identity: null, pageIndex: 4, state: 'failed', reviewCount: 0 },
  ];
  const summary = summarizeBulk(sheets);
  check('4 pages', summary.pages === 4);
  check('3 groups', summary.groups === 3);
  check('3 identified pages', summary.identifiedPages === 3);
  check('2 identified sheets', summary.identifiedSheets === 2);
  check('1 unidentified page', summary.unidentifiedPages === 1);
  check('2 review items', summary.reviewCount === 2);
  check('1 failed', summary.failed === 1);
  check('1 graded', summary.graded === 1);
});

test('empty bulk summary is safe', () => {
  const summary = summarizeBulk([]);
  check('zero pages', summary.pages === 0);
  check('zero groups', summary.groups === 0);
  check('zero failures', summary.failed === 0);
});

summary();
