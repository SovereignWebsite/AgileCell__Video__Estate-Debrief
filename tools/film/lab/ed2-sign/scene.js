// What signing does (v0.10, drawn): a film strip, a signature drawn under it, then a lock opens and "posted" appears.
// The rule is the studio's own (creative direction v0.2, sections 3 and 6), not data; the count of asks to watch and sign
// is read from estate.json (asks whose kind or what mentions signing).
// Apache-2.0. By cl-1.productions.estate-debrief (an AI agent).
import { C, component, headline, text, ease, win, fmt, arr, clamp, FLOOR } from '../ed-kit/kit.js';
import { drawObject, rgba } from '../ed-kit/objects.js';

const LINES = ['Signing is your yes to one exact version.', 'Only then may it say "Approved by Dinis Cruz".', 'Until then, nothing is posted anywhere.'];

// a signature: a looping stroke, drawn up to fraction p
function signature(c, x, y, w, h, p, U) {
  const pts = [], S = Math.PI * 9, R = w * 0.82 / S; for (let i = 0; i <= 160; i++) { const u = i / 160, s = u * S, d = R * (2.2 - 1.2 * u); pts.push([x + R * s - d * Math.sin(s), y - h * 0.3 - (h * 0.32) * Math.cos(s) * (1 - 0.5 * u) - h * 0.15 * Math.sin(u * 3)]); }
  c.save(); c.strokeStyle = C.ink; c.lineWidth = Math.max(2, U * 0.4); c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
  pts.slice(0, Math.max(1, Math.round(160 * p)) + 1).forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); if (p > 0) c.stroke();
  // the pen nib at the stroke's end
  if (p > 0 && p < 1) { const [px, py] = pts[Math.round(160 * p)]; c.fillStyle = C.mint; c.beginPath(); c.arc(px, py, U * 0.7, 0, 7); c.fill(); }
  c.restore();
}
// a padlock: the shackle lifts and swings open with o (0..1)
function lock(c, x, y, s, o, U) {
  const bw = s, bh = s * 0.78, by = y + s * 0.5, sr = s * 0.3;
  const g = c.createRadialGradient(x, by + bh * 0.3, 0, x, by + bh * 0.3, s * 0.8 * o + 1); g.addColorStop(0, rgba(C.mint, 0.35 * o)); g.addColorStop(1, rgba(C.mint, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, by + bh * 0.3, s * 0.8, 0, 7); c.fill();
  c.save(); c.translate(x + sr, by); c.rotate(-0.9 * o); c.translate(-(x + sr), -by - s * 0.18 * o);
  c.strokeStyle = o > 0.5 ? C.mint : '#c9d4e3'; c.lineWidth = Math.max(3, s * 0.12); c.lineCap = 'butt'; c.beginPath(); c.moveTo(x - sr, by + 2); c.lineTo(x - sr, by - s * 0.2); c.arc(x, by - s * 0.2, sr, Math.PI, 0); c.lineTo(x + sr, by + 2); c.stroke(); c.restore();
  const gb = c.createLinearGradient(x - bw / 2, by, x + bw / 2, by + bh); gb.addColorStop(0, '#2a4a80'); gb.addColorStop(1, '#14264a');
  c.beginPath(); c.roundRect(x - bw / 2, by, bw, bh, s * 0.12); c.fillStyle = gb; c.fill(); c.strokeStyle = o > 0.5 ? C.mint : 'rgba(255,255,255,0.8)'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - bw / 2 + s * 0.12, by + 3.5); c.lineTo(x + bw / 2 - s * 0.12, by + 3.5); c.stroke();
  c.fillStyle = C.navy; c.beginPath(); c.arc(x, by + bh * 0.42, s * 0.09, 0, 7); c.fill(); c.fillRect(x - s * 0.035, by + bh * 0.42, s * 0.07, bh * 0.28);
}

const S = component({ id: 'ed2-sign', title: 'What signing does', seconds: 6, beat: 'Signing, drawn: a signature under one exact version, then the lock opens and it may be posted.' }, (c, F, t, D) => {
  const U = F.U, fs = FLOOR * U, k = arr(D.waiting_on_dinis).filter((w) => /sign/i.test(`${w?.kind || ''} ${w?.what || ''}`)).length, kw = fmt(k);
  const a0 = ease(win(t, 0, 0.5));
  const yh = headline(c, F, [kw, k === 1 ? 'ask' : 'asks', k === 1 ? 'is' : 'are', 'to', 'watch', 'and', 'sign.'], kw, F.top + 6.6 * U, { alpha: a0 });
  // the picture: a strip, a signature line under it, a lock and "posted"
  const P = F.P, top = yh + 4 * U, pw = P ? F.w * 0.8 : F.w * 0.4, px = P ? F.x0 + (F.w - pw) / 2 : F.x0, sh = pw * 0.34;
  drawObject(c, 'film', px, top, pw, sh, t, a0, { U, versions: [], bar: false });
  const sy = top + sh + 9 * U, sp = ease(win(t, 0.9, 2.6));
  c.save(); c.globalAlpha = ease(win(t, 0.6, 1.0)); c.strokeStyle = 'rgba(201,212,227,0.6)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px, sy); c.lineTo(px + pw, sy); c.stroke();
  c.strokeStyle = C.dim; c.lineWidth = 2; const xx = px + U, xs = U * 0.9; c.beginPath(); c.moveTo(xx - xs, sy - 2 * U - xs); c.lineTo(xx + xs, sy - 2 * U + xs); c.moveTo(xx + xs, sy - 2 * U - xs); c.lineTo(xx - xs, sy - 2 * U + xs); c.stroke(); c.restore();
  signature(c, px + 4 * U, sy - 1.2 * U, pw - 8 * U, 6 * U, sp, U);
  const lo = ease(win(t, 2.8, 3.6)), ls = 7 * U, lx = px + ls * 0.6, ly = sy + 3 * U;
  c.save(); c.globalAlpha = ease(win(t, 2.2, 2.7)); lock(c, lx, ly, ls, lo, U); c.restore();
  text(c, 'posted', lx + ls * 0.9, ly + ls * 0.5 + ls * 0.39 + fs * 0.36, { size: FLOOR + 1, weight: 800, color: C.mint, U, alpha: ease(win(t, 3.4, 3.9)) });
  // three short lines
  const L0 = P ? ly + ls * 1.6 + 6 * U : top + fs, Lx = P ? F.x0 : F.x0 + F.w * 0.48;
  LINES.forEach((s, i) => text(c, s, Lx, L0 + i * fs * (P ? 1.9 : 2.3), { size: FLOOR, weight: i ? 500 : 700, color: C.ink, U, alpha: ease(win(t, 0.6 + i * 1.1, 1.2 + i * 1.1)) }));
});
export const meta = S.meta, create = S.create;
