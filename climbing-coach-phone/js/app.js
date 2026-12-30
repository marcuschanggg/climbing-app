import c from './config.js';
import * as r from './rules.js';
import * as db from './store.js';
import { h, kg, slide, step, chips, pick, tick, lines, bars, touchPlot } from './html.js';
import { wall, stop } from './scene.js';
import * as daily from './daily.js';
import { openTimer, openRest, closeRest } from './timer.js';

const $ = (s, el = document) => el.querySelector(s), view = $('#view');
const BLUE = '#257de0', ORANGE = '#f47230';
let d = {}, screen = '', introShown = false, celebrate = false, waiting = null;       // d = the form being filled in

const ICON = { today: 'M4 20l5-12 4 7 3-5 4 10z', plan: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4', climb: 'M12 5v14M5 12h14', progress: 'M4 19V5M4 19h16M8 15l4-5 3 3 5-7', settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4' };
const TABS = [['today', 'Today'], ['plan', 'Plan'], ['climb', 'Log climb'], ['progress', 'Progress'], ['settings', 'Settings']];
const top = (title, sub) => h`<header class="top"><h1>${title}</h1>${sub && h`<p>${sub}</p>`}</header>`;
const signs = (label = 'Any warning signs?') => h`<details ${d.signs?.length ? h`open` : ''}><summary>${label}</summary><div>${chips('signs', label, c.WARNING_SIGNS, d.signs || [], { multi: true, sign: true })}</div></details>`;
const cls = a => a === 'A' || a === 'B' ? 'strength' : a;
const main = x => x.find(a => a !== 'A' && a !== 'B') || (x.length ? 'strength' : 'none');
const standalone = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent);

let toastT;
function toast(text, button) {
  const t = $('#toast'); t.innerHTML = h`<span>${text}</span>${button && h`<button data-act="${button[1]}">${button[0]}</button>`}`;
  t.classList.add('on'); clearTimeout(toastT); if (!button) toastT = setTimeout(() => t.classList.remove('on'), 3800);
}

/* ---------- screens ---------- */
const V = {};

V.today = () => {
  const day = db.today(), i = r.weekday(day), plan = db.weekPlan(day), week = r.monday(day), check = db.checkin(day), block = db.block(), late = db.lateMorning();
  const [status, reason] = db.gate(), planned = plan[i], pain = check ? Math.max(check.left, check.right) : 0, left = planned.filter(a => !db.done(a, day)), [keep, removed] = r.adjustToday(left, status);
  const text = a => a === 'fingers' ? `Stage ${db.fingerState().stage}: ${c.STAGES[db.fingerState().stage].name}`
    : a === 'hard' ? (db.easyWeek() ? 'Near your limit, about 40% shorter' : 'Near your limit, full rests') : a === 'easy' ? 'Footwork, balance, quiet feet' : c.STRENGTH[a].slice(0, 4).filter(s => !(s.second && db.settings().days.length <= c.SHORT_WEEK_MAX_DAYS)).map(s => lift(a, s, !!block || pain > c.PAIN_GOOD_MAX).v.name).slice(1, 3).join(', ') + ' and more';
  const dr = check && today10();
  setTimeout(() => {
    const box = $('.hero'); if (!box) return;
    const ok = wall(box, plan.map((x, k) => ({ main: main(x), extra: x.some(a => 'AB'.includes(a)) && main(x) !== 'strength', done: x.length > 0 && x.every(a => db.done(a, r.addDays(week, k))) })), i,
      { intro: !introShown, celebrate, place: (k, x, y) => { const b = $(`[data-day="${k}"]`, box); if (b) { b.style.left = x + 'px'; b.style.top = y + 'px'; } } });
    if (!ok) box.querySelectorAll('.day').forEach((b, k) => { b.style.left = 9 + k * 13.6 + '%'; b.style.top = 85 - k * 7 + '%'; });
    introShown = true; celebrate = false;
  });
  return h`<header class="hero"><div class="title"><h1>${r.fmt(day, { weekday: 'long' })}</h1><p>${r.fmt(day, { day: 'numeric', month: 'long' })}${db.easyWeek() ? ', easy week' : ''}</p></div>
    ${plan.map((x, k) => h`<button class="day ${x.length && x.every(a => db.done(a, r.addDays(week, k))) ? 'ok' : ''}" data-day="${k}" data-act="tab" data-to="plan" ${k === i ? h`aria-current="date"` : ''} aria-label="${c.DAYS[k]}: ${x.length ? x.map(a => c.LABELS[a]).join(', ') : 'Rest'}">${c.DAYS[k]}</button>`)}</header>
  <div class="sheet">
    ${block && h`<div class="card"><div class="note stop"><b>Stop finger work and climbing.</b> You reported: ${block.signs.join(', ')}. See a hand specialist or physio before loading your fingers again.</div>
      <details><summary>I have been assessed and cleared</summary><div><p>You restart at stage 1. Enter a new, comfortable 10-second load for each hand.</p>
      <div class="two">${step('left', 'Left (kg)', d.left ?? 3, .5, .5, 100)}${step('right', 'Right (kg)', d.right ?? 3, .5, .5, 100)}</div>${tick('sure', 'A professional has cleared me and the signs are gone', d.sure)}
      <button class="btn" data-act="clear">Restart finger work</button></div></details></div>`}
    ${late && h`<div class="card"><h2>One score is missing</h2><p>How were your fingers the morning after your ${r.fmt(late.date)} session? Your load can't go up until this is filled in.</p>
      ${slide('ml', 'Left hand pain', d.ml ?? 0)}${slide('mr', 'Right hand pain', d.mr ?? 0)}<button class="btn" data-act="late" data-id="${late.id}">Save score</button></div>`}
    ${!check || d.recheck ? h`<div class="card"><h2>How are your fingers?</h2><p>0 is no pain, 10 is the worst imaginable.${db.settings().finger !== 'None in particular' ? ` Watch your ${db.settings().finger.toLowerCase()}.` : ''}</p>
      ${slide('pl', 'Left hand pain', d.pl ?? check?.left ?? 0)}${slide('pr', 'Right hand pain', d.pr ?? check?.right ?? 0)}${slide('st', 'Stiffness', d.st ?? check?.stiffness ?? 0)}
      ${signs()}<button class="btn" data-act="checkin">Save check-in</button></div>`
    : h`${removed.length > 0 ? h`<div class="note care"><b>Skip today: ${removed.map(a => c.LABELS[a].toLowerCase()).join(', ')}.</b> ${reason}</div>` : (status === 'rest') && h`<div class="note care">${reason}</div>`}
      ${planned.filter(a => !removed.includes(a)).map(a => { const ok = !keep.includes(a); return h`<button class="go ${cls(a)} ${ok ? 'done' : ''}" data-act="tab" data-to="${a === 'fingers' ? 'fingers' : 'AB'.includes(a) ? 'strength' : 'climb'}"><b>${c.LABELS[a]}</b><span>${ok ? 'Logged' : text(a)}</span><i aria-hidden="true">${ok ? '✓' : '→'}</i></button>`; })}
      ${!planned.length && h`<div class="card"><h2>Rest day</h2><p>Tendons and muscles catch up now. A walk and easy finger movement are fine.</p></div>`}
      ${dr.type === 'climb' && h`<div class="card"><h2>Today's drill</h2><p><b class="ink">${dr.drill.name}.</b> ${dr.drill.how}</p><p class="small">${dr.drill.why ? dr.drill.why + ' ' : ''}Spend 10 minutes on it after your warm-up, on climbs well below your limit.</p></div>`}
      <div class="card"><div><h2>${dr.title}</h2><p>${dr.minutes} minutes, no equipment${db.dailyCount(day) ? `. Done on ${db.dailyCount(day)} of the last 7 days` : ''}</p></div>
        <ul class="list moves">${dr.moves.map(m => h`<li><label class="tick"><input type="checkbox" data-move="${m.id}" ${dr.done.includes(m.id) ? h`checked` : ''}><span><b>${m.name}</b><small>${m.how}</small></span></label>${m.swappable && !dr.done.includes(m.id) ? h`<button class="link" data-act="swapMove" data-group="${m.group}" aria-label="Swap ${m.name}">Swap</button>` : ''}</li>`)}</ul>
        ${dr.finished ? h`<div class="note ok">Routine done for today.</div>` : h`<button class="btn" data-act="daily">Start the ${dr.minutes}-minute timer</button>`}
        <p class="small">Keep it easy and pain-free. Skip or swap anything that hurts.</p></div>
      <div class="row"><button class="btn alt" data-act="recheck">Check-in</button>${!planned.includes('fingers') && !block && h`<button class="btn alt" data-act="tab" data-to="fingers">Fingers</button>`}${!planned.some(a => 'AB'.includes(a)) && h`<button class="btn alt" data-act="tab" data-to="strength">Strength</button>`}</div>`}
    ${!db.isEmpty() && r.daysBetween(db.lastBackup() || db.settings().program_start, day) >= 14 && h`<div class="note">It's been two weeks without a backup. <button class="link" data-act="tab" data-to="settings">Back up in Settings</button></div>`}
  </div>`;
};

function today10() {
  const day = db.today(), check = db.checkin(day), pain = Math.max(check.left, check.right), saved = db.daily(day), [status] = db.gate();
  const planned = db.weekPlan(day)[r.weekday(day)], ok = r.adjustToday(planned, status)[0], acts = planned.filter(a => ok.includes(a) || db.done(a, day));
  const x = daily.routine(day, acts, { blocked: !!db.block(), pain }, saved.swaps);
  return { ...x, ...saved, finished: x.moves.every(m => saved.done.includes(m.id)), drill: daily.drill(day, db.climbs().flatMap(s => s.climbs), pain) };
}
function markDaily(done) {
  const day = db.today(), x = today10(); db.saveDaily(day, { done, swaps: x.swaps, finished: x.moves.every(m => done.includes(m.id)) });
}

V.fingers = () => {
  const day = db.today(), check = db.checkin(day), st = db.fingerState(), stage = c.STAGES[st.stage], [status, reason] = db.gate();
  const only = (a, b, to = 'today', label = 'Back to today') => h`${top('Fingers')}<div class="sheet"><div class="card"><h2>${a}</h2><p>${b}</p><button class="btn" data-act="tab" data-to="${to}">${label}</button></div></div>`;
  if (db.done('fingers', day)) return only('Session logged', "Do tomorrow's morning check-in so your load can update.");
  if (!check) return only('Check in first', "Your finger check-in decides if today is a good day to load them.");
  if (status === 'stop' || status === 'rest') return only('Not today', reason);
  if (status === 'spacing' && !d.anyway) return h`${top('Fingers')}<div class="sheet"><div class="card"><h2>Too soon</h2><p>${reason}</p><button class="btn" data-act="tab" data-to="today">Rest today</button><button class="btn alt" data-act="set" data-name="anyway">Train anyway</button></div></div>`;
  const easy = db.easyWeek(), [lo, hi] = stage.effort, by = db.settings().load_step;
  const target = Object.fromEntries(r.HANDS.map(x => [x, Math.max(.5, r.roundDown(st.loads[x] * (easy ? c.EASY_WEEK_FACTOR : 1), by))]));
  d.target = target; d.stage = st.stage; d.easy = easy;
  const cap = x => x[0].toUpperCase() + x.slice(1);
  return h`${top(stage.name, `Stage ${st.stage} of 3, effort ${lo}-${hi} out of 10`)}<div class="sheet">
    <div class="card"><div class="big">${r.HANDS.map(x => h`<div>${cap(x)} hand<b>${kg(target[x])} kg</b></div>`)}</div><p>${st.note}${easy ? ' Easy week: loads are about 40% lighter.' : ''}</p>
      ${stage.sessions_needed && h`<div><div class="bar"><i style="width:${100 * st.good / stage.sessions_needed}%"></i></div><p class="small">${st.good} of ${stage.sessions_needed} good sessions to the next stage</p></div>`}</div>
    <div class="card"><h2>Warm up</h2><div>${c.WARM_UP.map((x, i) => tick('w' + i, x, d['w' + i]))}</div></div>
    <div class="card"><h2>Exercises</h2>${stage.exercises.map(x => h`<div><b>${x.name}</b><p>${x.sets} x ${x.reps} holds of ${x.hold} seconds${x.per_hand ? ' each hand' : ''}. ${x.measured ? 'Use the kg above.' : `Effort ${lo}-${hi}: take weight off with your feet.`}</p></div>`)}
      <div class="note care">Stop if pain reaches 5, or straight away if you feel a pop. No full crimp.</div><button class="btn" data-act="timer">Open timer</button></div>
    <div class="card" id="log"><h2>How did it go?</h2>
      ${r.HANDS.map(x => h`<div class="card" style="padding:0"><h2>${cap(x)} hand</h2>${step('load_' + x, 'Load used (kg)', d['load_' + x] ?? target[x], by, 0, 200)}${slide('effort_' + x, 'Effort', d['effort_' + x] ?? lo)}${slide('during_' + x, 'Worst pain during', d['during_' + x] ?? 0)}${slide('after_' + x, 'Pain now', d['after_' + x] ?? 0)}</div>`)}
      ${tick('completed', 'I finished every set', d.completed)}${signs()}<button class="btn" data-act="saveFingers">Save session</button></div></div>`;
};

function lift(day, slot, noGrip) {
  const logs = db.strength(), hist = v => logs.filter(l => l.slot === slot.slot && l.variant === v.name), all = r.options(slot, db.settings().equipment, noGrip);
  const auto = all.find(v => !hist(v).at(-1)?.joint_pain) || all.at(-1), v = all.find(x => x.name === d['v|' + slot.slot]) || auto, h0 = hist(v);
  const intro = r.inIntro(logs[0]?.date, db.today()), easy = db.easyWeek();
  const st = r.strengthState(db.settings().start_weights?.[v.name], h0, slot, v);
  return { all, v, prev: h0.at(-1), intro, easy, st, t: r.strengthTarget(slot, v, st, intro, easy), saved: logs.filter(l => l.date === db.today() && l.slot === slot.slot && l.day === day) };
}
V.strength = () => {
  const day = db.today(), s = db.settings(), logs = db.strength(), check = db.checkin(day), mine = logs.filter(l => l.date === day), planned = db.weekPlan(day)[r.weekday(day)].find(a => 'AB'.includes(a));
  d.day ??= mine.at(-1)?.day || planned || (logs.at(-1)?.day === 'A' ? 'B' : 'A');
  d.noGrip ??= !!db.block() || !!(check && Math.max(check.left, check.right) > c.PAIN_GOOD_MAX);
  d.short ??= s.days.length <= c.SHORT_WEEK_MAX_DAYS;
  const intro = r.inIntro(logs[0]?.date, day), slots = c.STRENGTH[d.day].filter(x => !(d.short && x.second)); let opened = false;
  if ($('#restbar').hidden) openRest(s.loud);
  return h`${top('Legs and push', intro ? 'First 2 weeks: light sets of 8 to learn the lifts' : db.easyWeek() ? 'Easy week: about 40% lighter' : 'Stop with about 2 good reps left')}<div class="sheet">
    <div class="card">${chips('day', 'Session', [['A', 'Session A'], ['B', 'Session B']], d.day)}${tick('noGrip', 'Gripping hurts: finger-friendly versions', d.noGrip)}${tick('short', 'Short session', d.short)}
      <p class="small">Warm up for 5 minutes, then 2 light sets of each main lift. Use safety bars or a spotter for heavy barbell lifts.</p></div>
    ${slots.map(slot => {
      const { all, v, prev, st, t, saved } = lift(d.day, slot, d.noGrip), k = `${slot.slot}|${v.name}|${saved.length}|`, more = d['more|' + slot.slot], done = saved.length > 0 && !more;
      const open = !done && (d.open ? d.open === slot.slot : !opened); if (open) opened = true;
      return h`<details class="card lift ${done ? 'saved' : ''}" data-slot="${slot.slot}" ${open ? h`open` : ''}><summary><span>${done ? saved.at(-1).variant : v.name}<small>${slot.slot}${done ? ', saved' : ''}</small></span></summary><div>
        ${done ? h`<p>${saved.at(-1).weight ? kg(saved.at(-1).weight) + ' kg, ' : ''}reps ${saved.at(-1).reps.join(', ')}</p><button class="btn alt" data-act="set" data-name="more|${slot.slot}">Log another version</button>` : h`
        <p class="target">${t.sets} x ${t.reps}${t.weight ? ` at ${kg(t.weight)} kg` : ''}</p><p>${slot.each_side ? 'Each side. ' : ''}${v.kind === 'fixed' ? '' : `Leave about ${t.reps_left} reps in reserve. `}${prev ? `Last time: ${prev.weight ? kg(prev.weight) + ' kg, ' : ''}${prev.reps.join(', ')}.` : ''}${prev || v.kind === 'weight' ? ' ' + st.note : ''}</p>
        ${all.length > 1 && pick('v|' + slot.slot, 'Version', all.map(x => x.name), v.name)}
        ${v.kind === 'weight' && step(k + 'w', 'Weight (kg)', d[k + 'w'] ?? t.weight ?? 0, slot.area === 'push' ? 1.25 : 2.5)}
        <div class="two">${Array.from({ length: t.sets }, (_, i) => step(k + i, `Set ${i + 1} reps`, d[k + i] ?? t.reps, 1, 0, 50))}${v.kind !== 'fixed' && step(k + 'l', 'Reps in reserve', d[k + 'l'] ?? t.reps_left, 1, 0, 10)}</div>
        ${tick(k + 'p', 'Shoulder, knee, back or other joint pain', d[k + 'p'])}
        ${d[k + 'p'] && h`<div class="note stop">Stop this exercise and save what you did. ${all.find(x => x !== v) ? `If it is pain-free, try ${all.find(x => x !== v).name.toLowerCase()} instead.` : ''}</div>`}
        <button class="btn" data-act="saveLift" data-slot="${slot.slot}">Save exercise</button>`}</div></details>`; })}</div>`;
};

V.plan = () => {
  const now = db.today(), day = d.next ? r.addDays(now, 7) : now, week = r.monday(day), plan = db.weekPlan(day);
  d.days ??= [...db.settings().days];
  return h`${top('Your week', db.easyWeek(day) ? 'Easy week: about 40% lighter' : 'Tap two days to swap them')}<div class="sheet">
    ${chips('next', 'Week', [[false, 'This week'], [true, 'Next week']], !!d.next)}
    <ol class="week">${plan.map((x, i) => { const date = r.addDays(week, i); return h`<li><button data-act="swap" data-i="${i}" class="${date === now ? 'now' : ''}" aria-pressed="${d.pick === i}"><span class="d">${c.DAYS[i]}<small>${date === now ? 'Today' : r.fmt(date, { day: 'numeric', month: 'short' })}</small></span><span>${x.length ? x.map((a, k) => h`${k ? h`<br>` : ''}${c.LABELS[a]}`) : 'Rest'}</span><span class="blobs" aria-hidden="true">${(x.length ? x : ['none']).map(a => h`<i class="blob ${cls(a)}"></i>`)}</span></button></li>`; })}</ol>
    ${d.pick != null && h`<div class="note">Now tap the day to swap with ${c.DAYS[d.pick]}.</div>`}
    ${r.problems(plan).map(p => h`<div class="note care">${p}</div>`)}
    <details class="card"><summary>Rebuild with different days</summary><div><p>Choose 2 to 6 days. Only this week changes.</p>${chips('days', 'Days you can train', c.DAYS.map((x, i) => [i, x]), d.days, { multi: true })}<button class="btn" data-act="rebuild">Rebuild week</button></div></details>
    <p class="small">On shared days, climb before you lift. Hard climbs and finger sessions stay about 48 hours apart.</p></div>`;
};

const newClimb = () => ({ date: db.today(), minutes: 90, effort: 6, kind: db.weekPlan(db.today())[r.weekday(db.today())].includes('easy') ? 'easy' : 'hard', system: db.settings().system, grade: db.settings().grade, hold: null, style: null, climbs: [], notes: '', signs: [] });
V.climb = () => {
  if (!d.climbs) Object.assign(d, newClimb(), db.draft());
  const [status, reason] = db.gate(), grades = c.GRADES[d.system]; if (!grades.includes(d.grade)) d.grade = grades[3];
  const past = db.climbs().slice(-10).reverse();
  return h`${top('Log climb', 'Add each climb as you go. It saves as a draft.')}<div class="sheet">
    ${(status === 'stop' || status === 'rest') && h`<div class="note stop">${reason} You can still log past sessions.</div>`}
    <div class="card">${pick('system', 'Grade system', Object.keys(c.GRADES), d.system)}
      <span class="lab">Grade</span>${chips('grade', 'Grade', grades, d.grade, { scroll: true })}<span class="lab">Hold type</span>${chips('hold', 'Hold type', c.HOLD_TYPES, d.hold)}<span class="lab">Style</span>${chips('style', 'Style', c.STYLES, d.style)}
      <div class="row"><button class="btn" data-act="addClimb" data-sent="1">Sent it</button><button class="btn alt" data-act="addClimb" data-sent="0">Not yet</button></div>
      ${d.climbs.length > 0 && h`<ul class="list">${d.climbs.map((x, i) => h`<li><span><b>${x.grade}</b> ${[x.hold, x.style].filter(Boolean).join(', ')} ${x.sent ? '✓ sent' : 'not yet'}</span><button class="link warn" data-act="dropClimb" data-i="${i}">Remove</button></li>`)}</ul>`}</div>
    <div class="card"><h2>The session</h2>${chips('kind', 'Type', [['hard', 'Hard'], ['easy', 'Easy']], d.kind)}
      <label>Date<input class="field" type="date" name="date" value="${d.date}" max="${db.today()}"></label>${step('minutes', 'Minutes', d.minutes, 5, 5, 600)}${slide('effort', 'Overall effort', d.effort, 1)}
      <label>Notes<input class="field" name="notes" maxlength="200" value="${d.notes}"></label>${signs('Any finger warning signs?')}
      <button class="btn" data-act="saveClimb">Save session (${d.climbs.length} ${d.climbs.length === 1 ? 'climb' : 'climbs'})</button></div>
    ${past.length > 0 && h`<div class="card"><h2>Recent sessions</h2><ul class="list">${past.map(x => h`<li><span><b>${r.fmt(x.date)}</b> ${x.kind}, ${x.minutes} min, effort ${x.effort}, ${x.climbs.length} ${x.climbs.length === 1 ? 'climb' : 'climbs'}${x.notes ? h`<br><span class="small">${x.notes}</span>` : ''}</span><button class="link warn" data-act="delClimb" data-id="${x.id}">${d.del === x.id ? 'Tap to confirm' : 'Delete'}</button></li>`)}</ul></div>`}</div>`;
};

V.progress = () => {
  if (db.isEmpty()) return h`${top('Progress')}<div class="sheet"><div class="card"><h2>Nothing logged yet</h2><p>Your charts appear after your first session.</p><button class="btn" data-act="tab" data-to="today">See today's training</button></div></div>`;
  const short = x => r.fmt(x, { day: 'numeric', month: 'short' }), f = db.fingers(), s = db.strength(), cl = db.climbs(), flat = cl.flatMap(x => x.climbs.map(y => ({ ...y, date: x.date })));
  const names = [...new Set(s.map(x => x.variant))].sort(), name = names.includes(d.lift) ? d.lift : names[0], L = s.filter(x => x.variant === name), weighted = L.some(x => x.weight > 0);
  const wk = {}; cl.forEach(x => { const w = r.monday(x.date); wk[w] = (wk[w] || 0) + x.minutes * x.effort; });
  const weeks = []; if (cl.length) for (let w = r.monday(cl[0].date); w <= r.monday(cl.at(-1).date); w = r.addDays(w, 7)) weeks.push(w);
  const sys = Object.keys(c.GRADES).filter(g => flat.some(x => x.system === g)), system = sys.includes(d.sys) ? d.sys : sys[0], G = c.GRADES[system], best = {};
  flat.filter(x => x.system === system && x.sent).forEach(x => { const w = r.monday(x.date); best[w] = Math.max(best[w] ?? -1, G.indexOf(x.grade)); }); const bw = Object.keys(best).sort();
  const rate = (key, title) => { const m = {}; flat.filter(x => x[key]).forEach(x => { const q = m[x[key]] ||= [0, 0]; q[0] += x.sent; q[1]++; }); const e = Object.entries(m).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]);
    return e.length > 0 && h`<h3>${title}</h3><div class="hb">${e.map(([k, [a, n]]) => h`<span>${k}</span><div><i style="width:${Math.round(55 * a / n)}%"></i>${Math.round(100 * a / n)}% of ${n}</div>`)}</div>`; };
  return h`${top('Progress', 'Touch a chart to read it')}<div class="sheet">
    ${f.length > 0 && h`<div class="card"><h2>Finger loads</h2>${lines('f', f.map(x => short(x.date)), [{ name: 'Left', color: BLUE, y: f.map(x => x.load_left) }, { name: 'Right', color: ORANGE, dash: 1, y: f.map(x => x.load_right) }], ' kg')}<p class="small">A drop when stage 3 starts is expected: the edge gets smaller.</p></div>`}
    ${L.length > 0 && h`<div class="card"><h2>Strength</h2>${pick('lift', 'Exercise', names, name)}${lines('s', L.map(x => short(x.date)), [{ name: weighted ? 'Weight' : 'Best set', color: BLUE, y: L.map(x => weighted ? x.weight : Math.max(...x.reps)) }], weighted ? ' kg' : ' reps')}</div>`}
    ${bw.length > 0 && h`<div class="card"><h2>Hardest climb sent each week</h2>${sys.length > 1 && pick('sys', 'Grade system', sys, system)}${lines('g', bw.map(short), [{ name: 'Grade', color: BLUE, y: bw.map(w => best[w]) }], '', { yText: v => G[v], whole: true })}</div>`}
    ${weeks.length > 0 && h`<div class="card"><h2>Weekly climbing load</h2><p class="small">Minutes x effort</p>${bars('w', weeks.map(short), weeks.map(w => wk[w] || 0), '')}</div>`}
    ${flat.length > 0 && h`<div class="card"><h2>How often you send</h2><p class="small">Fewer than 5 climbs is too few to trust.</p>${rate('style', 'By style')}${rate('hold', 'By hold type')}</div>`}</div>`;
};

V.settings = () => {
  const s = db.settings() || {}, first = !db.settings(), base = db.baseline();
  if (!d.equipment) Object.assign(d, { equipment: s.equipment || ['Dumbbells', 'Box or bench'], system: s.system || Object.keys(c.GRADES)[0], grade: s.grade, finger: s.finger || 'None in particular', days: s.days || [0, 2, 4, 5], load_step: s.load_step || .5, loud: !!s.loud, left: base?.left ?? 5, right: base?.right ?? 5 });
  const grades = c.GRADES[d.system]; if (!grades.includes(d.grade)) d.grade = grades[3];
  const F = ['None in particular', ...['Left', 'Right'].flatMap(x => ['index', 'middle', 'ring', 'little', 'thumb'].map(y => `${x} ${y}`))];
  const names = [...new Set(Object.values(c.STRENGTH).flat().flatMap(x => x.variants).filter(v => v.kind === 'weight' && v.needs.every(n => d.equipment.includes(n))).map(v => v.name))];
  const install = !standalone() && iphone();
  return h`${top(first ? 'Climbing coach' : 'Settings', first ? 'Rebuild your fingers. Get stronger. Two minutes to set up.' : null)}<div class="sheet">
    ${install && h`<div class="note care"><b>Add this to your Home Screen before you start.</b> In Safari, tap Share, then Add to Home Screen, and open it from there. Anything you log here in Safari stays in Safari.</div>`}
    <div class="card"><h2>Your climbing</h2>${pick('system', 'Grade system', Object.keys(c.GRADES), d.system)}<span class="lab">Grade you usually send</span>${chips('grade', 'Grade', grades, d.grade, { scroll: true })}${pick('finger', 'Finger to watch', F, d.finger)}</div>
    <div class="card"><h2>Your week</h2><span class="lab">Days you can train (2 to 6)</span>${chips('days', 'Days', c.DAYS.map((x, i) => [i, x]), d.days, { multi: true })}<span class="lab">Strength equipment</span>${chips('equipment', 'Equipment', c.EQUIPMENT, d.equipment, { multi: true })}</div>
    <div class="card"><h2>Finger loads</h2>${!base && h`<p>Warm up, then lift your block on a large edge. Pick a weight you can hold for 10 seconds at effort 3-4 out of 10, with no pain. This is not a maximum test.</p><div class="two">${step('left', 'Left (kg)', d.left, .5, .5, 100)}${step('right', 'Right (kg)', d.right, .5, .5, 100)}</div>`}
      <span class="lab">Smallest weight step you have (kg)</span>${chips('load_step', 'Smallest step', [.25, .5, 1, 1.25, 2.5].map(x => [x, String(x)]), d.load_step)}</div>
    ${names.length > 0 && h`<details class="card"><summary>Starting weights for lifting (optional)</summary><div><p>A weight you could lift 12 times but will lift 8 times. Leave at 0 to choose on the day.</p>${names.map(n => step('sw|' + n, n + ' (kg)', d['sw|' + n] ?? s.start_weights?.[n] ?? 0, 2.5, 0, 300))}</div></details>`}
    <div class="card">${tick('loud', 'Timer beeps even in silent mode (may pause your music)', d.loud)}<button class="btn" data-act="saveSettings">${first ? 'Start climbing' : 'Save settings'}</button></div>
    ${base && h`<div class="card"><h2>Backup</h2><p>Your log lives only on this phone. Deleting the app deletes it, so save a backup to Files now and then.${db.lastBackup() ? ` Last backup: ${r.fmt(db.lastBackup())}.` : ''}</p><button class="btn" data-act="backup">Save a backup</button></div>`}
    <div class="card"><h2>Restore</h2><p>${base ? 'This replaces everything in the app now.' : 'Already have a backup? Load it here.'}</p><input id="file" type="file" accept=".json,application/json" hidden><button class="btn alt" data-act="chooseFile">Choose a backup file</button>${d.file && h`<div class="note stop">Replace your current log with this backup?</div><button class="btn warn" data-act="restore">Yes, replace it</button>`}</div>
    ${base && h`<details class="card"><summary>Restart finger work</summary><div><p>For after a long break. You go back to stage 1 and keep your history.</p><div class="two">${step('left', 'Left (kg)', d.left, .5, .5, 100)}${step('right', 'Right (kg)', d.right, .5, .5, 100)}</div>${tick('sure', 'Yes, restart at stage 1', d.sure)}<button class="btn alt" data-act="rebase">Restart</button></div></details>`}
    <p class="small">This app supports recovery. It does not diagnose. The pain limits and load steps are cautious defaults, not proven thresholds. See a hand specialist or physio if a finger gets worse.</p></div>`;
};

/* ---------- drawing and moving between screens ---------- */
function draw(still) {
  stop(); document.body.classList.toggle('still', !!still);
  view.innerHTML = V[screen]();
  view.querySelectorAll('.scroll [aria-pressed=true]').forEach(b => { const p = b.parentElement; p.scrollLeft = b.offsetLeft - p.offsetLeft - p.clientWidth / 2 + b.offsetWidth / 2; });
  const setup = !db.settings(); $('#tabs').hidden = setup;
  const tab = { fingers: 'today', strength: 'today' }[screen] || screen;
  $('#tabs').innerHTML = h`${TABS.map(([k, t]) => h`<a href="#${k}" ${k === tab ? h`aria-current="page"` : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>${t}</a>`)}`;
}
function route() {
  const to = location.hash.slice(1); d = {}; closeRest();
  screen = !db.settings() || !db.baseline() ? 'settings' : V[to] ? to : 'today';
  draw(); scrollTo(0, 0);
}
const goTo = to => { if (location.hash === '#' + to) route(); else location.hash = to; };
const keepDraft = () => { if (screen === 'climb') { const { del, ...x } = d; db.saveDraft(x); } };
function win(text) { celebrate = true; goTo('today'); toast(text); }

const A = {
  tab: b => goTo(b.dataset.to),
  set: b => { d[b.dataset.name] = true; draw(true); },
  recheck: () => { d.recheck = true; draw(true); },
  step: b => { const i = $('input', b.parentElement), v = Math.min(+i.dataset.max, Math.max(+i.dataset.min, (parseFloat(i.value) || 0) + +b.dataset.by)); i.value = kg(v); d[i.name] = +kg(v); keepDraft(); },
  chip: b => {
    const { name, v, multi } = b.dataset, all = [...b.parentElement.children];
    const parse = x => x === 'true' ? true : x === 'false' ? false : ['days', 'load_step'].includes(name) ? +x : x;
    if (multi) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); d[name] = all.filter(x => x.getAttribute('aria-pressed') === 'true').map(x => parse(x.dataset.v)); }
    else { const off = ['hold', 'style'].includes(name) && d[name] === parse(v); d[name] = off ? null : parse(v); all.forEach(x => x.setAttribute('aria-pressed', !off && x === b)); }
    keepDraft();
    if (name === 'day') d.open = null;
    if (name === 'next') d.pick = null;
    if (['day', 'next', 'equipment'].includes(name)) draw(true);
  },
  checkin: () => { db.saveCheckin(db.today(), d.pl ?? db.checkin(db.today())?.left ?? 0, d.pr ?? db.checkin(db.today())?.right ?? 0, d.st ?? db.checkin(db.today())?.stiffness ?? 0, d.signs || []); d = {}; draw(); scrollTo(0, 0); toast('Check-in saved.'); },
  late: b => { db.setMorning(+b.dataset.id, d.ml ?? 0, d.mr ?? 0); d = {}; draw(true); toast('Saved. Your next load is updated.'); },
  clear: () => { if (!d.sure) return toast('Tick the box first.'); db.newBaseline(d.left ?? 3, d.right ?? 3); db.clearBlock(); d = {}; draw(); toast('Restarted at stage 1. Take it slowly.'); },
  timer: () => openTimer(r.buildPhases(d.stage), db.settings().loud, finished => { if (finished) { d.completed = true; draw(true); } $('#log')?.scrollIntoView({ behavior: finished ? 'smooth' : 'auto' }); }),
  daily: () => { const x = today10(), todo = x.moves.filter(m => !x.done.includes(m.id));
    openTimer(daily.phases(todo), db.settings().loud, finished => { if (finished) { markDaily([...x.done, ...todo.map(m => m.id)]); toast('Routine done.'); } draw(true); }, ['Routine done', 'Nice. That is your daily work ticked off.', 'Finish']); },
  swapMove: b => { const x = db.daily(db.today()), g = b.dataset.group; db.saveDaily(db.today(), { ...x, swaps: { ...x.swaps, [g]: (x.swaps[g] || 0) + 1 } }); const y = scrollY; draw(true); scrollTo(0, y); },
  saveFingers: () => {
    const row = { baseline_id: db.baseline().id, date: db.today(), stage: d.stage, completed: !!d.completed, easy_week: d.easy }, ck = db.checkin(db.today());
    if (!d.completed && !d.asked) { d.asked = true; return toast("You haven't ticked that you finished every set. Tap save again to log it as unfinished."); }
    for (const x of r.HANDS) Object.assign(row, { ['pre_' + x]: ck[x], ['target_' + x]: d.target[x], ['load_' + x]: d['load_' + x] ?? d.target[x], ['effort_' + x]: d['effort_' + x] ?? c.STAGES[d.stage].effort[0], ['during_' + x]: d['during_' + x] ?? 0, ['after_' + x]: d['after_' + x] ?? 0 });
    db.addFingers(row); if (d.signs?.length) db.addBlock(d.signs); win('Finger session saved.');
  },
  saveLift: b => {
    const slot = c.STRENGTH[d.day].find(x => x.slot === b.dataset.slot), { v, t, intro, easy, saved } = lift(d.day, slot, d.noGrip), k = `${slot.slot}|${v.name}|${saved.length}|`;
    const weight = v.kind === 'weight' ? d[k + 'w'] ?? t.weight ?? 0 : 0; if (v.kind === 'weight' && weight <= 0) return toast('Enter the weight you used.');
    db.addStrength({ date: db.today(), day: d.day, slot: slot.slot, variant: v.name, target_weight: t.weight || weight, weight, target_sets: t.sets, target_reps: t.reps, reps: Array.from({ length: t.sets }, (_, i) => d[k + i] ?? t.reps), reps_left: d[k + 'l'] ?? t.reps_left, joint_pain: !!d[k + 'p'], intro, easy_week: easy });
    d['more|' + slot.slot] = !!d[k + 'p']; delete d['v|' + slot.slot]; d.open = null;
    const left = c.STRENGTH[d.day].filter(x => !(d.short && x.second)).some(x => !db.strength().some(l => l.date === db.today() && l.slot === x.slot && l.day === d.day));
    if (!left && !d['more|' + slot.slot]) return win('Strength session done.');
    draw(true); $('.lift[open]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); toast(`${v.name} saved.`);
  },
  swap: b => { const i = +b.dataset.i; if (d.pick == null) d.pick = i; else { if (d.pick !== i) { const day = d.next ? r.addDays(db.today(), 7) : db.today(); db.savePlan(r.monday(day), r.swap(db.weekPlan(day), d.pick, i)); toast('Days swapped.'); } d.pick = null; } draw(true); },
  rebuild: () => { if (d.days.length < 2 || d.days.length > 6) return toast('Choose 2 to 6 days.'); db.savePlan(r.monday(d.next ? r.addDays(db.today(), 7) : db.today()), r.makeWeek(d.days, db.fingerState().stage)); draw(true); toast('Week rebuilt.'); },
  addClimb: b => { d.climbs.push({ system: d.system, grade: d.grade, hold: d.hold, style: d.style, sent: +b.dataset.sent }); keepDraft(); draw(true); toast(b.dataset.sent === '1' ? `${d.grade} sent. Nice.` : `${d.grade} added.`); },
  dropClimb: b => { d.climbs.splice(+b.dataset.i, 1); keepDraft(); draw(true); },
  saveClimb: () => { if (!d.date || d.date > db.today()) return toast('Choose today or an earlier date.'); const { date, minutes, effort, kind, notes, climbs } = d; db.addClimb({ date, minutes, effort, kind, notes, climbs }); if (d.signs?.length) db.addBlock(d.signs); win('Climbing session saved.'); },
  delClimb: b => { const i = +b.dataset.id; if (d.del !== i) { d.del = i; return draw(true); } db.removeClimb(i); d.del = null; draw(true); toast('Session deleted.'); },
  saveSettings: () => {
    if (d.days.length < 2 || d.days.length > 6) return toast('Choose 2 to 6 training days.');
    const sw = { ...db.settings()?.start_weights }; for (const k in d) if (k.startsWith('sw|')) sw[k.slice(3)] = d[k] || null;
    const first = !db.baseline(), days = [...d.days].sort((a, b) => a - b), changed = !first && String(days) !== String(db.settings().days);
    if (first) db.newBaseline(d.left, d.right);
    db.saveSettings({ equipment: d.equipment, system: d.system, grade: d.grade, finger: d.finger, days, load_step: d.load_step, loud: d.loud, start_weights: sw, program_start: db.settings()?.program_start || db.today() });
    navigator.storage?.persist?.(); goTo('today'); toast(changed ? 'Saved. To use the new days this week, rebuild it in Plan.' : 'Settings saved.');
  },
  rebase: () => { if (!d.sure) return toast('Tick the box first.'); db.newBaseline(d.left, d.right); goTo('today'); toast('Finger work restarted at stage 1.'); },
  backup: async () => {
    const f = new File([db.backup()], `climbing-coach-${db.today()}.json`, { type: 'application/json' });
    try { if (iphone() && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); } }
    catch (e) { if (e.name === 'AbortError') return; throw e; }
    db.markBackup(); draw(true); toast('Backup made.');
  },
  chooseFile: () => $('#file').click(),
  restore: () => { db.restore(d.file); goTo('today'); toast('Backup restored.'); },
  update: () => waiting?.postMessage('update'),
};

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  try { await A[b.dataset.act](b); } catch (x) { console.error(x); toast(x.message); }
});
view.addEventListener('input', e => {
  const i = e.target; if (!i.name || i.type === 'checkbox' || i.tagName === 'SELECT') return;
  if (i.type === 'range') { d[i.name] = +i.value; i.parentElement.querySelector('output').textContent = i.value; }
  else if (i.dataset.min !== undefined) { const v = parseFloat(i.value.replace(',', '.')); d[i.name] = Number.isFinite(v) ? Math.min(+i.dataset.max, Math.max(+i.dataset.min, v)) : +i.dataset.min; }
  else d[i.name] = i.value;
  keepDraft();
});
view.addEventListener('change', async e => {
  const i = e.target;
  if (i.id === 'file') { const f = i.files[0]; if (!f) return; d.file = await f.text(); if (!db.baseline()) { try { A.restore(); } catch (x) { d.file = null; toast(x.message); } } else draw(true); return; }
  if (i.dataset.move) { const x = db.daily(db.today()).done.filter(m => m !== i.dataset.move); markDaily(i.checked ? [...x, i.dataset.move] : x); const y = scrollY; draw(true); return scrollTo(0, y); }
  if (i.type === 'checkbox') { d[i.name] = i.checked; if (['noGrip', 'short'].includes(i.name) || i.name.endsWith('|p')) { d.open = i.closest('.lift')?.dataset.slot ?? d.open; draw(true); } }
  else if (i.tagName === 'SELECT') { d[i.name] = i.value; keepDraft(); if (i.name !== 'finger') { d.open = i.closest('.lift')?.dataset.slot ?? d.open; draw(true); } }
  else if (i.dataset.min !== undefined) i.value = kg(d[i.name] ?? 0);
});
view.addEventListener('pointerdown', touchPlot); view.addEventListener('pointermove', touchPlot);
addEventListener('hashchange', route);
let seen = db.today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && db.today() !== seen) { seen = db.today(); if (screen === 'today') route(); } });   // a new day
route();

/* ---------- offline use and updates ---------- */
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.register('sw.js').then(g => {
    const offer = w => { waiting = w; toast('A new version is ready.', ['Update', 'update']); };
    if (g.waiting && had) offer(g.waiting);
    g.addEventListener('updatefound', () => { const w = g.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); }); });
  }).catch(e => console.warn('Offline use is off:', e.message));
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
}
