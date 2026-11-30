// The films the cells made: one row per film, published and later versions first, with its cell, version and status
// (a dot and the word). Rows that do not fit are counted as "+K more". All from estate.json cells[].films.
import { C, component, headline, text, rrect, measure, ease, win, fmt, source } from '../ed-kit/kit.js';

const dot = (s) => (/published|approved|finished/.test(s) ? C.mint : /review|building|running|sprint/.test(s) ? C.teal : C.dim);
const ver = (v) => (typeof v === 'string' && /\d/.test(v) ? v.replace(/^[^\d]*/, '').split('.').map((x) => parseInt(x, 10) || 0) : null);
const cmpVer = (a, b) => { const x = ver(a) || [-1], y = ver(b) || [-1]; for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] ?? 0) - (y[i] ?? 0); if (d) return d; } return 0; };

const S = component({
  id: 'ed-films', title: 'The films the cells made', seconds: 14,
  beat: 'Every film in the estate, published first: its cell, its latest version and where it stands.',
}, (c, F, t, D) => {
  const U = F.U, hk = ease(win(t, 0, 0.8));
  // a film is one title in a cell; the data lists one entry per version, so group by title and keep the latest
  const films = (Array.isArray(D.cells) ? D.cells : []).filter(Boolean).flatMap((x) => { const by = {}; for (const f of (Array.isArray(x.films) ? x.films : []).filter(Boolean)) (by[f.title || x.title || 'n/a'] = by[f.title || x.title || 'n/a'] || []).push(f);
    return Object.entries(by).map(([title, vs]) => { const last = [...vs].sort((a, b) => cmpVer(b.version, a.version))[0]; return { ...last, title, status: String(last.status || 'n/a').replace(/\s*\(.*\)$/, ''), versions: vs.length, cell: (x.title || x.name) === title ? '' : (x.title || x.name || 'n/a') }; }); });
  films.sort((a, b) => (b.versions - a.versions) || cmpVer(b.version, a.version));
  const n = films.length, nv = films.reduce((a, f) => a + f.versions, 0);
  const yh = headline(c, F, [String(n) + (n === 1 ? ' film,' : ' films,'), String(nv), nv === 1 ? 'version.' : 'versions.'], String(nv), F.top + 7 * U, { alpha: hk });
  if (!n) { text(c, 'No films in this reading yet.', F.x0, yh + 8 * U, { size: 3, color: C.dim, U }); source(c, F, 'estate.json cells, the films each cell lists'); return; }

  const gy = yh + 3.4 * U, gh = F.bottom - gy, cols = F.P ? 1 : 2, gap = 3 * U, rh = F.P ? 8.6 * U : 5.6 * U;
  const fit = Math.max(1, Math.floor(gh / rh)), cap = fit * cols, more = n > cap ? n - (cap - 1) : 0, shown = more ? films.slice(0, cap - 1) : films;
  const per = Math.min(fit, Math.ceil((shown.length + (more ? 1 : 0)) / cols)), cw = (F.w - gap * (cols - 1)) / cols;
  // fixed columns for the status word and the version badge, so they line up down the list
  const stW = Math.max(...shown.map((f) => measure(c, f.status || 'n/a', 2.4, U, 500))), bW = Math.max(...shown.map((f) => measure(c, f.version || 'n/a', 2.4, U, 700))) + 1.6 * U;
  shown.forEach((f, i) => {
    const ki = ease(win(t, 0.3 + i * (1.4 / shown.length), 0.9 + i * (1.4 / shown.length)));
    const x = F.x0 + Math.floor(i / per) * (cw + gap), y = gy + (i % per) * rh;
    c.save(); c.globalAlpha = ki * 0.9; c.strokeStyle = C.line; c.lineWidth = Math.max(1, 0.2 * U); c.beginPath(); c.moveTo(x, y + rh); c.lineTo(x + cw, y + rh); c.stroke(); c.restore();
    const st = f.status || 'n/a', v = f.version || 'n/a', l1 = F.P ? y + 3.8 * U : y + rh * 0.66;
    // right side: status word, then the version badge
    let right = x + cw - stW;
    text(c, st, right, l1, { size: 2.4, weight: 500, color: C.dim, U, alpha: ki });
    c.save(); c.globalAlpha = ki; c.fillStyle = dot(st); c.beginPath(); c.arc(right - 1.6 * U, l1 - 0.85 * U, 0.8 * U, 0, 7); c.fill(); c.restore();
    right -= 3.6 * U;
    const bw = bW;
    c.save(); c.globalAlpha = ki; rrect(c, right - bw, l1 - 2.45 * U, bw, 3.2 * U, 0.8 * U, null, C.teal, Math.max(1, 0.2 * U)); c.restore();
    text(c, v, right - bw / 2, l1, { size: 2.4, weight: 700, color: C.teal, U, align: 'center', alpha: ki });
    right -= bw + 1.6 * U;
    if (F.P) {
      text(c, f.title || 'n/a', x, l1, { size: 3, weight: 700, U, alpha: ki, max: right - x });
      text(c, f.cell, x, y + 7.2 * U, { size: 2.4, weight: 500, color: C.dim, U, alpha: ki, max: cw });
    } else {
      const tw = (right - x) * 0.56;
      text(c, f.title || 'n/a', x, l1, { size: 2.9, weight: 700, U, alpha: ki, max: tw - 1.4 * U });
      text(c, f.cell, x + tw, l1, { size: 2.4, weight: 500, color: C.dim, U, alpha: ki, max: right - x - tw });
    }
  });
  if (more) {
    const i = cap - 1, x = F.x0 + Math.floor(i / per) * (cw + gap), y = gy + (i % per) * rh;
    text(c, `+${fmt(more)} more`, x, y + (F.P ? 4.8 * U : rh * 0.66), { size: 2.8, weight: 700, color: C.mint, U, alpha: ease(win(t, 1.6, 2.2)) });
  }
  source(c, F, 'estate.json cells, the films each cell lists', hk);
});
export const meta = S.meta, create = S.create;
