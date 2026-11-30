// Sessions: all named and the ones that say active as a named pair of tiles (mint and teal),
// a bar per account that has any, and one line on how they were counted.
import { C, component, head, tile, text, para, rrect, measure, wrap, FLOOR, ease, win, fmt, arr, num } from '../ed-kit/kit.js';

const S = component({
  id: 'ed-sessions', title: 'Sessions, and how many say active', seconds: 8,
  beat: 'Sessions named and sessions that say active, then each account’s share, counted from what agents write in public.',
}, (c, F, t, D) => {
  const U = F.U, S0 = D.sessions || {}, total = num(S0.total), active = num(S0.active);
  const yh = head(c, F, [fmt(total), 'sessions', 'named,', fmt(active), 'say', 'active'], total == null ? null : fmt(total), t);
  const k = ease(win(t, 0.4, 2)), live = (v) => (v == null ? 'n/a' : fmt(Math.round(v * k)));
  // the total can exceed the accounts' sum (an area with no account): say where the rest are (creative director, last note)
  const bySum = arr(S0.by_account).reduce((a2, r) => a2 + (num(r?.count) || 0), 0), rest = total != null && total > bySum ? total - bySum : 0;
  const note = (rest ? `${fmt(rest)} ${rest === 1 ? 'is' : 'are'} not tied to an account. ` : '') + 'Counted from what agents write in public, never read from Claude.', fa = ease(win(t, 1.4, 2.2));
  const nl = wrap(c, note, FLOOR, U, F.w, { weight: 500 }).length, nlh = FLOOR * U * 1.35, ny = F.bottom - 1.2 * U - (nl - 1) * nlh;
  para(c, note, F.x0, ny, { size: FLOOR, U, max: F.w, alpha: fa });
  const gap = 2.4 * U, ty = yh + 5 * U, th = F.P ? 21 * U : 17 * U, tw = F.P ? (F.w - gap) / 2 : 30 * U;
  let bx, bw, by, bb;
  if (F.P) {
    tile(c, F, F.x0, ty, tw, th, live(total), 'all named', { color: C.mint, alpha: ease(win(t, 0.2, 0.9)) });
    tile(c, F, F.x0 + tw + gap, ty, tw, th, live(active), 'say active', { color: C.teal, alpha: ease(win(t, 0.4, 1.1)) });
    bx = F.x0; bw = F.w; by = ty + th + 9 * U; bb = ny - 6 * U;
  } else {
    tile(c, F, F.x0, ty, tw, th, live(total), 'all named', { color: C.mint, alpha: ease(win(t, 0.2, 0.9)) });
    tile(c, F, F.x0, ty + th + gap, tw, th, live(active), 'say active', { color: C.teal, alpha: ease(win(t, 0.4, 1.1)) });
    bx = F.x0 + tw + 8 * U; bw = F.x1 - bx; by = ty + 4 * U; bb = ny - 6 * U;
  }
  // by account, only accounts with sessions: a mint bar for all named, its active part in teal
  const rows = arr(S0.by_account).map((r) => ({ label: r?.account === 'unknown' ? 'no account' : String(r?.account ?? 'n/a'), n: num(r?.count), a: num(r?.active) })).filter((r) => (r.n || 0) > 0);
  const ha = ease(win(t, 0.6, 1.2));
  let lx = bx + text(c, 'By account', bx, by - 1.6 * U, { size: FLOOR, weight: 700, color: C.ink, U, alpha: ha }) + 4 * U;
  [[C.mint, 'all named'], [C.teal, 'say active']].forEach(([col, s]) => {
    c.save(); c.globalAlpha = ha; rrect(c, lx, by - 4 * U, 2.4 * U, 2.4 * U, 0.4 * U, col); c.restore();
    lx += 3.4 * U + text(c, s, lx + 3.4 * U, by - 1.6 * U, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ha }) + 3.5 * U;
  });
  if (!rows.length) { text(c, 'No sessions named in this reading.', bx, by + 5 * U, { size: FLOOR, weight: 500, color: C.dim, U }); return; }
  const fit = Math.max(1, Math.floor((bb - by) / (5.4 * U))), shown = rows.length > fit ? rows.slice(0, fit - 1) : rows;
  const rh = Math.min((bb - by) / (shown.length + (shown.length < rows.length ? 1 : 0)), 8 * U), max = Math.max(1, ...rows.map((r) => r.n || 0));
  const lw = Math.max(...shown.map((r) => measure(c, r.label, FLOOR, U))) + 2.4 * U;
  const vw = Math.max(...shown.map((r) => measure(c, `${fmt(r.n)} · ${fmt(r.a)} active`, FLOOR, U))) + 2 * U, trk = Math.max(0, bw - lw - vw);
  shown.forEach((r, i) => {
    const kk = ease(win(t, 0.5 + i * 0.12, 1.4 + i * 0.12)), y = by + i * rh, h = Math.min(rh * 0.55, 4 * U), yb = y + (rh - h) / 2, base = y + rh / 2 + FLOOR * U * 0.36;
    text(c, r.label, bx, base, { size: FLOOR, weight: 600, U, alpha: kk });
    const w1 = trk * (r.n || 0) / max * kk, w2 = trk * Math.min(r.a || 0, r.n ?? r.a ?? 0) / max * kk;
    rrect(c, bx + lw, yb, w1, h, h * 0.2, C.mint); rrect(c, bx + lw, yb, w2, h, h * 0.2, C.teal);
    text(c, `${fmt(r.n)} · ${fmt(r.a)} active`, bx + lw + w1 + 1.4 * U, base, { size: FLOOR, weight: 600, color: C.dim, U, alpha: kk });
  });
  if (shown.length < rows.length) text(c, `+${rows.length - shown.length} more`, bx, by + shown.length * rh + rh / 2 + FLOOR * U * 0.36, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ha });
});
export const meta = S.meta, create = S.create;
