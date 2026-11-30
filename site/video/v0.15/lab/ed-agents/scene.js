// Agents: how many there are, then a bar per family (or per team when the data names no families), largest first,
// and one line when some agents are not tied to an account.
import { C, component, head, bars, text, FLOOR, ease, win, fmt, arr, num } from '../ed-kit/kit.js';

const S = component({
  id: 'ed-agents', title: 'Agents, by family', seconds: 9,
  beat: 'The number of agents in the estate, then a bar for each family, largest first.',
}, (c, F, t, D) => {
  const U = F.U, A = D.agents || {}, total = num(A.total), tw = total == null ? 'n/a' : fmt(total);
  // by family when the data gives one (counts summed per family), else by team
  const fam = arr(A.by_team).some((r) => r?.family), m = new Map();
  for (const r of arr(A.by_team)) { const k = (fam ? r?.family : r?.team) ?? 'n/a'; m.set(k, (m.get(k) || 0) + (num(r?.count) || 0)); }
  let rows = [...m].map(([k, v]) => ({ label: String(k).replace(/^./, (x) => x.toUpperCase()), value: v })).sort((a, b) => b.value - a.value);
  const kind = fam ? (m.size === 1 ? 'family' : 'families') : (m.size === 1 ? 'team' : 'teams');
  const yh = head(c, F, m.size ? [tw, 'agents', 'in', fmt(m.size), kind] : [tw, 'agents'], total == null ? null : tw, t);
  const unk = arr(A.by_account).find((r) => String(r?.account).toLowerCase() === 'unknown'), uk = num(unk?.count) || 0;
  const line = uk > 0 ? `Of these, ${fmt(uk)} ${uk === 1 ? 'is' : 'are'} not tied to an account.` : '';
  const by = yh + 4 * U, foot = line ? 6 * U : 0, avail = F.bottom - 1.5 * U - foot - by;
  // trim rather than shrink: the largest rows that fit at the floor, the rest as one '+K more' row
  const minRow = 5 * U, fit = Math.max(1, Math.floor(avail / minRow));
  if (rows.length > fit) { const rest = rows.slice(fit - 1); rows = [...rows.slice(0, fit - 1), { label: `+${rest.length} more`, value: rest.reduce((a, r) => a + r.value, 0) }]; }
  if (rows.length) {
    const bh = bars(c, F, rows, F.x0, by, F.P ? F.w : F.w * 0.86, Math.min(avail, rows.length * 9 * U), t);
    if (line) text(c, line, F.x0, by + bh + 5 * U, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(t, 1.4, 2.2)) });
  } else text(c, 'No teams listed in this reading.', F.x0, by + 5 * U, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(t, 0.4, 1.2)) });
});
export const meta = S.meta, create = S.create;
