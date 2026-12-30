// Full-screen hang/rest timer and the small rest countdown.
import { gripHold, stop } from './scene.js';

const $ = (s, el = document) => el.querySelector(s);
let ac, wake = null;

function sound(loud) {
  // 'playback' is heard with the silent switch on, but may pause your music.
  try { if (navigator.audioSession) navigator.audioSession.type = loud ? 'playback' : 'ambient'; } catch { /* older iPhones */ }
  ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
}
function beep(freq, ms) {
  if (!ac) return; if (ac.state !== 'running') ac.resume();
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.value = freq;
  g.gain.setValueAtTime(.4, t); g.gain.exponentialRampToValueAtTime(.001, t + ms / 1000);
  o.connect(g); g.connect(ac.destination); o.start(); o.stop(t + ms / 1000);
}
async function awake(on) {
  try { if (on && !wake) { wake = await navigator.wakeLock?.request('screen'); wake?.addEventListener('release', () => { wake = null; }); }
    else if (!on) { await wake?.release(); wake = null; } } catch { wake = null; }
}

export function openTimer(phases, loud, onClose, end3 = ['Session done', 'Shake out. Now log how it felt.', 'Log it']) {
  const el = $('#timer'), app = [$('#view'), $('#tabs')]; let i = 0, left = phases[0].seconds * 1000, end = 0, on = false, last = 0, tick;
  el.innerHTML = `<button class="x" data-t="close">Close</button><div><h2 aria-live="assertive"></h2><p></p></div>
    <div class="t3"><div class="num" role="timer"></div></div><div class="bar"><i></i></div>
    <div class="ctl"><button data-t="back">Back</button><button class="main" data-t="go"></button><button data-t="skip">Skip</button></div>`;
  el.hidden = false; app.forEach(x => { x.inert = true; });
  const show3d = gripHold($('.t3', el));
  const finished = () => i >= phases.length;
  function draw() {
    const p = phases[i], kind = finished() ? 'rest' : p.kind; el.className = kind;
    const h = finished() ? end3[0] : p.title ? p.title : kind === 'hold' ? `Hold: ${p.label.toLowerCase()}` : p.label; if ($('h2', el).textContent !== h) $('h2', el).textContent = h;
    const next = phases[i + 1];
    $('p', el).textContent = finished() ? end3[1] : p.detail || (next ? next.detail : '');
    $('.num', el).textContent = finished() ? '✓' : Math.max(0, Math.ceil(left / 1000));
    $('.bar i', el).style.width = 100 * i / phases.length + '%';
    $('.main', el).textContent = finished() ? end3[2] : on ? 'Pause' : 'Start';
    show3d(kind, finished() ? 0 : 1 - left / (p.seconds * 1000));
  }
  function go(n) {
    i = Math.max(0, Math.min(phases.length, n)); last = 0;
    if (finished()) { on = false; awake(false); beep(660, 900); }
    else { left = phases[i].seconds * 1000; end = Date.now() + left; if (on) beep(phases[i].kind === 'hold' ? 880 : 440, 450); }
    draw();
  }
  function pause() { if (on) { left = Math.max(1, end - Date.now()); on = false; awake(false); draw(); } }
  const hidden = () => { if (document.hidden) pause(); };              // never count a hold you cannot see
  document.addEventListener('visibilitychange', hidden);
  tick = setInterval(() => {
    if (!on) return; left = end - Date.now(); if (left <= 0) return go(i + 1);
    const s = Math.ceil(left / 1000); if (s <= 3 && s !== last) { last = s; beep(600, 110); } draw();
  }, 80);
  function close() { clearInterval(tick); awake(false); document.removeEventListener('visibilitychange', hidden); el.onclick = null; stop();
    el.hidden = true; el.innerHTML = ''; app.forEach(x => { x.inert = false; }); onClose(finished()); }
  el.onclick = e => {
    const a = e.target.closest('[data-t]')?.dataset.t; if (!a) return;
    if (a === 'close' || (a === 'go' && finished())) return close();
    if (a === 'back') go(i - 1);
    if (a === 'skip') go(i + 1);
    if (a === 'go') { if (on) pause(); else { sound(loud); on = true; end = Date.now() + left; awake(true); draw(); } }
  };
  draw(); el.tabIndex = -1; el.focus({ preventScroll: true });
}

let restTick;
export function closeRest() { clearInterval(restTick); $('#restbar').hidden = true; document.body.classList.remove('rested'); awake(false); }
export function openRest(loud) {
  const el = $('#restbar'); let end = 0, last = 0; clearInterval(restTick); el.hidden = false; document.body.classList.add('rested');
  el.innerHTML = '<b role="timer">Rest</b><button data-s="90">1:30</button><button data-s="120">2:00</button><button data-s="180">3:00</button><button data-s="0" aria-label="Close rest timer">✕</button>';
  el.onclick = e => { const s = e.target.closest('[data-s]')?.dataset.s; if (s === undefined) return; if (s === '0') return closeRest(); sound(loud); end = Date.now() + s * 1000; awake(true); };
  restTick = setInterval(() => { if (!end) return; const s = Math.ceil((end - Date.now()) / 1000);
    if (s <= 0) { end = 0; $('b', el).textContent = 'Go'; beep(880, 500); awake(false); return; }
    if (s <= 3 && s !== last) { last = s; beep(600, 110); } $('b', el).textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 150);
}
