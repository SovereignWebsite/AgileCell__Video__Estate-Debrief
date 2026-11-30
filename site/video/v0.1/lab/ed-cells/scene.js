// The cells: one chip per agile cell in the estate, with its status (a dot and the word, so colour never carries it
// alone) and the latest version of its film when it has one. A count by status sits above the grid. All from estate.json cells.
import { C, component, headline, text, rrect, measure, ease, win, fmt, source } from '../ed-kit/kit.js';

const dot = (s) => (s === 'active' ? C.mint : s === 'forming' ? C.teal : C.dim);
const ver = (v) => (typeof v === 'string' && /\d/.test(v) ? v.replace(/^[^\d]*/, '').split('.').map((x) => parseInt(x, 10) || 0) : null);
const cmpVer = (a, b) => { const x = ver(a) || [-1], y = ver(b) || [-1]; for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] ?? 0) - (y[i] ?? 0); if (d) return d; } return 0; };
const latest = (films) => (Array.isArray(films) ? films.filter((f) => f && f.version) : []).sort((a, b) => cmpVer(b.version, a.version))[0];

const S = component({
  id: 'ed-cells', title: 'The cells at work', seconds: 14,
  beat: 'Every agile cell in the estate as a chip: its status, and the latest version of its film if it has one.',
}, (c, F, t, D) => {
  const U = F.U, cells = Array.isArray(D.cells) ? D.cells.filter(Boolean) : [], n = cells.length, hk = ease(win(t, 0, 0.8));
  const yh = headline(c, F, [String(n), n === 1 ? 'cell' : 'cells', 'at', 'work.'], String(n), F.top + 7 * U, { alpha: hk });
  // count by status, most common first
  const by = new Map(); cells.forEach((x) => { const s = x.phase || x.status || 'n/a'; by.set(s, (by.get(s) || 0) + 1); });
  let sx = F.x0; const sy = yh + 5 * U;
  [...by.entries()].sort((a, b) => b[1] - a[1]).forEach(([s, v]) => {
    const lab = `${fmt(v)} ${s}`, w = measure(c, lab, 2.8, U, 600);
    if (sx + w + 3 * U > F.x1) return;
    c.save(); c.globalAlpha = hk; c.fillStyle = dot(s); c.beginPath(); c.arc(sx + 0.9 * U, sy - 0.95 * U, 0.9 * U, 0, 7); c.fill(); c.restore();
    text(c, lab, sx + 2.6 * U, sy, { size: 2.8, weight: 600, color: C.ink, U, alpha: hk }); sx += w + 6 * U;
  });
  if (!n) { text(c, 'No cells in this reading (n/a).', F.x0, sy + 6 * U, { size: 3, color: C.dim, U }); source(c, F, 'estate.json cells, from each cell\'s cell.json'); return; }

  // grid: the most columns that keep a chip wide enough, rows at least 5 U tall
  // grid: the fewest columns (widest chips, longest titles) whose rows still fit, rows at least 4.3 U tall
  const gy = sy + 2.6 * U, gh = F.bottom - gy;
  let cols = 1; while (cols < 6 && (Math.ceil(n / cols) * 4.3 * U > gh || F.w / cols > (F.P ? 90 : 60) * U)) cols++;
  const rows = Math.ceil(n / cols), rh = Math.min(8 * U, gh / rows), gap = rh > 6 * U ? 1.2 * U : 0.7 * U;
  const cw = (F.w - gap * (cols - 1)) / cols, ch = rh - gap, bh = Math.min(3.2 * U, ch - 0.5 * U);
  const fs = Math.max(2.4, Math.min(2.9, ch / U * 0.62));
  cells.forEach((x, i) => {
    const ki = ease(win(t, 0.3 + i * (1.4 / n), 0.9 + i * (1.4 / n))), cx = F.x0 + (i % cols) * (cw + gap), cy = gy + Math.floor(i / cols) * rh;
    c.save(); c.globalAlpha = ki; rrect(c, cx, cy, cw, ch, ch * 0.3, 'rgba(255,255,255,0.05)', C.line, Math.max(1, 0.2 * U));
    c.fillStyle = dot(x.phase || x.status); c.beginPath(); c.arc(cx + 1.8 * U, cy + ch / 2, 0.8 * U, 0, 7); c.fill(); c.restore();
    const base = cy + ch / 2 + fs * U * 0.36; let right = cx + cw - 1.2 * U;
    const f = latest(x.films);
    if (f) {
      const bw = measure(c, f.version, 2.4, U, 700) + 1.6 * U;
      c.save(); c.globalAlpha = ki; rrect(c, right - bw, cy + ch / 2 - bh / 2, bw, bh, 0.8 * U, null, C.teal, Math.max(1, 0.2 * U)); c.restore();
      text(c, f.version, right - bw / 2, cy + ch / 2 + 0.85 * U, { size: 2.4, weight: 700, color: C.teal, U, align: 'center', alpha: ki });
      right -= bw + 1.2 * U;
    }
    const st = x.phase || x.status || 'n/a', sw = measure(c, st, 2.4, U, 500);
    text(c, st, right, base, { size: 2.4, weight: 500, color: C.dim, U, align: 'right', alpha: ki });
    right -= sw + 1.4 * U;
    text(c, x.title || x.name || 'n/a', cx + 3.4 * U, base, { size: fs, weight: 600, U, alpha: ki, max: right - cx - 3.4 * U });
  });
  source(c, F, 'estate.json cells, from each cell\'s cell.json and releases', hk);
});
export const meta = S.meta, create = S.create;
