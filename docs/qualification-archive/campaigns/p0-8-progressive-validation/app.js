const $ = (selector) => document.querySelector(selector);
let currentState = null;

function showMessage(text, kind = 'info') {
  const el = $('#message');
  el.textContent = text;
  el.className = `message ${kind}`;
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

function renderGroundTruth(state) {
  const host = $('#groundTruth');
  host.textContent = '';
  for (const bubble of state.groundTruth.bubbles || []) {
    const item = document.createElement('div');
    item.className = 'gt-item';
    const strong = document.createElement('strong');
    strong.textContent = bubble.label;
    const text = document.createElement('span');
    text.textContent = bubble.expected;
    item.append(strong, text);
    host.appendChild(item);
  }
}

function renderSlots(state) {
  const host = $('#slots');
  host.textContent = '';
  for (const slot of state.slots) {
    const row = document.createElement('div');
    row.className = `slot ${slot.present ? (slot.valid ? 'ready' : 'invalid') : 'missing'}`;
    const dot = document.createElement('span'); dot.className = 'dot';
    const name = document.createElement('span'); name.className = 'name';
    name.textContent = slot.captureId;
    const meta = document.createElement('span'); meta.className = 'meta';
    if (slot.present && slot.valid) {
      meta.textContent = `${slot.actualFile} · ${slot.width}×${slot.height} · ${slot.sha256.slice(0, 10)}…`;
    } else if (slot.present && slot.error) {
      meta.textContent = slot.error;
    } else {
      meta.textContent = `missing · expected ${slot.expectedFile}`;
    }
    row.append(dot, name, meta);
    host.appendChild(row);
  }
}

function renderUnmatched(state) {
  const wrap = $('#unmatchedWrap');
  const host = $('#unmatched');
  host.textContent = '';
  if (!state.unmatched.length) { wrap.classList.add('hidden'); return; }
  wrap.classList.remove('hidden');
  for (const item of state.unmatched) {
    const row = document.createElement('div');
    row.className = 'slot';
    const name = document.createElement('span');
    name.textContent = item.file;
    const select = document.createElement('select');
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Assign to…';
    select.appendChild(placeholder);
    for (const captureId of state.missing) {
      const option = document.createElement('option');
      option.value = captureId;
      option.textContent = captureId;
      select.appendChild(option);
    }
    const button = document.createElement('button');
    button.textContent = 'Assign';
    button.disabled = !state.missing.length;
    button.addEventListener('click', async () => {
      if (!select.value) return;
      try {
        const next = await api('/api/assign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ file: item.file, captureId: select.value }),
        });
        renderState(next.state || next);
        showMessage(`Assigned ${item.file} to ${select.value}.`, 'success');
      } catch (error) {
        showMessage(error.message, 'error');
      }
    });
    row.append(name, select, button);
    host.appendChild(row);
  }
}

function renderState(state) {
  currentState = state;
  $('#testBanner').classList.toggle('hidden', !state.testMode);
  renderGroundTruth(state);
  renderSlots(state);
  renderUnmatched(state);
  const evaluate = $('#evaluate');
  evaluate.disabled = !state.canEvaluate;
  if (state.duplicates.length) showMessage(`Duplicate image content detected: ${state.duplicates.map((d) => `${d.captureId} = ${d.also}`).join(', ')}`, 'error');
  else if (state.invalid.length) showMessage(`Invalid image(s): ${state.invalid.map((i) => i.captureId).join(', ')}`, 'error');
  else if (state.importedCount < state.totalRequired) showMessage('Import the digital reference JPG to enable evaluation.', 'info');
  else showMessage('Digital reference ready. Click Evaluate when you explicitly approve evaluation.', 'success');
}

async function refresh() {
  try { renderState(await api('/api/state')); }
  catch (error) { showMessage(`Could not read digital-reference state: ${error.message}`, 'error'); }
}

async function uploadFiles(files) {
  if (!files.length) return;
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
  if (!errors) showMessage('Import finished. Check the digital slot.', 'success');
}

function renderResults(results) {
  $('#resultsCard').classList.remove('hidden');
  const summary = $('#resultsSummary');
  summary.textContent = '';
  if (!results) { summary.textContent = 'No results were produced.'; return; }
  const h = document.createElement('h3'); h.textContent = results.classification; summary.appendChild(h);
  const p = document.createElement('p'); p.className = 'results-note';
  p.textContent = `${results.evidenceClass}; alignment ${results.alignment.mode}; supported: ${results.alignment.supported ? 'yes' : 'NO'}. Bubble accuracy: ${results.overall.accuracy == null ? 'not available' : `${(results.overall.accuracy * 100).toFixed(2)}%`}.`;
  summary.appendChild(p);
  if (!results.alignment.supported) {
    const reason = document.createElement('p'); reason.className = 'message error'; reason.textContent = `Alignment limitation: ${results.alignment.reason}`; summary.appendChild(reason);
  }
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  thead.innerHTML = '<tr><th>Bubble</th><th>Expected</th><th>Fill ratio</th><th>Recognized</th><th>Result</th></tr>';
  table.appendChild(thead);
  const tbody = document.createElement('tbody');
  for (const bubble of results.bubbles || []) {
    const tr = document.createElement('tr');
    for (const value of [bubble.label, bubble.expected, bubble.fillRatio == null ? 'n/a' : Number(bubble.fillRatio).toFixed(4), bubble.recognized || 'n/a', bubble.classification]) {
      const td = document.createElement('td'); td.textContent = value; tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  const host = $('#bubbleTable'); host.textContent = ''; host.appendChild(table);
}

async function evaluate() {
  const button = $('#evaluate');
  const status = $('#evaluationStatus');
  button.disabled = true;
  status.textContent = 'Evaluating digital reference locally.';
  status.className = 'status warn';
  try {
    const response = await api('/api/evaluate', { method: 'POST' });
    status.textContent = 'Digital reference evaluation complete.';
    status.className = 'status good';
    renderResults(response.results);
  } catch (error) {
    status.textContent = 'Evaluation did not complete.';
    status.className = 'status bad';
    showMessage(error.message, 'error');
  } finally {
    button.disabled = !(currentState && currentState.canEvaluate);
  }
}

function resetResultView() {
  $('#resultsCard').classList.add('hidden');
  $('#resultsSummary').textContent = '';
  $('#bubbleTable').textContent = '';
  $('#evaluationStatus').textContent = 'NOT EVALUATED';
  $('#evaluationStatus').className = 'status';
}

async function clearTest() {
  const confirmed = window.confirm('Clear this digital test? All imported digital reference images and their test results will be permanently removed. Physical Stage 1 evidence will remain untouched.');
  if (!confirmed) return;
  const button = $('#clearTest');
  button.disabled = true;
  button.textContent = 'Clearing…';
  try {
    const result = await api('/api/clear-test', { method: 'POST' });
    resetResultView();
    await refresh();
    showMessage(result.message || 'Digital reference test cleared. Ready for a new image.', 'success');
  } catch (error) {
    showMessage(error.message, 'error');
  } finally {
    button.disabled = false;
    button.textContent = 'Clear Test';
  }
}

$('#evaluate').addEventListener('click', evaluate);
$('#clearTest').addEventListener('click', clearTest);
$('#fileInput').addEventListener('change', () => uploadFiles([...$('#fileInput').files]));
for (const eventName of ['dragenter', 'dragover']) {
  $('#dropZone').addEventListener(eventName, (event) => { event.preventDefault(); $('#dropZone').classList.add('active'); });
}
for (const eventName of ['dragleave', 'drop']) {
  $('#dropZone').addEventListener(eventName, (event) => { event.preventDefault(); $('#dropZone').classList.remove('active'); });
}
$('#dropZone').addEventListener('drop', (event) => uploadFiles([...event.dataTransfer.files]));

refresh();
