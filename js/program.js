// Training logic. No DOM access here, so it can be tested with `node --test`.

export const PLATE_SIZES = [45, 35, 25, 10, 5, 2.5];

export const DEFAULT_SETTINGS = {
  days: 4,
  barWeight: 31, // Major Fitness lists the B52 Smith bar at about 31.3 lb
  plates: { 45: 4, 35: 0, 25: 2, 10: 4, 5: 4, 2.5: 4 }, // 300 lb in total
  bench: 'adjustable', // adjustable | flat | none
  cables: 'plates', // plates | stack | none
  dumbbells: 'none', // none | 552 | 1090 (Bowflex SelectTech); off until chosen, because both were recalled in 2025
};

// Weight settings per dumbbell.
export const DUMBBELLS = {
  552: [5, 7.5, 10, 12.5, 15, 17.5, 20, 22.5, 25, 30, 35, 40, 45, 50, 52.5],
  1090: Array.from({ length: 17 }, (_, i) => 10 + i * 5),
};

// base: the baseline test a lift's first weight is worked out from; ratio: its share of that.
export const EXERCISES = {
  bench: { name: 'Smith bench press', muscle: 'Chest', kind: 'smith', base: 'bench', ratio: 1, inc: 5, rest: 150,
    cues: ['Bar path meets your lower chest.', 'Squeeze your shoulder blades together and keep your feet planted.'] },
  floorPress: { name: 'Smith floor press', muscle: 'Chest', kind: 'smith', base: 'bench', ratio: 1, inc: 5, rest: 150,
    cues: ['Lie on the floor with the bar over your lower chest.', 'Lower until your upper arms touch down, pause, then press.'] },
  incline: { name: 'Smith incline press', muscle: 'Upper chest', kind: 'smith', base: 'bench', ratio: 0.8, inc: 5, rest: 120,
    cues: ['Lower the bar to your upper chest.'] },
  closeGrip: { name: 'Smith close-grip bench', muscle: 'Chest and triceps', kind: 'smith', base: 'bench', ratio: 0.8, inc: 5, rest: 120,
    cues: ['Hands at shoulder width, no narrower.', 'Keep your elbows close to your ribs.'] },
  closeFloor: { name: 'Smith close-grip floor press', muscle: 'Chest and triceps', kind: 'smith', base: 'bench', ratio: 0.8, inc: 5, rest: 120,
    cues: ['Hands at shoulder width.', 'Pause when your upper arms touch the floor.'] },
  ohp: { name: 'Smith seated shoulder press', muscle: 'Shoulders', kind: 'smith', base: 'ohp', ratio: 1, inc: 5, rest: 150,
    cues: ['Keep your back against the pad.', 'Lower the bar to chin height just in front of your face.'] },
  kneelPress: { name: 'Smith kneeling shoulder press', muscle: 'Shoulders', kind: 'smith', base: 'ohp', ratio: 1, inc: 5, rest: 150,
    cues: ['Kneel tall and squeeze your glutes so your back stays flat.', 'Lower the bar to chin height just in front of your face.'] },
  squat: { name: 'Smith squat', muscle: 'Quads', kind: 'smith', base: 'squat', ratio: 1, inc: 10, rest: 180,
    cues: ['Feet a few inches in front of the bar.', 'Sit down between your hips and let your knees travel forward.'] },
  frontSquat: { name: 'Smith front squat', muscle: 'Quads', kind: 'smith', base: 'squat', ratio: 0.65, inc: 5, rest: 150,
    cues: ['Rest the bar on the front of your shoulders with arms crossed.', 'Keep your elbows high and chest tall.'] },
  heelSquat: { name: 'Smith heels-up squat', muscle: 'Quads', kind: 'smith', base: 'squat', ratio: 0.6, inc: 5, rest: 120,
    cues: ['Heels on a pair of small plates or a wedge, feet close together.', 'Stay upright and go as deep as you can control.'] },
  splitSquat: { name: 'Smith split squat', muscle: 'Quads', kind: 'smith', base: 'squat', ratio: 0.35, inc: 5, rest: 90, each: 'each leg',
    cues: ['Step one foot forward and one back, then drop straight down.', 'Keep most of your weight on the front foot.', 'Do all reps on one leg, then switch. That is one set.'] },
  rdl: { name: 'Smith Romanian deadlift', muscle: 'Hamstrings', kind: 'smith', base: 'squat', ratio: 0.65, inc: 10, rest: 120,
    cues: ['Push your hips back with knees slightly bent.', 'Stop when your hamstrings are tight, usually just below the knee.', 'Keep your back flat the whole way.'] },
  row: { name: 'Smith bent-over row', muscle: 'Back', kind: 'smith', base: 'bench', ratio: 0.7, inc: 5, rest: 120,
    cues: ['Hinge until your chest faces the floor.', 'Pull the bar to your belly button.', 'Lower it slowly; no jerking.'] },
  dragCurl: { name: 'Smith drag curl', muscle: 'Biceps', kind: 'smith', base: 'curl', ratio: 1, inc: 5, rest: 90,
    cues: ['Palms up. Keep the bar brushing your body as it rises.', 'Your elbows travel back, not forward.', 'Lower for a slow count of three.'] },
  uprightRow: { name: 'Smith wide upright row', muscle: 'Side delts', kind: 'smith', base: 'ohp', ratio: 0.5, inc: 5, rest: 90,
    cues: ['Hands wider than your shoulders.', 'Lift only until your elbows reach shoulder height.', 'Skip this one if it pinches your shoulders.'] },
  highRow: { name: 'Smith high row', muscle: 'Rear delts', kind: 'smith', base: 'bench', ratio: 0.45, inc: 5, rest: 90,
    cues: ['Hinge forward and take a wide grip.', 'Pull to your upper chest with elbows flared.', 'Pause for a second at the top.'] },
  lateral: { name: 'Cable lateral raise', muscle: 'Side delts', kind: 'cable', base: 'ohp', ratio: 0.1, inc: 5, rest: 60, each: 'each arm',
    cues: ['Start with your hand in front of your thigh.', 'Lead with your elbow and stop at shoulder height.', 'Do both arms. That is one set.'] },
  facePull: { name: 'Cable face pull', muscle: 'Rear delts', kind: 'cable', base: 'ohp', ratio: 0.25, inc: 5, rest: 60,
    cues: ['Pull toward your forehead with elbows high.', 'Finish with your knuckles pointing behind you.'] },
  fly: { name: 'Cable chest fly', muscle: 'Chest', kind: 'cable', base: 'bench', ratio: 0.1, inc: 5, rest: 75, both: true,
    cues: ['Keep a soft bend in your elbows.', 'Squeeze your hands together in front of your chest.'] },
  cableCurl: { name: 'Cable curl', muscle: 'Biceps', kind: 'cable', base: 'curl', ratio: 0.25, inc: 5, rest: 60, both: true,
    cues: ['Curl both arms together, starting with your hands slightly behind you.', 'Keep your elbows still.', 'Lower for a slow count of three.'] },
  dbPress: { name: 'Dumbbell bench press', muscle: 'Chest', kind: 'dumbbell', base: 'bench', ratio: 0.35, inc: 5, rest: 120,
    cues: ['Lower the dumbbells beside your chest, elbows at about 45 degrees.', 'Press up until they nearly touch.', 'Put them down gently after the set. Never drop them.'] },
  dbFloorPress: { name: 'Dumbbell floor press', muscle: 'Chest', kind: 'dumbbell', base: 'bench', ratio: 0.35, inc: 5, rest: 120,
    cues: ['Lower until your upper arms touch the floor, then pause.', 'Press up until the dumbbells nearly touch.', 'Put them down gently after the set. Never drop them.'] },
  dbLateral: { name: 'Dumbbell lateral raise', muscle: 'Side delts', kind: 'dumbbell', base: 'ohp', ratio: 0.13, inc: 2.5, rest: 60,
    cues: ['Lead with your elbows and stop at shoulder height.', 'Keep a soft bend in your elbows.', 'Lower slowly; no swinging.'] },
  hammerCurl: { name: 'Dumbbell hammer curl', muscle: 'Biceps and forearms', kind: 'dumbbell', base: 'curl', ratio: 0.38, inc: 2.5, rest: 75,
    cues: ['Palms face each other the whole way.', 'Keep your elbows at your sides.', 'Lower for a slow count of three.'] },
};

// db: the dumbbell lift that takes this slot when the user has dumbbells.
const s = (id, sets, lo, hi, db) => ({ id, sets, lo, hi, db });

const PROGRAMS = {
  4: [
    { name: 'Chest and biceps', slots: [s('bench', 4, 5, 8), s('incline', 3, 8, 12), s('row', 3, 8, 12), s('dragCurl', 3, 8, 12), s('fly', 2, 12, 15)] },
    { name: 'Quads', slots: [s('squat', 4, 5, 8), s('splitSquat', 3, 8, 12), s('heelSquat', 3, 10, 15), s('rdl', 3, 8, 12)] },
    { name: 'Shoulders and biceps', slots: [s('ohp', 4, 5, 8), s('closeGrip', 3, 8, 12), s('lateral', 3, 12, 15, 'dbLateral'), s('facePull', 3, 12, 15), s('cableCurl', 3, 10, 15)] },
    { name: 'Quads and upper body', slots: [s('frontSquat', 4, 8, 12), s('bench', 3, 8, 12, 'dbPress'), s('row', 3, 8, 12), s('dragCurl', 3, 8, 12, 'hammerCurl'), s('lateral', 3, 12, 15)] },
  ],
  3: [
    { name: 'Chest and biceps', slots: [s('bench', 4, 5, 8), s('incline', 3, 8, 12), s('row', 3, 8, 12), s('dragCurl', 3, 8, 12), s('fly', 2, 12, 15)] },
    { name: 'Quads and shoulders', slots: [s('squat', 4, 5, 8), s('ohp', 4, 5, 8), s('splitSquat', 3, 8, 12), s('rdl', 2, 8, 12), s('lateral', 3, 12, 15, 'dbLateral')] },
    { name: 'Full upper body and quads', slots: [s('frontSquat', 4, 8, 12), s('bench', 3, 8, 12, 'dbPress'), s('facePull', 3, 12, 15), s('lateral', 2, 12, 15), s('cableCurl', 3, 10, 15, 'hammerCurl')] },
  ],
};

export const TESTS = ['bench', 'squat', 'ohp', 'curl'];
export const TEST_LABEL = { bench: 'Chest', squat: 'Quads', ohp: 'Shoulders', curl: 'Biceps' };
export const DELOAD_EVERY = 6;

// Swap lifts that need equipment the user does not have.
export function resolve(id, settings) {
  if (settings.bench === 'none') {
    const swap = { bench: 'floorPress', incline: 'closeFloor', closeGrip: 'closeFloor', ohp: 'kneelPress', dbPress: 'dbFloorPress' }[id];
    if (swap) return swap;
  }
  if (settings.bench === 'flat') {
    // A flat bench has no back support, so shoulders are pressed kneeling.
    const swap = { incline: 'closeGrip', ohp: 'kneelPress' }[id];
    if (swap) return swap;
  }
  if (settings.cables === 'none') {
    const free = settings.dumbbells !== 'none' && { lateral: 'dbLateral', cableCurl: 'hammerCurl' }[id];
    if (free) return free;
    const swap = { lateral: 'uprightRow', facePull: 'highRow', cableCurl: 'dragCurl' }[id];
    if (swap) return swap;
    if (id === 'fly') return null;
  }
  return id;
}

export const testExercise = (test, settings) => resolve(test === 'curl' ? 'dragCurl' : test, settings);

// Uses the dumbbell lift unless the dumbbells are too light to challenge this lifter.
function pickLift({ id, lo, hi, db }, settings, maxes) {
  const loads = db && DUMBBELLS[settings.dumbbells];
  if (!loads) return id;
  const ex = EXERCISES[db];
  return targetWeight({ id: db, lo, hi }, maxes) > loads[loads.length - 1] + ex.inc ? id : db;
}

export function getDays(settings, maxes = {}) {
  return PROGRAMS[settings.days].map((day) => {
    const slots = [];
    for (const slot of day.slots) {
      const id = resolve(pickLift(slot, settings, maxes), settings);
      if (!id) continue;
      const twin = slots.find((x) => x.id === id);
      if (twin) twin.sets += 1;
      else slots.push({ id, sets: slot.sets, lo: slot.lo, hi: slot.hi });
    }
    return { name: day.name, slots };
  });
}

// Every weight that can go on one side of the bar, mapped to the fewest plates that make it.
export function sideOptions(plates) {
  let options = new Map([[0, []]]);
  for (const size of PLATE_SIZES) {
    const pairs = Math.floor((plates[size] || 0) / 2);
    const next = new Map(options);
    for (const [sum, combo] of options) {
      for (let n = 1; n <= pairs; n++) {
        const total = sum + size * n;
        const candidate = combo.concat(Array(n).fill(size));
        if (!next.has(total) || next.get(total).length > candidate.length) next.set(total, candidate);
      }
    }
    options = next;
  }
  return options;
}

export function platesFor(total, settings) {
  return sideOptions(settings.plates).get((total - settings.barWeight) / 2) || [];
}

// both: the lift uses the two cable trainers at once, so every plate is needed twice.
export function loadsFor(kind, settings, both = false) {
  if (kind === 'dumbbell') return DUMBBELLS[settings.dumbbells] || DUMBBELLS[552];
  if (kind === 'cable') {
    if (settings.cables === 'stack') return Array.from({ length: 17 }, (_, i) => (i + 1) * 10);
    if (both) {
      const pairs = [...sideOptions(settings.plates).keys()].filter((x) => x >= 5 && x <= 100).sort((a, b) => a - b);
      if (pairs.length) return pairs;
    }
    return Array.from({ length: 20 }, (_, i) => (i + 1) * 5);
  }
  return [...sideOptions(settings.plates).keys()].map((x) => settings.barWeight + 2 * x).sort((a, b) => a - b);
}

// Rounds down, so a prescribed weight is never heavier than intended (unless the empty bar is).
export const snap = (loads, w) => loads.filter((l) => l <= w + 0.5).pop() ?? loads[0];
export const stepUp = (loads, w, inc) => loads.find((l) => l >= w + inc - 0.01) ?? loads[loads.length - 1];
export const stepDown = (loads, w) => loads.filter((l) => l < w && l <= w * 0.9 + 0.01).pop() ?? loads[0];
export const neighbour = (loads, w, dir) =>
  (dir > 0 ? loads.find((l) => l > w) : loads.filter((l) => l < w).pop()) ?? w;

// Epley estimate, counting the reps left in the tank.
export const estimateMax = (w, reps, left = 0) => w * (1 + Math.min(reps + left, 15) / 30);

const REPS_LEFT = { easy: 5, good: 3, hard: 1, fail: 0 };

// Walks a baseline test forward. sets: [{ w, reps, feel }]
export function nextTest(test, sets, loads) {
  if (!sets.length) return { done: false, w: loads[0] };
  const last = sets[sets.length - 1];
  const atTop = last.w >= loads[loads.length - 1];
  const missed = sets.filter((x) => x.reps === 0);
  if (missed.length === 1 && last.reps === 0 && sets.length > 1) {
    // Jumped too far: take one more set halfway back to the last good weight.
    const prev = sets[sets.length - 2].w;
    const w = snap(loads, (prev + last.w) / 2);
    if (w > prev && w < last.w) return { done: false, w };
  }
  if (missed.length || last.reps < 5 || last.feel === 'hard' || last.feel === 'fail' || atTop || sets.length >= 10) {
    return { done: true, max: Math.round(testMax(sets)) };
  }
  const big = test === 'squat';
  const small = test === 'curl';
  const jump = last.feel === 'easy'
    ? Math.max(big ? 30 : small ? 10 : 20, last.w * (small ? 0.2 : 0.25))
    : Math.max(big ? 10 : 5, last.w * 0.1);
  const target = last.w + jump;
  const w = snap(loads, target);
  return { done: false, w: w > last.w ? w : neighbour(loads, last.w, 1) };
}

function testMax(sets) {
  const last = sets[sets.length - 1];
  const value = (x) => estimateMax(x.w, x.reps, REPS_LEFT[x.feel]);
  if (last.reps > 0) return value(last);
  const before = sets.filter((x) => x.reps > 0).pop();
  if (!before) return last.w * 0.9;
  // The true max sits between the last good set and the weight that would not move.
  return value(before) < last.w ? (value(before) + last.w) / 2 : last.w;
}

export const slotKey = (slot) => `${slot.id}:${slot.lo}-${slot.hi}`;

// First weight for a lift: mid-range reps with two left in the tank.
function targetWeight(slot, maxes) {
  const ex = EXERCISES[slot.id];
  const reps = (slot.lo + slot.hi) / 2 + 2;
  return ((maxes[ex.base] || 0) * ex.ratio) / (1 + reps / 30);
}
export const startWeight = (slot, maxes, loads) => snap(loads, targetWeight(slot, maxes));

export const isDeload = (week) => week % DELOAD_EVERY === 0;

export function prescribe(dayIndex, state) {
  const { settings, maxes, lifts, week } = state;
  const deload = isDeload(week);
  const day = getDays(settings, maxes)[dayIndex];
  return {
    name: day.name,
    deload,
    items: day.slots.map((slot) => {
      const loads = loadsFor(EXERCISES[slot.id].kind, settings, EXERCISES[slot.id].both);
      const saved = lifts[slotKey(slot)];
      const full = saved ? snap(loads, saved.w) : startWeight(slot, maxes, loads);
      return {
        ...slot,
        key: slotKey(slot),
        sets: deload ? Math.max(2, slot.sets - 1) : slot.sets,
        w: deload ? snap(loads, full * 0.85) : full,
        isNew: !saved,
      };
    }),
  };
}

// Decides the next weight from what was lifted. effort: easy | right | hard
export function progress(item, log, miss, loads) {
  const ex = EXERCISES[item.id];
  const { w, reps, effort } = log;
  if (!reps.length) return null;
  const low = Math.min(...reps);
  const avg = reps.reduce((a, b) => a + b, 0) / reps.length;

  if (reps.length >= item.sets && low >= item.hi) {
    const inc = effort === 'easy' || low >= item.hi + 3 ? ex.inc * 2 : ex.inc;
    const next = stepUp(loads, w, inc);
    if (next > w) return { w: next, miss: 0, verdict: 'up', text: `Every set hit ${item.hi}. Go up to ${next} lb.` };
    return { w, miss: 0, verdict: 'hold', text: 'You are at your heaviest load. Add reps or slow each rep down.' };
  }
  const wayOff = avg < item.lo - 2;
  if (wayOff || low < item.lo) {
    const misses = miss + 1;
    const next = stepDown(loads, w);
    if ((wayOff || misses >= 2) && next < w) {
      return { w: next, miss: 0, verdict: 'down', text: `Reps fell short. Drop to ${next} lb and build back up.` };
    }
    return { w, miss: misses, verdict: 'hold', text: `Stay at ${w} lb and get every set to ${item.lo} or more.` };
  }
  return { w, miss: 0, verdict: 'hold', text: `Stay at ${w} lb. Go up once every set reaches ${item.hi}.` };
}

export function warmups(w, loads) {
  const out = [];
  for (const [share, reps] of [[0, 10], [0.55, 5], [0.75, 3]]) {
    const load = snap(loads, w * share);
    if (load < w * 0.9 && !out.some((x) => x.w === load)) out.push({ w: load, reps });
  }
  return out;
}
