// Self-test for src/services/escape-html.js and delivery-html.js — plan/08 §8.3.
// Pure logic only: escapeHtml / safeJsonEmbed are exercised directly, and the
// card builder is rendered from hostile strings so no headless DOM is required.
import { test, check, summary } from './_testkit.mjs';

const escape = await import('../src/services/escape-html.js');
const delivery = await import('../src/services/delivery-html.js');
const { escapeHtml, safeJsonEmbed } = escape.default;
const { buildResultHTMLCard } = delivery.default;

const exam = { id: 'exam-1', name: 'Mid-Term Physics' };

// ---- escapeHtml: the five required characters ----
test('escapeHtml escapes ampersand, angle brackets and both quote types', () => {
  check('ampersand escaped', escapeHtml('a & b') === 'a &amp; b');
  check('less-than escaped', escapeHtml('a < b') === 'a &lt; b');
  check('greater-than escaped', escapeHtml('a > b') === 'a &gt; b');
  check('double quote escaped', escapeHtml('say "hi"') === 'say &quot;hi&quot;');
  check('single quote escaped', escapeHtml("it's") === 'it&#39;s');
  check('empty string renders empty', escapeHtml('') === '');
  check('null renders empty', escapeHtml(null) === '');
});

// ---- safeJsonEmbed: '<' rewritten so it cannot close a script element ----
test('safeJsonEmbed neutralises a closing script tag', () => {
  const out = safeJsonEmbed('</script>');
  check('no literal </script> survives', !out.includes('</script>'));
  check('no literal <script> survives', !out.includes('<script>'));
  check('the "<" became a unicode escape', out.includes('\\u003c'));
});

test('safeJsonEmbed round-trips through JSON.parse', () => {
  const value = { studentName: '</script><script>alert(1)</script>', extra: '<b>"x"' };
  const out = safeJsonEmbed(value);
  check('payload parses back to the original object', JSON.parse(out).studentName === value.studentName);
  check('payload parses back to the extra field', JSON.parse(out).extra === value.extra);
});

test('buildResultHTMLCard neutralises a hostile name that closes a script tag', () => {
  const r = { rollNumber: '007', studentName: '</script><script>window.location="http://evil"</script>', status: 'complete' };
  const html = buildResultHTMLCard(r, { exam });
  // The card legitimately closes one <script> (the embedded JSON block); the
  // hostile name must not add a second literal </script> anywhere.
  check('only the legit JSON script tag closes (no leaked </script>)', (html.match(/<\/script>/g) || []).length === 1);
  check('no raw <script> opens', !html.includes('<script>'));
  check('the name is present, HTML-escaped', html.includes('&lt;/script&gt;&lt;script&gt;'));
});

test('buildResultHTMLCard neutralises script tags used in the title/exam', () => {
  const r = { rollNumber: '007', studentName: 'Ada', status: 'complete' };
  const html = buildResultHTMLCard(r, { exam: { name: '</script><script>evil()</script>' } });
  check('exam name cannot inject markup', !html.includes('<script>evil()'));
  check('exam name is HTML-escaped', html.includes('&lt;/script&gt;&lt;script&gt;evil()&lt;/script&gt;'));
});

test('buildResultHTMLCard neutralises ampersands in names', () => {
  const r = { rollNumber: '008', studentName: 'Amy & the band', status: 'complete' };
  const html = buildResultHTMLCard(r, { exam });
  check('ampersand escaped in the rendered markup', html.includes('Amy &amp; the band'));
  check('ampersand escaped in the subtitle too', html.includes('Amy &amp; the band ·'));
  check('the inert JSON data block preserves the raw value', html.includes('"Amy & the band"'));
});

test('buildResultHTMLCard neutralises embedded quote characters', () => {
  const r = { rollNumber: '009', studentName: '"Evil" \'x\'', status: 'complete' };
  const html = buildResultHTMLCard(r, { exam });
  check('double quotes escaped', html.includes('&quot;Evil&quot;'));
  check('single quotes escaped', html.includes('&#39;x&#39;'));
  check('no unescaped quote in the student-name substring', !html.includes('>Evil'));
});

test('buildResultHTMLCard neutralises mixed-script names in both markup and JSON', () => {
  const name = '<script></script><\/script>Mixed<script>alert(String.fromCharCode(88,88,88))</script>';
  const r = { rollNumber: '010', studentName: name, status: 'complete' };
  const html = buildResultHTMLCard(r, { exam });
  check('only the legit JSON script tag closes (no leaked </script>)', (html.match(/<\/script>/g) || []).length === 1);
  check('no raw <script> opens', !html.includes('<script>'));
  check('no raw <script survives inside the embedded JSON block', !html.includes('<script>'));
});

test('buildResultHTMLCard renders identity, scores and a pending banner', () => {
  const complete = { rollNumber: '001', studentName: 'Ada Lovelace', total: 42, totalPercent: 84, grade: 'A', rank: 1, percentile: 95, maxMarks: 50, status: 'complete' };
  const html = buildResultHTMLCard(complete, { exam });
  check('renders the student name', html.includes('Ada Lovelace'));
  check('renders roll number', html.includes('001'));
  check('renders the exam name', html.includes('Mid-Term Physics'));
  check('renders score with total marks', html.includes('42 / 50'));
  check('renders percent', html.includes('84.0%'));
  check('no pending banner for a complete result', !html.includes('Pending Review'));

  const pending = { rollNumber: '002', studentName: 'Grace', status: 'pending-review', reviewItems: [{ id: 'r1', state: 'open' }] };
  check('pending banner shown when review is open', buildResultHTMLCard(pending, { exam }).includes('Pending Review'));
});

test('buildResultHTMLCard embeds charts inline as data URLs', () => {
  const r = { rollNumber: '001', studentName: 'Ada', status: 'complete' };
  const dataUrl = 'data:image/jpeg;base64,AAAA';
  const html = buildResultHTMLCard(r, { exam, charts: [{ title: 'Comparison', dataUrl }] });
  check('chart img embeds the data URL inline', html.includes(`src="${dataUrl}"`));
  check('chart title renders', html.includes('Comparison'));
});

test('buildResultHTMLCard is safe when result is missing', () => {
  const html = buildResultHTMLCard(null, { exam });
  check('returns a string without throwing', typeof html === 'string');
  check('does not open a <script> tag', !html.includes('<script>'));
});

test('buildResultHTMLCard handles Unicode, mixed scripts and unusual punctuation', () => {
  const name = 'علی <ب> "quoted" & O\'Brien — 日本語 </script>';
  const html = buildResultHTMLCard({ rollNumber: '001', studentName: name, status: 'complete' }, { exam });
  check('only the legit JSON script tag closes', (html.match(/<\/script>/g) || []).length === 1);
  check('raw less-than from the name is escaped', html.includes('&lt;ب&gt;'));
  check('ampersand is escaped', html.includes('&amp;'));
  check('double quote is escaped', html.includes('&quot;quoted&quot;'));
  check('single quote is escaped', html.includes('O&#39;Brien'));
  check('Unicode text is preserved', html.includes('日本語'));
});

test('buildResultHTMLCard is self-contained and loads no external resources', () => {
  const html = buildResultHTMLCard(
    { rollNumber: '001', studentName: 'Ada', status: 'complete' },
    { exam, charts: [{ title: 'Chart', dataUrl: 'data:image/jpeg;base64,AAAA' }] },
  );
  check('no http(s) URL', !/https?:\/\//i.test(html));
  check('no protocol-relative src', !/src="\/\//i.test(html));
  check('no external stylesheet link', !/<link\b/i.test(html));
  check('no external script src', !/<script[^>]+src=/i.test(html));
  check('chart is an inline data URL', html.includes('src="data:image/jpeg;base64,AAAA"'));
});

summary();
