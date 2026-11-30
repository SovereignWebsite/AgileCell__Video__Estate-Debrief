// The accounts: one card per account in the estate, with its role and its four figures (agents, cells, sessions,
// schedules). Every figure is read from estate.json accounts; a missing one prints n/a. Cards rise in over 2 s, then hold.
import { C, component, headline, text, rrect, ease, win, fmt, source } from '../ed-kit/kit.js';

const FIG = [['agents', 'agents'], ['cells', 'cells'], ['sessions', 'sessions'], ['schedules', 'schedules']];
const num = (v) => (v == null || !Number.isFinite(Number(v)) ? null : Number(v));

const S = component({
  id: 'ed-accounts', title: 'The accounts that make up the estate', seconds: 14,
  beat: 'One card per account: what it is for, and how many agents, cells, sessions and schedules it runs.',
}, (c, F, t, D) => {
  const U = F.U, acc = Array.isArray(D.accounts) ? D.accounts.filter(Boolean) : [], n = acc.length;
  const hk = ease(win(t, 0, 0.8));
  const yh = headline(c, F, [String(n), n === 1 ? 'account,' : 'accounts,', 'one', 'estate.'], String(n), F.top + 7 * U, { alpha: hk });
  if (!n) { text(c, 'No accounts in this reading (n/a).', F.x0, yh + 8 * U, { size: 3, color: C.dim, U }); source(c, F, 'estate.json accounts, from each account\'s public home'); return; }

  const cols = F.P ? 2 : 4, rows = Math.ceil(n / cols), gap = (rows > 4 ? 1.4 : 2.2) * U;
  let gy = yh + 4.6 * U;
  const avail = F.bottom - gy, full = (avail - gap * (rows - 1)) / rows >= 19 * U;
  if (!full) { // compact cards carry the four figures as bare numbers: say once what they are
    text(c, 'Figures on each card: agents · cells · sessions · schedules', F.x0, gy + 2.2 * U, { size: 2.4, weight: 500, color: C.dim, U, alpha: hk, max: F.w });
    gy += 3.8 * U;
  }
  const cw = (F.w - gap * (cols - 1)) / cols, ch = Math.min(24 * U, (F.bottom - gy - gap * (rows - 1)) / rows), pad = 2 * U;
  const k = ease(win(t, 0.5, 2.2));
  acc.forEach((a, i) => {
    const ki = ease(win(t, 0.3 + i * 0.08, 1.1 + i * 0.08)), x = F.x0 + (i % cols) * (cw + gap), y = gy + Math.floor(i / cols) * (ch + gap) + (1 - ki) * 2 * U;
    c.save(); c.globalAlpha = ki; rrect(c, x, y, cw, ch, 1.6 * U, 'rgba(255,255,255,0.05)', C.line, Math.max(1, 0.25 * U)); c.restore();
    rrect(c, x, y + 1.2 * U, 0.6 * U, ch - 2.4 * U, 0.3 * U, i % 2 ? C.teal : C.mint);
    const iw = cw - 2 * pad, live = (v) => { const m = num(v); return m == null ? 'n/a' : fmt(Math.round(m * k)); };
    if (full) {
      text(c, a.label ?? 'n/a', x + pad, y + 5 * U, { size: 3.2, weight: 700, U, alpha: ki, max: iw });
      text(c, a.role ?? 'n/a', x + pad, y + 8.8 * U, { size: 2.5, weight: 500, color: C.dim, U, alpha: ki, max: iw });
      const hw = iw / 2;
      FIG.forEach(([key, lab], j) => {
        const fx = x + pad + (j % 2) * hw, fy = y + ch - (j < 2 ? 7.4 : 2.8) * U;
        const nw = text(c, live(a[key]), fx, fy, { size: 3.4, weight: 800, color: j === 1 ? C.teal : C.mint, U, alpha: ki, max: hw * 0.5 });
        text(c, lab, fx + nw + 1 * U, fy, { size: 2.4, weight: 500, color: C.dim, U, alpha: ki, max: hw - nw - 1.6 * U });
      });
    } else {
      const nums = FIG.map(([key]) => live(a[key])).join(' · ');
      if (ch >= 12.6 * U) { // three lines: label, role, the four figures
        text(c, a.label ?? 'n/a', x + pad, y + 4.4 * U, { size: 3, weight: 700, U, alpha: ki, max: iw });
        text(c, a.role ?? 'n/a', x + pad, y + 7.6 * U, { size: 2.4, weight: 500, color: C.dim, U, alpha: ki, max: iw });
        text(c, nums, x + pad, y + 11.2 * U, { size: 2.8, weight: 800, color: C.mint, U, alpha: ki, max: iw });
      } else { // two lines: label and figures, then role
        const s1 = Math.min(3, ch / U * 0.24), mid = y + ch / 2;
        text(c, a.label ?? 'n/a', x + pad, y + 1.4 * U + s1 * U, { size: s1, weight: 700, U, alpha: ki, max: iw * 0.5 });
        text(c, a.role ?? 'n/a', x + pad, mid + 1.4 * U, { size: 2.4, weight: 500, color: C.dim, U, alpha: ki, max: iw });
        text(c, nums, x + cw - pad, y + 1.4 * U + s1 * U, { size: 2.8, weight: 800, color: C.mint, U, alpha: ki, align: 'right', max: iw * 0.48 });
      }
    }
  });
  source(c, F, 'estate.json accounts, from each account\'s public home', hk);
});
export const meta = S.meta, create = S.create;
