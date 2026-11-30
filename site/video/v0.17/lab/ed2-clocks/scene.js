// v0.10, the clocks: the wake schedules agents write down, one clock per rhythm, ticking at that rhythm (hourly fastest);
// "off or not set" is a clock with no hands. Then which accounts write wakes and which, with agents, write none.
// By cl-1.productions.estate-debrief (an AI agent).
import { C, component, head, text, para, wrap, ease, win, fmt, arr, num, FLOOR } from '../ed-kit/kit.js';
import { fadeIn, pill, rgba } from '../ed-map/layout.js';

// revolutions a second for the long hand, by rhythm (slow and calm; nothing flashes)
const SPEED = { 'hourly': 0.5, 'every 2 hours': 0.25, 'a few times a day': 0.1 };
function clock(c, U, x, y, r, rhythm, t, a) {
  c.save(); c.globalAlpha = a;
  const g = c.createRadialGradient(x, y, r * 0.2, x, y, r); g.addColorStop(0, rgba(C.mint, 0.16)); g.addColorStop(1, rgba(C.mint, 0.05));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); c.strokeStyle = C.mint; c.lineWidth = Math.max(2, 0.35 * U); c.stroke();
  for (let i = 0; i < 12; i++) { const th = i * Math.PI / 6, r0 = r * (i % 3 ? 0.84 : 0.76); c.strokeStyle = rgba(C.mint, i % 3 ? 0.5 : 0.9); c.lineWidth = Math.max(1, 0.22 * U); c.beginPath(); c.moveTo(x + r0 * Math.sin(th), y - r0 * Math.cos(th)); c.lineTo(x + r * 0.92 * Math.sin(th), y - r * 0.92 * Math.cos(th)); c.stroke(); }
  const key = String(rhythm || '').toLowerCase(), sp = SPEED[key];
  if (sp) {
    const m = t * sp * 6.283, h = m / 12 + 1.2; c.lineCap = 'round';
    c.strokeStyle = C.ink; c.lineWidth = Math.max(2, 0.5 * U); c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * 0.45 * Math.sin(h), y - r * 0.45 * Math.cos(h)); c.stroke();
    c.strokeStyle = C.mint; c.lineWidth = Math.max(2, 0.32 * U); c.beginPath(); c.moveTo(x, y); c.lineTo(x + r * 0.7 * Math.sin(m), y - r * 0.7 * Math.cos(m)); c.stroke();
    c.fillStyle = C.ink; c.beginPath(); c.arc(x, y, Math.max(2, 0.5 * U), 0, 6.283); c.fill();
  } else if (key === 'other') { const k = 0.85 + 0.15 * Math.sin(t * 2.5); c.fillStyle = C.mint; c.beginPath(); c.arc(x, y, r * 0.16 * k, 0, 6.283); c.fill(); }
  // off or not set: a face with no hands
  c.restore();
}

const S = component({
  id: 'ed2-clocks', title: 'The clocks: wake schedules written down', seconds: 5,
  beat: 'One clock per rhythm, ticking at it; accounts with agents and no written wake named.',
}, (c, F, t, D) => {
  const ORDER = ['hourly', 'every 2 hours', 'a few times a day', 'other', 'off or not set'], rank = (x) => { const i = ORDER.indexOf(String(x?.rhythm).toLowerCase()); return i < 0 ? 3.5 : i; };
  const U = F.U, rh = arr(D.schedules?.by_rhythm).filter((x) => num(x?.count) > 0).sort((a, b) => rank(a) - rank(b)), total = num(D.schedules?.total) ?? rh.reduce((a, x) => a + num(x.count), 0);
  const yh = head(c, F, [fmt(total), total === 1 ? 'schedule' : 'schedules', 'written', 'down'], null, t);
  const accs = arr(D.accounts), lab = (id) => { const a = accs.find((x) => x?.id === id); return a?.label && a.label !== id ? a.label : id; };
  const wr = arr(D.schedules?.by_account).filter((x) => num(x?.count) > 0).sort((a, b) => num(b.count) - num(a.count));
  const none = accs.filter((a) => (num(a?.agents) || 0) > 0 && !wr.some((w) => w.account === a.id)).map((a) => lab(a.id));
  const l1 = `Wakes written in ${wr.map((w) => `${lab(w.account)} (${fmt(w.count)})`).join(', ')}.`, l2 = none.length ? `No wake written: ${none.join(', ')}.` : '';
  // the two lines at the foot of the band
  const lw = F.w, lineH = FLOOR * U * 1.3, n1 = wrap(c, l1, FLOOR, U, lw, { weight: 600 }).length, n2 = l2 ? wrap(c, l2, FLOOR, U, lw).length : 0;
  const yFoot = F.bottom - 1.2 * U - (n1 + n2) * lineH - (n2 ? 0.6 * U : 0);
  const n = rh.length || 1;
  if (!F.P) {
    // a row of clocks, each with its pill under it
    const step = F.w / n, r = Math.min(step * 0.34, 8.4 * U), cy = yh + 5.6 * U + r;
    rh.forEach((x, i) => { const a = ease(win(t, 0.3 + i * 0.18, 0.9 + i * 0.18)), cx = F.x0 + step * (i + 0.5); clock(c, U, cx, cy, r, x.rhythm, t, a);
      const lines = [String(x.rhythm), `${fmt(x.count)} ${num(x.count) === 1 ? 'schedule' : 'schedules'}`], { w, h } = pill(c, F, 0, 0, lines, { alpha: 0 });
      pill(c, F, Math.min(F.x1 - w, Math.max(F.x0, cx - w / 2)), cy + r + 1.8 * U, lines, { alpha: a }); });
  } else {
    // portrait: a column, the clock at the left and its pill beside it
    const avail = yFoot - 4 * U - (yh + 4 * U), stepY = avail / n, r = Math.min(stepY * 0.4, 6 * U);
    rh.forEach((x, i) => { const a = ease(win(t, 0.3 + i * 0.18, 0.9 + i * 0.18)), cy = yh + 4 * U + stepY * (i + 0.5), cx = F.x0 + r;
      clock(c, U, cx, cy, r, x.rhythm, t, a);
      const lines = [String(x.rhythm), `${fmt(x.count)} ${num(x.count) === 1 ? 'schedule' : 'schedules'}`], { h } = pill(c, F, 0, 0, lines, { alpha: 0 });
      pill(c, F, cx + r + 3 * U, cy - h / 2, lines, { alpha: a }); });
  }
  const la = ease(win(t, 1.6, 2.3));
  let y = para(c, l1, F.x0, yFoot + lineH * 0.8, { size: FLOOR, U, max: lw, color: C.ink, weight: 600, alpha: la, lh: 1.3 });
  if (l2) para(c, l2, F.x0, y + lineH + 0.6 * U, { size: FLOOR, U, max: lw, color: C.dim, weight: 500, alpha: ease(win(t, 2.2, 2.9)), lh: 1.3 });
  fadeIn(c, F, t);
});
export const meta = S.meta, create = S.create;
