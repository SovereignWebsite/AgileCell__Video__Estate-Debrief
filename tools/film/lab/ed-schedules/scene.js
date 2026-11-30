// Schedules: how many are written down, each rhythm as its own lane of ticks across one week, which accounts
// write wakes and which write none (no wake written is not zero), and where the count comes from.
import { C, component, head, text, para, wrap, rrect, measure, FLOOR, ease, win, fmt, arr, num } from '../ed-kit/kit.js';

const PER_WEEK = { hourly: 168, 'every 2 hours': 84, 'every 3 hours': 56, 'every 4 hours': 42, 'every 6 hours': 28, 'a few times a day': 21, 'twice daily': 14, 'twice a day': 14, daily: 7, weekdays: 5, weekly: 1 };
const OFF = /^(off|none|disabled|off or not set|not set)$/i;

const S = component({
  id: 'ed-schedules', title: 'Schedules, by rhythm', seconds: 8,
  beat: 'How many schedules agents write down, each rhythm as a lane across one week, and which accounts write them.',
}, (c, F, t, D) => {
  const U = F.U, S0 = D.schedules || {}, total = num(S0.total), tw = fmt(total), L = FLOOR * U * 1.35;
  const yh = head(c, F, [tw, total === 1 ? 'schedule' : 'schedules', 'written', 'down'], total == null ? null : tw, t);
  // accounts: those with a count, then the rest by name ("not written" is not the same as zero)
  const withN = arr(S0.by_account).filter((r) => (num(r?.count) || 0) > 0).sort((a, b) => num(b.count) - num(a.count));
  const has = new Set(withN.map((r) => String(r.account)));
  // only accounts with agents listed can write a wake down (story editor, round 2): the rest are not counted here
  const others = arr(D.accounts).filter((a) => (num(a?.agents) || 0) > 0).map((a) => String(a?.id ?? '')).filter((id) => id && !has.has(id));
  const accS = withN.length ? withN.map((r) => `${r.account} ${fmt(num(r.count))}`).join('  ·  ') : 'none';
  const notS = others.length ? `No wake written: ${others.join(', ')}` : '';
  const note = 'From what agents write in their own areas.';
  const a1 = ease(win(t, 1.0, 1.8)), a2 = ease(win(t, 1.3, 2.1)), a3 = ease(win(t, 1.6, 2.4));
  let lx, lw, ly, lb;
  if (F.P) {
    const nn = notS ? wrap(c, notS, FLOOR, U, F.w).length : 0;
    let y = F.bottom - 1.2 * U;
    text(c, note, F.x0, y, { size: FLOOR, weight: 500, color: C.dim, U, alpha: a3 });
    y -= 4 * U + L;
    if (nn) { para(c, notS, F.x0, y - (nn - 1) * L, { size: FLOOR, U, max: F.w, color: C.dim, alpha: a2 }); y -= nn * L; }
    text(c, accS, F.x0, y, { size: FLOOR, weight: 700, color: C.ink, U, alpha: a1, max: F.w }); y -= L;
    text(c, 'Wakes written by account', F.x0, y, { size: FLOOR, weight: 600, color: C.dim, U, alpha: a1 });
    lx = F.x0; lw = F.w; ly = yh + 11 * U; lb = y - 7 * U;
  } else {
    const cw = 50 * U; let y = yh + 9 * U;
    text(c, 'Wakes written by account', F.x0, y, { size: FLOOR, weight: 600, color: C.dim, U, alpha: a1 }); y += L * 1.2;
    withN.slice(0, 4).forEach((r) => { text(c, String(r.account), F.x0, y, { size: FLOOR, weight: 700, U, alpha: a1 }); text(c, fmt(num(r.count)), F.x0 + 16 * U, y, { size: FLOOR, weight: 700, U, alpha: a1 }); y += L; });
    if (!withN.length) { text(c, 'none', F.x0, y, { size: FLOOR, weight: 600, color: C.dim, U, alpha: a1 }); y += L; }
    if (notS) y = para(c, notS, F.x0, y + 1.5 * U, { size: FLOOR, U, max: cw, color: C.dim, alpha: a2, lines: 3 }) + L;
    para(c, note, F.x0, Math.max(y + 1.5 * U, F.bottom - 1.2 * U - L), { size: FLOOR, U, max: cw, color: C.dim, alpha: a3, lines: 2 });
    lx = F.x0 + cw + 8 * U; lw = F.x1 - lx; ly = yh + 11 * U; lb = F.bottom - 1 * U;
  }
  let rows = arr(S0.by_rhythm).map((r) => ({ name: String(r?.rhythm ?? 'n/a'), n: num(r?.count) })).sort((a, b) => (OFF.test(a.name) ? 1 : 0) - (OFF.test(b.name) ? 1 : 0));
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  if (!rows.length) { text(c, 'No rhythms listed in this reading.', lx, ly + 5 * U, { size: FLOOR, weight: 500, color: C.dim, U }); return; }
  // fewer, bigger lanes: as many as fit at 9 units, the rest as '+K more'
  const fit = Math.max(1, Math.floor((lb - ly) / (6.4 * U)));
  let more = 0; if (rows.length > fit) { more = rows.length - (fit - 1); rows = rows.slice(0, fit - 1); }
  const rh = Math.min((lb - ly) / (rows.length + (more ? 1 : 0)), 11 * U);
  const labW = Math.min(lw * 0.4, Math.max(...rows.map((r) => measure(c, fmt(r.n) + '  ' + (OFF.test(r.name.trim()) ? '' : r.name), FLOOR, U, 700))) + 3 * U);
  const tx = lx + labW, trk = lw - labW, sweep = ease(win(t, 0.6, 2.2));
  // day marks over the lanes
  const dw = Math.max(...days.map((d) => measure(c, d, FLOOR, U, 500))) + 1.6 * U <= trk / 7;
  days.forEach((d, j) => text(c, dw ? d : d.slice(0, 2), tx + trk * (j + 0.5) / 7, ly - 2 * U, { size: FLOOR, weight: 500, color: C.dim, U, align: 'center', alpha: ease(win(t, 0.6, 1.2)) }));
  rows.forEach((r, i) => {
    const y = ly + i * rh, h = rh * 0.7, yb = y + (rh - h) / 2, a = ease(win(t, 0.4 + i * 0.12, 1 + i * 0.12)), base = y + rh / 2 + FLOOR * U * 0.36;
    const off = OFF.test(r.name.trim());
    const wn = text(c, fmt(r.n), lx, base, { size: FLOOR, weight: 800, color: C.ink, U, alpha: a });
    const ls = off ? [] : wrap(c, r.name, FLOOR, U, labW - wn - 3 * U, { weight: 600 });
    ls.slice(0, 2).forEach((l, j) => text(c, l, lx + wn + 1.6 * U, base + (j - (Math.min(2, ls.length) - 1) / 2) * FLOOR * U * 1.1, { size: FLOOR, weight: 600, color: C.dim, U, alpha: a }));
    c.save(); c.globalAlpha = a; rrect(c, tx, yb, trk, h, 0.8 * U, 'rgba(255,255,255,0.04)', C.line, Math.max(1, 0.2 * U)); c.restore();
    if (off) { text(c, 'off or not set', tx + 2.4 * U, base, { size: FLOOR, weight: 500, color: C.dim, U, alpha: a }); return; }
    const per = PER_WEEK[r.name.toLowerCase().trim()];
    c.save(); c.globalAlpha = a; c.fillStyle = C.mint;
    if (per && r.n) {
      // one tick per wake across the week
      const nT = Math.max(1, Math.round(per)), step = trk / nT, tkw = Math.max(1, Math.min(0.6 * U, step * 0.45)), th2 = h * 0.6;
      for (let j = 0; j < nT; j++) { const x = tx + step * (j + 0.5); if (x - tx > trk * sweep) break; c.fillRect(x - tkw / 2, yb + (h - th2) / 2, tkw, th2); }
    } else if (r.n) {
      // a rhythm the film cannot place on a clock: one dot per schedule
      const nD = Math.min(r.n, 40), step = trk / nD;
      for (let j = 0; j < nD; j++) { const x = tx + step * (j + 0.5); if (x - tx > trk * sweep) break; c.beginPath(); c.arc(x, yb + h / 2, Math.min(h * 0.18, step * 0.35), 0, 7); c.fill(); }
    }
    c.restore();
  });
  if (more) text(c, `+${more} more`, lx, ly + rows.length * rh + rh / 2 + FLOOR * U * 0.36, { size: FLOOR, weight: 500, color: C.dim, U });
});
export const meta = S.meta, create = S.create;
