// v0.10, the pulse: the estate's commit heartbeat, one beat per day read, height by commits; the part day dashed,
// "so far". The map stays faint behind and its lights brighten as each beat passes.
// By cl-1.productions.estate-debrief (an AI agent).
import { C, component, head, text, para, ease, win, fmt, arr, num, day, FLOOR } from '../ed-kit/kit.js';
import { mapFor, drawMap, fadeIn, pill, readAt, rgba } from '../ed-map/layout.js';

const S = component({
  id: 'ed2-pulse', title: 'The pulse: commits a day', seconds: 6,
  beat: 'A heartbeat across the band, one beat per day, height by commits; today dashed and marked so far.',
}, (c, F, t, D) => {
  const U = F.U, L = mapFor(D, F), days = arr(D.activity?.days).filter((d) => d && d.date), r = readAt(D.read_at);
  const val = (d) => num(d.commits) || 0, total = days.reduce((a, d) => a + val(d), 0), max = Math.max(1, ...days.map(val));
  const part = days.find((d) => r && String(d.date).slice(0, 10) === r.iso), full = days.filter((d) => d !== part), fullSum = full.reduce((a, d) => a + val(d), 0);
  const n = days.length || 1, T0 = 0.5, T1 = 3.8, beatT = (i) => T0 + (T1 - T0) * (i + 0.5) / n; // when the head crosses each beat
  const boost = days.reduce((a, d, i) => a + Math.exp(-(((t - beatT(i)) / 0.22) ** 2)) * val(d) / max, 0);
  drawMap(c, F, L, t, { alpha: 0.22, labels: 0, boost: Math.min(1, boost) });
  const yh = head(c, F, [fmt(total), 'commits', 'since', day(days[0]?.date, { month: true })], null, t);
  const sub = part ? `${fmt(fullSum)} in ${fmt(full.length)} full ${full.length === 1 ? 'day' : 'days'}, ${fmt(val(part))} so far today` : `${fmt(fullSum)} in ${fmt(full.length)} full ${full.length === 1 ? 'day' : 'days'}`;
  // when the analyst states a change of basis, say it once on screen (audience panel, v0.12): totals moved between reads
  const rebased = /basis change|shallow clones/i.test(String(D.activity?.note || ''));
  const ys = para(c, rebased ? `${sub}; counted again from full history, earlier reads were low` : sub, F.x0, yh + 5.2 * U, { size: FLOOR, U, max: F.w, color: C.dim, weight: 500, alpha: ease(win(t, 0.3, 0.9)) });
  // geometry: the baseline low in the band, day numbers under it, the tallest beat reaching just under the line above
  const yLab = F.bottom - 1.2 * U, base = yLab - (F.P ? 6 : 5.6) * U, top = ys + (F.P ? 10 : 8.5) * U, H = Math.max(6 * U, base - top);
  const x0 = F.x0, w = F.w, step = w / n, X = (i) => x0 + step * (i + 0.5), hh = (d) => H * (0.12 + 0.88 * val(d) / max);
  // the heartbeat path as a list of points; segments of the part day are dashed
  const pts = []; pts.push([x0, base, -1]);
  days.forEach((d, i) => { const x = X(i), bw = step * 0.34, h = hh(d);
    pts.push([x - bw, base, i], [x - bw * 0.55, base + Math.min(h * 0.06, 0.6 * U), i], [x - bw * 0.2, base - h, i], [x + bw * 0.15, base + Math.min(h * 0.14, 1.3 * U), i], [x + bw * 0.5, base, i], [x + bw, base, i]); });
  pts.push([x0 + w, base, -1]);
  const head_ = x0 + w * ease(win(t, T0 - 0.2, T1 + 0.25)) ; // the drawing head
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  for (let j = 1; j < pts.length; j++) {
    const [ax, ay] = pts[j - 1], [bx, by, i] = pts[j]; if (ax > head_) break;
    const f = Math.min(1, (head_ - ax) / Math.max(1e-6, bx - ax)), ex = ax + (bx - ax) * f, ey = ay + (by - ay) * f, dashed = part && i >= 0 && days[i] === part;
    c.setLineDash(dashed ? [1.2 * U, 0.9 * U] : []); c.strokeStyle = dashed ? rgba(C.mint, 0.85) : C.mint; c.lineWidth = Math.max(2, 0.45 * U);
    c.shadowColor = rgba(C.mint, 0.6); c.shadowBlur = 1.4 * U; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ex, ey); c.stroke();
  }
  c.restore();
  // a soft glow running along the finished line, slowly, once every 2.5 s
  if (t > T1 + 0.3) { const gx = x0 + w * (((t - T1 - 0.3) / 2.5) % 1); const g = c.createRadialGradient(gx, base, 0, gx, base, 4 * U); g.addColorStop(0, rgba(C.mint, 0.45)); g.addColorStop(1, rgba(C.mint, 0)); c.fillStyle = g; c.beginPath(); c.arc(gx, base, 4 * U, 0, 6.283); c.fill(); }
  // day numbers under the beats, the month once
  // every day labelled from the start (23 to 30), not only once the line has reached it
  days.forEach((d, i) => { const a = ease(win(t, 0.3 + i * 0.05, 0.8 + i * 0.05)); const s = i === 0 ? day(d.date, { month: true }) : String(+String(d.date).slice(8, 10));
    text(c, s, X(i), yLab, { size: FLOOR, U, weight: d === part ? 700 : 500, color: d === part ? C.ink : C.dim, align: 'center', alpha: a }); });
  // two labels only: the peak day's count and the part day's "so far"
  const peakI = days.reduce((b, d, i) => (val(d) > val(days[b]) ? i : b), 0), labs = [[peakI, fmt(val(days[peakI]))]];
  if (part) labs.push([days.indexOf(part), `${fmt(val(part))} so far`]);
  labs.forEach(([i, s]) => { if (i < 0) return; const a = ease(win(t, beatT(i) + 0.1, beatT(i) + 0.5)); const { w: pw, h: ph } = pill(c, F, 0, 0, s, { alpha: 0 });
    const px = Math.min(F.x1 - pw, Math.max(F.x0, X(i) - pw / 2)), py = base - hh(days[i]) - ph - 1.2 * U; pill(c, F, px, py, s, { alpha: a }); });
  fadeIn(c, F, t);
});
export const meta = S.meta, create = S.create;
