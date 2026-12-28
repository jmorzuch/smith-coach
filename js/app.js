import {
  PLATE_SIZES, DEFAULT_SETTINGS, EXERCISES, TESTS, TEST_LABEL, DELOAD_EVERY,
  testExercise, getDays, platesFor, loadsFor, neighbour, estimateMax, nextTest,
  prescribe, progress, warmups,
} from './program.js';
import { guide } from './guide.js';

const KEY = 'smith-coach';
const $ = (sel) => document.querySelector(sel);

const fresh = () => ({
  version: 1,
  settings: structuredClone(DEFAULT_SETTINGS),
  ready: false, // equipment confirmed
  maxes: {}, // current baselines, lb
  firstMaxes: {},
  lifts: {}, // slot key -> { w, miss }
  week: 1,
  next: 0, // index of the next workout day
  history: [],
  active: null, // workout in progress
  test: null, // baseline test in progress
});

/* ---------- saving ---------- */

const num = (v, min, max, fallback) => (Number.isFinite(+v) && +v >= min && +v <= max ? +v : fallback);
const pick = (v, options, fallback) => (options.includes(v) ? v : fallback);

// Rebuild saved data field by field, so a damaged or hand-edited backup cannot break the app.
function clean(raw) {
  const out = fresh();
  if (!raw || raw.version !== 1) throw new Error('Not a Smith Coach backup');
  const from = raw.settings || {};
  const st = out.settings;
  st.days = pick(from.days, [3, 4], 4);
  st.barWeight = num(from.barWeight, 0, 60, 31);
  st.bench = pick(from.bench, ['adjustable', 'flat', 'none'], 'adjustable');
  st.cables = pick(from.cables, ['plates', 'stack', 'none'], 'plates');
  st.dumbbells = pick(String(from.dumbbells), ['552', '1090'], 'none');
  for (const p of PLATE_SIZES) st.plates[p] = Math.floor(num(from.plates?.[p], 0, 20, 0));
  out.ready = !!raw.ready;
  for (const t of TESTS) {
    const now = num(raw.maxes?.[t], 1, 1500, null);
    if (now) out.maxes[t] = now;
    const first = num(raw.firstMaxes?.[t], 1, 1500, null);
    if (first) out.firstMaxes[t] = first;
  }
  const keys = new Set(Object.keys(EXERCISES));
  for (const [k, v] of Object.entries(raw.lifts || {})) {
    if (/^\w+:\d+-\d+$/.test(k) && keys.has(k.split(':')[0]) && num(v?.w, 1, 1500, null)) {
      out.lifts[k] = { w: +v.w, miss: num(v.miss, 0, 9, 0) };
    }
  }
  out.week = Math.floor(num(raw.week, 1, 9999, 1));
  out.next = Math.floor(num(raw.next, 0, st.days - 1, 0));
  const dayNames = new Set([3, 4].flatMap((days) => getDays({ ...st, days }).map((d) => d.name)));
  out.history = (Array.isArray(raw.history) ? raw.history : [])
    .filter((h) => dayNames.has(h?.name) && !Number.isNaN(Date.parse(h.date)))
    .map((h) => ({
      date: new Date(h.date).toISOString(),
      name: h.name,
      week: Math.floor(num(h.week, 1, 9999, 1)),
      deload: !!h.deload,
      logs: (Array.isArray(h.logs) ? h.logs : [])
        .filter((l) => keys.has(l?.id) && Array.isArray(l.reps))
        .map((l) => ({ id: l.id, w: num(l.w, 0, 1500, 0), reps: l.reps.map((r) => num(r, 0, 100, 0)) })),
    }));
  return out;
}

function load() {
  let text = null;
  try {
    text = localStorage.getItem(KEY);
    if (!text) return fresh();
    const raw = JSON.parse(text);
    const out = clean(raw);
    // In-progress screens are only ever written by this app, never taken from a backup file.
    if (raw.active?.items?.every((i) => EXERCISES[i.id])) out.active = raw.active;
    if (TESTS.includes(raw.test?.lift)) out.test = raw.test;
    return out;
  } catch {
    if (text) try { localStorage.setItem(`${KEY}-damaged`, text); } catch { /* storage is off */ }
    return fresh();
  }
}

let state = load();
let view = 'today';
let chosenDay = null;
let summary = null;
let message = '';

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    message = 'This browser is not saving your data. Turn off private browsing to keep your workouts.';
  }
}

/* ---------- shared pieces ---------- */

const baselineDone = () => TESTS.every((t) => state.maxes[t]);
const loadsOf = (id) => loadsFor(EXERCISES[id].kind, state.settings, EXERCISES[id].both);
const dateText = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

function loadNote(id, w) {
  const ex = EXERCISES[id];
  if (ex.kind === 'dumbbell') return `${w} lb in each hand`;
  if (ex.kind === 'cable') {
    if (ex.both) return `${w} lb on each pulley`;
    return ex.each ? `${w} lb on one pulley, ${ex.each}` : `${w} lb on one pulley`;
  }
  const side = platesFor(w, state.settings);
  return side.length ? `Each side: ${side.join(' + ')}` : 'Empty bar, no plates';
}

// One end of the bar, loaded the way it should look on the machine.
function barDrawing(w) {
  const side = platesFor(w, state.settings);
  const height = { 45: 126, 35: 112, 25: 96, 10: 76, 5: 60, 2.5: 48 };
  const width = { 45: 34, 35: 32, 25: 30, 10: 28, 5: 26, 2.5: 26 };
  const total = side.reduce((a, p) => a + width[p] + 3, 0);
  const box = Math.max(340, total + 130);
  let x = 82;
  const plates = side.map((p) => {
    const cls = p === 2.5 ? 'p2' : `p${p}`;
    const text = [35, 10].includes(p) ? 'on-light' : 'on-dark';
    const out = `<rect class="plate ${cls}" x="${x}" y="${68 - height[p] / 2}" width="${width[p]}" height="${height[p]}" rx="4"/>
      <text class="${text}" x="${x + width[p] / 2}" y="73">${p}</text>`;
    x += width[p] + 3;
    return out;
  }).join('');
  return `<svg class="bar" viewBox="0 0 ${box} 136" aria-hidden="true">
    <rect class="sleeve" x="0" y="63" width="70" height="10"/>
    <rect class="sleeve" x="68" y="50" width="11" height="36" rx="2"/>
    <rect class="sleeve" x="79" y="58" width="${box - 85}" height="20" rx="3"/>${plates}</svg>`;
}

function loadPanel(id, w, act) {
  const ex = EXERCISES[id];
  return `<div class="load">
      <button id="load-down" data-act="${act}" data-v="-1" aria-label="Less weight">−</button>
      <output aria-label="${w} pounds">${w}<small>lb</small></output>
      <button id="load-up" data-act="${act}" data-v="1" aria-label="More weight">+</button>
    </div>
    ${ex.kind === 'smith' ? barDrawing(w) : ''}
    <p class="caption">${loadNote(id, w)}</p>`;
}

const cues = (id) => `<ul class="cues">${EXERCISES[id].cues.map((c) => `<li>${c}</li>`).join('')}</ul>`;

const choice = (name, value, current, label) =>
  `<button id="${name}-${value}" data-act="${name}" data-v="${value}" aria-pressed="${String(value) === String(current)}">${label}</button>`;

/* ---------- screens ---------- */

function plateTotal() {
  const st = state.settings;
  const total = PLATE_SIZES.reduce((a, p) => a + p * st.plates[p], 0);
  return `<strong>Total: ${total} lb.</strong> Heaviest bar: ${loadsFor('smith', st).at(-1)} lb.`;
}

function equipmentFields() {
  const st = state.settings;
  return `
    <fieldset><legend>Plates you own</legend>
      <p class="soft small">Count every plate, not pairs. The starting numbers are a guess at a 300 lb set, so change them to match yours.</p>
      <div class="plates">${PLATE_SIZES.map((p) => `<label class="field">${p} lb
        <input id="plate-${p}" type="number" inputmode="numeric" min="0" max="20" value="${st.plates[p]}" data-plate="${p}"></label>`).join('')}</div>
      <p id="plate-total">${plateTotal()}</p>
    </fieldset>
    <fieldset><legend>Smith bar weight</legend>
      <p class="soft small">Major Fitness lists the B52 bar at about 31 lb.</p>
      <label class="field"><span class="sr">Smith bar weight in pounds</span>
        <input id="bar-weight" type="number" inputmode="decimal" min="0" max="60" value="${st.barWeight}" data-bar></label>
    </fieldset>
    <fieldset><legend>Bench</legend><div class="choices">
      ${choice('bench', 'adjustable', st.bench, 'Adjustable')}${choice('bench', 'flat', st.bench, 'Flat')}${choice('bench', 'none', st.bench, 'None')}</div>
    </fieldset>
    <fieldset><legend>Cables</legend><div class="choices">
      ${choice('cables', 'plates', st.cables, 'Load with plates')}${choice('cables', 'stack', st.cables, 'Weight stacks')}${choice('cables', 'none', st.cables, 'Skip cables')}</div>
    </fieldset>
    <fieldset><legend>Bowflex dumbbells</legend><div class="choices">
      ${choice('dumbbells', 'none', st.dumbbells, 'None')}${choice('dumbbells', '552', st.dumbbells, '552<br><span class="small">5 to 52.5 lb</span>')}${choice('dumbbells', '1090', st.dumbbells, '1090<br><span class="small">10 to 90 lb</span>')}</div>
      <p class="note small"><strong>Check for the recall first.</strong> About 3.8 million Bowflex 552 and 1090 dumbbells were recalled in June 2025 because plates can fall off the handle. If yours are included, stop using them and leave this on None.
      <a href="https://www.cpsc.gov/Recalls/2025/Johnson-Health-Tech-Trading-Recalls-BowFlex-Adjustable-Dumbbells-Due-to-Impact-Hazard-Including-3-7-Million-Sold-by-Nautilus-Inc" target="_blank" rel="noopener">See the official recall notice</a></p>
    </fieldset>
    <fieldset><legend>Workouts a week</legend><div class="choices two">
      ${choice('days', 3, st.days, '3 days')}${choice('days', 4, st.days, '4 days')}</div>
    </fieldset>`;
}

function setupScreen() {
  return `<h1>Set up your gym</h1>
    <p>Tell the app what you have. Every weight it gives you will be one you can load.</p>
    ${equipmentFields()}
    <div class="actions"><button class="main" data-act="setup-done">Go to the baseline test</button>
    <label class="link small">Restore a backup <input id="import" type="file" accept="application/json,.json" data-import></label></div>`;
}

function baselineScreen() {
  const left = TESTS.filter((t) => !state.maxes[t]);
  return `<h1>Find your baseline</h1>
    <p>Four lifts, starting with the empty bar. You do sets of 5 and say how each one felt; the app picks the next weight and stops before you hit a true max.</p>
    <p class="note small">Set the safety stops before every lift. Stop if you feel sharp pain, chest pain or dizziness. If you have an injury or heart condition, check with a doctor first.</p>
    <ul class="list">${TESTS.map((t) => {
      const ex = EXERCISES[testExercise(t, state.settings)];
      return `<li class="between"><div><h3>${TEST_LABEL[t]}</h3><span class="soft">${ex.name}</span></div>
        ${state.maxes[t]
          ? `<span class="weight">${state.maxes[t]} lb</span>`
          : `<button id="test-${t}" data-act="test" data-v="${t}">Test</button>`}</li>`;
    }).join('')}</ul>
    <div class="actions"><button class="main" data-act="test" data-v="${left[0]}">Test ${TEST_LABEL[left[0]].toLowerCase()}</button>
    <button class="link" data-act="view" data-v="settings">Change equipment</button></div>`;
}

function testScreen() {
  const t = state.test;
  const id = testExercise(t.lift, state.settings);
  const ex = EXERCISES[id];
  const head = `<h1>${ex.name}</h1><p class="soft">${TEST_LABEL[t.lift]} baseline</p>`;
  if (t.max) {
    return `${head}<div class="lift"><p>Your estimated one-rep max is</p>
      <div class="load"><output>${t.max}<small>lb</small></output></div>
      <p class="soft small">This is the most you could probably lift once. Your workouts use lighter weights based on it.</p></div>
      <div class="actions"><button class="main" data-act="test-save">Save baseline</button>
      <button data-act="test-restart">Test again</button></div>`;
  }
  return `${head}
    <div class="lift">${loadPanel(id, t.w, 'test-load')}</div>
    ${guide(id, ex.name)}
    <p><strong>Do 5 reps</strong>${t.sets.length ? ' after resting 2 to 3 minutes.' : ', then say how it felt.'}</p>
    <div class="choices two">
      <button id="feel-easy" data-act="feel" data-v="easy">Easy<br><span class="small">5 or more left</span></button>
      <button id="feel-good" data-act="feel" data-v="good">Medium<br><span class="small">about 3 left</span></button>
      <button id="feel-hard" data-act="feel" data-v="hard">Hard<br><span class="small">1 or 2 left</span></button>
      <button id="feel-fail" data-act="feel-fail" aria-expanded="${!!t.short}">Got fewer<br><span class="small">than 5 reps</span></button>
    </div>
    ${t.short ? `<fieldset><legend>How many full reps?</legend><div class="days">
      ${[0, 1, 2, 3, 4].map((r) => `<button id="short-${r}" data-act="short" data-v="${r}">${r}</button>`).join('')}</div></fieldset>` : ''}
    <h2>Form tips</h2>${cues(id)}
    ${t.sets.length ? `<h2>Sets so far</h2><ul class="list">${t.sets.map((x) => `<li class="between"><span>${x.reps} reps</span><span class="weight">${x.w} lb</span></li>`).join('')}</ul>` : ''}
    <div class="actions">${t.sets.length ? '<button data-act="test-undo">Undo last set</button>' : ''}
    <button class="link" data-act="test-quit">Leave this test</button></div>`;
}

function todayScreen() {
  const day = chosenDay ?? state.next;
  const plan = prescribe(day, state);
  return `<p class="soft">Week ${state.week}${plan.deload ? ', lighter week' : ''}</p>
    <h1>${plan.name}</h1>
    <div class="days" role="group" aria-label="Choose a workout">${getDays(state.settings).map((d, i) =>
      `<button id="day-${i}" data-act="day" data-v="${i}" aria-pressed="${i === day}" aria-label="Day ${i + 1}: ${d.name}">Day ${i + 1}</button>`).join('')}</div>
    ${plan.deload ? `<p class="note small">Every ${DELOAD_EVERY}th week uses less weight and fewer sets so you can recover. Your normal weights come back next week.</p>` : ''}
    <ul class="list">${plan.items.map((i) => {
      const ex = EXERCISES[i.id];
      return `<li><details><summary><div class="between"><h3>${ex.name}</h3><span class="weight">${i.w} lb</span></div>
        <div class="between"><span class="soft">${i.sets} sets of ${i.lo} to ${i.hi}${ex.each ? `, ${ex.each}` : ''}</span><span class="how">See setup</span></div></summary>
        ${guide(i.id, ex.name)}${cues(i.id)}</details></li>`;
    }).join('')}</ul>
    <div class="actions"><button class="main" data-act="start">Start workout</button></div>`;
}

function workoutScreen() {
  const a = state.active;
  const item = a.items[a.at];
  const ex = EXERCISES[item.id];
  const last = a.at === a.items.length - 1;
  const doneCount = item.log.filter((x) => x.done).length;
  const warm = a.at === 0 ? warmups(item.w, loadsOf(item.id)) : [];
  return `<div class="between"><span class="soft">${ex.muscle}, lift ${a.at + 1} of ${a.items.length}</span>
      <button class="link" data-act="quit">Leave</button></div>
    <h1 tabindex="-1" id="lift-title">${ex.name}</h1>
    <div class="dots" aria-hidden="true">${a.items.map((i, n) => `<i class="${n <= a.at ? 'on' : ''}"></i>`).join('')}</div>
    <div class="lift">${loadPanel(item.id, item.w, 'load')}</div>
    ${guide(item.id, ex.name)}
    ${item.isNew ? `<p class="note small">First time at this lift, so the weight is ${ex.kind === 'smith' ? 'worked out from your baseline' : 'a careful guess'}. You should finish each set with about 2 reps left. Adjust it if it feels wrong.</p>` : ''}
    ${warm.length ? `<p><strong>Warm up first:</strong> ${warm.map((x) => `${x.w} lb for ${x.reps}`).join(', then ')}.</p>` : ''}
    <p><strong>${item.sets} sets of ${item.lo} to ${item.hi} reps${ex.each ? `, ${ex.each}` : ''}</strong></p>
    ${item.log.map((x, n) => `<div class="set ${x.done ? 'done' : ''}"><span>Set ${n + 1}</span>
      <div class="step"><button id="rep-down-${n}" data-act="rep" data-n="${n}" data-v="-1" aria-label="Set ${n + 1}, fewer reps">−</button>
      <output aria-label="${x.reps} reps">${x.reps}</output>
      <button id="rep-up-${n}" data-act="rep" data-n="${n}" data-v="1" aria-label="Set ${n + 1}, more reps">+</button></div>
      <button id="tick-${n}" class="tick" data-act="tick" data-n="${n}" aria-pressed="${x.done}" aria-label="Set ${n + 1} done">${x.done ? '✓ Done' : 'Log set'}</button></div>`).join('')}
    ${doneCount ? `<fieldset><legend>How did it feel overall?</legend><div class="choices">
      ${choice('effort', 'easy', item.effort, 'Too easy')}${choice('effort', 'right', item.effort, 'About right')}${choice('effort', 'hard', item.effort, 'Very hard')}</div></fieldset>` : ''}
    <div class="actions">
      <button class="main" data-act="${last ? 'finish' : 'go'}" data-v="1">${last ? 'Finish workout' : `Next: ${EXERCISES[a.items[a.at + 1].id].name}`}</button>
      ${a.at ? '<button data-act="go" data-v="-1">Back</button>' : ''}</div>
    <h2>Form tips</h2>${cues(item.id)}`;
}

function summaryScreen() {
  const label = { up: 'Go up', hold: 'Hold', down: 'Go down' };
  return `<h1>Workout saved</h1><p>${summary.deload ? 'That was a lighter week, so your normal weights stay the same.' : 'Here is what changes next time.'}</p>
    <ul class="list">${summary.items.map((i) => `<li><div class="between"><h3>${EXERCISES[i.id].name}</h3>
      ${i.result ? `<span class="verdict ${i.result.verdict}">${label[i.result.verdict]}</span>` : ''}</div>
      <span class="soft">${i.reps.length ? `${i.w} lb: ${i.reps.join(', ')} reps` : 'Skipped'}</span>
      ${i.result ? `<p>${i.result.text}</p>` : ''}</li>`).join('')}</ul>
    <div class="actions"><button class="main" data-act="summary-done">Done</button></div>`;
}

// Best recent estimate for a baseline lift, from its logged heavy sets.
function recentMax(test) {
  const id = testExercise(test, state.settings);
  for (let i = state.history.length - 1; i >= 0; i--) {
    if (state.history[i].deload) continue;
    const log = state.history[i].logs.find((l) => l.id === id && l.reps.some((r) => r > 0));
    if (log) return Math.round(Math.max(...log.reps.map((r) => (r ? estimateMax(log.w, r, 1) : 0))));
  }
  return null;
}

function progressScreen() {
  const h = state.history;
  return `<h1>Progress</h1>
    <p>${h.length === 1 ? '1 workout' : `${h.length} workouts`} logged.</p>
    <h2>Estimated one-rep max</h2>
    <div class="scroll"><table><thead><tr><th scope="col">Lift</th><th scope="col">First test</th><th scope="col">Latest workout</th><th scope="col"><span class="sr">Retest</span></th></tr></thead>
    <tbody>${TESTS.map((t) => {
      const now = recentMax(t);
      return `<tr><td>${TEST_LABEL[t]}</td><td>${state.firstMaxes[t] ? `${state.firstMaxes[t]} lb` : '–'}</td><td>${now ? `${now} lb` : '–'}</td>
        <td><button id="retest-${t}" data-act="test" data-v="${t}" aria-label="Retest ${TEST_LABEL[t].toLowerCase()}">Retest</button></td></tr>`;
    }).join('')}</tbody></table></div>
    <p class="soft small">Retesting resets the weights for every lift based on that test.</p>
    <h2>Past workouts</h2>
    ${h.length ? [...h].reverse().map((x) => `<details><summary>${dateText(x.date)}: ${x.name}</summary>
      <ul class="list">${x.logs.map((l) => `<li><div class="between"><span>${EXERCISES[l.id].name}</span><span class="weight">${l.w} lb</span></div>
      <span class="soft">${l.reps.join(', ')} reps</span></li>`).join('')}</ul></details>`).join('') : '<p class="soft">Your finished workouts will show up here.</p>'}`;
}

function settingsScreen() {
  return `<h1>Settings</h1>${equipmentFields()}
    <h2>Backup</h2>
    <p>Your workouts are saved only in this browser on this device. Download a backup to keep them safe or move them to another phone.</p>
    <div class="actions"><button data-act="export">Download backup</button>
    <label class="field">Restore a backup <input id="import" type="file" accept="application/json,.json" data-import></label>
    <button class="danger" data-act="reset">Erase everything</button></div>`;
}

/* ---------- drawing ---------- */

function render() {
  const focused = document.activeElement?.id;
  const { active, test } = state;
  let html;
  let nav = false;
  if (summary) html = summaryScreen();
  else if (test) html = testScreen();
  else if (active) html = workoutScreen();
  else if (!state.ready) html = setupScreen();
  else {
    nav = true;
    if (view === 'settings') html = settingsScreen();
    else if (!baselineDone()) html = baselineScreen();
    else html = view === 'progress' ? progressScreen() : todayScreen();
  }
  $('#app').innerHTML = (message ? `<p class="note" role="status">${message}</p>` : '') + html;
  message = '';
  const tabs = baselineDone() ? [['today', 'Workout'], ['progress', 'Progress'], ['settings', 'Settings']] : [['today', 'Baseline'], ['settings', 'Settings']];
  $('#nav').hidden = !nav;
  $('#nav').innerHTML = tabs.map(([id, label]) => `<button id="nav-${id}" data-act="view" data-v="${id}" ${view === id ? 'aria-current="page"' : ''}>${label}</button>`).join('');
  $('#timer').classList.toggle('low', !nav);
  if (focused) document.getElementById(focused)?.focus({ preventScroll: true });
}

const top = () => window.scrollTo(0, 0);

/* ---------- rest timer ---------- */

let restEnd = 0;
let ticking = null;
let audio = null;

function startRest(seconds) {
  // Audio has to be unlocked by a tap, and this runs from one.
  try { audio ??= new AudioContext(); audio.resume(); } catch { /* no sound available */ }
  restEnd = Date.now() + seconds * 1000;
  clearInterval(ticking);
  ticking = setInterval(drawRest, 250);
  $('#timer').innerHTML = `<div><span>Rest</span><strong id="rest-time"></strong><button data-act="rest-add">+30 s</button><button data-act="rest-stop">Skip</button></div>`;
  drawRest();
}
function stopRest() {
  clearInterval(ticking);
  $('#timer').hidden = true;
}
function drawRest() {
  const left = Math.ceil((restEnd - Date.now()) / 1000);
  if (left <= 0) {
    stopRest();
    $('#live').textContent = 'Rest is over. Start your next set.';
    navigator.vibrate?.([200, 100, 200]);
    try {
      const o = audio.createOscillator();
      const g = audio.createGain();
      g.gain.value = 0.2;
      o.frequency.value = 880;
      o.connect(g).connect(audio.destination);
      o.start();
      o.stop(audio.currentTime + 0.4);
    } catch { /* no sound available */ }
    return;
  }
  $('#timer').hidden = false;
  $('#rest-time').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
}

// Keep the screen on during a workout or test.
let lock = null;
async function keepAwake() {
  const want = !!(state.active || state.test) && document.visibilityState === 'visible';
  try {
    if (want && (!lock || lock.released)) lock = await navigator.wakeLock?.request('screen');
    else if (!want && lock) { await lock.release(); lock = null; }
  } catch { /* not supported or low battery */ }
}
document.addEventListener('visibilitychange', keepAwake);

/* ---------- actions ---------- */

function addTestSet(reps, feel) {
  const t = state.test;
  t.sets.push({ w: t.w, reps, feel });
  t.short = false;
  const step = nextTest(t.lift, t.sets, loadsOf(testExercise(t.lift, state.settings)));
  if (step.done) { t.max = step.max; stopRest(); } else { t.w = step.w; startRest(t.lift === 'curl' ? 90 : 150); }
  top();
}

function finishWorkout() {
  const a = state.active;
  const items = a.items.map((i) => {
    const reps = i.log.filter((x) => x.done).map((x) => x.reps);
    let result = null;
    if (!a.deload && reps.length) {
      result = progress(i, { w: i.w, reps, effort: i.effort }, state.lifts[i.key]?.miss || 0, loadsOf(i.id));
      state.lifts[i.key] = { w: result.w, miss: result.miss };
    }
    return { id: i.id, w: i.w, reps, result };
  });
  const logs = items.filter((i) => i.reps.length).map(({ id, w, reps }) => ({ id, w, reps }));
  state.history.push({ date: new Date().toISOString(), name: a.name, week: state.week, deload: a.deload, logs });
  state.next = a.day + 1;
  if (state.next >= state.settings.days) { state.next = 0; state.week += 1; }
  summary = { items, deload: a.deload };
  state.active = null;
  chosenDay = null;
  stopRest();
}

function exportData() {
  const { active, test, ...data } = state;
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `smith-coach-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const actions = {
  view: (v) => { view = v; top(); },
  'setup-done': () => { state.ready = true; view = 'today'; top(); },
  bench: (v) => { state.settings.bench = v; },
  cables: (v) => {
    if (v === state.settings.cables) return;
    state.settings.cables = v;
    // Plate loads and stack loads do not feel the same, so cable lifts start over.
    for (const k of Object.keys(state.lifts)) if (EXERCISES[k.split(':')[0]].kind === 'cable') delete state.lifts[k];
  },
  dumbbells: (v) => { state.settings.dumbbells = v; },
  days: (v) => {
    if (+v === state.settings.days) return;
    state.settings.days = +v;
    state.next = 0;
    chosenDay = null;
  },
  day: (v) => { chosenDay = +v; },

  test: (v) => {
    state.test = { lift: v, sets: [], w: loadsOf(testExercise(v, state.settings))[0], short: false };
    top();
  },
  'test-load': (v) => { state.test.w = neighbour(loadsOf(testExercise(state.test.lift, state.settings)), state.test.w, +v); },
  feel: (v) => addTestSet(5, v),
  'feel-fail': () => { state.test.short = !state.test.short; },
  short: (v) => addTestSet(+v, 'fail'),
  'test-undo': () => { state.test.w = state.test.sets.pop().w; state.test.short = false; stopRest(); },
  'test-restart': () => actions.test(state.test.lift),
  'test-quit': () => { state.test = null; stopRest(); top(); },
  'test-save': () => {
    const { lift, max } = state.test;
    state.maxes[lift] = max;
    state.firstMaxes[lift] ??= max;
    for (const k of Object.keys(state.lifts)) if (EXERCISES[k.split(':')[0]].base === lift) delete state.lifts[k];
    state.test = null;
    top();
  },

  start: () => {
    const day = chosenDay ?? state.next;
    const plan = prescribe(day, state);
    state.active = {
      day, name: plan.name, deload: plan.deload, at: 0,
      items: plan.items.map((i) => ({ ...i, effort: 'right', log: Array.from({ length: i.sets }, () => ({ reps: i.lo, done: false })) })),
    };
    top();
  },
  load: (v) => {
    const i = state.active.items[state.active.at];
    i.w = neighbour(loadsOf(i.id), i.w, +v);
  },
  rep: (v, n) => {
    const x = state.active.items[state.active.at].log[n];
    x.reps = Math.min(50, Math.max(0, x.reps + +v));
  },
  tick: (_, n) => {
    const i = state.active.items[state.active.at];
    i.log[n].done = !i.log[n].done;
    if (!i.log[n].done) return stopRest();
    // Start the next set's counter from what was just done.
    if (i.log[n + 1] && !i.log[n + 1].done) i.log[n + 1].reps = i.log[n].reps;
    startRest(EXERCISES[i.id].rest);
  },
  effort: (v) => { state.active.items[state.active.at].effort = v; },
  go: (v) => { state.active.at += +v; top(); setTimeout(() => $('#lift-title')?.focus({ preventScroll: true })); },
  finish: () => {
    const sets = state.active.items.flatMap((i) => i.log);
    const done = sets.filter((x) => x.done).length;
    if (!done) { message = 'Log at least one set before you finish.'; top(); return; }
    if (done < sets.length && !confirm(`You logged ${done} of ${sets.length} sets. Finish anyway?`)) return;
    finishWorkout();
    top();
  },
  quit: () => {
    const any = state.active.items.some((i) => i.log.some((x) => x.done));
    if (any && !confirm('Leave this workout? The sets you logged will be lost.')) return;
    state.active = null;
    stopRest();
    top();
  },
  'summary-done': () => { summary = null; view = 'today'; top(); },

  'rest-add': () => { restEnd += 30000; drawRest(); },
  'rest-stop': stopRest,
  export: exportData,
  reset: () => {
    if (!confirm('Erase your baseline, workouts and settings? This cannot be undone.')) return;
    state = fresh();
    chosenDay = null;
    view = 'today';
    top();
  },
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  actions[b.dataset.act](b.dataset.v, +b.dataset.n);
  save();
  render();
  keepAwake();
});

document.addEventListener('change', async (e) => {
  const el = e.target;
  const st = state.settings;
  if (el.dataset.plate || 'bar' in el.dataset) {
    const p = el.dataset.plate;
    if (p) st.plates[p] = Math.floor(num(el.value || 0, 0, 20, st.plates[p]));
    else st.barWeight = num(el.value || NaN, 0, 60, st.barWeight);
    // Update in place: a full redraw here would swallow the tap that ended the edit.
    el.value = p ? st.plates[p] : st.barWeight;
    $('#plate-total').innerHTML = plateTotal();
    save();
    return;
  }
  if ('import' in el.dataset && el.files[0]) {
    try {
      const next = clean(JSON.parse(await el.files[0].text()));
      if (state.history.length && !confirm('Replace everything on this device with the backup?')) { el.value = ''; return; }
      state = next;
      chosenDay = null;
      view = 'today';
      message = 'Backup restored.';
    } catch {
      message = 'That file is not a Smith Coach backup. Nothing was changed.';
    }
    top();
  } else return;
  save();
  render();
});

render();
keepAwake();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
