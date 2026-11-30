// Activity: commits per day as mint columns (today's part-day marked "so far"), cells started and film versions
// as number rows under the columns, the busiest repositories, and where the count comes from.
import { C, component, head, text, rrect, measure, FLOOR, ease, win, fmt, arr, num, day, MONO } from '../ed-kit/kit.js';

const S = component({
  id: 'ed-activity', title: 'A week of activity', seconds: 10,
  beat: 'Commits each day of the window, with the cells started and film versions made, then where it was busiest.',
}, (c, F, t, D) => {
  const U = F.U, A = D.activity || {}, days = arr(A.days), L = FLOOR * U * 1.3;
  const today = String(D.read_at || '').slice(0, 10), part = (d) => today && String(d?.date || '').slice(0, 10) === today;
  const full = days.filter((d) => today && String(d?.date || '').slice(0, 10) < today);
  // one total, as the analyst reports it (cl-1.maestro, 06:49): every day of the window, today's part-day included, with the split said under it
  const asum = days.reduce((a, d) => a + (num(d?.commits) || 0), 0), tw = fmt(asum), hasPart = days.some(part);
  const fsum = full.reduce((a, d) => a + (num(d?.commits) || 0), 0);
  const first = days[0]?.date ? day(days[0].date, { month: true }) : null;
  const yh0 = head(c, F, full.length ? (first ? [tw, 'commits', 'since', ...first.split(' ')] : [tw, 'commits']) : days.length ? ['Commits', 'each', 'day'] : ['No', 'activity', 'in', 'this', 'reading'], full.length ? tw : days.length ? 'Commits' : 'No', t);
  if (full.length && hasPart) text(c, `${fmt(fsum)} in ${fmt(full.length)} full days, ${fmt(asum - fsum)} so far today`, F.x0, yh0 + 4.2 * U, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(t, 0.3, 0.9)) });
  const yh = full.length && hasPart ? yh0 + 4.2 * U : yh0;
  // the foot line, from the activity fields that exist
  const ra = num(A.repos_active), branch = /default branch/i.test(String(A.note || ''));
  const foot = [branch ? 'Default branches only' : null, ra != null ? `${fmt(ra)} repositories with commits` : null].filter(Boolean).join('; ');
  const fy = F.bottom - 1.2 * U;
  if (foot) text(c, foot, F.x0, fy, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(t, 1.8, 2.6)), max: F.w });
  const repos = arr(A.top_repos).slice(0, 5).map((r) => [String(r?.repo ?? 'n/a').replace(/^SovereignWebsite\//, ''), num(r?.commits)]);
  const nameW = Math.max(0, ...repos.map(([n]) => measure(c, n, FLOOR, U, 500, MONO))), valW = Math.max(0, ...repos.map(([, v]) => measure(c, fmt(v), FLOOR, U, 700)));
  const listW = Math.max(measure(c, 'Busiest repositories', FLOOR, U, 700), 3.4 * U + nameW + 2.5 * U + valW);
  const bottom = (foot ? fy - L - 2.5 * U : F.bottom - 1 * U), top = yh + 5 * U;
  let cx, cw, chB, lx, ly, lw;
  if (F.P) { const lh = 4.5 * U + 5 * L; cx = F.x0; cw = F.w; chB = bottom - lh - 5 * U; lx = F.x0; lw = F.w; ly = chB + 7 * U; }
  else { lw = Math.min(listW, F.w * 0.42); lx = F.x1 - lw; cx = F.x0; cw = lx - 7 * U - cx; chB = bottom; ly = top + 3 * U; }
  // busiest repositories
  const a0 = ease(win(t, 1.4, 2));
  text(c, 'Busiest repositories', lx, ly, { size: FLOOR, weight: 700, U, alpha: a0 });
  if (!repos.length) text(c, 'none listed', lx, ly + 1.2 * L, { size: FLOOR, weight: 500, color: C.dim, U, alpha: a0 });
  repos.forEach(([name, v], i) => {
    const yy = ly + 1.25 * L + i * L, a = ease(win(t, 1.6 + i * 0.1, 2.2 + i * 0.1));
    text(c, `${i + 1}`, lx, yy, { size: FLOOR, weight: 700, color: C.mint, U, alpha: a });
    text(c, name, lx + 3.4 * U, yy, { size: FLOOR, weight: 500, U, alpha: a, font: MONO, max: lw - 3.4 * U - valW - 2 * U });
    text(c, fmt(v), lx + lw, yy, { size: FLOOR, weight: 700, color: C.dim, U, align: 'right', alpha: a });
  });
  if (!days.length) { text(c, 'No days in the window.', cx, top + 5 * U, { size: FLOOR, weight: 500, color: C.dim, U }); return; }
  // chart: a label column for the number rows, then one column per day
  const rowsN = [['cells_started', 'cells started'], ['film_versions', 'versions, all films']].filter(([key]) => days.some((d) => key in (d || {})));
  const labW = Math.max(0, ...rowsN.map(([, s]) => measure(c, s, FLOOR, U, 600))) + 2 * U;
  const x0 = cx + labW, n = days.length, col = (cw - labW) / n;
  const rowsTop = chB - rowsN.length * L, dateB = rowsTop - 1.2 * U, base = dateB - 2 * L + 0.2 * U, ctop = top + L;
  const max = Math.max(1, ...days.map((d) => num(d?.commits) || 0)), bw = Math.min(col * 0.64, 9 * U);
  const showVal = measure(c, fmt(max), FLOOR, U, 700) < col - 0.3 * U;
  days.forEach((d, i) => {
    const k = ease(win(t, 0.4 + i * 0.1, 1.4 + i * 0.1)), v = num(d?.commits), mx = x0 + col * (i + 0.5), pd = part(d);
    const h = Math.max(0, base - ctop - 1.2 * U) * (v || 0) / max * k;
    c.save(); c.globalAlpha = pd ? 0.55 : 1; rrect(c, mx - bw / 2, base - h, bw, h, 0.5 * U, C.mint); c.restore();
    if (showVal) text(c, v == null ? 'n/a' : fmt(Math.round(v * k)), mx, base - h - 1.2 * U, { size: FLOOR, weight: 700, U, align: 'center', alpha: k, color: v == null ? C.dim : C.ink });
    const dl = day(d?.date), [wd, dn] = dl.includes(' ') ? dl.split(' ') : [dl, ''], lo = { size: FLOOR, weight: 600, color: C.dim, U, alpha: k };
    text(c, wd, mx, base + L, { ...lo, align: 'center', color: pd ? C.ink : C.dim }); text(c, dn, mx, base + 2 * L, { ...lo, align: 'center', color: pd ? C.ink : C.dim });
    // today's part-day: "so far" over its count, and a paler column
    if (pd) text(c, 'so far', mx, base - h - 1.2 * U - (showVal ? L : 0), { size: FLOOR, weight: 600, color: C.dim, U, align: 'center', alpha: k });
    rowsN.forEach(([key], ri) => {
      const m = num(d?.[key]), da = ease(win(t, 1.2 + i * 0.08, 1.8 + i * 0.08));
      text(c, m == null ? 'n/a' : fmt(m), mx, rowsTop + (ri + 1) * L - 0.3 * U, { size: FLOOR, weight: m ? 800 : 500, color: m ? C.ink : C.dim, U, align: 'center', alpha: da });
    });
  });
  const ra2 = ease(win(t, 1.1, 1.7));
  rowsN.forEach(([, s], ri) => text(c, s, cx, rowsTop + (ri + 1) * L - 0.3 * U, { size: FLOOR, weight: 600, color: C.dim, U, alpha: ra2 }));
  c.save(); c.globalAlpha = 0.6; c.fillStyle = C.line; c.fillRect(x0, base, cw - labW, Math.max(1, 0.2 * U)); c.restore();
});
export const meta = S.meta, create = S.create;
