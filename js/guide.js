// Exercise pictures and machine setup. Each picture is drawn from joint positions,
// two frames per lift, in a 200 x 200 box with the floor at y = 188.

export const LIMBS = { arm: [30, 28], leg: [42, 42] };
const FLOOR = 188;

// Finds the elbow or knee between two joints. side picks which way it bends.
export function bend([ax, ay], [bx, by], [l1, l2], side) {
  const d = Math.max(1, Math.hypot(bx - ax, by - ay));
  const ux = (bx - ax) / d;
  const uy = (by - ay) / d;
  const along = d >= l1 + l2 ? (d * l1) / (l1 + l2) : (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * side;
  return [ax + ux * along - uy * out, ay + uy * along + ux * out];
}

const lying = { shoulder: [62, 134], hip: [112, 134], head: [42, 132], ankle: [148, 182] };
const onFloor = { shoulder: [62, 178], hip: [112, 178], head: [42, 176], ankle: [146, 182] };
const reclined = { shoulder: [57, 116], hip: [100, 146], head: [41, 103], ankle: [140, 182] };
const seated = { shoulder: [80, 94], hip: [84, 146], head: [81, 71], ankle: [124, 182] };
const kneeling = { shoulder: [82, 86], hip: [84, 138], head: [83, 63], knee: [88, 180], ankle: [50, 183] };
const hinged = { hip: [58, 110], shoulder: [104, 86], head: [123, 77], ankle: [82, 182] };
const front = { view: 'front' };

// bar: the Smith bar, seen end-on from the side. hand: used for cables. stop: height of the safety stops.
export const GUIDE = {
  bench: { bench: 'flat', stop: 130, labels: ['Top', 'Bottom'],
    frames: [{ ...lying, bar: [72, 78] }, { ...lying, bar: [72, 121] }],
    setup: [['Bench', 'Flat, centered under the bar'], ['Bar', 'Over your lower chest, low enough to unhook with bent arms'], ['Stops', 'Just below chest height']] },
  floorPress: { stop: 168, labels: ['Top', 'Bottom'],
    frames: [{ ...onFloor, bar: [74, 122] }, { ...onFloor, bar: [74, 159] }],
    setup: [['Floor', 'Lie on a mat under the bar, knees bent'], ['Bar', 'Low hooks, over your lower chest'], ['Stops', 'High enough that the bar cannot reach your chest']] },
  incline: { bench: 'incline', stop: 111, labels: ['Top', 'Bottom'],
    frames: [{ ...reclined, bar: [66, 60] }, { ...reclined, bar: [66, 102] }],
    setup: [['Bench', 'Back at about 30 degrees'], ['Bar', 'Comes down to your upper chest'], ['Stops', 'Just below chest height']] },
  closeGrip: { bench: 'flat', stop: 130, labels: ['Top', 'Bottom'],
    frames: [{ ...lying, bar: [74, 78] }, { ...lying, bar: [74, 121] }],
    setup: [['Bench', 'Flat, centered under the bar'], ['Grip', 'Hands at shoulder width'], ['Stops', 'Just below chest height']] },
  closeFloor: { stop: 168, labels: ['Top', 'Bottom'],
    frames: [{ ...onFloor, bar: [74, 122] }, { ...onFloor, bar: [74, 159] }],
    setup: [['Floor', 'Lie on a mat under the bar, knees bent'], ['Grip', 'Hands at shoulder width'], ['Stops', 'High enough that the bar cannot reach your chest']] },
  ohp: { bench: 'upright', stop: 90, labels: ['Bottom', 'Top'],
    frames: [{ ...seated, bar: [96, 81] }, { ...seated, bar: [96, 40] }],
    setup: [['Bench', 'Back nearly upright'], ['Bar', 'Just in front of your face, starting at chin height'], ['Stops', 'Just below chin height']] },
  kneelPress: { stop: 82, labels: ['Bottom', 'Top'],
    frames: [{ ...kneeling, bar: [98, 73] }, { ...kneeling, bar: [98, 32] }],
    setup: [['Floor', 'Kneel on a mat just behind the bar'], ['Bar', 'Just in front of your face, starting at chin height'], ['Stops', 'Just below chin height']] },
  squat: { stop: 112, labels: ['Top', 'Bottom'],
    frames: [{ shoulder: [84, 48], hip: [89, 99], ankle: [96, 182], bar: [78, 46], elbowSide: -1 },
      { shoulder: [84, 107], hip: [66, 154], ankle: [96, 182], bar: [78, 103], elbowSide: -1 }],
    setup: [['Bar', 'Hook it at mid-chest height, then step under'], ['Feet', 'A few inches in front of the bar'], ['Stops', 'Just below your lowest position']] },
  frontSquat: { stop: 115, labels: ['Top', 'Bottom'],
    frames: [{ shoulder: [82, 48], hip: [82, 99], ankle: [90, 182], bar: [94, 50], elbow: [112, 57], hand: [92, 47] },
      { shoulder: [82, 106], hip: [66, 155], ankle: [90, 182], bar: [94, 106], elbow: [112, 113], hand: [92, 103] }],
    setup: [['Bar', 'Hook it at mid-chest height, resting on the front of your shoulders'], ['Feet', 'Under the bar or slightly in front'], ['Stops', 'Just below your lowest position']] },
  heelSquat: { wedge: true, stop: 105, labels: ['Top', 'Bottom'],
    frames: [{ shoulder: [86, 41], hip: [89, 91], ankle: [94, 174], bar: [80, 40], elbowSide: -1 },
      { shoulder: [86, 100], hip: [70, 150], ankle: [94, 174], bar: [80, 96], elbowSide: -1 }],
    setup: [['Heels', 'On a wedge or two small plates'], ['Bar', 'Hook it at mid-chest height, then step under'], ['Stops', 'Just below your lowest position']] },
  splitSquat: { stop: 95, labels: ['Top', 'Bottom'],
    frames: [{ shoulder: [86, 56], hip: [86, 108], ankle: [122, 182], back: [52, 180], bar: [80, 52], elbowSide: -1 },
      { shoulder: [86, 90], hip: [86, 142], ankle: [122, 182], back: [52, 180], bar: [80, 86], elbowSide: -1 }],
    setup: [['Bar', 'Hook it at mid-chest height, on your upper back'], ['Feet', 'One long step apart, hips under the bar'], ['Stops', 'Just below your lowest position']] },
  rdl: { stop: 160, labels: ['Start', 'Finish'],
    frames: [{ shoulder: [84, 47], hip: [80, 99], ankle: [84, 182], bar: [96, 103] },
      { hip: [56, 110], shoulder: [102, 86], head: [121, 77], ankle: [84, 182], bar: [96, 141] }],
    setup: [['Bar', 'Hook it at mid-thigh height'], ['Feet', 'Hip width, bar close to your legs'], ['Stops', 'Below knee height']] },
  row: { stop: 160, labels: ['Start', 'Finish'],
    frames: [{ ...hinged, bar: [90, 141] }, { ...hinged, bar: [90, 107] }],
    setup: [['Bar', 'Hook it just above knee height'], ['Body', 'Hinge forward over the bar, back flat'], ['Stops', 'Below knee height']] },
  dragCurl: { labels: ['Start', 'Finish'],
    frames: [{ shoulder: [82, 47], hip: [80, 99], ankle: [82, 182], bar: [96, 103] },
      { shoulder: [82, 47], hip: [80, 99], ankle: [82, 182], bar: [96, 64] }],
    setup: [['Bar', 'Hook it at mid-thigh height'], ['Grip', 'Palms up, shoulder width'], ['Stops', 'Below your start position']] },
  highRow: { stop: 160, labels: ['Start', 'Finish'],
    frames: [{ ...hinged, bar: [100, 142] }, { ...hinged, bar: [100, 103] }],
    setup: [['Bar', 'Hook it just above knee height'], ['Grip', 'Wide, palms facing you'], ['Stops', 'Below knee height']] },
  uprightRow: { labels: ['Start', 'Finish'],
    frames: [{ ...front, hands: [[60, 102], [140, 102]], barY: 102 }, { ...front, hands: [[60, 80], [140, 80]], barY: 80 }],
    setup: [['Bar', 'Hook it at mid-thigh height'], ['Grip', 'Wider than your shoulders, palms facing you'], ['Stops', 'Below your start position']] },
  lateral: { labels: ['Start', 'Finish'],
    frames: [{ ...front, hands: [[84, 99], [108, 106]], columns: ['left'], pulley: 176, pull: [1] },
      { ...front, hands: [[84, 99], [173, 56]], columns: ['left'], pulley: 176, pull: [1] }],
    setup: [['Trainer', 'One side. Stand sideways to it'], ['Pulley', 'Lowest position'], ['Handle', 'Single handle in the hand farther from the trainer']] },
  facePull: { labels: ['Start', 'Finish'],
    frames: [{ shoulder: [70, 47], hip: [68, 99], ankle: [70, 182], hand: [126, 42], column: 180, pulley: 36 },
      { shoulder: [70, 47], hip: [68, 99], ankle: [70, 182], hand: [76, 33], elbow: [46, 43], column: 180, pulley: 36 }],
    setup: [['Trainer', 'One side. Stand facing it, one step back'], ['Pulley', 'Face height'], ['Handle', 'Rope, or two single handles on one clip']] },
  fly: { labels: ['Start', 'Finish'],
    frames: [{ ...front, hands: [[30, 66], [170, 66]], columns: ['left', 'right'], pulley: 64, pull: [0, 1] },
      { ...front, hands: [[95, 74], [105, 74]], columns: ['left', 'right'], pulley: 64, pull: [0, 1] }],
    setup: [['Trainers', 'Both sides. Stand in the middle, facing away, one step forward'], ['Pulleys', 'Both at chest height'], ['Handles', 'One single handle on each side']] },
  cableCurl: { labels: ['Start', 'Finish'],
    frames: [{ shoulder: [104, 48], hip: [102, 99], ankle: [104, 182], elbow: [93, 76], hand: [84, 102], column: 20, pulley: 176 },
      { shoulder: [104, 48], hip: [102, 99], ankle: [104, 182], elbow: [93, 76], hand: [113, 57], column: 20, pulley: 176 }],
    setup: [['Trainers', 'Both sides. Stand in the middle, facing away, one step forward'], ['Pulleys', 'Both at the lowest position'], ['Handles', 'One single handle on each side']] },
  dbPress: { bench: 'flat', labels: ['Top', 'Bottom'],
    frames: [{ ...lying, hand: [66, 78], dumbbell: 'end' }, { ...lying, hand: [76, 122], dumbbell: 'end' }],
    setup: [['Bench', 'Flat, clear of the Smith bar'], ['Dumbbells', 'Set both to the weight shown, then check that every plate is locked'], ['Start', 'Sit with them on your thighs, then lie back']] },
  dbFloorPress: { labels: ['Top', 'Bottom'],
    frames: [{ ...onFloor, hand: [66, 122], dumbbell: 'end' }, { ...onFloor, hand: [78, 160], dumbbell: 'end' }],
    setup: [['Floor', 'Lie on a mat, knees bent'], ['Dumbbells', 'Set both to the weight shown, then check that every plate is locked'], ['Start', 'Roll back with them held close to your chest']] },
  dbLateral: { labels: ['Start', 'Finish'],
    frames: [{ ...front, hands: [[70, 105], [130, 105]], dumbbell: 'end' }, { ...front, hands: [[27, 56], [173, 56]], dumbbell: 'end' }],
    setup: [['Feet', 'Hip width, clear of the machine'], ['Dumbbells', 'Set both to the weight shown, then check that every plate is locked'], ['Grip', 'Palms facing your sides']] },
  hammerCurl: { labels: ['Start', 'Finish'],
    frames: [{ shoulder: [82, 47], hip: [80, 99], ankle: [82, 182], elbow: [80, 77], hand: [88, 104], dumbbell: 'side' },
      { shoulder: [82, 47], hip: [80, 99], ankle: [82, 182], elbow: [80, 77], hand: [99, 57], dumbbell: 'side' }],
    setup: [['Feet', 'Hip width, clear of the machine'], ['Dumbbells', 'Set both to the weight shown, then check that every plate is locked'], ['Grip', 'Palms facing each other']] },
};

const pts = (list) => list.map((p) => p.map((n) => Math.round(n * 10) / 10).join(',')).join(' ');
const limb = (cls, ...joints) => `<polyline class="${cls}" points="${pts(joints)}"/>`;
// kind: 'end' looks along the handle; 'side' shows it lying across the palm.
function dumbbell(kind, [x, y], elbow) {
  if (kind === 'end') return `<circle class="disc" cx="${x}" cy="${y}" r="12"/>`;
  const turn = Math.round((Math.atan2(y - elbow[1], x - elbow[0]) * 180) / Math.PI - 90);
  return `<g transform="translate(${x} ${y}) rotate(${turn})"><path class="bar-line" d="M-12 0H12"/><rect class="disc" x="-20" y="-10" width="10" height="20" rx="2"/><rect class="disc" x="10" y="-10" width="10" height="20" rx="2"/></g>`;
}
const foot = ([x, y]) => limb('leg', [x, y], [x + 13, y + 1]);

function column(x, pulley) {
  return `<rect class="post" x="${x - 5}" y="8" width="10" height="${FLOOR - 8}"/><rect class="pulley" x="${x - 9}" y="${pulley - 9}" width="18" height="18" rx="4"/>`;
}

function benchShape(kind) {
  if (kind === 'flat') return `<path class="pad" d="M30 147H128"/><path class="post-line" d="M46 151V${FLOOR}M112 151V${FLOOR}"/>`;
  const back = kind === 'incline' ? 'M92 156L38 118' : 'M71 154L66 78';
  return `<path class="pad" d="${back}M${kind === 'incline' ? 90 : 72} 159H116"/><path class="post-line" d="M92 162V${FLOOR}M66 ${FLOOR}H116"/>`;
}

function sideFrame(f, g) {
  const hand = f.hand || f.bar;
  const elbow = f.elbow || bend(f.shoulder, hand, LIMBS.arm, f.elbowSide || 1);
  const knee = f.knee || bend(f.hip, f.ankle, LIMBS.leg, -1);
  const head = f.head || [f.shoulder[0] + 2, f.shoulder[1] - 23];
  let out = '';
  if (f.bar) out += `<path class="rail" d="M${f.bar[0]} 4V${FLOOR}"/>`;
  if (f.column) out += column(f.column, f.pulley);
  if (g.bench) out += benchShape(g.bench);
  if (g.wedge) out += `<path class="wedge" d="M82 ${FLOOR}V180L112 ${FLOOR}Z"/>`;
  if (f.back) out += limb('leg far', f.hip, bend(f.hip, f.back, LIMBS.leg, -1), f.back);
  out += limb('leg', f.hip, knee, f.ankle) + (f.knee ? '' : foot(f.ankle));
  out += limb('torso', f.shoulder, f.hip) + `<circle class="head" cx="${head[0]}" cy="${head[1]}" r="11"/>`;
  if (f.column) out += `<path class="cable" d="M${f.column} ${f.pulley}L${hand[0]} ${hand[1]}"/>`;
  if (f.dumbbell) out += dumbbell(f.dumbbell, hand, elbow);
  if (f.bar) out += `<circle class="disc" cx="${f.bar[0]}" cy="${f.bar[1]}" r="19"/>`;
  out += limb('arm', f.shoulder, elbow, hand);
  if (f.bar) out += `<circle class="grip" cx="${f.bar[0]}" cy="${f.bar[1]}" r="5"/>`;
  else out += `<circle class="grip" cx="${hand[0]}" cy="${hand[1]}" r="5"/>`;
  if (g.stop) out += `<path class="stop" d="M${f.bar[0] - 12} ${g.stop}H${f.bar[0] + 12}"/>`;
  return out;
}

function frontFrame(f) {
  const shoulders = [[83, 50], [117, 50]];
  let out = '';
  const at = { left: 12, right: 188 };
  for (const c of f.columns || []) out += column(at[c], f.pulley);
  if (f.barY) out += `<path class="rail" d="M24 4V${FLOOR}M176 4V${FLOOR}"/>`;
  out += limb('leg', [92, 104], [89, 144], [86, 184]) + limb('leg', [108, 104], [111, 144], [114, 184]);
  out += `<path class="torso-front" d="M83 50H117L109 104H91Z"/><circle class="head" cx="100" cy="27" r="11"/>`;
  if (f.barY) {
    out += `<path class="bar-line" d="M8 ${f.barY}H192"/><rect class="disc" x="8" y="${f.barY - 19}" width="9" height="38" rx="2"/><rect class="disc" x="183" y="${f.barY - 19}" width="9" height="38" rx="2"/>`;
  }
  if (f.dumbbell) f.hands.forEach((h) => { out += dumbbell(f.dumbbell, h); });
  f.hands.forEach((h, i) => {
    const raised = f.barY ? -1 : 1;
    out += limb('arm', shoulders[i], bend(shoulders[i], h, LIMBS.arm, i ? raised * (h[0] > 117 ? 1 : -1) : -raised * (h[0] < 83 ? 1 : -1)), h);
  });
  (f.pull || []).forEach((i) => {
    const from = f.columns.length === 1 ? at[f.columns[0]] : at[i ? 'right' : 'left'];
    out += `<path class="cable" d="M${from} ${f.pulley}L${f.hands[i][0]} ${f.hands[i][1]}"/>`;
  });
  f.hands.forEach((h) => { out += `<circle class="grip" cx="${h[0]}" cy="${h[1]}" r="5"/>`; });
  return out;
}

export function picture(id, name) {
  const g = GUIDE[id];
  const frames = g.frames.map((f, i) => `<g transform="translate(${i * 214} 0)">
    <path class="floor" d="M0 ${FLOOR}H200"/>${f.view === 'front' ? frontFrame(f) : sideFrame(f, g)}
    <text x="100" y="208">${i + 1}. ${g.labels[i]}</text></g>`).join('');
  return `<svg class="figure" viewBox="0 0 414 214" role="img" aria-label="${name}: ${g.labels[0].toLowerCase()} and ${g.labels[1].toLowerCase()} positions">${frames}</svg>`;
}

export function guide(id, name) {
  const g = GUIDE[id];
  return `<div class="guide">${picture(id, name)}
    ${g.stop ? '<p class="soft small key"><i></i>Safety stop</p>' : ''}
    <dl>${g.setup.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`;
}
