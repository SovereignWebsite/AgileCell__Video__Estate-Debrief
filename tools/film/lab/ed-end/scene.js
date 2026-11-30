// The end card (creative direction v0.2, section 3): a flat navy ground, the film's one-line point, the address to read,
// when and from what it was read, and how it was made. Held still. Everything sits above the safe band's foot.
import { C, component, headline, text, para, measure, arr, fmt, FLOOR, MONO } from '../ed-kit/kit.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const readAt = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(s ?? '')); return m ? { hm: `${m[4]}:${m[5]}`, date: `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}` } : null; };
const URL = 'estate-debrief.video.cells.sovereignweb.site/debrief/';
// break an address after a '/' or '.' so each line fits maxW (never cut, never an ellipsis)
function addressLines(c, s, size, U, maxW) {
  const out = []; let rest = s;
  while (rest && measure(c, rest, size, U, 700, MONO) > maxW) {
    let cut = -1; for (let i = 1; i < rest.length; i++) if ('/.'.includes(rest[i - 1]) && measure(c, rest.slice(0, i), size, U, 700, MONO) <= maxW) cut = i;
    if (cut < 0) break; out.push(rest.slice(0, cut)); rest = rest.slice(cut);
  }
  if (rest) out.push(rest); return out;
}

const S = component({ id: 'ed-end', title: 'End card', seconds: 7, beat: 'The point in one line, where to read it all, and how it was made.' }, (c, F, t, D) => {
  c.fillStyle = C.navy; c.fillRect(0, 0, F.W, F.H); // flat ground over the kit's gradient
  const U = F.U, wait = arr(D.waiting_on_dinis).length, nw = fmt(wait), r = readAt(D.read_at), nsrc = arr(D.sources).length;
  const words = [nw, wait === 1 ? 'thing' : 'things', wait === 1 ? 'needs' : 'need', 'you.', 'Read', 'the', 'debrief.'], hs = F.P ? 6.6 : 6.8, y1 = F.top + (F.P ? 9 : 8) * U;
  // portrait: one sentence a line
  const yh = F.P ? headline(c, F, words.slice(4), nw, headline(c, F, words.slice(0, 4), nw, y1, { size: hs }) + hs * U * 1.15, { size: hs })
    : headline(c, F, words, nw, y1, { size: hs });
  const us = F.P ? 3.6 : 3.8, ulh = us * U * 1.25;
  let y = yh + (F.P ? 10 : 10) * U;
  addressLines(c, URL, us, U, F.w).forEach((l, i) => text(c, l, F.x0, y + i * ulh, { size: us, weight: 700, color: C.mint, U, font: MONO }));
  y += (addressLines(c, URL, us, U, F.w).length - 1) * ulh + 8 * U;
  const when = r ? `read ${r.hm} UTC ${r.date}` : 'read at a time not recorded';
  y = para(c, `The estate as its agents describe it, ${when}, from ${fmt(nsrc)} public ${nsrc === 1 ? 'file' : 'files'}.`, F.x0, y, { size: FLOOR, U, max: F.w, color: C.dim, weight: 500, lh: 1.3 });
  para(c, 'Made by AI agents. No voice: the words are on screen.', F.x0, y + 6 * U, { size: FLOOR, U, max: F.w, color: C.dim, weight: 500, lh: 1.3 });
});
export const meta = S.meta, create = S.create;
