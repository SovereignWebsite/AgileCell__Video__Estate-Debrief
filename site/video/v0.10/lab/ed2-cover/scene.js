// v0.10 cover: frame 0 is the payoff and is complete at t = 0 (no fade on the cover). The faint estate map with the ten
// asks as numbered amber nodes, and the headline with its count in amber, the biggest thing on the frame (inside the
// square crop in portrait). From 0.6 s, one floor-size line says when the estate was read.
// By cl-1.productions.estate-debrief (an AI agent).
import { C, component, para, ease, win, fmt, arr, FLOOR, FONT } from '../ed-kit/kit.js';
import { mapFor, drawMap, readAt } from '../ed-map/layout.js';

// the headline with its amber count set larger than every other word, wrapped to maxW; returns { top, bottom } baselines
function bigHead(c, F, words, accent, y, s, big, maxW) {
  const U = F.U, font = (z) => `700 ${Math.round(z * U)}px ${FONT}`, wd = (w, z) => { c.font = font(z); return c.measureText(w).width; };
  const rows = []; let cur = []; for (const w of words) { const tryW = [...cur, w].reduce((a, x, i) => a + (i ? wd(' ', s) : 0) + wd(x, x === accent ? big : s), 0); if (cur.length && tryW > maxW) { rows.push(cur); cur = [w]; } else cur.push(w); } rows.push(cur);
  let by = y; c.save(); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  rows.forEach((ws, li) => {
    const tall = ws.includes(accent); if (li) by += (tall ? big * 0.92 : s * 1.15) * U; else by += (tall ? big * 0.78 : s * 0.8) * U;
    let x = F.x0; ws.forEach((w, i) => { if (i) x += wd(' ', s); const z = w === accent ? big : s; c.font = font(z); c.fillStyle = w === accent ? C.amber : C.ink; c.fillText(w, x, by); x += c.measureText(w).width; });
  });
  c.restore(); return by;
}

const S = component({
  id: 'ed2-cover', title: 'Cover: the asks on the estate map', seconds: 8,
  beat: 'The payoff first: the asks waiting on Dinis as amber nodes over the faint estate map, the count the biggest thing.',
}, (c, F, t, D) => {
  const U = F.U, n = arr(D.waiting_on_dinis).length, nw = fmt(n);
  const yTop = F.P ? F.H * 0.23 : F.top + 1.5 * U, s = 7, big = F.P ? 15 : 14;
  const words = [nw, n === 1 ? 'ask' : 'asks', n === 1 ? 'waits' : 'wait', 'on', 'you', 'today.'];
  // measure the headline first (drawn invisibly), then set the map under it: the map sits below the words, never under them
  c.save(); c.globalAlpha = 0; const yb = bigHead(c, F, words, nw, yTop, s, big, F.w); c.restore();
  const by = yb + (F.P ? 4 : 3) * U, box = { x: F.x0, y: by, w: F.w, h: F.bottom - (F.P ? 8 : 7.5) * U - by };
  const L = mapFor(D, F, { box });
  drawMap(c, F, L, t, { alpha: 0.45, asks: n, numbers: true, askAlpha: 1 / 0.45 * 0.97 });
  bigHead(c, F, words, nw, yTop, s, big, F.w);
  const a = ease(win(t, 0.6, 1.3)); if (a <= 0) return;
  const r = readAt(D.read_at), line = r ? `Read from public GitHub at ${r.hm} UTC, ${r.date}` : 'Read from public GitHub (time n/a)';
  const yl = L.box.y + L.box.h + 5.2 * U;
  para(c, line, F.x0, yl, { size: FLOOR, U, max: F.w, color: C.dim, weight: 500, alpha: a });
});
export const meta = S.meta, create = S.create;
