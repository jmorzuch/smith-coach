import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../js/program.js';
import { GUIDE, LIMBS, bend } from '../js/guide.js';

const settings = structuredClone(P.DEFAULT_SETTINGS);
const smith = P.loadsFor('smith', settings);
const maxes = { bench: 180, squat: 240, ohp: 110, curl: 80 };
const item = { id: 'bench', sets: 3, lo: 8, hi: 12 };
const log = (w, reps, effort = 'right') => ({ w, reps, effort });

test('default plates total 300 lb and reach 331 lb with the bar', () => {
  const sum = Object.entries(settings.plates).reduce((a, [k, n]) => a + k * n, 0);
  assert.equal(sum, 300);
  assert.equal(smith[0], 31);
  assert.equal(smith.at(-1), 331);
});

test('every load is buildable from plates owned', () => {
  for (const w of smith) {
    const side = P.platesFor(w, settings);
    assert.equal(settings.barWeight + 2 * side.reduce((a, b) => a + b, 0), w);
    for (const size of P.PLATE_SIZES) {
      assert.ok(side.filter((x) => x === size).length * 2 <= settings.plates[size]);
    }
  }
});

test('every equipment setup gives a valid plan with no repeated lift in a day', () => {
  for (const days of [3, 4]) for (const bench of ['adjustable', 'flat', 'none']) for (const cables of ['plates', 'stack', 'none']) for (const dumbbells of ['none', '552', '1090']) {
    const st = { settings: { ...settings, days, bench, cables, dumbbells }, maxes, lifts: {}, week: 1 };
    for (let d = 0; d < days; d++) {
      const { items } = P.prescribe(d, st);
      assert.equal(new Set(items.map((i) => i.id)).size, items.length);
      for (const i of items) {
        const ex = P.EXERCISES[i.id];
        assert.ok(P.loadsFor(ex.kind, st.settings, ex.both).includes(i.w), `${i.id} ${i.w}`);
        if (ex.kind === 'smith' && i.w > 31) assert.ok(i.w < maxes[ex.base]);
        if (cables === 'none') assert.notEqual(ex.kind, 'cable');
        if (dumbbells === 'none') assert.notEqual(ex.kind, 'dumbbell');
      }
    }
  }
});

test('guided baseline lands near a simulated true max and always ends', () => {
  for (const lift of P.TESTS) for (let real = 40; real <= (lift === 'curl' ? 180 : 400); real += 10) {
    const sets = [];
    let step = P.nextTest(lift, sets, smith);
    while (!step.done) {
      const can = Math.max(0, Math.floor(30 * (real / step.w - 1) + 1e-9));
      const reps = Math.min(5, can);
      const left = can - reps;
      sets.push({ w: step.w, reps, feel: reps < 5 ? 'fail' : left >= 5 ? 'easy' : left >= 2 ? 'good' : 'hard' });
      step = P.nextTest(lift, sets, smith);
      assert.ok(sets.length <= 10);
    }
    assert.ok(Math.abs(step.max - real) / real < 0.13, `${lift} true ${real} got ${step.max} in ${sets.length}`);
  }
});

test('a missed first set still gives a usable baseline', () => {
  assert.equal(P.nextTest('ohp', [{ w: 31, reps: 0, feel: 'fail' }], smith).max, 28);
});

test('weight goes up only when all sets reach the top of the range', () => {
  assert.equal(P.progress(item, log(101, [12, 12, 12]), 0, smith).w, 106);
  assert.equal(P.progress(item, log(101, [12, 12, 12], 'easy'), 0, smith).w, 111);
  assert.equal(P.progress(item, log(101, [12, 12, 11]), 0, smith).w, 101);
  assert.equal(P.progress(item, log(101, [12, 12]), 0, smith).w, 101);
});

test('weight holds on one miss, drops on two or on a big miss', () => {
  const once = P.progress(item, log(101, [9, 8, 7]), 0, smith);
  assert.deepEqual([once.w, once.miss], [101, 1]);
  assert.equal(P.progress(item, log(101, [9, 8, 7]), 1, smith).w, 86);
  assert.equal(P.progress(item, log(101, [5, 4, 4]), 0, smith).w, 86);
});

test('limits: heaviest load, empty bar, skipped lift', () => {
  assert.equal(P.progress(item, log(331, [12, 12, 12]), 0, smith).w, 331);
  assert.equal(P.progress(item, log(31, [2, 2, 1]), 1, smith).w, 31);
  assert.equal(P.progress(item, log(31, []), 0, smith), null);
});

test('week 6 is lighter with fewer sets', () => {
  const st = { settings, maxes, lifts: {}, week: 5 };
  const normal = P.prescribe(0, st).items[0];
  const light = P.prescribe(0, { ...st, week: 6 }).items[0];
  assert.ok(light.w < normal.w && light.sets < normal.sets);
});

test('two-trainer lifts only use weights with a matching pair of plates', () => {
  assert.deepEqual(P.loadsFor('cable', { ...settings, plates: { 10: 2, 5: 1 } }, true), [10]);
});

test('every exercise has a picture with possible poses and setup steps', () => {
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  assert.deepEqual(Object.keys(GUIDE).sort(), Object.keys(P.EXERCISES).sort());
  for (const [id, g] of Object.entries(GUIDE)) {
    assert.ok(g.frames.length === 2 && g.setup.length >= 3, id);
    // A Smith bar only moves straight up and down.
    if (g.frames[0].bar) assert.equal(g.frames[0].bar[0], g.frames[1].bar[0], id);
    for (const f of g.frames) {
      const arms = f.hands ? [[[83, 50], f.hands[0]], [[117, 50], f.hands[1]]] : [[f.shoulder, f.hand || f.bar]];
      for (const [a, b] of arms) assert.ok(dist(a, b) <= 58.5, `${id} arm ${dist(a, b)}`);
      if (f.hands) continue;
      const torso = dist(f.shoulder, f.hip);
      assert.ok(torso > 47 && torso < 55, `${id} torso ${torso}`);
      for (const foot of [f.ankle, f.back].filter(Boolean)) assert.ok(dist(f.hip, foot) <= 84.5, `${id} leg`);
      if (!f.knee) assert.ok(bend(f.hip, f.ankle, LIMBS.leg, -1)[1] < 188, id);
      if (g.stop && !g.labels.includes('Start')) assert.ok(Math.max(...g.frames.map((x) => x.bar[1])) < g.stop, `${id} stop`);
    }
  }
});

test('dumbbells join the plan, and strong lifters keep the Smith bench', () => {
  const st = { settings: { ...settings, dumbbells: '552' }, maxes, lifts: {}, week: 1 };
  const ids = (x) => [0, 1, 2, 3].flatMap((d) => P.prescribe(d, x).items.map((i) => i.id));
  for (const id of ['dbLateral', 'dbPress', 'hammerCurl', 'lateral', 'cableCurl', 'fly', 'facePull']) assert.ok(ids(st).includes(id), id);
  assert.equal(P.DUMBBELLS[552].length, 15);
  assert.equal(P.DUMBBELLS[1090].at(-1), 90);
  const strong = { ...st, maxes: { ...maxes, bench: 300 } };
  assert.ok(!ids(strong).includes('dbPress'));
  assert.ok(ids({ ...strong, settings: { ...settings, dumbbells: '1090' } }).includes('dbPress'));
});
