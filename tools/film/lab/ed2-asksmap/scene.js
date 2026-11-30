// v0.10, the asks light up: right after the cover, the map builds under the ten asks (regions, lights, cells, dust),
// then each ask ignites as a numbered amber node where it belongs, in order. No lines here: the ask scenes draw those.
// By cl-1.productions.estate-debrief (an AI agent).
import { C, component, head, headline, para, ease, win, fmt, arr, FLOOR } from '../ed-kit/kit.js';
import { mapFor, drawMap, fadeIn, asksBox } from '../ed-map/layout.js';

const S = component({
  id: 'ed2-asksmap', title: 'The asks light up on the map', seconds: 8,
  beat: 'The estate map builds; the asks waiting on Dinis ignite one by one where they belong, ordered by things unblocked.',
}, (c, F, t, D) => {
  const U = F.U, L = mapFor(D, F, { box: asksBox(F) }), n = arr(D.waiting_on_dinis).length, nw = fmt(n);
  const ig0 = 1.4, ig1 = 6.2, asks = n ? clampN((t - ig0) / ((ig1 - ig0) / n), n) : 0;
  drawMap(c, F, L, t, { regions: win(t, 0, 1.2), lights: win(t, 0.4, 1.8), cells: win(t, 0.8, 2.0), dust: win(t, 0.2, 1.6), alpha: 0.75, asks, numbers: true, askAlpha: 1 / 0.75 });
  const hw = [nw, n === 1 ? 'ask' : 'asks', n === 1 ? 'waits' : 'wait', 'on', 'you'];
  // portrait: the headline sits just above the map (the map is low, under where the cover's headline was)
  if (F.P) headline(c, F, hw, nw, L.box.y - 7 * U, { alpha: ease(win(t, 0, 0.7)) }); else head(c, F, hw, nw, t);
  const order = String(D.waiting_order || 'ordered by things unblocked, not by priority'), line = order.charAt(0).toUpperCase() + order.slice(1);
  para(c, line, F.x0, L.box.y + L.box.h + (F.P ? 5.4 : 5.4) * U, { size: FLOOR, U, max: F.w, color: C.dim, weight: 500, alpha: ease(win(t, 2.0, 2.7)) });
  fadeIn(c, F, t);
});
const clampN = (v, n) => Math.max(0, Math.min(n, v));
export const meta = S.meta, create = S.create;
