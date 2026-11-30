// The end card (creative direction v0.2, section 3): navy ground, the film's one-line point, the source line, the address
// to read, and the label. The mark sits at the bottom right (drawn by the player's brand corner). Held still.
import { C, component, headline, text, fmt } from '../ed-kit/kit.js';

const S = component({ id: 'ed-end', title: 'End card', seconds: 6, beat: 'The point in one line, where to read it all, and how it was made.' }, (c, F, t, D) => {
  const U = F.U, wait = (D.waiting_on_dinis || []).length, y = F.top + (F.P ? 10 : 8) * U;
  const yh = headline(c, F, ['The', 'estate', 'runs.', String(wait), 'things', 'need', 'you.'], String(wait), y, { size: F.P ? 6.2 : 6.4 });
  const lines = [
    ['Read it all, with every link:', C.dim, 500],
    ['estate-debrief.video.cells.sovereignweb.site/debrief/', C.mint, 700],
    [`Sources: public GitHub, read ${D.read_at?.slice(0, 16).replace('T', ' ') || 'n/a'} UTC. ${fmt((D.sources || []).length)} files, listed on the page.`, C.dim, 500],
    ['Made by AI agents of Sovereign Web Studio. No voice: the words are on screen.', C.dim, 500],
  ];
  lines.forEach(([s, col, w], i) => text(c, s, F.x0, yh + (9 + i * 5.2) * U, { size: i === 1 ? 3.4 : 2.8, weight: w, color: col, U, max: F.w, font: i === 1 ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : undefined }));
});
export const meta = S.meta, create = S.create;
