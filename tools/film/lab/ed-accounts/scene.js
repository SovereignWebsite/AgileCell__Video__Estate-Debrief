// The accounts: a table of the accounts that list agents (label, role, agents, cells, sessions, schedules), and the
// accounts with no agents listed in one line under it. Landscape keeps the role in its own column; portrait puts it under
// the label. A schedule count of 0 or null reads "not written": an account with no wake written is not zero. From estate.json accounts.
import { C, component, head, text, wrap, measure, ease, win, fmt, arr, num, FLOOR } from '../ed-kit/kit.js';

const FIG = ['agents', 'cells', 'sessions', 'schedules'];
const val = (a, k) => { const m = num(a[k]); if (k === 'schedules' && !m) return 'not written'; return m == null ? 'n/a' : fmt(m); };
// label then id (the other scenes use the ids), once when they are the same
const name = (a) => { const l = a.label ?? a.id ?? 'n/a', id = a.id; return id && id !== l ? `${l} · ${id}` : String(l); };

// a role is a list ("router.c, c.decisions, ..."): cut at a whole item and say how many more, never mid-word (art director, round 2)
function roleLines(c, s, fs, U, w, L) {
  const items = String(s).split(/,\s*/).filter(Boolean), fits = (x) => measure(c, x, fs, U, 500) <= w;
  for (let keep = items.length; keep >= 1; keep--) {
    const more = items.length - keep, lines = [[]];
    for (const it of items.slice(0, keep)) { const cur = lines[lines.length - 1]; if (cur.length && !fits([...cur, it].join(', ') + ',')) lines.push([it]); else cur.push(it); }
    const out = lines.map((l, i) => l.join(', ') + (i < lines.length - 1 ? ',' : '')); if (more) out[out.length - 1] += `, +${more} more`;
    if (out.length <= L && out.every(fits)) return out;
  }
  return [`${items.length} roles`];
}
const S = component({
  id: 'ed-accounts', title: 'The accounts that make up the estate', seconds: 9,
  beat: 'The accounts with agents, each with its role and its agents, cells, sessions and schedules; the rest in one line.',
}, (c, F, t, D) => {
  const U = F.U, acc = arr(D.accounts).filter(Boolean), n = acc.length, nw = fmt(n), fs = FLOOR, lh = fs * U * 1.2;
  const hw = [nw, n === 1 ? 'account,' : 'accounts,', 'one', 'estate.'], yh = head(c, F, hw, nw, t);
  if (!n) { text(c, 'No accounts in this reading.', F.x0, yh + 9 * U, { size: fs, color: C.dim, U, weight: 500 }); return; }
  const withAgents = acc.filter((a) => (num(a.agents) || 0) > 0), none = acc.filter((a) => !((num(a.agents) || 0) > 0));
  // figure columns sized to their longest entry, so nothing is cut
  const figW = FIG.map((k) => Math.max(measure(c, k, fs, U, 500), ...withAgents.map((a) => measure(c, val(a, k), fs, U, 700))));
  const fg = (F.P ? 2.6 : 3.4) * U, figsW = figW.reduce((s, w) => s + w, 0) + fg * (FIG.length - 1);
  const labW = Math.max(0, ...withAgents.map((a) => measure(c, name(a), fs, U, 700))) + 3 * U;
  // header baseline: in landscape on the headline's own line when there is room beside it, then the rows
  const besideHead = !F.P && yh === F.top + 7 * U && F.x0 + measure(c, hw.join(' '), 6.2, U, 700) + 6 * U < F.x1 - figsW;
  const hy = besideHead ? yh : yh + 6.4 * U, ry = hy + (besideHead ? 2.4 : 1.6) * U;
  const minRow = F.P ? 2 * lh + 1.2 * U : lh + 1.6 * U;
  const alsoFor = (over) => {
    const p = [];
    if (over.length) p.push(`+${fmt(over.length)} more with agents: ${over.map(name).join(', ')}.`);
    if (none.length) p.push(`No agents listed: ${none.map((a) => (a.label && a.id && a.label !== a.id ? `${a.label} (${a.id})` : String(a.id ?? a.label ?? 'n/a'))).join(', ')}.`);
    return p.length ? wrap(c, p.join(' '), fs, U, F.w, { weight: 500 }) : [];
  };
  let shown = withAgents, also = alsoFor([]);
  const room = () => F.bottom - (also.length ? also.length * lh + 1.6 * U : 0) - ry;
  const fit = Math.max(1, Math.floor(room() / minRow));
  if (shown.length > fit) { shown = withAgents.slice(0, fit); also = alsoFor(withAgents.slice(fit)); while (shown.length > 1 && shown.length * minRow > room()) { shown = shown.slice(0, -1); also = alsoFor(withAgents.slice(shown.length)); } }
  const rows = shown.length, rh = rows ? Math.min(room() / rows, F.P ? 17 * U : 14 * U) : 0;
  const hk = ease(win(t, 0.3, 0.9));
  // header: the four figure names, right-aligned over their columns
  let fx = F.x1; const right = []; for (let j = FIG.length - 1; j >= 0; j--) { right[j] = fx; fx -= figW[j] + fg; }
  if (rows) FIG.forEach((k, j) => text(c, k, right[j], hy, { size: fs, weight: 500, color: C.dim, U, align: 'right', alpha: hk }));
  const roleX = F.P ? F.x0 : F.x0 + labW, roleW = F.P ? F.w : F.x1 - figsW - 3 * U - roleX;
  const rlh = F.P ? lh : fs * U * 1.1; // role lines sit a little closer in landscape
  const roleL = F.P ? (rh >= 3 * lh + 1.2 * U ? 2 : 1) : (rh >= rlh + fs * U + 1.2 * U ? 2 : 1);
  shown.forEach((a, i) => {
    const ki = ease(win(t, 0.4 + i * 0.15, 1 + i * 0.15)), y = ry + i * rh;
    c.save(); c.globalAlpha = ki; c.strokeStyle = C.line; c.lineWidth = Math.max(1, 0.2 * U); c.beginPath(); c.moveTo(F.x0, y); c.lineTo(F.x1, y); c.stroke(); c.restore();
    const role = roleLines(c, a.role ?? 'n/a', fs, U, roleW, roleL);
    const bh = F.P ? (1 + role.length) * lh : lh + (role.length - 1) * rlh, y0 = y + (rh - bh) / 2 + 0.8 * lh;
    text(c, name(a), F.x0, y0, { size: fs, weight: 700, U, alpha: ki });
    FIG.forEach((k, j) => { const s = val(a, k); text(c, s, right[j], y0, { size: fs, weight: /\d/.test(s) ? 700 : 500, color: /\d/.test(s) ? C.mint : C.dim, U, align: 'right', alpha: ki }); });
    role.forEach((l, j) => text(c, l, roleX, F.P ? y0 + (j + 1) * lh : y0 + j * rlh, { size: fs, weight: 500, color: C.dim, U, alpha: ki, max: roleW }));
  });
  const ay = F.bottom - also.length * lh + 0.8 * lh, ak = ease(win(t, 0.6 + rows * 0.15, 1.2 + rows * 0.15));
  also.forEach((l, j) => text(c, l, F.x0, ay + j * lh, { size: fs, weight: 500, color: C.dim, U, alpha: ak, max: F.w }));
});
export const meta = S.meta, create = S.create;
