// v0.10, the asks light up: right after the cover, the map builds under the ten asks (regions, lights, cells, dust),
// then each ask ignites as a numbered amber node where it belongs, in order. No lines here: the ask scenes draw those.
// By cl-1.productions.estate-debrief (an AI agent).
import { C, component, head, headline, para, ease, win, fmt, arr, FLOOR } from '../ed-kit/kit.js';
import { mapFor, drawMap, fadeIn, asksBox, legendPill } from '../ed-map/layout.js';

const S = component({
  id: 'ed2-asksmap', title: 'The asks light up on the map', seconds: 8,
  beat: 'The estate map builds; the asks waiting on Dinis ignite one by one where they belong, ordered by things unblocked.',
}, (c, F, t, D) => {
  const U = F.U, L = mapFor(D, F, { box: asksBox(F), askScene: true }), n = arr(D.waiting_on_dinis).length, nw = fmt(n);
  const ig0 = 2.4, ig1 = 6.9, asks = n ? clampN((t - ig0) / ((ig1 - ig0) / n), n) : 0;
  drawMap(c, F, L, t, { regions: win(t, 0, 1.2), lights: win(t, 0.4, 1.8), cells: win(t, 0.8, 2.0), dust: win(t, 0.2, 1.6), alpha: 0.75, asks, numbers: true, askAlpha: 1 / 0.75,
    labels: win(t, 0.6, 2.0) * (F.P ? 1 - ease(win(t, 2.6, 3.1)) : 1), emptyLabel: false });
  // (portrait: the map is shallow under the cover's headline, so the names show while the map builds and give way to the asks) // the staffed regions named as their lights arrive (five pills)
  const hw = [nw, n === 1 ? 'ask' : 'asks', n === 1 ? 'waits' : 'wait', 'on', 'you'];
  // portrait: the headline sits just above the map (the map is low, under where the cover's headline was)
  if (F.P) headline(c, F, hw, nw, L.box.y - 7 * U, { alpha: ease(win(t, 0, 0.7)) }); else head(c, F, hw, nw, t);
  const order = String(D.waiting_order || 'ordered by things unblocked, not by priority'), line = order.charAt(0).toUpperCase() + order.slice(1);
  // the foot: the legend as one pill while the map builds and the first asks ignite, then the order line in its place
  const yF = L.box.y + L.box.h + 2.0 * U, lg = ease(win(t, 0.6, 1.2)) * (1 - ease(win(t, 4.4, 4.8)));
  legendPill(c, F, F.x0, yF, lg);
  para(c, line, F.x0, L.box.y + L.box.h + 5.4 * U, { size: FLOOR, U, max: F.w, color: C.dim, weight: 500, alpha: ease(win(t, 4.8, 5.4)) });
  fadeIn(c, F, t);
});
const clampN = (v, n) => Math.max(0, Math.min(n, v));
export const meta = S.meta, create = S.create;
