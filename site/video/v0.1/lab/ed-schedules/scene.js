// Schedules: the total, then each rhythm drawn as its own pulse over one week (hourly ones dense, daily seven, weekly one),
// the split by account, and how they were counted. A teal playhead walks the week once the lanes are in.
import { C, component, head, tile, text, para, wrap, rrect, measure, ease, win, fmt, source, arr, num } from '../ed-kit/kit.js';

const PER_WEEK = { hourly: 168, 'twice daily': 14, daily: 7, weekdays: 5, weekly: 1, fortnightly: 0.5, monthly: 0.25 };

const S = component({
  id: 'ed-schedules', title: 'Schedules, by rhythm', seconds: 14,
  beat: 'How many schedules wake the agents, each rhythm as a pulse across one week, and the split by account.',
}, (c, F, t, D) => {
  const U = F.U, S0 = D.schedules || {}, total = num(S0.total), tw = fmt(total);
  const yh = head(c, F, [tw, 'schedules', 'keep', 'the', 'agents', 'waking'], tw, t);
  const k = ease(win(t, 0.4, 2)), gap = 2.4 * U, ty = yh + 6 * U;
  const acc = arr(S0.by_account).map((r) => `${r?.account ?? "n/a"}\u00a0${fmt(num(r?.count))}`);
  const accS = 'By account: ' + (acc.length ? acc.join("\u00a0· ") : 'n/a');
  const note = `How counted: ${String(S0.how_counted || "n/a").replace(/[.\s]+$/, "")}. Counted from what agents write in public, never read from Claude.`;
  const fa = ease(win(t, 1.4, 2.2));
  let lx, lw, ly, lb;
  if (F.P) {
    const th = 20 * U; tile(c, F, F.x0, ty, F.w * 0.48, th, total == null ? 'n/a' : fmt(Math.round(total * k)), 'schedules in all', { alpha: ease(win(t, 0.2, 0.9)) });
    para(c, accS, F.x0 + F.w * 0.48 + gap, ty + 6 * U, { size: 2.6, U, max: F.w * 0.52 - gap, alpha: ease(win(t, 1.2, 2)), lines: 4 });
    const lh = 2.5 * U * 1.35, fy = F.bottom - 1.2 * U - 2 * lh;
    para(c, note, F.x0, fy, { size: 2.5, U, max: F.w, alpha: fa, lines: 3 });
    lx = F.x0; lw = F.w; ly = ty + th + 8 * U; lb = fy - 9 * U;
  } else {
    const cw = 50 * U, th = 21 * U;
    tile(c, F, F.x0, ty, cw, th, total == null ? 'n/a' : fmt(Math.round(total * k)), 'schedules in all', { alpha: ease(win(t, 0.2, 0.9)) });
    const ya = para(c, accS, F.x0, ty + th + 5 * U, { size: 2.6, U, max: cw, color: C.ink, alpha: ease(win(t, 1.2, 2)), lines: 3 });
    para(c, note, F.x0, ya + 5 * U, { size: 2.5, U, max: cw, alpha: fa, lines: 4 });
    lx = F.x0 + cw + 8 * U; lw = F.x1 - lx; ly = ty + 3 * U; lb = F.bottom - 8 * U;
  }
  const rows = arr(S0.by_rhythm).map((r) => ({ name: String(r?.rhythm ?? 'n/a'), n: num(r?.count) }));
  text(c, 'Each rhythm across one week', lx, ly - 3 * U, { size: 2.6, weight: 700, U, alpha: ease(win(t, 0.5, 1.1)) });
  if (!rows.length) { text(c, 'No rhythms listed in this reading.', lx, ly + 5 * U, { size: 2.8, weight: 500, color: C.dim, U }); }
  else {
    const rh = Math.min((lb - ly) / rows.length, 11 * U), maxN = Math.max(1, ...rows.map((r) => r.n || 0));
    const labW = Math.min(lw * 0.36, Math.max(...rows.map((r) => measure(c, r.name, 2.8, U, 600) + measure(c, fmt(r.n) + ' ', 3.4, U, 800))) + 3 * U);
    const tx = lx + labW, trk = lw - labW, sweep = ease(win(t, 0.6, 2.2));
    rows.forEach((r, i) => {
      const y = ly + i * rh, h = rh * 0.62, yb = y + (rh - h) / 2, a = ease(win(t, 0.4 + i * 0.12, 1 + i * 0.12));
      const wn = text(c, fmt(r.n) + ' ', lx, yb + h * 0.66, { size: 3.4, weight: 800, color: C.teal, U, alpha: a });
      text(c, r.name, lx + wn, yb + h * 0.66, { size: 2.8, weight: 600, U, alpha: a, max: labW - wn - U });
      c.save(); c.globalAlpha = a; rrect(c, tx, yb, trk, h, 0.6 * U, 'rgba(255,255,255,0.04)', C.line, Math.max(1, 0.2 * U)); c.restore();
      const per = PER_WEEK[r.name.toLowerCase().trim()], th2 = h * (0.35 + 0.55 * (r.n || 0) / maxN);
      c.save(); c.fillStyle = C.mint;
      if (per && r.n) {
        // one tick per wake across the week
        const nT = Math.max(1, Math.round(per)), step = trk / nT, tkw = Math.max(1, Math.min(0.5 * U, step * 0.45));
        for (let j = 0; j < nT; j++) { const x = tx + step * (j + 0.5); if (x - tx > trk * sweep) break; c.fillRect(x - tkw / 2, yb + (h - th2) / 2, tkw, th2); }
      } else if (r.n) {
        // a rhythm the film does not know: one dot per schedule
        const nD = Math.min(r.n, 40), step = trk / nD;
        for (let j = 0; j < nD; j++) { const x = tx + step * (j + 0.5); if (x - tx > trk * sweep) break; c.beginPath(); c.arc(x, yb + h / 2, Math.min(h * 0.18, step * 0.35), 0, 7); c.fill(); }
      }
      c.restore();
    });
    // day marks under the lanes, and a teal playhead walking the week after the lanes are in
    const yb2 = ly + rows.length * rh;
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((d, j) => text(c, d, tx + trk * (j + 0.5) / 7, yb2 + 2.6 * U, { size: 2.4, weight: 500, color: C.dim, U, align: 'center', alpha: ease(win(t, 1.4, 2)) }));
    if (t > 2.2) {
      const p = ((t - 2.2) / 8) % 1, x = tx + trk * p;
      c.save(); c.globalAlpha = 0.85 * ease(win(t, 2.2, 2.8)); c.strokeStyle = C.teal; c.lineWidth = Math.max(1, 0.3 * U);
      c.beginPath(); c.moveTo(x, ly); c.lineTo(x, yb2); c.stroke(); c.restore();
    }
  }
  source(c, F, 'estate.json, schedules', ease(win(t, 1, 2)));
});
export const meta = S.meta, create = S.create;
