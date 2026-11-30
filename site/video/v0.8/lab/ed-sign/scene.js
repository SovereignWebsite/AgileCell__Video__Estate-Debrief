// What signing does, said once before the "watch and sign" asks (cl-1.maestro, relaying Dinis's note: "say once what
// signing does and then show each film's specifics"). The rule is the studio's own, from creative direction v0.2
// (Site__Agent__Creative-Director, site/factory/dinis-cruz/cl-1/creative-direction.md, sections 3 and 6), not data;
// the count of asks of this kind is read from estate.json.
import { C, component, headline, text, para, ease, win, fmt, arr, FLOOR } from '../ed-kit/kit.js';

const S = component({ id: 'ed-sign', title: 'What signing a version does', seconds: 8, beat: 'Signing, said once: what it means, and what it lets the team do.' }, (c, F, t, D) => {
  const U = F.U, k = arr(D.waiting_on_dinis).filter((w) => /sign/i.test(`${w?.kind || ''} ${w?.what || ''}`)).length, kw = fmt(k);
  const yh = headline(c, F, [kw, k === 1 ? 'ask' : 'asks', 'are', 'to', 'watch', 'and', 'sign.'], kw, F.top + 7.4 * U, { alpha: ease(win(t, 0, 0.6)) });
  const lines = [
    ['Signing', 'is your yes to one exact version: you watch it, and that version is the one you approve.'],
    ['Then', 'and only then, the film may say "Approved by Dinis Cruz", and the team may post it.'],
    ['Until then', "nothing is posted anywhere: the studio's rule for every film."],
  ];
  let y = yh + 7 * U;
  lines.forEach(([label, body], i) => {
    const al = ease(win(t, 0.5 + i * 0.6, 1.1 + i * 0.6));
    text(c, label, F.x0, y, { size: FLOOR + 0.4, weight: 700, color: C.mint, U, alpha: al });
    y = para(c, body, F.x0, y + (FLOOR + 0.4) * U * 1.35, { size: FLOOR + 0.4, U, max: F.w, color: C.ink, weight: 500, lh: 1.3, alpha: al, lines: 3 }) + (F.P ? 6 : 5) * U;
  });
});
export const meta = S.meta, create = S.create;
