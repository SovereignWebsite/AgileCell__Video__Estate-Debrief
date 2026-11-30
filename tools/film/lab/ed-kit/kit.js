// The estate debrief's scene kit: the data, the colours and the drawing helpers every scene shares.
// Every figure a scene draws is read from this version's estate.json (copied from data/estate.json at build time),
// never typed. A scene is a lab component for the Studio's player2.js: create({ canvas }) returns { render(t, W, H), dispose() },
// and render is a pure function of t. Apache-2.0. By cl-1.productions.estate-debrief (an AI agent).

let cache = null;
export const load = () => cache || (cache = fetch(new URL('../../estate.json', import.meta.url)).then((r) => r.json()));

// creative direction v0.2: navy ground, mint, amber as the one accent, teal for a second idea, white ink
export const C = { navy: '#0f1e3d', navy2: '#16294f', line: '#2a3f6b', mint: '#86c9a6', amber: '#ffc857', teal: '#5fd0c5', ink: '#ffffff', dim: '#c9d4e3', warn: '#f08a75' }; // warn: the studio coral, always with a word or mark beside it
export const FLOOR = 3.4; // the art director's floor: 24 px at 720 (3.4 units); text() and measure() never draw smaller
export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
export const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const win = (t, a, b) => clamp((t - a) / (b - a));
export const ease = (v) => { v = clamp(v); return v * v * v * (v * (v * 6 - 15) + 10); };
export const fmt = (n) => (n == null ? 'n/a' : Number(n).toLocaleString('en-GB'));

// A frame: design units where the short side is 100, so one layout serves 16:9 and 9:16.
export function frame(c, W, H) {
  const U = Math.min(W, H) / 100, P = H > W;
  c.setTransform(1, 0, 0, 1, 0, 0);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, C.navy); g.addColorStop(1, C.navy2);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // safe band: nothing that matters in the top tenth or the bottom fifth (the cover rule); the player's words sit below
  // v0.2: the label pill sits under bottom, the words band under that (safe_area in scenes.json)
  const top = H * (P ? 0.12 : 0.11), bottom = H * (P ? 0.66 : 0.68), M = (P ? 7 : 8) * U;
  return { W, H, U, P, M, top, bottom, x0: M, x1: W - M, w: W - 2 * M, h: bottom - top };
}

export function text(c, s, x, y, { size: size0 = 4, weight = 600, color = C.ink, align = 'left', font = FONT, alpha = 1, U = 1, base = 'alphabetic', max } = {}) {
  const size = Math.max(FLOOR, size0);
  c.save(); c.globalAlpha = clamp(alpha); c.fillStyle = color; c.textAlign = align; c.textBaseline = base;
  c.font = `${weight} ${Math.round(size * U)}px ${font}`;
  let str = String(s);
  if (max) while (str.length > 1 && c.measureText(str).width > max) str = str.slice(0, -2) + '…';
  c.fillText(str, x, y); const w = c.measureText(str).width; c.restore(); return w;
}

export function measure(c, s, size0, U, weight = 600, font = FONT) { const size = Math.max(FLOOR, size0); c.save(); c.font = `${weight} ${Math.round(size * U)}px ${font}`; const w = c.measureText(String(s)).width; c.restore(); return w; }

export function rrect(c, x, y, w, h, r, fill, stroke, lw = 1) {
  c.beginPath(); c.roundRect(x, y, Math.max(0, w), Math.max(0, h), r);
  if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}

// A headline with one amber word (creative direction: one accent word per headline), wrapped to the frame's width.
// Returns the y of the last line, so what follows can sit under it.
export function headline(c, F, words, accent, y, { size, alpha = 1, align = 'left', max } = {}) {
  const s = size || (F.P ? 6.4 : 6.2), U = F.U, lh = s * U * 1.15, mw = max || F.w; c.save(); c.font = `700 ${Math.round(s * U)}px ${FONT}`;
  const lines = [[]]; for (const w of words) { const cur = lines[lines.length - 1], tryW = c.measureText([...cur, w].join(' ')).width; if (cur.length && tryW > mw) lines.push([w]); else cur.push(w); }
  lines.forEach((ln, li) => {
    const total = c.measureText(ln.join(' ')).width; let x = align === 'center' ? F.W / 2 - total / 2 : F.x0;
    ln.forEach((w, i) => { const piece = (i ? ' ' : '') + w; c.globalAlpha = clamp(alpha); c.fillStyle = w === accent ? C.amber : C.ink; c.textAlign = 'left'; c.fillText(piece, x, y + li * lh); x += c.measureText(piece).width; });
  });
  c.restore(); return y + (lines.length - 1) * lh;
}

// A source line at the foot of the scene's own band (sources at the foot of the frame that shows them)
// v0.2 (art director, note 2): no source line on running scenes; sources are in the transcript, the debrief page and the end card
export function source() {}

// Horizontal bars: rows of { label, value }, scaled to the largest, with the value at the end of each bar.
// v0.2: every word at the floor; the label column fits the longest label (capped at 48% of the width) and a longer label
// wraps to two lines, never an ellipsis. Returns the height the rows use.
export function bars(c, F, rows, x, y, w, h, t, { color = C.mint, accentFirst = false, labelW } = {}) {
  const U = F.U, n = rows.length || 1, max = Math.max(1, ...rows.map((r) => r.value || 0)), lh = FLOOR * U * 1.12;
  const cap = w * 0.48, lw = labelW ?? Math.min(cap, Math.max(0, ...rows.map((r) => measure(c, r.label, FLOOR, U, 600))) + 2.4 * U);
  const lines = rows.map((r) => { const ls = wrap(c, r.label, FLOOR, U, lw - 2 * U, { weight: 600 }); return ls.length > 2 ? [ls[0], ls.slice(1).join(' ')] : ls; });
  const rowH = Math.min(h / n, 9 * U), vw = Math.max(0, ...rows.map((r) => measure(c, fmt(r.value || 0), FLOOR, U, 700))) + 2 * U;
  rows.forEach((r, i) => {
    const k = ease(win(t, 0.15 + i * 0.12, 0.9 + i * 0.12)), yy = y + i * rowH, mid = yy + rowH / 2, bw = Math.max(0, w - lw - vw) * (r.value || 0) / max * k;
    const ls = lines[i], la = win(t, i * 0.1, 0.3 + i * 0.1), bh = Math.min(rowH * 0.56, 4.4 * U);
    ls.forEach((l, j) => text(c, l, x, mid + (j - (ls.length - 1) / 2) * lh + FLOOR * U * 0.36, { size: FLOOR, weight: 600, color: C.ink, U, alpha: la }));
    rrect(c, x + lw, mid - bh / 2, bw, bh, bh * 0.2, i === 0 && accentFirst ? C.amber : color);
    text(c, fmt(Math.round((r.value || 0) * k)), x + lw + bw + 1.2 * U, mid + FLOOR * U * 0.36, { size: FLOOR, weight: 700, color: C.ink, U, alpha: k });
  });
  return rowH * rows.length;
}

// A tile: a big number with a label under it (the label at the floor)
export function tile(c, F, x, y, w, h, value, label, { color = C.mint, alpha = 1, big = 9 } = {}) {
  const U = F.U; c.save(); c.globalAlpha = clamp(alpha);
  rrect(c, x, y, w, h, 2 * U, 'rgba(255,255,255,0.05)', C.line, Math.max(1, 0.25 * U)); c.restore();
  text(c, value, x + 2.5 * U, y + h * 0.55, { size: big, weight: 800, color, U, alpha });
  text(c, label, x + 2.5 * U, y + h * 0.84, { size: FLOOR, weight: 600, color: C.dim, U, alpha, max: w - 4 * U });
}

export function component(meta, draw) {
  return {
    meta,
    async create({ canvas }) {
      const D = await load(), c = canvas.getContext('2d');
      // guard (v0.14): a shrinking object can ask for a negative or non-finite gradient radius, which throws and stops the
      // player (the portrait render of v0.13 stopped at 37.8 s); clamp the radii and coordinates instead
      { const fin = (v, d = 0) => (Number.isFinite(v) ? v : d), rg = c.createRadialGradient.bind(c), lg = c.createLinearGradient.bind(c);
        c.createRadialGradient = (x0, y0, r0, x1, y1, r1) => rg(fin(x0), fin(y0), Math.max(0, fin(r0)), fin(x1), fin(y1), Math.max(0.001, fin(r1, 0.001)));
        c.createLinearGradient = (x0, y0, x1, y1) => lg(fin(x0), fin(y0), fin(x1), fin(y1));
        const arc = c.arc.bind(c), ell = c.ellipse.bind(c), rr = c.roundRect.bind(c);
        c.arc = (x, y, r, a0, a1, ccw) => arc(fin(x), fin(y), Math.max(0, fin(r)), fin(a0), fin(a1), ccw);
        c.ellipse = (x, y, rx, ry, rot, a0, a1, ccw) => ell(fin(x), fin(y), Math.max(0, fin(rx)), Math.max(0, fin(ry)), fin(rot), fin(a0), fin(a1), ccw);
        c.roundRect = (x, y, w, h, r) => rr(fin(x), fin(y), fin(w), fin(h), Array.isArray(r) ? r.map((v) => Math.max(0, fin(v))) : Math.max(0, fin(r))); }
      return { render(t, W, H) { if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } draw(c, frame(c, W, H), t, D); }, dispose() {} };
    },
  };
}

// Helpers added for the data scenes (agents, sessions, schedules, repositories, activity, waiting). Any field may be null.
export const arr = (v) => (Array.isArray(v) ? v : []);
export const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
export const sum = (rows, k) => rows.reduce((a, r) => a + (num(r?.[k]) || 0), 0);
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// '2026-11-24' as 'Tue 24' (or '24 Nov' with { month: true }); anything unreadable as it came, null as 'n/a'
export function day(s, { month = false } = {}) {
  if (s == null || s === '') return 'n/a';
  const d = new Date(String(s).slice(0, 10) + 'T00:00:00Z'); if (isNaN(d)) return String(s);
  return month ? `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}` : `${DAYS[d.getUTCDay()]} ${d.getUTCDate()}`;
}
// Word-wrap s to maxW; at most `lines` lines, the last one marked with an ellipsis when text was left out
export function wrap(c, s, size0, U, maxW, { weight = 500, font = FONT, lines = 99 } = {}) {
  const size = Math.max(FLOOR, size0); c.save(); c.font = `${weight} ${Math.round(size * U)}px ${font}`;
  const out = [[]]; for (const w of String(s ?? '').split(/[ \t\n]+/).filter(Boolean)) { const cur = out[out.length - 1]; if (cur.length && c.measureText([...cur, w].join(' ')).width > maxW) out.push([w]); else cur.push(w); }
  c.restore(); let res = out.map((l) => l.join(' '));
  if (res.length > lines) { res = res.slice(0, lines); res[lines - 1] += ' …'; }
  return res;
}
// A wrapped paragraph from baseline y; returns the baseline of its last line
export function para(c, s, x, y, { size: size0 = 2.6, U = 1, max = 100, color = C.dim, weight = 500, lh = 1.35, alpha = 1, font = FONT, lines = 99 } = {}) {
  const size = Math.max(FLOOR, size0), ls = wrap(c, s, size, U, max, { weight, font, lines });
  ls.forEach((l, i) => text(c, l, x, y + i * size * U * lh, { size, weight, color, U, alpha, font, max }));
  return y + Math.max(0, ls.length - 1) * size * U * lh;
}
// The scene headline in its usual place, fading in over the first 0.7 s; returns the baseline of its last line
export function head(c, F, words, accent, t, opts = {}) {
  return headline(c, F, words, accent, F.top + (F.P ? 8 : 7) * F.U, { alpha: ease(win(t, 0, 0.7)), ...opts });
}
