// Agents: how many there are, by team (largest first), with the count for each account in one small line.
import { C, component, head, bars, text, para, wrap, ease, win, fmt, source, arr, num } from '../ed-kit/kit.js';

const S = component({
  id: 'ed-agents', title: 'Agents, by team', seconds: 14,
  beat: 'The number of agents in the estate, then a bar for each team, largest first, and the split by account.',
}, (c, F, t, D) => {
  const U = F.U, A = D.agents || {}, total = num(A.total), tw = total == null ? 'n/a' : fmt(total);
  const yh = head(c, F, [tw, 'agents,', 'by', arr(A.by_team).some((r) => r?.family) ? 'family' : 'team'], tw, t);
  // by family when the data gives one (counts and families only), else by team
  const fam = arr(A.by_team).some((r) => r?.family), m = new Map();
  for (const r of arr(A.by_team)) { const k = (fam ? r?.family : r?.team) ?? 'n/a'; m.set(k, (m.get(k) || 0) + (num(r?.count) || 0)); }
  const rows = [...m].map(([k, v]) => ({ label: String(k).replace(/^./, (x) => x.toUpperCase()), value: v })).sort((a, b) => b.value - a.value);
  // the by-account line at the foot of the band, wrapped
  const acc = arr(A.by_account).map((r) => `${r?.account ?? "n/a"}\u00a0${fmt(num(r?.count))}`);
  const accS = 'By account: ' + (acc.length ? acc.join("\u00a0· ") : 'n/a'), size = 2.6, lh = size * U * 1.35;
  const nl = wrap(c, accS, size, U, F.w).length, by = yh + 5 * U;
  let ya = F.bottom - 1.2 * U - (nl - 1) * lh;
  // when the bars need less than the band, the line sits under them rather than at the foot
  const rowH = Math.min((ya - 5 * U - by) / Math.max(1, rows.length), 9 * F.U), bh = rowH * Math.max(1, rows.length);
  ya = Math.min(ya, by + bh + 5 * U);
  para(c, accS, F.x0, ya, { size, U, max: F.w, color: C.dim, alpha: ease(win(t, 1.2, 2)) });
  if (rows.length) bars(c, F, rows, F.x0, by, F.P ? F.w : F.w * 0.82, bh, t);
  else text(c, 'No teams listed in this reading.', F.x0, by + 5 * U, { size: 3, weight: 500, color: C.dim, U, alpha: ease(win(t, 0.4, 1.2)) });
  source(c, F, 'estate.json, agents', ease(win(t, 1, 2)));
});
export const meta = S.meta, create = S.create;
