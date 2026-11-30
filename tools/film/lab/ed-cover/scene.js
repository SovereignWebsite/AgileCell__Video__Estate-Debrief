// Scene 1, the cover: frame 0 is the payoff. How many things the maestros list for Dinis, over the four numbers of the estate.
// Complete at t = 0 (the cover rule) with no small print; from 0.6 s one floor-size line says when the estate was read.
import { C, component, headline, tile, para, ease, win, fmt, arr, FLOOR } from '../ed-kit/kit.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// '2026-11-30T01:11Z' as { hm: '01:11', date: '30 Nov 2026' }; null when unreadable
const readAt = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(s ?? '')); return m ? { hm: `${m[4]}:${m[5]}`, date: `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` } : null; };

const S = component({
  id: 'ed-cover', title: 'Cover: what waits on you, and the estate behind it', seconds: 8,
  beat: 'The payoff first: the number of things the maestros list for Dinis, then accounts, cells, agents and repositories as four tiles.',
}, (c, F, t, D) => {
  const U = F.U, wait = arr(D.waiting_on_dinis).length, nw = fmt(wait);
  const n = { a: arr(D.accounts).length, c: arr(D.cells).length, g: D.agents?.total, r: D.repositories?.total };
  // headline, at most 7 words, one amber word: the count
  const words = ['The', 'maestros', 'list', nw, wait === 1 ? 'thing' : 'things', 'for', 'you.'], hs = F.P ? 7.2 : 7.4, y1 = F.top + (F.P ? 8 : 7.4) * U;
  // portrait: break before the count, so the amber number opens its line
  const yh = F.P ? headline(c, F, words.slice(3), nw, headline(c, F, words.slice(0, 3), nw, y1, { size: hs }) + hs * U * 1.15, { size: hs })
    : headline(c, F, words, nw, y1, { size: hs });
  // four tiles, all mint, complete at frame 0
  const v = (x) => (x == null ? 'n/a' : fmt(x));
  const tiles = [[v(n.a), 'accounts'], [v(n.c), 'cells'], [v(n.g), 'agents'], [v(n.r), 'repositories']];
  const cols = F.P ? 2 : 4, gap = 2.4 * U, ty = yh + (F.P ? 6 : 5.6) * U, tw = (F.w - gap * (cols - 1)) / cols, th = F.P ? 27 * U : 25 * U;
  tiles.forEach(([val, l], i) => tile(c, F, F.x0 + (i % cols) * (tw + gap), ty + Math.floor(i / cols) * (th + gap), tw, th, val, l, { color: C.mint, big: F.P ? 12 : 12 }));
  // from 0.6 s: when it was read, at floor size (never at frame 0)
  const r = readAt(D.read_at), a = ease(win(t, 0.6, 1.3));
  if (a > 0) {
    const rows = Math.ceil(tiles.length / cols), ly = ty + rows * th + (rows - 1) * gap + 6.4 * U;
    para(c, r ? `Read from public GitHub at ${r.hm} UTC, ${r.date}` : 'Read from public GitHub (time n/a)', F.x0, ly, { size: FLOOR, U, max: F.w, color: C.dim, weight: 500, alpha: a });
  }
});
export const meta = S.meta, create = S.create;
