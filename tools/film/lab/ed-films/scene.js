// The films the cells made: a film is one title in a cell, and each entry the cell lists is one of its versions.
// One row per film, most versions first: title, latest version, status word (anything in brackets left out) and the
// number of versions; the cell only when it differs from the title. Rows that do not fit are counted as "+K more".
import { C, component, head, text, wrap, rrect, measure, ease, win, fmt, arr, FLOOR } from '../ed-kit/kit.js';

const ver = (v) => (typeof v === 'string' && /\d/.test(v) ? v.replace(/^[^\d]*/, '').split('.').map((x) => parseInt(x, 10) || 0) : null);
const cmpVer = (a, b) => { const x = ver(a) || [-1], y = ver(b) || [-1]; for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] ?? 0) - (y[i] ?? 0); if (d) return d; } return 0; };
const word = (s) => String(s ?? 'n/a').replace(/\s*\([^)]*\)?/g, ' ').replace(/\s+/g, ' ').trim() || 'n/a';
const vers = (k) => `${fmt(k)} ${k === 1 ? 'version' : 'versions'}`;

const S = component({
  id: 'ed-films', title: 'The films the cells made', seconds: 9,
  beat: 'Every film in the estate, most versions first: its latest version, where it stands and how many versions it has had.',
}, (c, F, t, D) => {
  const U = F.U, fs = FLOOR, lh = fs * U * 1.22;
  const films = arr(D.cells).filter(Boolean).flatMap((x) => {
    const by = new Map(), cell = x.title || x.name || 'n/a';
    for (const f of arr(x.films).filter(Boolean)) { const k = f.title || cell; by.set(k, [...(by.get(k) || []), f]); }
    return [...by.entries()].map(([title, vs]) => { const last = [...vs].sort((a, b) => cmpVer(b.version, a.version))[0];
      return { title, version: last.version || 'n/a', status: word(last.status), versions: vs.length, cell: cell === title ? '' : cell }; });
  }).sort((a, b) => (b.versions - a.versions) || cmpVer(b.version, a.version));
  const n = films.length, nv = films.reduce((s, f) => s + f.versions, 0), nw = fmt(n), vw = fmt(nv);
  const yh = head(c, F, [nw, n === 1 ? 'film' : 'films', 'in', vw, nv === 1 ? 'version.' : 'versions.'], vw, t);
  if (!n) { text(c, 'No films in this reading yet.', F.x0, yh + 9 * U, { size: fs, color: C.dim, U, weight: 500 }); return; }
  // fixed columns for badge, status and count, sized to their longest entry
  const bW = Math.max(...films.map((f) => measure(c, f.version, fs, U, 700))) + 1.6 * U;
  const sW = Math.max(...films.map((f) => measure(c, f.status, fs, U, 500))), vW = Math.max(...films.map((f) => measure(c, vers(f.versions), fs, U, 500)));
  const anyCell = films.some((f) => f.cell), g = 3 * U;
  // landscape: title | cell | badge | status | versions; portrait: title and badge, then status, versions (and cell) under it
  // landscape packs the columns from the left: the title column is as wide as the longest title (wrapping only past the room)
  const fixed = bW + sW + vW + 3 * g, longT = Math.max(...films.map((f) => measure(c, f.title, fs, U, 700))), longC = anyCell ? Math.max(...films.map((f) => measure(c, f.cell, fs, U, 500))) : 0;
  const titleW = F.P ? F.w - bW - g : Math.min(longT, (F.w - fixed - (anyCell ? g : 0)) * (anyCell ? 0.6 : 1));
  const cellX = F.x0 + titleW + g, cellW = F.P ? F.w : anyCell ? Math.min(longC, F.w - fixed - g - titleW) : 0;
  const bxL = F.x0 + titleW + (anyCell ? g + cellW : 0) + g, sxL = bxL + bW + g, vxL = sxL + sW + g + vW; // landscape columns
  const layout = (f) => { const tl = wrap(c, f.title, fs, U, titleW, { weight: 700, lines: 2 }), cl = !F.P && f.cell ? wrap(c, f.cell, fs, U, cellW, { weight: 500, lines: 2 }) : [];
    return { tl, cl, nl: F.P ? tl.length + 1 : Math.max(tl.length, cl.length) }; };
  const L = films.map(layout), top = yh + 4 * U, minPad = 1.4 * U;
  let k = n; const need = (m, extra) => L.slice(0, m).reduce((s, l) => s + l.nl * lh + minPad, 0) + (extra ? lh + minPad : 0);
  while (k > 1 && need(k, k < n) > F.bottom - top) k--;
  const more = n - k, pad = Math.min(4.4 * U, (F.bottom - top - need(k, more > 0) + k * minPad + (more ? minPad : 0)) / (k + (more ? 1 : 0)));
  let y = top;
  films.slice(0, k).forEach((f, i) => {
    const ki = ease(win(t, 0.3 + i * 0.16, 0.9 + i * 0.16)), { tl, cl, nl } = L[i], h = nl * lh + pad, b0 = y + pad / 2 + 0.8 * lh;
    if (i) { c.save(); c.globalAlpha = ki; c.strokeStyle = C.line; c.lineWidth = Math.max(1, 0.2 * U); c.beginPath(); c.moveTo(F.x0, y); c.lineTo(F.P ? F.x1 : vxL, y); c.stroke(); c.restore(); }
    tl.forEach((l, j) => text(c, l, F.x0, b0 + j * lh, { size: fs, weight: 700, U, alpha: ki, max: titleW }));
    const bx = F.P ? F.x1 - bW : bxL, bh = fs * U * 1.15;
    c.save(); c.globalAlpha = ki; rrect(c, bx, b0 - fs * U * 0.36 - bh / 2, bW, bh, 0.8 * U, null, C.mint, Math.max(1, 0.2 * U)); c.restore();
    text(c, f.version, bx + bW / 2, b0, { size: fs, weight: 700, color: C.mint, U, align: 'center', alpha: ki });
    const sc = /published|approved/.test(f.status) ? C.mint : C.dim;
    if (F.P) {
      const yl = b0 + tl.length * lh; let x = F.x0;
      const bits = [[f.status, sc], [vers(f.versions), C.dim], ...(f.cell ? [[f.cell, C.dim]] : [])];
      bits.forEach(([s, col], j) => { const w = text(c, (j ? ' · ' : '') + s, x, yl, { size: fs, weight: 500, color: j ? C.dim : col, U, alpha: ki, max: F.x1 - x }); x += w; });
    } else {
      cl.forEach((l, j) => text(c, l, cellX, b0 + j * lh, { size: fs, weight: 500, color: C.dim, U, alpha: ki, max: cellW }));
      text(c, f.status, sxL, b0, { size: fs, weight: 500, color: sc, U, alpha: ki });
      text(c, vers(f.versions), vxL, b0, { size: fs, weight: 500, color: C.dim, U, align: 'right', alpha: ki });
    }
    y += h;
  });
  if (more) text(c, `+${fmt(more)} more ${more === 1 ? 'film' : 'films'} on the debrief page`, F.x0, y + pad / 2 + 0.8 * lh, { size: fs, weight: 700, color: C.mint, U, alpha: ease(win(t, 1.6, 2.2)) });
});
export const meta = S.meta, create = S.create;
