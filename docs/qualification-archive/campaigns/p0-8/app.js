// P0.8 owner workflow UI (throwaway). Talks only to the local server.
const $ = (selector) => document.querySelector(selector);
let currentState = null;
let lastAnalysis = null;

function showMessage(text, type = '') {
  const el = $('#message');
  el.textContent = text;
  el.className = `message ${type}`.trim();
  el.classList.toggle('hidden', !text);
}

async function api(path, options = {}) {
  const response = await fetch(path, options);
  let body = null;
  try { body = await response.json(); } catch { body = null; }
  if (!response.ok) {
    const error = new Error(body?.error || `Request failed (${response.status})`);
    error.body = body;
    throw error;
  }
  return body;
}

function setStatus(text, kind = '') {
  const pill = $('#statusPill');
  pill.textContent = text;
  pill.className = `pill ${kind}`.trim();
}

function groupSlots(slots) {
  const groups = new Map();
  for (const slot of slots) {
    const key = `${slot.phone} · ${slot.printer} · ${slot.lighting}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(slot);
  }
  return groups;
}

function renderCaptureList(slots) {
  const host = $('#captureList');
  host.textContent = '';
  for (const [title, items] of groupSlots(slots)) {
    const group = document.createElement('div');
    group.className = 'capture-group';
    const heading = document.createElement('h4');
    heading.textContent = title;
    group.appendChild(heading);
    for (const slot of items) {
      const row = document.createElement('div');
      row.className = `slot ${slot.present ? (slot.valid ? 'ready' : 'invalid') : 'missing'}`;
      const dot = document.createElement('span'); dot.className = 'dot';
      const name = document.createElement('span'); name.className = 'name';
      name.textContent = slot.captureId;
      const meta = document.createElement('span'); meta.className = 'meta';
      if (slot.present && slot.valid) meta.textContent = `${slot.width}×${slot.height} · ${slot.sha256.slice(0, 10)}…`;
      else if (slot.present && slot.error) meta.textContent = slot.error;
      else meta.textContent = 'missing';
      row.append(dot, name, meta);
      if (slot.present && slot.actualFile) {
        const img = document.createElement('img');
        img.src = `/originals/${encodeURIComponent(slot.actualFile)}`;
        img.alt = slot.captureId;
        img.loading = 'lazy';
        row.appendChild(img);
      }
      group.appendChild(row);
    }
    host.appendChild(group);
  }
}

function renderUnmatched(unmatched, missing) {
  const wrap = $('#unmatchedWrap');
  const host = $('#unmatchedList');
  host.textContent = '';
  if (!unmatched.length) { wrap.classList.add('hidden'); return; }
  wrap.classList.remove('hidden');
  for (const item of unmatched) {
    const row = document.createElement('div');
    row.className = 'slot';
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = item.file;
    const meta = document.createElement('span');
    meta.className = 'meta';
    meta.textContent = item.info ? `${item.info.size.width}×${item.info.size.height}` : 'unreadable';
    const select = document.createElement('select');
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Assign to…';
    select.appendChild(placeholder);
    for (const id of missing) {
      const option = document.createElement('option');
      option.value = id;
      option.textContent = id;
      select.appendChild(option);
    }
    const button = document.createElement('button');
    button.textContent = 'Assign';
    button.disabled = !missing.length;
    button.addEventListener('click', async () => {
      if (!select.value) return;
      try {
        await api('/api/assign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ file: item.file, captureId: select.value }),
        });
        showMessage(`Assigned ${item.file} to ${select.value}.`, 'success');
        await refresh();
      } catch (error) {
        showMessage(error.message, 'error');
      }
    });
    row.append(name, meta, select, button);
    host.appendChild(row);
  }
}

function applyStateToForm(state) {
  for (const checkbox of document.querySelectorAll('[data-check]')) {
    checkbox.checked = state.checklist[checkbox.dataset.check] === true;
  }
  $('#noSecondSetup').checked = state.noSecondSetup === true;
  $('#provenanceConfirmed').checked = state.provenanceConfirmed === true;
  for (const input of document.querySelectorAll('[data-device]')) {
    if (document.activeElement === input) continue;
    const [group, key] = input.dataset.device.split('.');
    const value = state.devices?.[group]?.[key] ?? state.printers?.[group]?.[key] ?? '';
    if (input.tagName === 'SELECT') input.value = value || 'unknown';
    else input.value = value;
  }
}

function renderState(payload) {
  currentState = payload;
  const { state, slots, missing, unmatched, invalid, duplicates, importedCount, totalRequired, canAnalyze } = payload;
  $('#testBanner').classList.toggle('hidden', !payload.testMode);
  applyStateToForm(state);
  $('#denominatorNote').textContent = payload.c1DenominatorNote;

  if (duplicates.length) setStatus('Action needed — duplicate files', 'bad');
  else if (invalid.length) setStatus('Action needed — invalid files', 'bad');
  else if (importedCount < totalRequired) setStatus(`INCOMPLETE — ${importedCount}/${totalRequired} captures`, 'warn');
  else setStatus(`READY — ${importedCount}/${totalRequired} captures`, 'ok');

  renderCaptureList(slots);
  renderUnmatched(unmatched, missing);
  const button = $('#analyzeBtn');
  button.disabled = !canAnalyze;
  button.textContent = importedCount < totalRequired ? 'Start analysis (incomplete)' : 'Start analysis';

  if (duplicates.length) {
    showMessage(`Duplicate image content detected: ${duplicates.map((d) => `${d.captureId} = ${d.also}`).join(', ')}. Each capture must be a different original photograph.`, 'error');
  } else if (invalid.length) {
    showMessage(`Invalid image(s): ${invalid.map((i) => i.captureId).join(', ')}. Export full-resolution JPEG or PNG without resizing.`, 'error');
  }
}

async function refresh() {
  try {
    const payload = await api('/api/state');
    renderState(payload);
  } catch (error) {
    showMessage(`Could not read the workflow state: ${error.message}`, 'error');
  }
}

async function saveConfig(patch) {
  try {
    const payload = await api('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    renderState(payload);
  } catch (error) {
    showMessage(error.message, 'error');
  }
}

function collectDevicePatch() {
  const devices = { phone1: {}, phone2: {} };
  const printers = { printer1: {}, printer2: {} };
  for (const input of document.querySelectorAll('[data-device]')) {
    const [group, key] = input.dataset.device.split('.');
    const target = group.startsWith('phone') ? devices[group] : printers[group];
    target[key] = input.value;
  }
  return { devices, printers };
}

async function uploadFiles(files) {
  if (!files.length) return;
  showMessage(`Importing ${files.length} file(s)…`);
  let errors = 0;
  for (const file of files) {
    try {
      await api(`/api/upload?name=${encodeURIComponent(file.name)}`, { method: 'POST', body: file });
    } catch (error) {
      errors += 1;
      showMessage(`${file.name}: ${error.message}`, 'error');
    }
  }
  await refresh();
  if (!errors) showMessage('Import finished. Check the capture list for missing items.', 'success');
}

async function analyze() {
  const button = $('#analyzeBtn');
  const status = $('#analysisStatus');
  button.disabled = true;
  status.textContent = 'Analysis running locally. This can take a few minutes; keep this window open.';
  showMessage('');
  try {
    const response = await api('/api/analyze', { method: 'POST' });
    if (!response.ok || response.code !== 0) {
      status.textContent = 'Analysis did not complete.';
      showMessage(`Analysis failed: ${(response.err || response.error || 'unknown error').slice(-600)}`, 'error');
      return;
    }
    status.textContent = 'Analysis complete.';
    lastAnalysis = response.results;
    renderResults(response.results, response.md);
  } catch (error) {
    status.textContent = 'Analysis did not complete.';
    showMessage(`Analysis failed: ${error.message}`, 'error');
  } finally {
    button.disabled = false;
  }
}

function renderResults(results, markdown) {
  const host = $('#results');
  host.textContent = '';
  host.classList.remove('hidden');
  if (!results) {
    host.textContent = 'No results were produced.';
    return;
  }
  const classification = document.createElement('h3');
  classification.textContent = results.classification;
  host.appendChild(classification);

  const physical = (results.rows || []).filter((row) => row.evidenceClass !== 'synthetic_self_check');
  const synthetic = (results.rows || []).filter((row) => row.evidenceClass === 'synthetic_self_check');
  const summary = document.createElement('p');
  summary.className = 'note';
  summary.textContent = `Real-device captures analysed: ${physical.length}. Synthetic self-check rows: ${synthetic.length} (software only).`;
  host.appendChild(summary);

  const table = document.createElement('table');
  const thead = document.createElement('thead');
  thead.innerHTML = '<tr><th>Criterion</th><th>Result</th><th>Status</th></tr>';
  table.appendChild(thead);
  const tbody = document.createElement('tbody');
  for (const [key, label] of [['marker', 'Marker recognition'], ['residual', 'Reprojection'], ['bubbles', 'Bubble recognition'], ['licence', 'Package licence'], ['dictionary', 'Dictionary']]) {
    const crit = results.criteria?.[key];
    if (!crit) continue;
    const tr = document.createElement('tr');
    const a = document.createElement('td'); a.textContent = label;
    const b = document.createElement('td'); b.textContent = crit.detail || '';
    const c = document.createElement('td'); c.textContent = crit.status || '';
    tr.append(a, b, c);
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  host.appendChild(table);

  if (synthetic.length) {
    const box = document.createElement('div');
    box.className = 'synthetic';
    const title = document.createElement('strong');
    title.textContent = 'Synthetic self-check (software only — never device evidence)';
    const text = document.createElement('p');
    const failed = synthetic.filter((row) => !row.passMarkers || row.bubblesCorrect !== row.bubblesTotal).length;
    text.textContent = failed ? `${failed} synthetic row(s) failed; this does not measure a real device.` : `${synthetic.length} synthetic row(s) passed the pipeline check.`;
    box.append(title);
    box.appendChild(text);
    host.appendChild(box);
  }

  const link = document.createElement('p');
  link.innerHTML = '<a href="/results.md" target="_blank">Open the full results.md</a>';
  host.appendChild(link);

  if (markdown) {
    const details = document.createElement('details');
    const summaryEl = document.createElement('summary');
    summaryEl.textContent = 'Raw results markdown';
    const pre = document.createElement('pre');
    pre.textContent = markdown;
    details.append(summaryEl, pre);
    host.appendChild(details);
  }
}

async function loadExistingResults() {
  try {
    const payload = await api('/api/results');
    if (payload.results) renderResults(payload.results, payload.markdown);
  } catch { /* no results yet */ }
}

async function loadLicence() {
  try {
    const audit = await (await fetch('/licence-audit.json', { cache: 'no-store' })).json();
    $('#licenceSummary').textContent = `${audit.package} ${audit.version}: ${audit.disposition}. ${audit.reason} ${audit.recommendation || ''}`.trim();
  } catch {
    $('#licenceSummary').textContent = 'Licence audit not available.';
  }
}

for (const checkbox of document.querySelectorAll('[data-check]')) {
  checkbox.addEventListener('change', () => saveConfig({ checklist: { [checkbox.dataset.check]: checkbox.checked } }));
}
$('#noSecondSetup').addEventListener('change', () => saveConfig({ noSecondSetup: $('#noSecondSetup').checked }));
$('#provenanceConfirmed').addEventListener('change', () => saveConfig({ provenanceConfirmed: $('#provenanceConfirmed').checked }));
for (const input of document.querySelectorAll('[data-device]')) {
  input.addEventListener('change', () => saveConfig(collectDevicePatch()));
}
$('#fileInput').addEventListener('change', () => uploadFiles([...$('#fileInput').files]));
const dropZone = $('#dropZone');
dropZone.addEventListener('dragover', (event) => { event.preventDefault(); dropZone.classList.add('over'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('over'));
dropZone.addEventListener('drop', (event) => {
  event.preventDefault();
  dropZone.classList.remove('over');
  uploadFiles([...event.dataTransfer.files]);
});
$('#analyzeBtn').addEventListener('click', analyze);

await refresh();
await loadExistingResults();
await loadLicence();


