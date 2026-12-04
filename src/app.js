import { algorithms, simulate, compare, validateProcesses, toCSV } from './engine.js';
import { presets, parseWorkload } from './workloads.js';

const $ = (selector) => document.querySelector(selector);
const storageKey = 'schedlab.workspace.v1';
const colors = ['#bce58b', '#9dc9d6', '#f1cf84', '#d4b5dc', '#b5c9ac', '#e6b49b', '#a6c2ee', '#d5d48b'];
let processes = structuredClone(presets.mixed.processes);
let selected = 'fcfs';
let quantum = 2;
let result;
let position = 0;
let timer = null;
let storageAvailable = true;
let savedWorkspace = false;
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    const state = JSON.parse(saved);
    processes = validateProcesses(state.processes);
    selected = Object.hasOwn(algorithms, state.selected) ? state.selected : 'fcfs';
    quantum = Number.isInteger(state.quantum) && state.quantum > 0 && state.quantum <= 1000 ? state.quantum : 2;
    savedWorkspace = true;
  }
} catch { storageAvailable = false; }

const colour = (id) => colors[Math.max(0, processes.findIndex((p) => p.id === id)) % colors.length];
const number = (n) => Number.isInteger(n) ? String(n) : n.toFixed(2);
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ processes, selected, quantum }));
    storageAvailable = true;
  } catch { storageAvailable = false; }
  $('#save-status').textContent = storageAvailable ? 'Saved on this device' : 'Session only · storage unavailable';
}
function stop() {
  clearInterval(timer);
  timer = null;
  $('#play').textContent = '▶ Play';
}
function showError(message) {
  $('#error').textContent = message;
  $('#error').hidden = !message;
}
function renderInputs() {
  $('#process-count').textContent = `${processes.length} process${processes.length === 1 ? '' : 'es'}`;
  $('#processes').innerHTML = processes.map((p, index) => `<tr><td><span class="dot" style="background:${colour(p.id)}"></span>${p.id}</td>${['arrival', 'burst', 'priority'].map((key) => `<td><input aria-label="${p.id} ${key}" data-index="${index}" data-key="${key}" type="number" min="${key === 'arrival' ? 0 : 1}" max="${key === 'priority' ? 99 : 1000}" step="1" value="${p[key]}"></td>`).join('')}<td><button class="remove" aria-label="Remove ${p.id}" data-remove="${index}" ${processes.length === 1 ? 'disabled' : ''}>×</button></td></tr>`).join('');
  $('#add-process').disabled = processes.length >= 32;
}
function renderPlayback() {
  if (!result) return;
  $('#clock').textContent = `t = ${position}`;
  $('#scrubber').value = String(position);
  const running = result.timeline.find((s) => s.start <= position && s.end > position)?.id;
  const ready = result.rows.filter((p) => p.arrival <= position && p.completion > position && p.id !== running);
  const done = result.rows.filter((p) => p.completion <= position).length;
  $('#live-state').textContent = position >= result.metrics.makespan
    ? `Complete · all ${processes.length} processes finished at t = ${position}.`
    : `Running: ${running ?? 'idle'}  ·  Ready: ${ready.map((p) => p.id).join(', ') || 'none'}  ·  Completed: ${done}/${processes.length}`;
  document.querySelectorAll('.segment').forEach((element) => element.classList.toggle('pending', Number(element.dataset.start) > position));
}
function refresh() {
  stop();
  position = 0;
  document.querySelectorAll('[data-policy]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.policy === selected)));
  $('#policy-description').textContent = algorithms[selected].description;
  try {
    result = simulate(processes, selected, quantum);
    showError('');
    save();
  } catch (error) {
    result = null;
    showError(error.message);
  }
  for (const id of ['play', 'step', 'reset', 'scrubber', 'export-csv', 'export-json']) $(`#${id}`).disabled = !result;
  if (!result) {
    for (const id of ['metrics', 'timeline', 'comparison', 'results', 'insight', 'live-state', 'timeline-summary']) $(`#${id}`).replaceChildren();
    $('#clock').textContent = 't = —';
    return;
  }
  const m = result.metrics;
  $('#metrics').innerHTML = [['Avg. waiting', m.waiting, 'u'], ['Avg. turnaround', m.turnaround, 'u'], ['Avg. response', m.response, 'u'], ['CPU utilisation', m.utilisation, '%']].map(([title, value, unit]) => `<div class="metric"><p>${title}</p><strong>${number(value)}<small>${unit}</small></strong></div>`).join('');
  $('#timeline-summary').textContent = `${m.makespan} u total · ${m.switches} switches`;
  const visibleSegments = result.timeline.slice(0, 200);
  const horizon = visibleSegments.at(-1).end;
  if (visibleSegments.length < result.timeline.length) $('#timeline-summary').textContent += ` · first 200 of ${result.timeline.length} segments shown`;
  const width = Math.max(100, visibleSegments.length * 8);
  $('#timeline').style.width = `${width}%`;
  $('#timeline').setAttribute('aria-label', visibleSegments.map((s) => `${s.id ?? 'Idle'} from ${s.start} to ${s.end}`).join('; '));
  $('#timeline').innerHTML = visibleSegments.map((s, index) => `<div class="segment${s.id ? '' : ' idle'}" data-start="${s.start}" style="width:${(s.end - s.start) / horizon * 100}%;${s.id ? `background:${colour(s.id)}` : ''}" title="${s.id ?? 'Idle'}: ${s.start}–${s.end} (${s.end - s.start} u)"><span>${s.id ?? 'Idle'}</span><span class="tick">${s.start}</span>${index === visibleSegments.length - 1 ? `<span class="tick end-tick">${s.end}</span>` : ''}</div>`).join('');
  $('#scrubber').max = String(m.makespan);
  $('#results').innerHTML = result.rows.map((p) => `<tr><td><span class="dot" style="background:${colour(p.id)}"></span>${p.id}</td>${['arrival', 'burst', 'first', 'completion', 'turnaround', 'waiting', 'response'].map((key) => `<td>${p[key]}</td>`).join('')}</tr>`).join('');
  const comparisons = compare(processes, quantum);
  const maxWait = Math.max(1, ...comparisons.map((r) => r.metrics.waiting));
  $('#comparison').innerHTML = comparisons.map((r) => `<div class="comparison-row${r.algorithm === selected ? ' active' : ''}"><span>${algorithms[r.algorithm].name}</span><div class="bar-track" aria-hidden="true"><div class="bar" style="width:${r.metrics.waiting / maxWait * 100}%"></div></div><span>${number(r.metrics.waiting)} u</span></div>`).join('');
  const best = Math.min(...comparisons.map((r) => r.metrics.waiting));
  const winners = comparisons.filter((r) => r.metrics.waiting === best).map((r) => algorithms[r.algorithm].name);
  $('#insight').textContent = `${winners.join(' / ')} ${winners.length === 1 ? 'has' : 'share'} the lowest average wait here (${number(best)} u). ${algorithms[selected].name} has a worst-case wait of ${m.maxWait} u and throughput of ${m.throughput.toFixed(3)} processes/u. No policy wins every metric.`;
  renderPlayback();
}
function step() {
  if (!result) return;
  position = result.timeline.find((s) => s.end > position)?.end ?? result.metrics.makespan;
  renderPlayback();
  if (position >= result.metrics.makespan) stop();
}
function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$('.policy-buttons').innerHTML = Object.entries(algorithms).map(([key, value]) => `<button data-policy="${key}" aria-pressed="${key === selected}" title="${value.title}">${value.name}</button>`).join('');
$('.policy-buttons').addEventListener('click', (event) => {
  const key = event.target.closest('[data-policy]')?.dataset.policy;
  if (key) { selected = key; refresh(); }
});
$('#processes').addEventListener('change', (event) => {
  const { index, key } = event.target.dataset;
  if (key) {
    processes[Number(index)][key] = event.target.value === '' ? NaN : Number(event.target.value);
    $('#scenario-note').textContent = 'Custom workload · your changes are saved on this device when valid.';
    refresh();
  }
});
$('#processes').addEventListener('click', (event) => {
  const index = event.target.closest('[data-remove]')?.dataset.remove;
  if (index !== undefined && processes.length > 1) { processes.splice(Number(index), 1); renderInputs(); refresh(); }
});
$('#add-process').addEventListener('click', () => {
  if (processes.length >= 32) return;
  let index = 1;
  while (processes.some((p) => p.id === `P${index}`)) index++;
  processes.push({ id: `P${index}`, arrival: 0, burst: 3, priority: 2 });
  renderInputs(); refresh();
  $(`[aria-label="P${index} arrival"]`).focus();
});
$('#preset').addEventListener('change', () => {
  processes = structuredClone(presets[$('#preset').value].processes);
  $('#scenario-note').textContent = presets[$('#preset').value].note;
  renderInputs(); refresh();
});
$('#quantum').value = String(quantum);
$('#quantum').addEventListener('change', () => { quantum = Number($('#quantum').value); refresh(); });
$('#play').addEventListener('click', () => {
  if (timer) { stop(); return; }
  if (!result) return;
  if (position >= result.metrics.makespan) position = 0;
  renderPlayback();
  $('#play').textContent = 'Ⅱ Pause';
  timer = setInterval(step, 650);
});
$('#step').addEventListener('click', () => { stop(); step(); });
$('#reset').addEventListener('click', () => { stop(); position = 0; renderPlayback(); });
$('#scrubber').addEventListener('input', () => { stop(); position = Number($('#scrubber').value); renderPlayback(); });
$('#export-csv').addEventListener('click', () => { if (result) download(`schedlab-${selected}.csv`, toCSV(result), 'text/csv'); });
$('#export-json').addEventListener('click', () => { if (result) download('schedlab-workload.json', JSON.stringify({ version: 1, processes }, null, 2), 'application/json'); });
$('#import').addEventListener('click', () => $('#file-input').click());
$('#file-input').addEventListener('change', async () => {
  const file = $('#file-input').files[0];
  if (!file) return;
  stop();
  try {
    if (file.size > 65536) throw new Error('Workload files must be smaller than 64 KB.');
    const imported = validateProcesses(parseWorkload(await file.text()));
    processes = imported;
    $('#scenario-note').textContent = 'Imported workload · saved on this device.';
    renderInputs(); refresh();
  } catch (error) { showError(`Import failed. ${error.message} Your current workload has been kept.`); }
  $('#file-input').value = '';
});
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
$('#scenario-note').textContent = savedWorkspace ? 'Restored your saved workload from this device.' : presets.mixed.note;
renderInputs();
refresh();
