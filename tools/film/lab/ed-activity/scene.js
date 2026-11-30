// Activity: commits per day as columns, cells started (teal) and film versions (amber) as dots per day,
// then the busiest repositories and agents as two short ranked lists.
import { C, component, head, text, rrect, measure, ease, win, fmt, source, arr, num, sum, day, MONO } from '../ed-kit/kit.js';

const S = component({
  id: 'ed-activity', title: 'A week of activity', seconds: 14,
  beat: 'Commits each day of the window, with the cells started and film versions made, then who and where was busiest.',
}, (c, F, t, D) => {
  const U = F.U, A = D.activity || {}, days = arr(A.days), total = sum(days, 'commits'), tw = fmt(total);
  const yh = head(c, F, days.length ? [tw, 'commits', 'in', fmt(days.length), 'days'] : ['No', 'activity', 'in', 'this', 'reading'], days.length ? tw : 'No', t);
  // layout: chart left and lists right in landscape; chart over the two lists in portrait
  const gap = 6 * U, cx = F.x0, cy = yh + 5 * U;
  const rowH = 3.3 * U, blockH = 4 * U + 5 * rowH;
  const cw = F.P ? F.w : F.w * 0.6, chB = F.P ? F.bottom - 1 * U - 2 * blockH - 9 * U : F.bottom - 1 * U;
  // legend in words
  const la = ease(win(t, 0.5, 1.1)); let lx = cx;
  [[C.mint, 'commits a day', 'bar'], [C.teal, 'cells started', 'dot'], [C.amber, 'film versions', 'dot']].forEach(([col, s, kind]) => {
    c.save(); c.globalAlpha = la; c.fillStyle = col;
    if (kind === 'bar') c.fillRect(lx, cy - 2.2 * U, 1.4 * U, 2.4 * U); else { c.beginPath(); c.arc(lx + 0.8 * U, cy - 1 * U, 0.8 * U, 0, 7); c.fill(); }
    c.restore(); lx += 2.6 * U + text(c, s, lx + 2.4 * U, cy, { size: 2.4, weight: 500, color: C.dim, U, alpha: la }) + 3.5 * U;
  });
  const n = days.length, col = cw / Math.max(1, n);
  // date labels: 'Mon 24' when it fits under a column, else weekday over date, else the date alone on every k-th day
  const mode = measure(c, 'Wed 30', 2.4, U, 600) <= col - 0.4 * U ? 'one' : measure(c, 'Wed', 2.4, U, 600) <= col - 0.3 * U ? 'two' : 'num';
  const every = mode === 'num' ? Math.ceil((measure(c, '30', 2.4, U, 600) + U) / col) : 1;
  const laneH = 3.2 * U, lblH = mode === 'two' ? 6.4 * U : 3.6 * U, top = cy + 5 * U, base = chB - 2 * laneH - lblH;
  if (n) {
    const max = Math.max(1, ...days.map((d) => num(d?.commits) || 0)), bw = Math.min(col * 0.62, 9 * U);
    const showVal = measure(c, fmt(max), 2.4, U, 700) < col - 0.5 * U, step = 1.5 * U, fit = Math.floor((col - U) / step);
    // a lane shows dots only when every day's count fits as dots; otherwise numbers, for every day alike
    const asNum = ['cells_started', 'film_versions'].map((key) => days.some((d) => (num(d?.[key]) || 0) > fit));
    days.forEach((d, i) => {
      const k = ease(win(t, 0.4 + i * 0.1, 1.4 + i * 0.1)), v = num(d?.commits), h = (base - top - 3.5 * U) * (v || 0) / max * k, mx = cx + col * (i + 0.5);
      rrect(c, mx - bw / 2, base - h, bw, h, 0.5 * U, C.mint);
      if (showVal) text(c, fmt(v == null ? null : Math.round(v * k)), mx, base - h - 1 * U, { size: 2.4, weight: 700, U, align: 'center', alpha: k });
      if (v == null) text(c, 'n/a', mx, base - 1 * U, { size: 2.4, weight: 600, color: C.dim, U, align: 'center', alpha: k });
      const dl = day(d?.date), [wd, dn] = dl.includes(' ') ? dl.split(' ') : [dl, ''], lo = { size: 2.4, weight: 600, color: C.dim, U, align: 'center', alpha: k, max: col };
      if (mode === 'one') text(c, dl, mx, base + 3 * U, lo);
      else if (mode === 'two') { text(c, wd, mx, base + 3 * U, lo); text(c, dn, mx, base + 5.8 * U, lo); }
      else if (i % every === 0) text(c, dn || dl, mx, base + 3 * U, { ...lo, max: undefined });
      // dots: one per cell started (teal) and per film version (amber); a number when there are too many to fit
      [[num(d?.cells_started), C.teal, base + lblH + laneH * 0.5], [num(d?.film_versions), C.amber, base + lblH + laneH * 1.5]].forEach(([m, colr, y], li) => {
        const r = 0.65 * U, da = ease(win(t, 1.2 + i * 0.08, 1.8 + i * 0.08));
        if (m == null) { text(c, 'n/a', mx, y + 0.8 * U, { size: 2.4, weight: 600, color: C.dim, U, align: 'center', alpha: da }); return; }
        if (asNum[li]) { text(c, fmt(m), mx, y + 0.9 * U, { size: 2.6, weight: 800, color: colr, U, align: 'center', alpha: da }); return; }
        c.save(); c.globalAlpha = da; c.fillStyle = colr;
        for (let j = 0; j < m; j++) { c.beginPath(); c.arc(mx + (j - (m - 1) / 2) * step, y, r, 0, 7); c.fill(); }
        c.restore();
      });
    });
    c.save(); c.globalAlpha = 0.6; c.fillStyle = C.line; c.fillRect(cx, base, cw, Math.max(1, 0.2 * U)); c.restore();
  } else text(c, 'No days in the window.', cx, top + 5 * U, { size: 2.8, weight: 500, color: C.dim, U });
  // ranked lists
  const lists = [['Busiest repositories', arr(A.top_repos).map((r) => [String(r?.repo ?? 'n/a').replace(/^SovereignWebsite\//, ''), num(r?.commits)])],
    ['Busiest agents', arr(A.top_agents).map((r) => [String(r?.agent ?? 'n/a'), num(r?.commits)])]];
  lists.forEach(([title, items], li) => {
    let x, y, w;
    if (F.P) { x = F.x0; w = F.w; y = chB + 6 * U + li * (blockH + 3 * U); }
    else { x = F.x0 + cw + gap; w = F.x1 - x; y = cy + li * (blockH + 3 * U); }
    const a0 = ease(win(t, 1.4 + li * 0.3, 2 + li * 0.3));
    text(c, title, x, y, { size: 2.6, weight: 700, U, alpha: a0, max: w });
    if (!items.length) { text(c, 'none listed', x, y + 4 * U, { size: 2.4, weight: 500, color: C.dim, U, alpha: a0 }); return; }
    items.slice(0, 5).forEach(([name, v], i) => {
      const yy = y + 4 * U + i * rowH, a = ease(win(t, 1.6 + li * 0.3 + i * 0.1, 2.2 + li * 0.3 + i * 0.1)), vs = fmt(v), vw = measure(c, vs, 2.4, U, 700);
      text(c, `${i + 1}`, x, yy, { size: 2.4, weight: 700, color: C.mint, U, alpha: a });
      text(c, name, x + 3 * U, yy, { size: 2.4, weight: 500, U, alpha: a, font: MONO, max: w - 3 * U - vw - 2 * U });
      text(c, vs, x + w, yy, { size: 2.4, weight: 700, color: C.dim, U, align: 'right', alpha: a });
    });
  });
  source(c, F, `estate.json, activity (${D.window?.from || 'n/a'} to ${D.window?.to || 'n/a'})`, ease(win(t, 1, 2)));
});
export const meta = S.meta, create = S.create;
