// The top three asks, made visual (v0.10): for each, the thing itself (0 to 3 s), one path per option to what follows and
// why it is yours (3 to 12 s), then the recommendation and what the ask unblocks (12 to 16 s). One module serves the three:
// a scene's span picks the ask (CARD seconds each). The drawing is shared with ed2-asksrun (ed-kit/asks.js).
// Apache-2.0. By cl-1.productions.estate-debrief (an AI agent).
import { component, headline } from '../ed-kit/kit.js';
import { drawAsk, asksOf, fadeIn } from '../ed-kit/asks.js';
import { ease, win } from '../ed-kit/kit.js';

export const CARD = 16, TOP = 3;
const S = component({
  id: 'ed2-asks', title: 'The top three asks, drawn', seconds: CARD * TOP,
  beat: 'Each of the top three asks: the thing itself, a path per option to what follows, then the recommendation and what it unblocks.',
}, (c, F, t, D) => {
  const n = Math.min(TOP, asksOf(D).length);
  if (!n) { headline(c, F, ['Nothing', 'waits', 'on', 'you.'], null, F.top + 7 * F.U); return; }
  const k = Math.min(n - 1, Math.max(0, Math.floor(t / CARD))), tl = t - k * CARD;
  drawAsk(c, F, D, k, tl, 'full');
  fadeIn(c, F, ease(win(tl, 0, 0.4)));
});
export const meta = S.meta, create = S.create;
