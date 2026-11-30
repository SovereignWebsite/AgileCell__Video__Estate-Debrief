// Repositories: the total, the kinds as one proportional strip (largest in amber), then a bar per kind.
import { C, component, head, bars, text, rrect, measure, ease, win, fmt, source, arr, num } from '../ed-kit/kit.js';

const S = component({
  id: 'ed-repos', title: 'Repositories, by kind', seconds: 14,
  beat: 'How many repositories the estate holds, split by kind: one strip for the shares, bars for the counts.',
}, (c, F, t, D) => {
  const U = F.U, R = D.repositories || {}, total = num(R.total), tw = fmt(total);
  const yh = head(c, F, [tw, 'repositories,', 'by', 'kind'], tw, t);
  const rows = arr(R.by_kind).map((r) => ({ label: String(r?.kind ?? 'n/a'), value: num(r?.count) || 0 })).sort((a, b) => b.value - a.value);
  const sy = yh + 6 * U, sh = F.P ? 8 * U : 6.5 * U, all = rows.reduce((a, r) => a + r.value, 0);
  if (!rows.length || !all) {
    text(c, 'No kinds listed in this reading.', F.x0, sy + 5 * U, { size: 3, weight: 500, color: C.dim, U, alpha: ease(win(t, 0.4, 1.2)) });
  } else {
    const k = ease(win(t, 0.3, 1.6)), g = 0.5 * U, segs = []; let x = F.x0;
    rows.forEach((r, i) => { const w = (F.w - g * (rows.length - 1)) * r.value / all; segs.push({ x, w, r, i }); x += w + g; });
    c.save(); c.beginPath(); c.rect(F.x0, sy - U, F.w * k, sh + 2 * U); c.clip();
    segs.forEach(({ x, w, i }) => { c.globalAlpha = i === 0 ? 1 : (i % 2 ? 0.7 : 1); rrect(c, x, sy, w, sh, 0.8 * U, i === 0 ? C.amber : C.mint); });
    c.restore();
    // labels under the segments where they fit (the bars below name every kind)
    const la = ease(win(t, 1.2, 2));
    segs.forEach(({ x, w, r }) => {
      const s1 = r.label, s2 = `${fmt(r.value)} · ${Math.round(r.value / all * 100)}%`;
      if (Math.max(measure(c, s1, 2.4, U, 600), measure(c, s2, 2.4, U, 500)) > w - U) return;
      text(c, s1, x, sy + sh + 3.2 * U, { size: 2.4, weight: 600, U, alpha: la });
      text(c, s2, x, sy + sh + 6.2 * U, { size: 2.4, weight: 500, color: C.dim, U, alpha: la });
    });
    const by = sy + sh + 10 * U;
    bars(c, F, rows, F.x0, by, F.P ? F.w : F.w * 0.7, F.bottom - 1 * U - by, Math.max(0, t - 0.6));
  }
  source(c, F, 'estate.json, repositories', ease(win(t, 1, 2)));
});
export const meta = S.meta, create = S.create;
