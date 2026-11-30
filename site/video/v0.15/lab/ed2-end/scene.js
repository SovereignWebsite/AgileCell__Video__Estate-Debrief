// v0.10 end card: flat navy, the map small and faint at one side (below in portrait) with the asks as amber points,
// the point in one line, the address to read (mono mint, wrapped at '/' or '.', never cut), when and from what the estate
// was read, and how it was made. By cl-1.productions.estate-debrief (an AI agent).
import { C, component, headline, text, para, measure, ease, win, arr, fmt, FLOOR, MONO } from '../ed-kit/kit.js';
import { mapFor, drawMap, fadeIn, readAt, asksBox } from '../ed-map/layout.js';

const URL = 'estate-debrief.video.cells.sovereignweb.site/debrief/';
function addressLines(c, s, size, U, maxW) {
  const out = []; let rest = s;
  while (rest && measure(c, rest, size, U, 700, MONO) > maxW) {
    let cut = -1; for (let i = 1; i < rest.length; i++) if ('/.'.includes(rest[i - 1]) && measure(c, rest.slice(0, i), size, U, 700, MONO) <= maxW) cut = i;
    if (cut < 0) break; out.push(rest.slice(0, cut)); rest = rest.slice(cut);
  }
  if (rest) out.push(rest); return out;
}

const S = component({ id: 'ed2-end', title: 'End card', seconds: 7, beat: 'The point in one line, where to read it all, when it was read, and how it was made; the map small beside it.' }, (c, F, t, D) => {
  c.fillStyle = C.navy; c.fillRect(0, 0, F.W, F.H);
  const U = F.U, n = arr(D.waiting_on_dinis).length, nw = fmt(n), r = readAt(D.read_at), nsrc = arr(D.sources).length;
  // the small map: the right third of the band (landscape), the lower part of the band (portrait)
  const box = F.P ? { x: F.x0 + F.w * 0.1, y: F.bottom - 30 * U, w: F.w * 0.8, h: 28 * U } : { x: F.x0 + F.w * 0.64, y: F.top + 6 * U, w: F.w * 0.36, h: F.h - 12 * U };
  // the asks map's own layout, scaled down into that box, so the nodes keep the places they had in the cover and the asks map
  const L = mapFor(D, F, { box: asksBox(F), askScene: true }), B = L.box, k = Math.min(box.w / B.w, box.h / B.h);
  c.save(); c.translate(box.x + (box.w - B.w * k) / 2, box.y + (box.h - B.h * k) / 2); c.scale(k, k); c.translate(-B.x, -B.y);
  drawMap(c, F, L, t, { alpha: 0.38, asks: n, numbers: false, askAlpha: 2.2 }); c.restore();
  const colW = F.P ? F.w : F.w * 0.6, hs = F.P ? 6.4 : 6.2;
  const words = [nw, n === 1 ? 'ask' : 'asks', n === 1 ? 'needs' : 'need', 'you.', 'Read', 'the', 'debrief.'], y1 = F.top + (F.P ? 8 : 7) * U;
  const yh = headline(c, F, words.slice(4), nw, headline(c, F, words.slice(0, 4), nw, y1, { size: hs, max: colW }) + hs * U * 1.15, { size: hs, max: colW });
  const us = F.P ? 3.6 : 3.6, ulh = us * U * 1.25, al = addressLines(c, URL, us, U, colW);
  let y = yh + (F.P ? 9 : 9) * U;
  al.forEach((l, i) => text(c, l, F.x0, y + i * ulh, { size: us, weight: 700, color: C.mint, U, font: MONO }));
  y += (al.length - 1) * ulh + (F.P ? 7 : 7.5) * U;
  const when = r ? `read ${r.hm} UTC ${r.date}` : 'read at a time not recorded';
  y = para(c, `The estate as its agents describe it, ${when}, from ${fmt(nsrc)} public ${nsrc === 1 ? 'file' : 'files'}.`, F.x0, y, { size: FLOOR, U, max: colW, color: C.dim, weight: 500, lh: 1.3 });
  para(c, 'Made by AI agents, with a voice made by AI.', F.x0, y + (F.P ? 5.5 : 6.5) * U, { size: FLOOR, U, max: colW, color: C.dim, weight: 500, lh: 1.3 });
  fadeIn(c, F, t);
});
export const meta = S.meta, create = S.create;
