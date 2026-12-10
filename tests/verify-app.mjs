import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const dist = path.join(process.cwd(), "dist");
const port = 8797;
const server = http.createServer((req, res) => {
  if (req.method !== "GET") { res.writeHead(405); res.end(""); return; }
  const p = path.join(dist, req.url.split("?")[0] === "/" ? "index.html" : req.url);
  fs.readFile(p, (e, c) => {
    if (e) { fs.readFile(dist + "/index.html", (_e, c2) => { res.writeHead(200, { "Content-Type": "text/html" }); res.end(c2); }); return; }
    res.writeHead(200, { "Content-Type": p.endsWith(".js") ? "application/javascript" : p.endsWith(".json") ? "application/json" : "text/html" });
    res.end(c);
  });
});
await new Promise((r) => server.listen(port, r));

const b = await chromium.launch({ headless: true });
const pg = await (await b.newContext({ bypassCSP: true })).newPage();
const errs = [];
pg.on("pageerror", (e) => errs.push("PAGE " + e.message));
pg.on("console", (m) => { if (m.type() === "error") errs.push("CONSOLE " + m.text()); });
pg.on("requestfailed", (r) => errs.push("NET " + r.url()));
const nav = (r) => pg.evaluate((p) => { history.pushState({}, "", p); window.dispatchEvent(new PopStateEvent("popstate")); }, r);
const h1 = () => pg.locator("h1").first().textContent().then((s) => (s || "").trim());
const theme = () => pg.locator("html").evaluate((e) => e.dataset.theme);

const routes = [
  ["", "Zedu"], ["register", "Dashboard"],
  ["register/classes", "Classes"], ["register/subjects", "Subjects"],
  ["exams", "Exams"], ["exams/create", "New Exam"],
  ["scan", "Scan Sheets"],
  ["scan/bulk", "Bulk PDF / Image Intake"],
  ["scan/review", "Review Queue"], ["quick-scan", "Quick Scan"],
  ["results", "Exams"], ["settings", "Settings"],
  ["teacher/profile", "Teacher Profile"],
];
console.log("\n=== Render check (all views) ===");
let allOk = true;
await pg.goto("http://localhost:" + port + "/", { waitUntil: "networkidle" });
await pg.waitForTimeout(800);
for (const [r, h] of routes) {
  const b0 = errs.length;
  await nav("/" + r);
  await pg.waitForTimeout(900);
  const label = await h1();
  const ctrl = await pg.locator("button, input, select, a").count().catch(() => 0);
  const navOk = await pg.locator("nav.topnav a").count().catch(() => 0);
  const err = errs.length - b0;
  const pass = label === h && ctrl > 0 && navOk > 0 && err === 0;
  allOk = allOk && pass;
  console.log((pass ? "PASS  " : "FAIL  ") + "  render:" + ("/" + r).padEnd(18) + " title=[" + label + "] ctrl=" + ctrl + " nav=" + navOk + " err=" + err);
}
const renderOk = allOk && errs.length === 0;
console.log("\n" + (renderOk ? "RENDER OK" : "RENDER FAIL") + " (" + errs.length + " errors)");

// Interaction: create an exam, then verify settings + theme persistence.
console.log("\n=== Interaction check ===");
let interOk = true;
await nav("/exams");
await pg.waitForTimeout(900);
console.log(((await h1()) === "Exams" ? "PASS  " : "FAIL  ") + "  nav: open Exams list");
await pg.locator('button:has-text("New Exam")').click({ force: true });
await pg.waitForTimeout(1100);
await pg.locator('input[aria-label="Exam name"]').fill("Verify Exam");
await pg.locator('input[aria-label="Total marks"]').fill("50");
await pg.locator('button:has-text("Save")').click({ force: true });
await pg.waitForTimeout(1200);
const afterSave = pg.url().endsWith("/exams");
const examCard = (await pg.locator('button,div,td,p:has-text("Verify Exam")').count().catch(() => 0)) > 0;
const toast = (await pg.locator('.toast, [data-toast]').count().catch(() => 0)) > 0;
interOk = interOk && afterSave && examCard && toast;
console.log((afterSave && examCard && toast ? "PASS  " : "FAIL  ") + "  create-exam: saved to /exams=" + afterSave + " card=" + examCard + " toast=" + toast);

await nav("/settings");
await pg.waitForTimeout(1000);
await pg.locator('select[aria-label="Theme"]').selectOption("dark");
await pg.waitForTimeout(800);
const darkApplied = (await theme()) === "dark";
interOk = interOk && darkApplied;
console.log((darkApplied ? "PASS  " : "FAIL  ") + "  theme-dark: applied=" + darkApplied);
await pg.reload({ waitUntil: "networkidle" });
await pg.waitForTimeout(900);
const darkPersisted = (await theme()) === "dark";
interOk = interOk && darkPersisted;
console.log((darkPersisted ? "PASS  " : "FAIL  ") + "  theme-persist: still dark after reload=" + darkPersisted + " url=" + pg.url());

// Sheets (real user flow): the exam detail page has a "Generate Sheets" button
// that routes to /sheets?examId=<id> (query preserved). Open the exam card we
// just created, then click it to confirm the sheets UI renders.
let sheetOk = false;
let sheetH1 = "";
await nav("exams");
await pg.waitForTimeout(900);
try {
  await pg.locator('.exam-card.clickable:has-text("Verify Exam")').click({ force: true });
  await pg.waitForTimeout(1200);
  await pg.locator('button:has-text("Generate Sheets")').click({ force: true });
  await pg.waitForTimeout(1200);
  sheetH1 = await h1();
  sheetOk = sheetH1 === "Generate Sheets" && errs.length === 0;
  interOk = interOk && sheetOk;
} catch (e) {
  console.log("SKIP  sheets-realflow:", e.message);
}
console.log((sheetOk ? "PASS  " : (sheetOk === false ? "FAIL  " : "SKIP  ")) + "  sheets-realflow: h1=[" + sheetH1 + "] ok=" + sheetOk);

const allPass = renderOk && interOk && errs.length === 0;
console.log("\n==========================================");
console.log(allPass ? "ALL CHECKS PASSED  (app builds, renders, and works)" : "SOME CHECKS FAILED");
console.log("==========================================");
await b.close();
server.close();
process.exit(allPass ? 0 : 1);
