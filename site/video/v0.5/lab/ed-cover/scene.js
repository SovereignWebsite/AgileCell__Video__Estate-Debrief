// Scene 1, the cover: frame 0 is the payoff. How many asks wait on Dinis (the count the biggest thing on
// the frame), over the four numbers of the estate. Complete at t = 0 with no small print; from 0.6 s the first ask and
// one line saying when the estate was read fade in at floor size.
import { C, component, tile, para, ease, win, fmt, arr, FLOOR, FONT } from '../ed-kit/kit.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// '2026-11-30T01:11Z' as { hm: '01:11', date: '30 Nov 2026' }; null when unreadable
const readAt = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(s ?? '')); return m ? { hm: `${m[4]}:${m[5]}`, date: `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` } : null; };

// The headline with its amber count set larger than every other word; lines given as word lists, each wrapped to maxW.
// Returns the baseline of the last line.
function bigHead(c, F, lines, accent, y, s, big) {
  const U = F.U, font = (z) => `700 ${Math.round(z * U)}px ${FONT}`, wd = (w, z) => { c.font = font(z); return c.measureText(w).width; };
  const rows = []; for (const ws of lines) { let cur = []; for (const w of ws) { const tryW = [...cur, w].reduce((a, x, i) => a + (i ? wd(' ', s) : 0) + wd(x, x === accent ? big : s), 0); if (cur.length && tryW > F.w) { rows.push(cur); cur = [w]; } else cur.push(w); } rows.push(cur); }
  let by = y; c.save(); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  rows.forEach((ws, li) => {
    const tall = ws.includes(accent); if (li) by += (tall ? big * 0.92 : s * 1.15) * U; else if (tall) by += (big - s) * 0.8 * U;
    let x = F.x0; ws.forEach((w, i) => { if (i) x += wd(' ', s); const z = w === accent ? big : s; c.font = font(z); c.fillStyle = w === accent ? C.amber : C.ink; c.fillText(w, x, by); x += c.measureText(w).width; });
  });
  c.restore(); return by;
}

const S = component({
  id: 'ed-cover', title: 'Cover: what waits on you, and the estate behind it', seconds: 8,
  beat: 'The payoff first: the number of asks waiting on Dinis, then accounts, cells, agents and repositories as four tiles.',
}, (c, F, t, D) => {
  const U = F.U, asks = arr(D.waiting_on_dinis), wait = asks.length, nw = fmt(wait);
  const n = { a: arr(D.accounts).length, c: arr(D.cells).length, g: D.agents?.total, r: D.repositories?.total };
  // headline, at most 7 words, the count amber and the biggest thing on the frame, leading the line
  const words = [nw, wait === 1 ? 'ask' : 'asks', wait === 1 ? 'waits' : 'wait', 'on', 'you', 'today.'];
  const yh = bigHead(c, F, [words], nw, F.top + (F.P ? 25 : 7.4) * U, F.P ? 7 : 7, F.P ? 15 : 14);
  // four tiles, smaller than the count and all mint, complete at frame 0, set in the lower half of the band
  const v = (x) => (x == null ? 'n/a' : fmt(x));
  const tiles = [[v(n.a), (() => { const k = arr(D.accounts).filter((x) => (x?.agents || 0) > 0).length; return F.P ? `accounts (${fmt(k)} staffed)` : `accounts, ${fmt(k)} with agents`; })()], [v(n.c), 'cells'], [v(n.g), 'agents'], [v(n.r), 'repositories']];
  const cols = F.P ? 2 : 4, gap = 2.4 * U, tw = (F.w - gap * (cols - 1)) / cols, th = F.P ? 17 * U : 17 * U, rows = Math.ceil(tiles.length / cols);
  // landscape: the tiles sit right under the headline (creative director, last note: no empty middle band); portrait: low in the band
  const ty = F.P ? Math.max(yh + 5 * U, F.bottom - 0.5 * U - rows * th - (rows - 1) * gap) : yh + 5 * U;
  tiles.forEach(([val, l], i) => tile(c, F, F.x0 + (i % cols) * (tw + gap), ty + Math.floor(i / cols) * (th + gap), tw, th, val, l, { color: C.mint, big: 8.5 }));
  // from 0.6 s, at floor size, between the headline and the tiles: the first ask, then when the estate was read (never at frame 0)
  const a = ease(win(t, 0.6, 1.3)); if (a <= 0) return;
  let y = F.P ? yh + 8 * U : ty + rows * th + (rows - 1) * gap + 6 * U;
  if (wait) y = para(c, `First: ${asks[0]?.what ?? 'n/a'}`, F.x0, y, { size: FLOOR, U, max: F.w, color: C.ink, weight: 500, lh: 1.25, alpha: a, lines: F.P ? 3 : 2 }) + 6 * U;
  const r = readAt(D.read_at);
  para(c, r ? `Read from public GitHub at ${r.hm} UTC, ${r.date}` : 'Read from public GitHub (time n/a)', F.x0, y, { size: FLOOR, U, max: F.w, color: C.dim, weight: 500, alpha: ease(win(t, 0.9, 1.6)) });
});
export const meta = S.meta, create = S.create;
