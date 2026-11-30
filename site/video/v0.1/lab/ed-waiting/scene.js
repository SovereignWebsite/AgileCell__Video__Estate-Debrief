// What waits on Dinis: a numbered list (up to ten), what in ink, who and since dim, revealed one row at a time.
// Two columns in landscape when there are more than five; each row takes two lines for what when there is room.
import { C, component, head, text, wrap, ease, win, fmt, source, arr, day } from '../ed-kit/kit.js';

const MAXN = 10;
const S = component({
  id: 'ed-waiting', title: 'What waits on you', seconds: 18,
  beat: 'Every open item waiting on Dinis, one row at a time: what it is, who asked, and since when.',
}, (c, F, t, D) => {
  const U = F.U, all = arr(D.waiting_on_dinis), n = all.length, nw = fmt(n);
  const yh = head(c, F, [nw, n === 1 ? 'thing' : 'things', n === 1 ? 'waits' : 'wait', 'on', 'you'], nw, t);
  const items = all.slice(0, MAXN), more = n - items.length;
  const top = yh + 5 * U, bottom = F.bottom - (more > 0 ? 4.5 * U : 0.5 * U);
  if (!n) { text(c, 'Nothing waits on you in this reading.', F.x0, top + 5 * U, { size: 3.2, weight: 500, color: C.dim, U, alpha: ease(win(t, 0.6, 1.4)) }); }
  const cols = !F.P && items.length > 5 ? 2 : 1, perCol = Math.ceil(items.length / cols) || 1, cg = 5 * U;
  const colW = (F.w - cg * (cols - 1)) / cols, rh = Math.min((bottom - top) / perCol, 13 * U);
  const ws = 2.8, ms = 2.4, wl = ws * U * 1.25, badge = 4.6 * U, tx = badge + 1.6 * U, tw = colW - tx;
  // two lines of what when the row has room for them and the meta line
  const lines = rh >= 2 * wl + ms * U * 1.6 + 1.5 * U ? 2 : 1;
  items.forEach((it, i) => {
    const col = Math.floor(i / perCol), r = i % perCol, x = F.x0 + col * (colW + cg), y = top + r * rh;
    const a = ease(win(t, 0.8 + i * 0.55, 1.4 + i * 0.55)), dy = (1 - a) * 2 * U;
    const ls = wrap(c, it?.what ?? 'n/a', ws, U, tw, { weight: 600, lines });
    const blockH = (ls.length - 1) * wl + ws * U + 1.2 * U + ms * U, y0 = y + (rh - blockH) / 2 + ws * U * 0.85 + dy;
    c.save(); c.globalAlpha = a; c.strokeStyle = C.mint; c.lineWidth = Math.max(1, 0.25 * U);
    c.beginPath(); c.arc(x + badge / 2, y0 - ws * U * 0.33, badge / 2, 0, 7); c.stroke(); c.restore();
    text(c, String(i + 1), x + badge / 2, y0 - ws * U * 0.33, { size: i >= 9 ? 2.4 : 2.6, weight: 800, color: C.mint, U, align: "center", base: "middle", alpha: a });
    ls.forEach((l, j) => text(c, l, x + tx, y0 + j * wl, { size: ws, weight: 600, U, alpha: a, max: tw }));
    const since = it?.since ? `since ${day(it.since, { month: true })}` : 'since n/a';
    text(c, `${it?.who ?? 'n/a'} · ${since}`, x + tx, y0 + (ls.length - 1) * wl + ms * U + 1.4 * U, { size: ms, weight: 500, color: C.dim, U, alpha: a, max: tw });
  });
  if (more > 0) text(c, `and ${fmt(more)} more, each listed with its link on the debrief page`, F.x0, F.bottom - 1 * U, { size: 2.6, weight: 600, color: C.dim, U, alpha: ease(win(t, 0.8 + MAXN * 0.55, 1.4 + MAXN * 0.55)) });
  source(c, F, 'estate.json, waiting_on_dinis', ease(win(t, 1, 2)));
});
export const meta = S.meta, create = S.create;
