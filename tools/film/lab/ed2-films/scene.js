// v0.10, the films: each cell's films, grouped by title, slide out of their cell's hexagon into a grid of film strips,
// one frame per version, the latest version on a badge counting up. The map stays faint behind.
// By cl-1.productions.estate-debrief (an AI agent).
import { C, component, head, text, wrap, measure, rrect, ease, win, fmt, arr, FLOOR } from '../ed-kit/kit.js';
import { mapFor, drawMap, fadeIn, strip, vcmp } from '../ed-map/layout.js';

// a title that fits w at the floor: whole when it fits, else its first clause, else wrapped (never an ellipsis)
function fitTitle(c, s, U, w) {
  if (measure(c, s, FLOOR, U, 650) <= w) return [s];
  const first = String(s).split(/[:,;(]| - /)[0].trim(); if (first && measure(c, first, FLOOR, U, 650) <= w) return [first];
  return wrap(c, first || s, FLOOR, U, w, { weight: 650 }).slice(0, 2);
}

const S = component({
  id: 'ed2-films', title: 'The films: every cell\'s films and their versions', seconds: 6,
  beat: 'Film strips slide out of their cells, one frame per version, the latest version on each badge.',
}, (c, F, t, D) => {
  const U = F.U, L = mapFor(D, F);
  // one item per (cell, title): its versions in order
  const items = [];
  L.cells.forEach((h) => { const by = new Map(); arr(h.cell?.films).forEach((f) => { const k = String(f?.title ?? h.cell?.title ?? 'untitled'); if (!by.has(k)) by.set(k, []); by.get(k).push(f); });
    by.forEach((fs, title) => items.push({ h, title, vs: fs.map((f) => f?.version).filter(Boolean).sort(vcmp), n: fs.length })); });
  items.sort((a, b) => b.n - a.n || a.title.localeCompare(b.title));
  const N = items.length, M = items.reduce((a, x) => a + x.n, 0);
  drawMap(c, F, L, t, { alpha: 0.28, films: 1, labels: 0 });
  const yh = head(c, F, [fmt(N), N === 1 ? 'film' : 'films', 'in', fmt(M), M === 1 ? 'version' : 'versions'], null, t);
  // the grid
  const cols = F.P ? 2 : 3, rows = Math.ceil(N / cols) || 1, gx = 2.6 * U, gy = (F.P ? 2.2 : 1.6) * U;
  const y0 = yh + (F.P ? 5 : 4.4) * U, sw = (F.w - gx * (cols - 1)) / cols, sh = Math.min((F.bottom - 0.5 * U - y0 - gy * (rows - 1)) / rows, 16 * U);
  const three = sh >= 12 * U, lh = FLOOR * U * 1.15;
  items.forEach((it, i) => {
    const p = ease(win(t, 0.5 + i * 0.14, 1.5 + i * 0.14)); if (p <= 0) return;
    const tx = F.x0 + (i % cols) * (sw + gx), ty = y0 + Math.floor(i / cols) * (sh + gy);
    const title = fitTitle(c, it.title, U, sw), tH = title.length * lh;
    // count-up of the frames once the strip has landed
    const lit = Math.max(1, Math.round(it.n * ease(win(t, 1.3 + i * 0.14, 2.4 + i * 0.14)))), ver = it.vs[lit - 1] || it.vs[it.vs.length - 1] || 'n/a';
    const badge = ver, bw = measure(c, badge, FLOOR, U, 750) + 2 * U, cnt = `${fmt(it.n)} ${it.n === 1 ? 'version' : 'versions'}`, cw = measure(c, cnt, FLOOR, U, 500) + 1.4 * U;
    const rowY = ty + tH + 0.7 * U, stripH = Math.min(three ? sh - tH - lh - 1.6 * U : sh - tH - 1 * U, 5.6 * U), stripW = sw - bw - 1.2 * U - (three ? 0 : cw);
    // flying: from the cell's hexagon, small, to its slot
    const fx = it.h.x + (tx - it.h.x) * p, fy = it.h.y + (rowY - it.h.y) * p, k = 0.15 + 0.85 * p;
    c.save(); c.translate(fx, fy); c.scale(k, k); strip(c, 0, 0, stripW, stripH, { frames: it.n, lit, alpha: clampA(p * 1.5) }); c.restore();
    const ta = ease(win(p, 0.8, 1)); if (ta <= 0) return;
    title.forEach((s, j) => text(c, s, tx, ty + lh * (j + 0.8), { size: FLOOR, U, weight: 650, color: C.ink, alpha: ta }));
    const bx = tx + stripW + 1.2 * U; rrect(c, bx, rowY + stripH / 2 - 2.3 * U, bw, 4.6 * U, 2.3 * U, null, C.mint, Math.max(1, 0.25 * U));
    text(c, badge, bx + bw / 2, rowY + stripH / 2 + FLOOR * U * 0.36, { size: FLOOR, U, weight: 750, color: C.mint, align: 'center', alpha: ta });
    if (three) text(c, cnt, tx, rowY + stripH + lh * 0.95, { size: FLOOR, U, weight: 500, color: C.dim, alpha: ta });
    else text(c, cnt, bx + bw + 1.4 * U, rowY + stripH / 2 + FLOOR * U * 0.36, { size: FLOOR, U, weight: 500, color: C.dim, alpha: ta });
  });
  fadeIn(c, F, t);
});
const clampA = (v) => Math.max(0, Math.min(1, v));
export const meta = S.meta, create = S.create;
