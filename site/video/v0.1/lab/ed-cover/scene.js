// Scene 1, the cover: frame 0 is the payoff. How many things wait on Dinis today, over the four numbers of the estate.
// Complete at t = 0 (the cover rule); from 0.6 s the tiles count up and the waiting items rise as a stack of chips.
import { C, component, headline, tile, text, ease, win, fmt, source } from '../ed-kit/kit.js';

const S = component({
  id: 'ed-cover', title: 'Cover: what waits on you, and the estate behind it', seconds: 10,
  beat: 'The payoff first: the number of things waiting on Dinis, then accounts, cells, agents and repositories as four tiles.',
}, (c, F, t, D) => {
  const U = F.U, wait = (D.waiting_on_dinis || []).length;
  const n = { a: (D.accounts || []).length, c: (D.cells || []).length, g: D.agents?.total, r: D.repositories?.total };
  // headline, at most 7 words, one amber word: the count
  const y1 = F.top + (F.P ? 8 : 7) * U;
  const yh = headline(c, F, [String(wait), 'things', 'wait', 'on', 'you', 'today.'], String(wait), y1, { size: F.P ? 7.2 : 7.4 });
  text(c, `The whole estate, read from public GitHub on ${D.read_at?.slice(0, 10) || 'n/a'}`, F.x0, yh + 5.4 * U, { size: 3, weight: 500, color: C.dim, U });
  const k = t < 0.6 ? 1 : ease(win(t, 0.6, 2.2)), live = (v) => (v == null ? 'n/a' : fmt(t < 0.6 ? v : Math.round(v * k)));
  const tiles = [[live(n.a), 'accounts', C.mint], [live(n.c), 'cells', C.mint], [live(n.g), 'agents', C.amber], [live(n.r), 'repositories', C.teal]];
  const cols = F.P ? 2 : 4, gap = 2.4 * U, ty = yh + 11 * U, tw = (F.w - gap * (cols - 1)) / cols, th = F.P ? 22 * U : 20 * U;
  tiles.forEach(([v, l, col], i) => tile(c, F, F.x0 + (i % cols) * (tw + gap), ty + Math.floor(i / cols) * (th + gap), tw, th, v, l, { color: col, big: F.P ? 9.5 : 9 }));
  source(c, F, 'data/estate.json, every figure with its GitHub source', 1);
});
export const meta = S.meta, create = S.create;
