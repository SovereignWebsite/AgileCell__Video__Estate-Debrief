// Repositories: the total, the kinds as one proportional strip in shades of mint, then a bar per kind.
import { C, component, head, bars, text, rrect, measure, FLOOR, ease, win, fmt, arr, num } from '../ed-kit/kit.js';

// mint mixed toward the ground: one shade per kind, the largest the brightest
const shade = (i, n) => { const f = n > 1 ? 1 - 0.55 * i / (n - 1) : 1, m = [0x86, 0xc9, 0xa6], g = [0x16, 0x29, 0x4f]; return `rgb(${m.map((v, j) => Math.round(g[j] + (v - g[j]) * f)).join(',')})`; };

const S = component({
  id: 'ed-repos', title: 'Repositories, by kind', seconds: 9,
  beat: 'How many repositories the estate holds, split by kind: one strip for the shares, bars for the counts.',
}, (c, F, t, D) => {
  const U = F.U, R = D.repositories || {}, total = num(R.total), tw = fmt(total);
  const yh = head(c, F, [tw, 'repositories,', 'by', 'kind'], total == null ? null : tw, t);
  let rows = arr(R.by_kind).map((r) => ({ label: String(r?.kind ?? 'n/a').replace(/^./, (x) => x.toUpperCase()), value: num(r?.count) || 0 })).sort((a, b) => b.value - a.value);
  const sy = yh + 6 * U, sh = F.P ? 13 * U : 11 * U, all = rows.reduce((a, r) => a + r.value, 0);
  if (!rows.length || !all) { text(c, 'No kinds listed in this reading.', F.x0, sy + 5 * U, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(t, 0.4, 1.2)) }); return; }
  const k = ease(win(t, 0.3, 1.6)), g = 0.5 * U, segs = []; let x = F.x0;
  rows.forEach((r, i) => { const w = (F.w - g * (rows.length - 1)) * r.value / all; segs.push({ x, w, r, i }); x += w + g; });
  c.save(); c.beginPath(); c.rect(F.x0, sy - U, F.w * k, sh + 2 * U); c.clip();
  segs.forEach(({ x, w, i }) => rrect(c, x, sy, w, sh, 0.8 * U, shade(i, rows.length)));
  c.restore();
  // labels inside the segments where they fit at the floor (the bars below name every kind)
  const la = ease(win(t, 1.2, 2)), L = FLOOR * U * 1.25;
  segs.forEach(({ x, w, r, i }) => {
    const s1 = r.label, s2 = `${Math.round(r.value / all * 100)}%`, col = i / Math.max(1, rows.length - 1) < 0.5 ? C.navy : C.ink;
    if (measure(c, s1, FLOOR, U, 700) > w - 3 * U) { // too narrow for its name: the percentage alone, if that fits (creative director: label the third segment)
      if (measure(c, s2, FLOOR, U, 700) <= w - 2 * U) text(c, s2, x + w / 2, sy + sh / 2 + FLOOR * U * 0.36, { size: FLOOR, weight: 700, color: col, U, alpha: la, align: 'center' });
      return; }
    text(c, s1, x + 1.6 * U, sy + sh / 2 - L / 2 + FLOOR * U * 0.36, { size: FLOOR, weight: 700, color: col, U, alpha: la });
    text(c, s2, x + 1.6 * U, sy + sh / 2 + L / 2 + FLOOR * U * 0.36, { size: FLOOR, weight: 600, color: col, U, alpha: la });
  });
  const by = sy + sh + 5 * U, avail = F.bottom - 1 * U - by, fit = Math.max(1, Math.floor(avail / (5.4 * U)));
  if (rows.length > fit) { const rest = rows.slice(fit - 1); rows = [...rows.slice(0, fit - 1), { label: `+${rest.length} more`, value: rest.reduce((a, r) => a + r.value, 0) }]; }
  bars(c, F, rows, F.x0, by, F.P ? F.w : F.w * 0.86, avail, Math.max(0, t - 0.6));
});
export const meta = S.meta, create = S.create;
