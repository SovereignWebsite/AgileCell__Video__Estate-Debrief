// The cells: a count by phase (a dot and the word, so colour never carries it alone), then one chip per cell with its
// title, its phase and the latest version of its film when it has one. Two columns in landscape, one in portrait.
// A title that does not fit gives way to its first clause, then to its repository's short name. All from estate.json cells.
import { C, component, head, text, rrect, measure, ease, win, fmt, arr, FLOOR } from '../ed-kit/kit.js';

const phase = (x) => String(x.phase || x.status || 'n/a').replace(/\s*\(.*$/, '').trim() || 'n/a';
const ver = (v) => (typeof v === 'string' && /\d/.test(v) ? v.replace(/^[^\d]*/, '').split('.').map((x) => parseInt(x, 10) || 0) : null);
const cmpVer = (a, b) => { const x = ver(a) || [-1], y = ver(b) || [-1]; for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] ?? 0) - (y[i] ?? 0); if (d) return d; } return 0; };
const latest = (films) => arr(films).filter((f) => f && f.version).sort((a, b) => cmpVer(b.version, a.version))[0];
// a phase mark: filled mint for active, a mint ring for forming, filled dim for finished, a dim ring for anything else
function mark(c, s, x, y, r, U, a) {
  const fill = s === 'active' || s === 'finished', col = s === 'active' || s === 'forming' ? C.mint : C.dim;
  c.save(); c.globalAlpha = a; c.beginPath(); c.arc(x, y, fill ? r : r * 0.8, 0, 7);
  if (fill) { c.fillStyle = col; c.fill(); } else { c.strokeStyle = col; c.lineWidth = Math.max(1, 0.35 * U); c.stroke(); } c.restore();
}
function titleFor(c, x, size, U, room) {
  const full = String(x.title || x.name || 'n/a'), m = /^(.+?[?:])\s/.exec(full);
  const tries = [full, m ? m[1].replace(/:$/, '') : null, x.name ? String(x.name).split('__').pop().replace(/-/g, ' ') : null].filter(Boolean);
  return tries.find((s) => measure(c, s, size, U, 600) <= room) || tries[tries.length - 1];
}

const S = component({
  id: 'ed-cells', title: 'The cells at work', seconds: 9,
  beat: 'Every agile cell in the estate as a chip: its phase, and the latest version of its film if it has one.',
}, (c, F, t, D) => {
  const U = F.U, cells = arr(D.cells).filter(Boolean), n = cells.length, nw = fmt(n), fs = FLOOR, hk = ease(win(t, 0, 0.8));
  const archived = cells.filter((x) => /archiv/i.test(`${x.phase || ''} ${x.status || ''}`)).length;
  const yh = head(c, F, archived ? [nw, n === 1 ? 'cell,' : 'cells,', fmt(archived), 'archived.'] : [nw, n === 1 ? 'cell;' : 'cells;', 'archived', 'ones', 'left', 'out.'], nw, t); // story editor, round 2: not a finding
  if (!n) { text(c, 'No cells in this reading.', F.x0, yh + 9 * U, { size: fs, color: C.dim, U, weight: 500 }); return; }
  // count by phase, most common first, flowing onto a second line if it must
  const by = new Map(); cells.forEach((x) => by.set(phase(x), (by.get(phase(x)) || 0) + 1));
  const lh = fs * U * 1.25; let sx = F.x0, sy = yh + 6.4 * U;
  [...by.entries()].sort((a, b) => b[1] - a[1]).forEach(([s, v]) => {
    const lab = `${fmt(v)} ${s}`, w = 2.6 * U + measure(c, lab, fs, U, 600);
    if (sx > F.x0 && sx + w > F.x1) { sx = F.x0; sy += lh; }
    mark(c, s, sx + 0.9 * U, sy - fs * U * 0.34, 0.9 * U, U, hk);
    text(c, lab, sx + 2.6 * U, sy, { size: fs, weight: 600, U, alpha: hk }); sx += w + 4.4 * U;
  });
  // the grid: chips at least one floor line tall; any that cannot fit are counted in the last chip as "+K more"
  const gy = sy + 2 * U, gh = F.bottom - gy, cols = F.P ? 1 : 2, gap = 0.5 * U, minH = fs * U * 1.24 + gap;
  const cap = Math.max(1, Math.floor(gh / minH)) * cols, more = n > cap ? n - (cap - 1) : 0, shown = more ? cells.slice(0, cap - 1) : cells;
  const slots = shown.length + (more ? 1 : 0), rows = Math.ceil(slots / cols), rh = Math.min(8 * U, gh / rows), ch = rh - gap;
  const cg = 3 * U, cw = (F.w - cg * (cols - 1)) / cols;
  const phW = Math.max(...shown.map((x) => measure(c, phase(x), fs, U, 500)));
  const bW = Math.max(0, ...shown.map((x) => { const f = latest(x.films); return f ? measure(c, f.version, fs, U, 700) + 1.6 * U : 0; }));
  shown.forEach((x, i) => {
    const ki = ease(win(t, 0.3 + i * (1.4 / slots), 0.9 + i * (1.4 / slots))), cx = F.x0 + Math.floor(i / rows) * (cw + cg), cy = gy + (i % rows) * rh;
    c.save(); c.globalAlpha = ki; rrect(c, cx, cy, cw, ch, Math.min(ch * 0.3, 1.4 * U), 'rgba(255,255,255,0.05)', C.line, Math.max(1, 0.2 * U)); c.restore();
    const s = phase(x), mid = cy + ch / 2, base = mid + fs * U * 0.36;
    mark(c, s, cx + 1.9 * U, mid, 0.8 * U, U, ki);
    let right = cx + cw - 1.2 * U;
    const f = latest(x.films);
    if (bW) {
      if (f) {
        const bw = bW, bh = Math.min(ch - 0.4 * U, fs * U * 1.15);
        c.save(); c.globalAlpha = ki; rrect(c, right - bw, mid - bh / 2, bw, bh, 0.8 * U, null, C.mint, Math.max(1, 0.2 * U)); c.restore();
        text(c, f.version, right - bw / 2, base, { size: fs, weight: 700, color: C.mint, U, align: 'center', alpha: ki });
      }
      right -= bW + 1.6 * U;
    }
    text(c, s, right - phW, base, { size: fs, weight: 500, color: C.dim, U, alpha: ki });
    right -= phW + 1.6 * U;
    const room = right - (cx + 3.6 * U);
    text(c, titleFor(c, x, fs, U, room), cx + 3.6 * U, base, { size: fs, weight: 600, U, alpha: ki, max: room });
  });
  if (more) {
    const i = shown.length, cx = F.x0 + Math.floor(i / rows) * (cw + cg), cy = gy + (i % rows) * rh;
    text(c, `+${fmt(more)} more`, cx + 3.6 * U, cy + ch / 2 + fs * U * 0.36, { size: fs, weight: 700, color: C.mint, U, alpha: ease(win(t, 1.6, 2.2)) });
  }
});
export const meta = S.meta, create = S.create;
