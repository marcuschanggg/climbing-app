// Everything is saved on this phone only.
import c from './config.js';
import * as r from './rules.js';

const KEY = 'climbcoach.v1';
const blank = () => ({ version: 1, settings: null, checkins: {}, baselines: [], blocks: [], fingers: [],
  strength: [], climbs: [], plans: {}, daily: {}, draft: null, lastBackup: null, nextId: 1 });

let db = blank();
try { db = { ...db, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* unreadable: start blank */ }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch { throw new Error('This phone would not save it. Free some space or turn off private browsing.'); }
}
const id = () => db.nextId++;
const byDate = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id;

export function today() {
  if (['localhost', '127.0.0.1'].includes(location.hostname)) {          // tests only
    const t = new URLSearchParams(location.search).get('today'); if (t) return t;
  }
  const d = new Date(), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export const settings = () => db.settings;
export const saveSettings = s => { db.settings = { ...db.settings, ...s }; save(); };
export const baseline = () => db.baselines.at(-1);
export const newBaseline = (left, right) => { db.baselines.push({ id: id(), date: today(), left, right }); save(); };

export const checkin = d => db.checkins[d];
export function saveCheckin(d, left, right, stiffness, signs) {
  db.checkins[d] = { left, right, stiffness, signs };
  for (const s of db.fingers) if (s.date === r.addDays(d, -1)) { s.morning_left = left; s.morning_right = right; }
  if (signs.length) addBlock(signs);
  save();
}
export const block = () => db.blocks.find(b => !b.cleared);
export const addBlock = signs => { if (!block()) db.blocks.push({ id: id(), date: today(), signs, cleared: null }); save(); };
export const clearBlock = () => { for (const b of db.blocks) b.cleared ||= today(); save(); };

export const fingers = () => [...db.fingers].sort(byDate);
export const addFingers = s => { db.fingers.push({ id: id(), morning_left: null, morning_right: null, ...s }); save(); };
export const setMorning = (sid, left, right) => {
  Object.assign(db.fingers.find(s => s.id === sid), { morning_left: left, morning_right: right }); save(); };
export const lateMorning = () => fingers().filter(s => s.morning_left == null && r.daysBetween(s.date, today()) > 1).at(-1);

export const strength = () => [...db.strength].sort(byDate);
export const addStrength = s => { db.strength.push({ id: id(), ...s }); save(); };

export const climbs = () => [...db.climbs].sort(byDate);
export const addClimb = s => { db.climbs.push({ id: id(), ...s }); db.draft = null; save(); };
export const removeClimb = cid => { db.climbs = db.climbs.filter(s => s.id !== cid); save(); };
export const draft = () => db.draft;
export const saveDraft = d => { db.draft = d; save(); };

export const plan = week => db.plans[week];
export const savePlan = (week, p) => { db.plans[week] = p; save(); };

export const daily = d => db.daily[d] || { done: [], swaps: {} };
export const saveDaily = (d, x) => { db.daily[d] = x; save(); };
export const dailyCount = d => Array.from({ length: 7 }, (_, i) => db.daily[r.addDays(d, -i)]).filter(x => x?.finished).length;

/* ---------- worked out from the log ---------- */
export const fingerState = () => r.fingerState(baseline(), fingers().filter(s => s.baseline_id === baseline().id));
export const hardDays = () => [...db.fingers.map(s => s.date),
  ...db.climbs.filter(s => s.kind === 'hard' || s.effort >= c.HARD_CLIMB_EFFORT).map(s => s.date)];
export const gate = () => r.gate(today(), !!block(), checkin(today()), fingers(), hardDays());
export const easyWeek = (d = today()) => r.isEasyWeek(db.settings.program_start, d);
export function weekPlan(d) {
  const w = r.monday(d);
  if (!db.plans[w]) savePlan(w, r.makeWeek(db.settings.days, fingerState().stage));
  return db.plans[w];
}
export function done(code, d) {
  if (code === 'fingers') return db.fingers.some(s => s.date === d);
  if (code === 'hard' || code === 'easy') return db.climbs.some(s => s.date === d);
  return db.strength.some(s => s.date === d);
}

/* ---------- backup ---------- */
export const backup = () => JSON.stringify({ app: 'climbing-coach', ...db }, null, 1);
export const markBackup = () => { db.lastBackup = today(); save(); };
export const lastBackup = () => db.lastBackup;
export const isEmpty = () => !db.fingers.length && !db.strength.length && !db.climbs.length;

const num = (o, ...keys) => keys.every(k => Number.isFinite(o[k]));
const day = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && !isNaN(Date.parse(x));
export function restore(text) {
  let d; try { d = JSON.parse(text); } catch { throw new Error('That file is not a backup from this app.'); }
  const lists = ['baselines', 'blocks', 'fingers', 'strength', 'climbs'];
  const ok = d && d.app === 'climbing-coach' && d.version === 1 && d.settings && Array.isArray(d.settings.days)
    && d.settings.days.every(n => Number.isInteger(n) && n >= 0 && n < 7) && Array.isArray(d.settings.equipment)
    && c.GRADES[d.settings.system] && day(d.settings.program_start) && num(d.settings, 'load_step')
    && lists.every(k => Array.isArray(d[k]) && d[k].every(x => x && day(x.date)))
    && d.baselines.length && d.baselines.every(b => num(b, 'left', 'right'))
    && d.fingers.every(s => r.HANDS.every(h => num(s, ...['pre_', 'during_', 'after_', 'load_', 'target_', 'effort_'].map(k => k + h))))
    && d.strength.every(s => Array.isArray(s.reps) && s.reps.length && s.reps.every(Number.isFinite))
    && d.climbs.every(s => num(s, 'minutes', 'effort') && Array.isArray(s.climbs) && s.climbs.every(x => c.GRADES[x.system]?.includes(x.grade)))
    && Object.values(d.plans || {}).every(p => Array.isArray(p) && p.length === 7 && p.every(x => Array.isArray(x) && x.every(a => c.LABELS[a])))
    && d.checkins && typeof d.checkins === 'object'
    && Object.values(d.daily || {}).every(x => x && Array.isArray(x.done) && x.swaps && typeof x.swaps === 'object');
  if (!ok) throw new Error('That file is not a complete backup from this app. Nothing was changed.');
  const next = blank(); for (const k of Object.keys(next)) if (d[k] !== undefined) next[k] = d[k];
  next.nextId = 1 + Math.max(0, ...lists.flatMap(k => d[k].map(x => x.id || 0)));
  db = next; save();
}
