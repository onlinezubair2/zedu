// Browser pixel-sampling verification for the combined-report chart path.
// Renders a real Canvas2D chart, embeds it through buildCombinedPDF(), then
// renders the PDF with pdf.js and samples the chart region. This avoids the
// broken native `canvas` package used by earlier Node-only checks.
//
// Usage: node scripts/verify-report-charts.mjs
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const PORT = 8824;

function check(label, condition, detail = '') {
  if (!condition) throw new Error(`FAIL: ${label}${detail ? ` (${detail})` : ''}`);
  console.log(`PASS ${label}${detail ? ` (${detail})` : ''}`);
}

function waitForServer(url, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const tick = async () => {
      try {
        const res = await fetch(url);
        if (res.ok) return resolve();
      } catch { /* not up yet */ }
      if (Date.now() - start > timeoutMs) return reject(new Error('vite did not start'));
      setTimeout(tick, 300);
    };
    tick();
  });
}

async function main() {
  const vite = spawn(process.execPath, [
    path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'),
    '--port', String(PORT),
    '--strictPort',
  ], { cwd: root, stdio: 'ignore' });

  let browser;
  try {
    await waitForServer(`http://localhost:${PORT}/`);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
    await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle' });

    const result = await page.evaluate(async () => {
      const { drawComparisonChart } = await import('/src/services/report_charts.js');
      const { buildCombinedPDF } = await import('/src/services/reports.js');

      const chart = document.createElement('canvas');
      chart.width = 300;
      chart.height = 200;
      drawComparisonChart(chart, { you: 100, top: 50, mean: 25, max: 100 });

      const chartCtx = chart.getContext('2d');
      const chartPixels = chartCtx.getImageData(0, 0, chart.width, chart.height).data;
      let chartNonWhite = 0;
      for (let i = 0; i < chartPixels.length; i += 4) {
        if (chartPixels[i] < 245 || chartPixels[i + 1] < 245 || chartPixels[i + 2] < 245) chartNonWhite += 1;
      }
      const sample = chartCtx.getImageData(63, 100, 1, 1).data;

      const exam = { name: 'Chart Verification', maxMarks: 10 };
      const results = [
        {
          rollNumber: '1', studentName: 'Complete', status: 'complete', totalScore: 10,
          maxMarks: 10, percentage: 100, grade: 'A', questionScores: [],
        },
        {
          rollNumber: '2', studentName: 'Pending', status: 'pending-review', totalScore: 5,
          maxMarks: 10, percentage: 50, grade: 'C', questionScores: [],
        },
      ];

      const pdfjs = await import('/node_modules/pdfjs-dist/build/pdf.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = '/node_modules/pdfjs-dist/build/pdf.worker.mjs';

      function latin1(bytes) {
        let text = '';
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
          text += String.fromCharCode(...bytes.subarray(i, i + chunk));
        }
        return text;
      }

      async function renderAndSample(pdf, hasChart) {
        const bytes = new Uint8Array(pdf);
        const pdfText = latin1(bytes);
        const doc = await pdfjs.getDocument({ data: bytes }).promise;
        const pdfPage = await doc.getPage(1);
        const viewport = pdfPage.getViewport({ scale: 2 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        await pdfPage.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;

        const pxPerMm = viewport.width / 210;
        const chartHeightMm = (chart.height / chart.width) * 190;
        const x0 = Math.round(10 * pxPerMm);
        const x1 = Math.round(200 * pxPerMm);
        const y0 = Math.round(75 * pxPerMm);
        const y1 = Math.round((75 + chartHeightMm) * pxPerMm);
        const pixels = canvas.getContext('2d').getImageData(x0, y0, x1 - x0, y1 - y0).data;

        let nonWhite = 0;
        let blue = 0;
        let green = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i];
          const g = pixels[i + 1];
          const b = pixels[i + 2];
          if (r < 245 || g < 245 || b < 245) nonWhite += 1;
          if (b > r + 20 && b > g + 20) blue += 1;
          if (g > r + 20 && g > b + 20) green += 1;
        }
        await doc.destroy();
        return {
          header: pdfText.slice(0, 5),
          hasImage: pdfText.includes('/Subtype /Image'),
          nonWhite,
          blue,
          green,
          hasChart,
        };
      }

      const withChart = await renderAndSample(
        await buildCombinedPDF(results, exam, [{ title: 'Comparison', canvas: chart }]),
        true,
      );
      const withoutChart = await renderAndSample(
        await buildCombinedPDF(results, exam, []),
        false,
      );

      return { chartNonWhite, sample: [...sample], withChart, withoutChart };
    });

    check('source chart rendered visible pixels', result.chartNonWhite > 1000, `${result.chartNonWhite} non-white`);
    check(
      'source chart bar is the expected blue',
      Math.abs(result.sample[0] - 52) <= 10
        && Math.abs(result.sample[1] - 152) <= 10
        && Math.abs(result.sample[2] - 219) <= 10,
      `rgb(${result.sample.slice(0, 3).join(',')})`,
    );
    check('combined PDF has a PDF header', result.withChart.header === '%PDF-');
    check('combined PDF contains an embedded image object', result.withChart.hasImage);
    check(
      'chart pixels survive into the rendered PDF',
      result.withChart.nonWhite > 500 && result.withChart.nonWhite > result.withoutChart.nonWhite * 10,
      `${result.withChart.nonWhite} vs ${result.withoutChart.nonWhite}`,
    );
    check(
      'blue and green chart bars survive into the PDF',
      result.withChart.blue > 500 && result.withChart.green > 100,
      `blue=${result.withChart.blue} green=${result.withChart.green}`,
    );
    check(
      'control PDF chart region stays blank',
      result.withoutChart.nonWhite < 10 && result.withoutChart.blue === 0 && result.withoutChart.green === 0,
      `${result.withoutChart.nonWhite} non-white`,
    );
  } finally {
    if (browser) await browser.close();
    vite.kill();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
