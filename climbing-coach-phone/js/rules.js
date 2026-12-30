// The training rules. Same behaviour as the laptop app; tests/ compares the two.
import c from './config.js';

export const HANDS = ['left', 'right'];

/* ---------- dates, as YYYY-MM-DD text ---------- */
const ms = d => Date.parse(d + 'T00:00:00Z');
export const addDays = (d, n) => new Date(ms(d) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((ms(b) - ms(a)) / 864e5);
export const weekday = d => (new Date(ms(d)).getUTCDay() + 6) % 7;      // 0 = Monday
export const monday = d => addDays(d, -weekday(d));
export const fmt = (d, o = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(ms(d)).toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });

// Halves round to the even number, as Python does.
const round = x => { const f = Math.floor(x), r = x - f;
  return r > 0.5 || (r === 0.5 && f % 2 !== 0) ? f + 1 : f; };

/* ---------- fingers ---------- */
export function classify(pre, during, after, morning) {
  if (Math.max(during, after) >= c.PAIN_CUT_MIN) return 'cut';
  if (morning != null && (morning >= c.PAIN_CUT_MIN || morning - pre >= c.MORNING_WORSE_BY)) return 'cut';
  if (Math.max(during, after) > c.PAIN_GOOD_MAX) return 'hold';
  if (morning == null) return 'pending';
  return morning <= c.PAIN_GOOD_MAX ? 'good' : 'hold';
}
export const roundDown = (load, step) => Math.round(Math.floor(load / step + 1e-9) * step * 100) / 100;
const response = (s, h) => classify(s['pre_' + h], s['during_' + h], s['after_' + h], s['morning_' + h]);
const pct = x => Math.round(x * 100) + '%';

export function fingerState(baseline, sessions) {
  const st = { stage: 1, good: 0, loads: { left: baseline.left, right: baseline.right },
    streaks: { left: 0, right: 0 }, note: 'Start at your comfortable 10-second load.' };
  for (const s of sessions) {
    const stage = c.STAGES[st.stage], notes = [], cuts = [], credit = {};
    const counted = s.completed && !s.easy_week;
    for (const h of HANDS) {
      const r = response(s, h);
      if (r === 'cut') {
        st.loads[h] = Math.min(st.loads[h], s['load_' + h]) * (1 - c.FINGER_CUT);
        st.streaks[h] = 0; cuts.push(h); notes.push(`${h}: load cut ${pct(c.FINGER_CUT)}`);
      }
      credit[h] = !!(r === 'good' && counted && s['load_' + h] >= s['target_' + h] - 0.01
        && s['effort_' + h] <= stage.effort[1]);
    }
    const good = credit.left && credit.right;
    if (cuts.length) st.good = 0; else if (good) st.good++;
    if (good && stage.sessions_needed && st.good >= stage.sessions_needed) {
      st.stage++; st.good = 0; st.streaks = { left: 0, right: 0 };
      if (st.stage === 3) for (const h of HANDS) st.loads[h] *= 1 - c.SMALLER_EDGE_CUT;
      st.note = `Moved up to stage ${st.stage}: ${c.STAGES[st.stage].name}.`;
      continue;
    }
    for (const h of HANDS) {
      if (cuts.includes(h)) continue;
      const r = response(s, h);
      if (s.easy_week && r === 'good') { notes.push(`${h}: easy week, same base load`); continue; }
      if (!credit[h]) {
        st.streaks[h] = 0;
        notes.push(r === 'pending' ? `${h}: waiting for next-morning pain` : `${h}: same load`);
        continue;
      }
      if (++st.streaks[h] >= c.GOOD_IN_A_ROW) {
        st.loads[h] *= 1 + c.FINGER_INCREASE; st.streaks[h] = 0;
        notes.push(`${h}: load up about ${pct(c.FINGER_INCREASE)}`);
      } else notes.push(`${h}: same load, one more good session to go up`);
    }
    const n = notes.join('; ');
    st.note = n[0].toUpperCase() + n.slice(1) + '.';
  }
  return st;
}

export function restUntil(s) {
  let until = null;
  for (const h of HANDS) {
    let d;
    if (Math.max(s['during_' + h], s['after_' + h]) >= c.PAIN_CUT_MIN) d = addDays(s.date, c.HARD_FINGER_GAP_DAYS);
    else if (response(s, h) === 'cut') d = addDays(s.date, 1 + c.HARD_FINGER_GAP_DAYS);
    else continue;
    if (!until || d > until) until = d;
  }
  return until;
}

export function gate(today, blocked, checkin, sessions, hardDays) {
  if (blocked) return ['stop', 'You reported a warning sign. No finger work or climbing until a hand specialist or physio has checked it.'];
  for (const s of [...sessions].reverse()) {
    const until = restUntil(s);
    if (until && today < until) return ['rest', `Your fingers reacted badly to a recent session. Rest until ${fmt(until)}.`];
  }
  if (checkin && Math.max(checkin.left, checkin.right) >= c.PAIN_CUT_MIN)
    return ['rest', 'Finger pain is 5 or more today. Rest your fingers.'];
  const recent = hardDays.filter(d => { const n = daysBetween(d, today); return n >= 0 && n < c.HARD_FINGER_GAP_DAYS; }).sort();
  if (recent.length) return ['spacing', `Your last hard finger day was ${fmt(recent.at(-1))}. Leave about 48 hours between them.`];
  return ['ok', ''];
}

export function buildPhases(stage) {
  const out = [{ label: 'Get ready', detail: '', kind: 'rest', seconds: 10 }];
  for (const ex of c.STAGES[stage].exercises)
    for (let set = 1; set <= ex.sets; set++)
      for (const hand of ex.per_hand ? ['Left hand', 'Right hand'] : ['Both hands']) {
        for (let rep = 1; rep <= ex.reps; rep++) {
          out.push({ label: hand, detail: `${ex.name}. Set ${set}, rep ${rep} of ${ex.reps}`, kind: 'hold', seconds: ex.hold });
          if (rep < ex.reps) out.push({ label: 'Rest', detail: `${hand} again next`, kind: 'rest', seconds: ex.rest });
        }
        out.push({ label: 'Long rest', detail: 'New set next', kind: 'rest', seconds: c.SET_REST });
      }
  return out.slice(0, -1);
}

/* ---------- legs and push ---------- */
export const inIntro = (first, today) => !first || daysBetween(first, today) < c.INTRO_DAYS;
export const options = (slot, equipment, noGrip) =>
  slot.variants.filter(v => v.needs.every(n => equipment.includes(n)) && !(noGrip && v.grip));

function outcome(l) {
  if (l.joint_pain) return 'hold';
  if (l.reps.length < l.target_sets || Math.min(...l.reps) < l.target_reps) return 'miss';
  return l.reps_left >= c.REPS_LEFT ? 'good' : 'hold';
}

export function strengthState(start, logs, slot, variant) {
  let weight = start ?? null, extra = 0, good = 0, miss = 0;
  let note = 'First time: choose a weight you could lift with about 4 reps to spare.';
  const weighted = variant.kind === 'weight', step = c.STEP_KG[slot.area];
  for (const l of logs) {
    if (l.easy_week) { note = 'Easy week logged: base weight unchanged.'; continue; }
    if (l.intro) { weight = l.weight; note = 'Learning phase: keep it light.'; continue; }
    if (weight === null) weight = l.weight;
    let r = outcome(l);
    if (r === 'good' && weighted && l.weight < l.target_weight - 0.01) r = 'hold';
    if (r === 'good' && weighted) weight = Math.max(weight, l.weight);
    good = r === 'good' ? good + 1 : 0;
    miss = r === 'miss' ? miss + 1 : 0;
    note = { good: 'Good. Repeat it once more to move up.', miss: 'Missed reps. Same target next time.', hold: 'Same target next time.' }[r];
    if (l.joint_pain) note = 'Joint pain last time: use another version.';
    if (good >= c.STRENGTH_IN_A_ROW) {
      good = 0;
      if (weighted) { weight += step; note = `Up ${step} kg.`; }
      else if (variant.kind === 'reps' && extra < c.REPS_RANGE_TOP) { extra++; note = 'Up 1 rep.'; }
      else if (variant.kind === 'reps') note = 'Top of the rep range: slow it down or try a harder version.';
    } else if (miss >= c.STRENGTH_IN_A_ROW) {
      miss = 0;
      if (weighted) { weight = round(weight * (1 - c.STRENGTH_DROP) * 2) / 2; note = 'Missed twice: weight down about 10%.'; }
      else { extra = Math.max(0, extra - 1); note = 'Missed twice: 1 rep fewer.'; }
    }
  }
  return { weight, extra_reps: extra, note };
}

export function strengthTarget(slot, variant, state, intro, easy) {
  let { sets, reps } = slot, reps_left = c.REPS_LEFT;
  let weight = variant.kind === 'weight' ? state.weight : null;
  if (variant.kind !== 'fixed') {
    if (intro) [sets, reps, reps_left] = [c.INTRO_SETS, c.INTRO_REPS, c.INTRO_REPS_LEFT];
    else if (variant.kind === 'reps') reps = Math.max(reps, 8) + state.extra_reps;
  } else if (intro) sets = Math.min(sets, c.INTRO_SETS);
  if (easy) {
    if (weight !== null) weight = round(weight * c.EASY_WEEK_FACTOR * 2) / 2;
    else sets = Math.max(1, round(sets * c.EASY_WEEK_FACTOR));
  }
  return { sets, reps, weight, reps_left };
}

/* ---------- week ---------- */
const ORDER = ['hard', 'easy', 'fingers', 'A', 'B'];
const gap = (a, b) => { const d = Math.abs(a - b); return Math.min(d, 7 - d); };
function* combos(a, n, from = 0) {
  if (!n) { yield []; return; }
  for (let i = from; i <= a.length - n; i++) for (const r of combos(a, n - 1, i + 1)) yield [a[i], ...r];
}
const pairs = a => [...combos(a, 2)];
const spaced = a => pairs(a).every(([x, y]) => gap(x, y) >= c.HARD_FINGER_GAP_DAYS);
const greater = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; };

export function makeWeek(available, stage = 1) {
  const days = [...new Set(available)].sort((a, b) => a - b);
  const [wantF, wantH] = stage === 3 ? [2, 1] : [1, 2], maxDays = 7 - c.MIN_REST_DAYS;
  const hardSets = [0, 1, 2, 3].flatMap(n => [...combos(days, n)]).filter(spaced);
  const lifts = [[], ...days.map(d => [d])];
  for (const a of days) for (const b of days) if (a !== b && gap(a, b) >= c.HARD_FINGER_GAP_DAYS) lifts.push([a, b]);
  let best = null, score = null;
  for (const slots of hardSets) for (let nf = 0; nf <= Math.min(slots.length, wantF); nf++) {
    if (slots.length - nf > wantH) continue;
    for (const f of combos(slots, nf)) {
      const hard = slots.filter(d => !f.includes(d));
      for (const easy of [null, ...days.filter(d => !slots.includes(d))]) for (const st of lifts) {
        const used = [...new Set([...slots, ...(easy === null ? [] : [easy]), ...st])].sort((a, b) => a - b);
        if (used.length > maxDays) continue;
        const s = [Math.min(nf, 1), Math.min(hard.length, 1), Math.min(st.length, 1), nf + hard.length, st.length,
          easy === null ? 0 : 1, -st.filter(d => f.includes(d)).length, -used.length,
          -st.filter(d => hard.includes((d + 1) % 7)).length,
          pairs(slots).reduce((t, [a, b]) => t + gap(a, b), 0), ...used.map(d => -d), ...st.map(d => -d)];
        if (!score || greater(s, score)) { score = s; best = { f, hard, easy, st }; }
      }
    }
  }
  const week = Array.from({ length: 7 }, () => []);
  best.hard.forEach(d => week[d].push('hard'));
  best.f.forEach(d => week[d].push('fingers'));
  if (best.easy !== null) week[best.easy].push('easy');
  best.st.forEach((d, i) => week[d].push('AB'[i]));
  return week.map(d => d.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)));
}

export function swap(week, a, b) { const w = week.map(d => [...d]); [w[a], w[b]] = [w[b], w[a]]; return w; }

export function problems(week) {
  const out = [], at = t => week.flatMap((d, i) => d.some(x => t.includes(x)) ? [i] : []);
  for (const [a, b] of pairs(at(['hard', 'fingers']))) if (gap(a, b) < c.HARD_FINGER_GAP_DAYS)
    out.push(`${c.DAYS[a]} and ${c.DAYS[b]} are both hard finger days with under 48 hours between them.`);
  for (const [a, b] of pairs(at(['A', 'B']))) if (gap(a, b) < 2)
    out.push(`Strength days ${c.DAYS[a]} and ${c.DAYS[b]} are too close together.`);
  if (week.filter(d => !d.length).length < c.MIN_REST_DAYS) out.push(`Fewer than ${c.MIN_REST_DAYS} rest days.`);
  return out;
}

export function isEasyWeek(start, day) {
  const n = Math.floor(daysBetween(monday(start), monday(day)) / 7) + 1;
  return n > 0 && n % c.EASY_WEEK_EVERY === 0;
}

export function adjustToday(list, status) {
  const banned = { stop: ['hard', 'easy', 'fingers'], rest: ['hard', 'easy', 'fingers'], spacing: ['hard', 'fingers'], ok: [] }[status];
  return [list.filter(a => !banned.includes(a)), list.filter(a => banned.includes(a))];
}
