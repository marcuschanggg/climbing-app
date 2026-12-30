// 3D: the week as a route on a climbing wall, and the hold shown in the timer.
import * as T from '../vendor/three.module.min.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORS = { hard: 0xff5a3c, easy: 0x25cf9b, fingers: 0xffc021, strength: 0xff8cc6, none: 0x8fa2f0 };
const ROUTE = [[-3.05, -1.05], [-2.2, .15], [-1.15, -.45], [-.25, .75], [.95, .2], [1.95, 1.3], [3.05, 1.95]];
let gl, live = null;

function renderer() {
  if (gl) return gl;
  gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  return gl;
}

function blob(r, seed) {
  const g = new T.SphereGeometry(r, 28, 20), p = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + .13 * Math.sin(v.x / r * 2.3 + seed) + .1 * Math.sin(v.y / r * 3.1 + seed * 2) + .06 * Math.cos(v.z / r * 4 + seed);
    v.multiplyScalar(k); v.x *= 1.22; v.z *= v.z < 0 ? .15 : .85;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
const mat = (color, roughness = .72) => new T.MeshStandardMaterial({ color, roughness });

function hold(r, seed, color) {
  const m = new T.Mesh(blob(r, seed), mat(color));
  m.castShadow = m.receiveShadow = true;
  const bolt = new T.Mesh(new T.CylinderGeometry(r * .15, r * .15, r * .1, 16), mat(0x1b2450, .4));
  bolt.rotation.x = Math.PI / 2; bolt.position.z = r * .84; m.add(bolt);
  return m;
}

function lights(scene) {
  scene.add(new T.HemisphereLight(0xffffff, 0x4a62e8, 1.7));
  const s = new T.DirectionalLight(0xfff3dd, 3); s.position.set(-5, 7, 8); s.castShadow = true;
  s.shadow.mapSize.set(1024, 1024); s.shadow.radius = 5; s.shadow.bias = -.0005; s.shadow.normalBias = .02;
  Object.assign(s.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 25 });
  scene.add(s);
}

function wallTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d');
  x.fillStyle = '#2b4bd8'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * .045})`; x.fillRect(Math.random() * 512, Math.random() * 512, 3 + Math.random() * 26, 2); }
  x.strokeStyle = '#1c36ab'; x.lineWidth = 4; x.strokeRect(0, 0, 512, 512);
  x.fillStyle = '#172c90'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(64 + i * 128, 64 + j * 128, 5.5, 0, 7); x.fill(); }
  const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(9, 7); t.colorSpace = T.SRGBColorSpace; return t;
}

/* A small climber seen from behind. Elbows and knees bend to reach their targets. */
function climber() {
  const g = new T.Group(), skin = mat(0xb97850), shirt = mat(0xffffff), legs = mat(0x141d4d), shoe = mat(0xffc021), hair = mat(0x2a1a14);
  const part = (geo, m) => { const o = new T.Mesh(geo, m); o.castShadow = true; g.add(o); return o; };
  const seg = (r, m) => part(new T.CapsuleGeometry(r, 1, 6, 12), m);
  const torso = part(new T.CapsuleGeometry(.23, .5, 8, 16), shirt), hips = part(new T.SphereGeometry(.225, 16, 12), legs),
    head = part(new T.SphereGeometry(.185, 20, 16), hair), bun = part(new T.SphereGeometry(.085, 12, 10), hair),
    bag = part(new T.CylinderGeometry(.09, .08, .18, 12), mat(0xff5a3c));
  const limbs = [0, 1, 2, 3].map(i => ({ a: seg(i < 2 ? .068 : .098, i < 2 ? skin : legs), b: seg(i < 2 ? .06 : .08, i < 2 ? skin : legs),
    end: part(new T.SphereGeometry(i < 2 ? .085 : .115, 12, 10), i < 2 ? skin : shoe) }));
  const Y = new T.Vector3(0, 1, 0), d = new T.Vector3(), mid = new T.Vector3(), n = new T.Vector3(), end = new T.Vector3();
  const put = (o, a, b) => { d.subVectors(b, a); const l = d.length(); o.position.copy(a).addScaledVector(d, .5);
    o.quaternion.setFromUnitVectors(Y, d.normalize()); o.scale.y = l / 1.15; };
  function reach(l, a, b, len, bend) {
    d.subVectors(b, a); const L = Math.min(d.length(), len * 1.995); d.normalize(); end.copy(a).addScaledVector(d, L);
    n.copy(bend).addScaledVector(d, -bend.dot(d)).normalize();
    mid.copy(a).addScaledVector(d, L / 2).addScaledVector(n, Math.sqrt(Math.max(0, len * len - L * L / 4)));
    const e = end.clone(), m = mid.clone(); put(l.a, a, m); put(l.b, m, e); l.end.position.copy(e);
  }
  const V = (x, y, z) => new T.Vector3(x, y, z);
  g.pose = (hands, feet, c, tilt) => {
    const at = (x, y, z) => V(x, y, z).applyAxisAngle(V(0, 0, 1), tilt).add(c);
    torso.position.copy(at(0, .14, 0)); torso.rotation.z = tilt; hips.position.copy(at(0, -.3, 0));
    head.position.copy(at(0, .8, .02)); bun.position.copy(at(0, .97, .1)); bag.position.copy(at(.04, -.24, .27));
    reach(limbs[0], at(-.23, .4, 0), hands[0], .52, V(-1, -.4, .5)); reach(limbs[1], at(.23, .4, 0), hands[1], .52, V(1, -.4, .5));
    reach(limbs[2], at(-.13, -.36, 0), feet[0], .56, V(-1, .5, .25)); reach(limbs[3], at(.13, -.36, 0), feet[1], .56, V(1, .5, .25));
  };
  return g;
}

function chalk(scene) {
  const N = 70, pos = new Float32Array(N * 3), vel = [], g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#fff0'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const m = new T.PointsMaterial({ size: .5, map: new T.CanvasTexture(cv), transparent: true, opacity: 0, depthWrite: false });
  const p = new T.Points(g, m); p.frustumCulled = false; scene.add(p); let life = 0;
  return { burst(x, y, z) { for (let i = 0; i < N; i++) { pos.set([x, y, z], i * 3); const a = Math.random() * 6.3, s = .4 + Math.random() * 2; vel[i] = [Math.cos(a) * s, Math.sin(a) * s + .5, Math.random() * 1.6]; } life = 1; },
    tick(dt) { if (life <= 0) { m.opacity = 0; return; } life -= dt * .75; for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { pos[i * 3 + k] += vel[i][k] * dt; vel[i][k] *= 1 - 2 * dt; } g.attributes.position.needsUpdate = true; m.opacity = Math.max(0, life) * .55; } };
}

const ease = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const pop = t => { t = Math.min(1, Math.max(0, t)); return t === 0 ? 0 : 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2; };

export function stop() {
  if (!live) return; cancelAnimationFrame(live.raf); live.ro.disconnect(); live.off?.();
  live.scene.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } });
  gl.domElement.remove(); live = null;
}

function run(box, scene, camera, fit, tick) {
  stop(); const r = renderer(); box.prepend(r.domElement); r.domElement.setAttribute('aria-hidden', 'true');
  const me = live = { scene, raf: 0 }; let last = performance.now(); const t0 = last;
  const draw = () => r.render(scene, camera);
  me.ro = new ResizeObserver(() => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    r.setSize(w, h, false); camera.aspect = w / h; fit(); camera.updateProjectionMatrix(); draw(); });
  me.ro.observe(box);
  const loop = now => { if (live !== me) return; me.raf = requestAnimationFrame(loop);
    if (document.hidden || now - last < 24) return;                       // about 30-40 frames a second is plenty
    const dt = Math.min(.05, (now - last) / 1000); last = now; tick((now - t0) / 1000, dt); draw(); };
  tick(calm ? 99 : 0, 0); if (!calm) me.raf = requestAnimationFrame(loop);
  me.redraw = () => { if (calm) { tick(99, 0); draw(); } };
  return me;
}

/** days: [{main, extra, done}], today: index, opts: {intro, celebrate, place(i,x,y)} */
export function wall(box, days, today, opts = {}) {
  try {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, .1, 60); lights(scene);
    const w = new T.Mesh(new T.PlaneGeometry(27, 21), new T.MeshStandardMaterial({ map: wallTexture(), roughness: .95 }));
    w.receiveShadow = true; scene.add(w);
    for (const [x, y, s, rot, col] of [[-3.9, 2.9, 1.7, .5, 0x3a5bea], [3.9, -2.5, 1.9, 2.2, 0x1e3ab8]]) {
      const v = new T.Mesh(new T.ConeGeometry(s, 1, 3), new T.MeshStandardMaterial({ color: col, roughness: .9, flatShading: true }));
      v.rotation.set(Math.PI / 2, rot, 0); v.position.set(x, y, .45); v.castShadow = v.receiveShadow = true; scene.add(v);
    }
    const chalked = new T.Color(0xf4f6ff);
    const holds = days.map((d, i) => {
      const g = new T.Group(), [x, y] = ROUTE[i], col = new T.Color(COLORS[d.main]); if (d.done) col.lerp(chalked, .7);
      const h = hold(d.main === 'none' ? .17 : .38, i * 1.7 + 1, col); h.rotation.z = i; g.add(h);
      if (d.extra) { const c2 = new T.Color(COLORS.strength); if (d.done) c2.lerp(chalked, .7); const e = hold(.2, i + 9, c2); e.position.set(.56, -.3, 0); g.add(e); }
      g.position.set(x, y, .06); scene.add(g); return g;
    });
    const man = climber(), dust = chalk(scene); scene.add(man);
    const from = ROUTE[Math.max(0, today - 1)], to = ROUTE[today];
    const V = (x, y, z) => new T.Vector3(x, y, z), mix = (k, dx, dy, z) => { const t = ease(k); return V(from[0] + (to[0] - from[0]) * t + dx, from[1] + (to[1] - from[1]) * t + dy, z + Math.sin(t * Math.PI) * .35); };
    let px = 0, tx = 0, puffed = false, cy = -.35;
    const move = e => { const b = box.getBoundingClientRect(); tx = (e.clientX - b.left) / b.width - .5; };
    box.addEventListener('pointermove', move); box.addEventListener('pointerdown', move);
    const start = opts.intro ? .75 : -9;
    const me = run(box, scene, camera, () => {
      const v = Math.tan(camera.fov * Math.PI / 360), z = Math.max(8.1 / 2 / (v * camera.aspect), 5.9 / 2 / v);
      const title = box.querySelector('.title'), H = box.clientHeight, clear = title ? title.offsetTop + title.offsetHeight : 0;
      const labelTop = H / 2 - (ROUTE[3][1] + .5 + .35) * H / (2 * v * z) - 36;     // keep the route below the day name
      cy = -.35 + Math.max(0, clear - labelTop) * 2 * v * z / H;
      camera.position.set(0, cy, z); camera.lookAt(0, cy, 0); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
      ROUTE.forEach(([x, y], i) => { const p = V(x, y + .44, .3).project(camera); opts.place?.(i, (p.x + 1) / 2 * box.clientWidth, (1 - p.y) / 2 * box.clientHeight); });
    }, (t, dt) => {
      holds.forEach((h, i) => { let s = opts.intro ? pop((t - i * .07) / .45) : 1; if (i === today && !days[i].done && t > 1.6 && !calm) s *= 1 + .045 * Math.sin(t * 3.2); h.scale.setScalar(Math.max(.001, s)); });
      const k = (t - start) / 1.5, sway = calm ? 0 : Math.sin(t * 1.25) * .055;
      let lift = 0;
      if (opts.celebrate) { const c = (t - .5) / 1.1; lift = calm ? 0 : Math.sin(Math.min(1, Math.max(0, c)) * Math.PI) * .5; if (!puffed && t > .5 && !calm) { puffed = true; dust.burst(to[0], to[1], .6); } }
      man.pose([mix((k - .3) * 2.2, -.17, .1, .42), mix(k * 2.2, .17, .1, .42)],
        [mix((k - .55) * 2.2, -.46, -2.12, .16), mix((k - .4) * 2.2, .38, -1.88, .16)],
        mix((k - .15) * 1.5, sway, -1.33 + lift, .5), -sway * 1.6);
      px += (tx - px) * Math.min(1, dt * 4); camera.position.x = px * 2.2; camera.lookAt(0, cy, 0); dust.tick(dt);
    });
    me.off = () => { box.removeEventListener('pointermove', move); box.removeEventListener('pointerdown', move); };
    return true;
  } catch (e) { console.warn('3D is off:', e.message); box.classList.add('no3d'); return false; }
}

/** The hold in the timer. Call the returned function with (kind, share done). */
export function gripHold(box) {
  try {
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, .1, 50); lights(scene);
    const h = new T.Mesh(blob(1.5, 2.4), mat(0xffc933, .6)), dust = chalk(scene); scene.add(h);
    let kind = 'rest', share = 0, squeeze = 0;
    run(box, scene, camera, () => { const v = Math.tan(Math.PI / 12); camera.position.set(0, 0, Math.max(4.4 / 2 / (v * camera.aspect), 4 / 2 / v)); camera.lookAt(0, 0, 0); },
      (t, dt) => { squeeze += ((kind === 'hold' ? .1 + share * .16 : 0) - squeeze) * Math.min(1, dt * 7 + (dt ? 0 : 1));
        const shake = kind === 'hold' ? Math.sin(t * 38) * .012 * share : 0, br = kind === 'rest' ? Math.sin(t * 1.6) * .03 : 0;
        h.scale.set(1 + squeeze * .7 + br, 1 - squeeze + br, 1); h.position.x = shake; h.rotation.z = Math.sin(t * .4) * .25; h.rotation.y = Math.sin(t * .55) * .3; dust.tick(dt); });
    const me = live;
    return (k, s) => { if (k !== kind && kind === 'hold' && !calm) dust.burst(0, 0, 1.4); kind = k; share = s; me.redraw(); };
  } catch (e) { console.warn('3D is off:', e.message); box.classList.add('no3d'); return () => {}; }
}
