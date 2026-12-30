// Templates that escape everything by default, plus shared form pieces and charts.
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = s => String(s).replace(/[&<>"']/g, x => `&#${x.charCodeAt(0)};`);
const val = v => v instanceof Safe ? v.s : Array.isArray(v) ? v.map(val).join('') : v == null || v === false ? '' : esc(v);
export const h = (parts, ...vals) => new Safe(parts.reduce((o, p, i) => o + val(vals[i - 1]) + p));
export const kg = n => String(Math.round(n * 100) / 100);

export const slide = (name, label, v, min = 0, max = 10) => h`<label class="slide"><span>${label}<output>${v}</output></span>
  <input type="range" name="${name}" min="${min}" max="${max}" step="1" value="${v}"></label>`;
export const step = (name, label, v, by = 1, min = 0, max = 500) => h`<div class="step"><label for="f-${name}">${label}</label><div>
  <button type="button" data-act="step" data-by="${-by}" aria-label="Less: ${label}">−</button>
  <input id="f-${name}" name="${name}" inputmode="decimal" autocomplete="off" value="${kg(v)}" data-min="${min}" data-max="${max}">
  <button type="button" data-act="step" data-by="${by}" aria-label="More: ${label}">+</button></div></div>`;
export const chips = (name, label, opts, chosen, { multi = false, scroll = false, sign = false } = {}) => h`<div role="group" aria-label="${label}" class="chips ${scroll ? 'scroll' : ''}">
  ${opts.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return h`<button type="button" class="chip ${sign ? 'sign' : ''}" data-act="chip" data-name="${name}" data-v="${v}" ${multi ? h`data-multi="1"` : ''} aria-pressed="${multi ? chosen.includes(v) : chosen === v}">${t}</button>`; })}</div>`;
export const pick = (name, label, opts, v) => h`<label>${label}<select class="field" name="${name}">${opts.map(o => h`<option ${o === v ? h`selected` : ''}>${o}</option>`)}</select></label>`;
export const tick = (name, label, on) => h`<label class="tick"><input type="checkbox" name="${name}" ${on ? h`checked` : ''}>${label}</label>`;

/* ---------- charts ---------- */
export const plots = new Map();
const W = 330, H = 190, L = 40, B = 24, TT = 10;
const table = (head, rows) => h`<details><summary>See the numbers</summary><div class="scrollx"><table><tr>${head.map(x => h`<th scope="col">${x}</th>`)}</tr>${rows.map(r => h`<tr>${r.map(x => h`<td>${x}</td>`)}</tr>`)}</table></div></details>`;
function ticks(lo, hi, whole) {
  const span = hi - lo || 1, raw = span / 4, p = 10 ** Math.floor(Math.log10(raw)); let s = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= raw); if (whole) s = Math.max(1, Math.round(s));
  const out = []; for (let v = Math.floor(lo / s) * s; ; v += s) { out.push(Math.round(v * 100) / 100); if (v >= hi) break; } return out;
}
/** series: [{name,color,dash,y:[]}] ; x: labels ; yText: value -> text */
export function lines(id, x, series, unit, { yText = kg, whole = false } = {}) {
  const all = series.flatMap(s => s.y), t = ticks(Math.min(...all) - (whole ? 1 : 0), Math.max(...all) + (whole ? 1 : 0), whole).filter(v => yText(v) != null), lo = t[0], hi = t.at(-1);
  const X = i => L + 8 + (x.length < 2 ? (W - L - 20) / 2 : i * (W - L - 20) / (x.length - 1)), Y = v => H - B - (v - lo) / (hi - lo || 1) * (H - B - TT);
  plots.set(id, { x: x.map((_, i) => X(i)), text: i => `${x[i]}: ` + series.map(s => `${series.length > 1 ? s.name + ' ' : ''}${yText(s.y[i])}${unit}`).join(', ') });
  const shown = x.length < 2 ? [0] : [0, x.length - 1];
  return h`${series.length > 1 ? h`<div class="key">${series.map(s => h`<span><i style="color:${s.color};border-top-style:${s.dash ? 'dashed' : 'solid'}"></i>${s.name}</span>`)}</div>` : ''}
  <svg class="chart" data-plot="${id}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart. The numbers are in the table below.">
  ${t.map(v => h`<line x1="${L}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e6e6e6"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${yText(v)}</text>`)}
  ${shown.map(i => h`<text x="${X(i)}" y="${H - 5}" text-anchor="${x.length < 2 ? 'middle' : i ? 'end' : 'start'}">${x[i]}</text>`)}
  <line class="cross" y1="${TT}" y2="${H - B}" stroke="#999" visibility="hidden"/>
  ${series.map(s => h`<polyline fill="none" stroke="${s.color}" stroke-width="2" ${s.dash ? h`stroke-dasharray="5 4"` : ''} points="${s.y.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}"/>
    ${s.y.map((v, i) => h`<circle cx="${X(i)}" cy="${Y(v)}" r="4.5" fill="${s.color}" stroke="#fff" stroke-width="2"/>`)}`)}</svg>
  <p class="read" id="read-${id}">Latest: ${plots.get(id).text(x.length - 1)}</p>
  ${table(['Date', ...series.map(s => s.name)], x.map((d, i) => [d, ...series.map(s => yText(s.y[i]) + unit)]))}`;
}
export function bars(id, x, y, unit) {
  const t = ticks(0, Math.max(...y, 1)), hi = t.at(-1), slot = (W - L) / Math.max(4, x.length), bw = Math.min(26, slot * .6), X = i => L + slot * (i + .5), Y = v => H - B - v / hi * (H - B - TT);
  plots.set(id, { x: x.map((_, i) => X(i)), text: i => `Week of ${x[i]}: ${y[i]}${unit}` });
  return h`<svg class="chart" data-plot="${id}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar chart. The numbers are in the table below.">
  ${t.map(v => h`<line x1="${L}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e6e6e6"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`)}
  <line class="cross" y1="${TT}" y2="${H - B}" stroke="#999" visibility="hidden"/>
  ${y.map((v, i) => { const q = Math.min(4, H - B - Y(v)), a = X(i) - bw / 2; return v > 0 && h`<path fill="#257de0" d="M${a},${H - B}V${Y(v) + q}q0,${-q} ${q},${-q}h${bw - 2 * q}q${q},0 ${q},${q}V${H - B}z"/>`; })}
  ${x.map((d, i) => (i === 0 || i === x.length - 1) && h`<text x="${X(i)}" y="${H - 5}" text-anchor="middle">${d}</text>`)}</svg>
  <p class="read" id="read-${id}">${plots.get(id).text(x.length - 1)}</p>${table(['Week', 'Load'], x.map((d, i) => [d, y[i]]))}`;
}
export function touchPlot(e) {
  const svg = e.target.closest?.('[data-plot]'); if (!svg) return; const p = plots.get(svg.dataset.plot), b = svg.getBoundingClientRect(), at = (e.clientX - b.left) / b.width * W;
  let i = 0; p.x.forEach((v, k) => { if (Math.abs(v - at) < Math.abs(p.x[i] - at)) i = k; });
  document.getElementById('read-' + svg.dataset.plot).textContent = p.text(i);
  const c = svg.querySelector('.cross'); c.setAttribute('x1', p.x[i]); c.setAttribute('x2', p.x[i]); c.setAttribute('visibility', 'visible');
}
