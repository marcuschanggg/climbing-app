// A short, easy routine for every day, plus one technique drill for climbing days.
// Sensible defaults, not proven to prevent injury or raise grades. Kept light so real training comes first.
import c from './config.js';

export const WORK = 40, SIDE = 30, SWITCH = 10;

// sides: do each side. hands: puts weight or force through the hands or fingers.
export const MOVES = {
  pulse: [
    { id: 'march', name: 'March on the spot', how: 'High knees, swing your arms, breathe easily.' },
    { id: 'steps', name: 'Side steps with arm swings', how: 'Stay light on your feet and build up slowly.' },
    { id: 'squats', name: 'Easy squats', how: 'Slow and smooth, only as deep as feels good.' },
  ],
  fingers: [
    { id: 'glides', name: 'Finger glides', how: 'Straight hand, hook, then a soft fist. No squeezing.' },
    { id: 'spread', name: 'Finger spreads', how: 'Open your hand wide, hold for 2 seconds, relax.' },
    { id: 'wrists', name: 'Wrist circles', how: 'Slow, full circles. Change direction halfway.' },
  ],
  shoulders: [
    { id: 'wallslide', name: 'Wall slides', how: 'Back to a wall. Slide your arms up and down, ribs down.' },
    { id: 'ytw', name: 'Y, T, W raises', how: 'Lean forward. Raise your arms into each letter, thumbs up.' },
    { id: 'circles', name: 'Big shoulder circles', how: 'Slow circles, as large as is comfortable.' },
    { id: 'pushplus', name: 'Wall push-up plus', how: 'At the top, push the wall away and spread your shoulder blades.', hands: true },
  ],
  hips: [
    { id: 'frog', name: 'Frog stretch', how: 'On forearms and knees, knees wide. Rock back gently.' },
    { id: 'ninety', name: '90/90 hip switches', how: 'Sit with both knees bent. Turn them slowly side to side.' },
    { id: 'lunge', name: 'Low lunge', how: 'Back knee down, tuck your hips, breathe.', sides: true },
    { id: 'highstep', name: 'Standing high steps', how: 'Lift your knee towards your chest without leaning back.', sides: true },
  ],
  core: [
    { id: 'deadbug', name: 'Dead bug', how: 'Low back on the floor. Reach out opposite arm and leg.' },
    { id: 'plank', name: 'Forearm plank', how: 'Straight line. Drop to your knees if your back sags.' },
    { id: 'side', name: 'Side plank', how: 'On your forearm, hips high. Bend your knees to make it easier.', sides: true },
    { id: 'hollow', name: 'Tucked hollow hold', how: 'Low back down, knees in, shoulders just off the floor.' },
  ],
  spine: [
    { id: 'thread', name: 'Thread the needle', how: 'On hands and knees, slide one arm under and turn your upper back.', sides: true, hands: true },
    { id: 'openbook', name: 'Open book', how: 'Lie on your side, knees bent. Open your top arm across.', sides: true },
    { id: 'child', name: "Child's pose reach", how: 'Sit back on your heels, reach forward, breathe into your ribs.' },
  ],
};
const PLAN = {
  climb: ['Before you climb', ['pulse', 'shoulders', 'hips', 'fingers']],
  train: ['Before you train', ['pulse', 'shoulders', 'hips', 'spine']],
  rest: ['Easy daily routine', ['fingers', 'shoulders', 'hips', 'core', 'spine']],
};

const GENERAL = [
  ['Quiet feet', 'Place each foot once, without a sound. If it taps or slips, repeat the move.'],
  ['Straight arms', 'Keep your arms long between moves and push with your legs.'],
  ['Hover hands', 'Pause for a second above each hold before you take it.'],
  ['Look at your feet', 'Watch your shoe until it is fully on the hold, every time.'],
];
const DRILLS = {
  Slab: ['Slab: no-hands balance', 'On an easy slab, use palms only. Keep your hips over your feet.'],
  Vertical: ['Vertical: hip to the wall', 'Turn one hip in before each reach, and swap sides every move.'],
  Overhang: ['Overhang: drive with your feet', 'On easy overhangs, pull with your toes and never cut loose.'],
  Roof: ['Roof: hooks first', 'On an easy roof, look for a heel or toe hook before you move a hand.'],
  Dynamic: ['Dynamic: small swings', 'On big jugs, start with your hips and catch with your shoulders tight.'],
  Technical: ['Technical: climb it three ways', 'Do one easy problem with three different foot sequences.'],
};

const dayNo = d => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5);

/** activities: what today still allows. swaps: {group: times swapped}. */
export function routine(day, activities, { blocked, pain }, swaps = {}) {
  const type = activities.some(a => a === 'hard' || a === 'easy') ? 'climb' : activities.length ? 'train' : 'rest';
  const [title, groups] = PLAN[type], sore = blocked || pain > c.PAIN_GOOD_MAX;
  const moves = groups.filter(g => !(g === 'fingers' && (blocked || pain >= c.PAIN_CUT_MIN))).map((g, i) => {
    const list = MOVES[g].filter(m => !(sore && m.hands)), pick = g === 'fingers' && sore ? 0 : dayNo(day) + i + (swaps[g] || 0);
    return { ...list[pick % list.length], group: g, swappable: list.length > 1 && !(g === 'fingers' && sore) };
  });
  return { type, title, moves, minutes: Math.max(1, Math.round(phases(moves).reduce((t, p) => t + p.seconds, 0) / 60)) };
}

/** Your weakest style with at least 5 logged climbs, or a general skill. */
export function drill(day, climbs, pain) {
  const n = {};
  for (const x of climbs) if (DRILLS[x.style]) { const q = n[x.style] ||= [0, 0]; q[0] += x.sent; q[1]++; }
  const weak = Object.entries(n).filter(([, [, t]]) => t >= 5).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0];
  if (weak && weak[1][0] < weak[1][1] && pain <= c.PAIN_GOOD_MAX) {
    const [style, [sent, total]] = weak;
    return { name: DRILLS[style][0], how: DRILLS[style][1], why: `You send ${Math.round(100 * sent / total)}% of your ${style.toLowerCase()} climbs, your lowest so far.` };
  }
  const [name, how] = GENERAL[dayNo(day) % GENERAL.length];
  return { name, how, why: '' };
}

export function phases(moves) {
  const out = [];
  moves.forEach((m, i) => {
    out.push({ title: i ? 'Next up' : 'Get ready', label: '', detail: m.name, kind: 'rest', seconds: SWITCH });
    for (const s of m.sides ? [' (left)', ' (right)'] : ['']) out.push({ title: m.name + s, label: '', detail: m.how, kind: 'hold', seconds: m.sides ? SIDE : WORK });
  });
  return out;
}
