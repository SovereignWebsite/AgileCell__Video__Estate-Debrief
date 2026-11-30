// Asks 4 to 10, a fast run (v0.10, the creative director's note: the film is about two minutes): for each, 4 s (v0.11) with the
// thing itself, the title with its amber number, the option choices as short paths, what it unblocks as lit points and
// where the detail is. A scene's span picks the ask (k = 3 + floor(t / RUN)). Shared drawing in ed-kit/asks.js.
// Apache-2.0. By cl-1.productions.estate-debrief (an AI agent).
import { component, ease, win } from '../ed-kit/kit.js';
import { drawAsk, asksOf, fadeIn } from '../ed-kit/asks.js';

export const RUN = 4, FROM = 3;
const S = component({
  id: 'ed2-asksrun', title: 'The other asks, in a run', seconds: RUN * 7,
  beat: 'Asks 4 to 10, four seconds each: the thing, the choices, what it unblocks; the detail is on the debrief page.',
}, (c, F, t, D) => {
  const n = asksOf(D).length - FROM; if (n <= 0) return;
  const j = Math.min(n - 1, Math.max(0, Math.floor(t / RUN))), tl = t - j * RUN;
  drawAsk(c, F, D, FROM + j, tl, 'run');
  fadeIn(c, F, ease(win(tl, 0, 0.3)) * (j < n - 1 ? 1 - win(tl, RUN - 0.3, RUN) : 1));
});
export const meta = S.meta, create = S.create;
