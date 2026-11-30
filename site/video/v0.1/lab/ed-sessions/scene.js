// Sessions: the total and the active ones as two big tiles, a small bar per account (active in teal), and how they were counted.
import { C, component, head, tile, text, para, rrect, measure, ease, win, fmt, source, arr, num } from '../ed-kit/kit.js';

const S = component({
  id: 'ed-sessions', title: 'Sessions, and how many are active', seconds: 14,
  beat: 'Sessions in all and sessions active, then each account’s share, counted from what agents write in public.',
}, (c, F, t, D) => {
  const U = F.U, S0 = D.sessions || {}, total = num(S0.total), active = num(S0.active);
  const yh = head(c, F, [fmt(total), 'sessions,', fmt(active), 'of', 'them', 'active.'], 'active.', t);
  const k = ease(win(t, 0.4, 2)), live = (v) => (v == null ? 'n/a' : fmt(Math.round(v * k)));
  const gap = 2.4 * U, ty = yh + 6 * U, th = 21 * U;
  const tw = F.P ? (F.w - gap) / 2 : 28 * U;
  tile(c, F, F.x0, ty, tw, th, live(total), 'sessions in all', { color: C.mint, alpha: ease(win(t, 0.2, 0.9)), big: 9 });
  tile(c, F, F.x0 + tw + gap, ty, tw, th, live(active), 'active now', { color: C.teal, alpha: ease(win(t, 0.4, 1.1)), big: 9 });
  // footnote: how they were counted
  const note = `How counted: ${String(S0.how_counted || "n/a").replace(/[.\s]+$/, "")}. Counted from what agents write in public, never read from Claude.`;
  const fa = ease(win(t, 1.4, 2.2));
  let bx, bw, by, bb;
  if (F.P) {
    const ls = 3, lh = 2.5 * U * 1.35, fy = F.bottom - 1.2 * U - (ls - 1) * lh;
    para(c, note, F.x0, fy, { size: 2.5, U, max: F.w, alpha: fa, lines: ls });
    bx = F.x0; bw = F.w; by = ty + th + 6 * U; bb = fy - 5 * U;
  } else {
    para(c, note, F.x0, ty + th + 5 * U, { size: 2.5, U, max: tw * 2 + gap, alpha: fa, lines: 4 });
    bx = F.x0 + tw * 2 + gap + 8 * U; bw = F.x1 - bx; by = ty + 4 * U; bb = F.bottom - 1 * U;
  }
  // by account: a mint bar for all sessions, its active part in teal
  const rows = arr(S0.by_account).map((r) => ({ label: r?.account ?? 'n/a', n: num(r?.count), a: num(r?.active) }));
  text(c, 'By account', bx, by - 1.6 * U, { size: 2.6, weight: 700, color: C.ink, U, alpha: ease(win(t, 0.6, 1.2)) });
  // legend in words
  let lx = bx + measure(c, 'By account', 2.6, U, 700) + 4 * U;
  [[C.mint, 'all sessions'], [C.teal, 'active']].forEach(([col, s]) => {
    c.save(); c.globalAlpha = ease(win(t, 0.6, 1.2)); rrect(c, lx, by - 3.5 * U, 2 * U, 2 * U, 0.4 * U, col); c.restore();
    lx += 2.8 * U + text(c, s, lx + 2.8 * U, by - 1.6 * U, { size: 2.4, weight: 500, color: C.dim, U, alpha: ease(win(t, 0.6, 1.2)) }) + 3.5 * U;
  });
  if (!rows.length) { text(c, 'No accounts listed in this reading.', bx, by + 5 * U, { size: 2.8, weight: 500, color: C.dim, U }); }
  else {
    const rh = Math.min((bb - by) / rows.length, 8 * U), max = Math.max(1, ...rows.map((r) => r.n || 0));
    const lw = Math.min(bw * 0.3, Math.max(...rows.map((r) => measure(c, r.label, 2.6, U))) + 2 * U), vw = 16 * U, trk = bw - lw - vw;
    rows.forEach((r, i) => {
      const kk = ease(win(t, 0.5 + i * 0.12, 1.4 + i * 0.12)), y = by + i * rh, h = Math.min(rh * 0.55, 3.6 * U), yb = y + (rh - h) / 2;
      text(c, r.label, bx, yb + h * 0.8, { size: 2.6, weight: 600, U, max: lw - U, alpha: kk });
      const w1 = trk * (r.n || 0) / max * kk, w2 = trk * Math.min(r.a || 0, r.n ?? r.a ?? 0) / max * kk;
      rrect(c, bx + lw, yb, w1, h, h * 0.2, C.mint); rrect(c, bx + lw, yb, w2, h, h * 0.2, C.teal);
      text(c, `${fmt(r.n)} · ${fmt(r.a)} active`, bx + lw + Math.max(w1, w2) + 1.4 * U, yb + h * 0.8, { size: 2.4, weight: 600, color: C.dim, U, alpha: kk });
    });
  }
  source(c, F, 'estate.json, sessions', ease(win(t, 1, 2)));
});
export const meta = S.meta, create = S.create;
