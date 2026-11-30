// Small objects drawn in code (no images) for the asks of the estate debrief, v0.10 ("make it visual").
// Each is drawObject(c, kind, x, y, w, h, t, a, opts): drawn inside the box (x, y, w, h), building in gently over its
// first second or two of t (seconds since it appeared), at alpha a. Any word an object carries is read from the ask
// (pickObject) and drawn at the floor or larger, and only when it fits the box; nothing is typed in here.
// Apache-2.0. By cl-1.productions.estate-debrief (an AI agent).
import { C, FLOOR, FONT, clamp, ease, win, text, measure, rrect } from './kit.js';

const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const count = (s) => { const m = String(s || '').match(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/i); return m ? (WORDS[m[1].toLowerCase()] || Number(m[1])) : null; };
const versions = (s) => [...new Set(String(s || '').match(/\bv\d+(?:\.\d+)*\b/g) || [])];
const rgba = (hex, al) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${al})`; };
const hash = (i) => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };

// Which object an ask is, by its kind and the words of its title (and context, for a key or a pull request).
export function pickObject(a) {
  const kind = String(a?.kind || '').toLowerCase(), title = String(a?.title || a?.what || ''), ctx = String(a?.context || ''), both = `${title} ${ctx}`;
  if (kind === 'watch and sign' || (/watch/.test(kind) && /sign/.test(kind))) {
    let v = versions(a?.time_to_act); if (!v.length) v = versions(title); if (!v.length) v = versions(ctx);
    return { kind: 'film', versions: v.slice(0, 2), label: a?.time_to_act ? String(a.time_to_act) : null };
  }
  if (kind === 'decide') {
    if (/merge/i.test(title)) return { kind: 'merge' };
    const m = ctx.match(/(\d+)\s+(?:draft\s+)?(?:behaviour\s+)?polic/i), n = m ? Number(m[1]) : null;
    return { kind: 'document', lines: n || 12, label: n ? `${n} policies` : null };
  }
  if (kind === 'give access') {
    if (/\bkey\b|sign/i.test(title)) return { kind: 'key' };
    if (/\bPR\b|pull request|\bIaC\b/i.test(both)) return { kind: 'pr' };
    return { kind: 'key' };
  }
  if (kind === 'start work') return { kind: 'briefs', n: clamp(count(title) || 3, 1, 5) };
  if (kind === 'send notes') return { kind: 'questions', n: clamp(count(title) || 3, 1, 8) };
  return { kind: 'document', lines: 12, label: null };
}

export function drawObject(c, kind, x, y, w, h, t, a = 1, o = {}) {
  if (w <= 4 || h <= 4 || a <= 0) return;
  c.save(); c.globalAlpha = clamp(a);
  const f = { film, document, merge, key, pr, briefs, questions }[kind] || document;
  f(c, x, y, w, h, t, { U: 7.2, ...o }); c.restore();
}

// a label at the floor, centred, only when it fits the width
const label = (c, s, cx, y, w, U, al, color = C.dim, weight = 600) => {
  if (!s || measure(c, s, FLOOR, U, weight) > w) return 0;
  const pa = c.globalAlpha; text(c, s, cx, y, { size: FLOOR, weight, color, U, align: 'center', alpha: pa * al }); return FLOOR * U * 1.35;
};

// A film strip with sprocket holes, moving slowly; version badges pop on its top edge; a duration bar fills under it.
function film(c, x, y, w, h, t, o) {
  const U = o.U, vs = o.versions || [], fs = FLOOR * U, bar = o.bar !== false;
  const lab = bar && o.label && measure(c, o.label, FLOOR, U, 600) <= w ? o.label : null;
  const badgeH = vs.length ? fs * 1.45 : 0, labH = lab ? fs * 1.5 : 0, barH = bar ? Math.max(5, U * 0.9) : 0, barGap = bar ? Math.max(8, h * 0.08) : 0;
  const sh = Math.max(20, Math.min(h - badgeH * 0.5 - labH - barH - barGap, w * 0.55)), sy = y + badgeH * 0.5 + (h - badgeH * 0.5 - labH - barH - barGap - sh) / 2;
  const k = ease(win(t, 0, 1.1));
  c.save(); c.beginPath(); c.rect(x - 2, sy - 2, (w + 4) * k, sh + 4); c.clip();
  rrect(c, x, sy, w, sh, sh * 0.06, '#0a1530', rgba(C.mint, 0.55), Math.max(1, U * 0.25));
  const hole = sh * 0.09, pitch = hole * 2.2, off = (t * hole * 1.6) % pitch, band = sh * 0.2;
  c.fillStyle = rgba(C.ink, 0.75);
  for (let hx = x - pitch + off; hx < x + w; hx += pitch) {
    if (hx < x + hole * 0.3 || hx + hole > x + w - hole * 0.3) continue;
    c.beginPath(); c.roundRect(hx, sy + (band - hole) / 2, hole, hole, hole * 0.25); c.fill();
    c.beginPath(); c.roundRect(hx, sy + sh - band + (band - hole) / 2, hole, hole, hole * 0.25); c.fill();
  }
  // frames: a small picture each (a hill and a sun), scrolling with the holes
  const fh = sh - 2 * band, fw = fh * 1.35, fp = fw + hole * 1.2, foff = (t * hole * 1.6) % fp;
  c.save(); c.beginPath(); c.rect(x + 2, sy, w - 4, sh); c.clip();
  for (let i = -1, fx = x + hole * 0.6 - fp + foff; fx < x + w; fx += fp, i++) {
    const fy = sy + band, lit = 0.5 + 0.5 * Math.sin(t * 1.3 + i * 1.7);
    rrect(c, fx, fy, fw, fh, fh * 0.08, C.navy2, rgba(C.mint, 0.35), Math.max(1, U * 0.15));
    c.fillStyle = rgba(C.mint, 0.25 + 0.25 * lit); c.beginPath(); c.moveTo(fx + fw * 0.05, fy + fh * 0.92); c.lineTo(fx + fw * 0.38, fy + fh * 0.45); c.lineTo(fx + fw * 0.62, fy + fh * 0.75); c.lineTo(fx + fw * 0.78, fy + fh * 0.58); c.lineTo(fx + fw * 0.95, fy + fh * 0.92); c.closePath(); c.fill();
    c.fillStyle = rgba(C.ink, 0.35 + 0.3 * lit); c.beginPath(); c.arc(fx + fw * 0.74, fy + fh * 0.3, fh * 0.11, 0, 7); c.fill();
  }
  c.restore(); c.restore();
  // version badges on the strip's top edge, at the right
  let bx = x + w - U * 1.2;
  for (let i = vs.length - 1; i >= 0; i--) {
    const bw = measure(c, vs[i], FLOOR, U, 800) + fs * 0.8, p = ease(win(t, 0.8 + i * 0.3, 1.2 + i * 0.3)); bx -= bw;
    if (bx < x) break;
    c.save(); const cx = bx + bw / 2, cy = sy; c.translate(cx, cy); c.scale(0.6 + 0.4 * p, 0.6 + 0.4 * p); c.globalAlpha *= p;
    rrect(c, -bw / 2, -badgeH / 2, bw, badgeH, badgeH / 2, C.mint); text(c, vs[i], 0, fs * 0.36, { size: FLOOR, weight: 800, color: C.navy, U, align: 'center' }); c.restore();
    bx -= U * 1.2;
  }
  if (!bar) return;
  // the duration bar: a play mark, a track, a fill
  const by = sy + sh + barGap, tri = barH * 2.2, bk = ease(win(t, 1.0, 2.4));
  c.fillStyle = C.mint; c.beginPath(); c.moveTo(x, by + barH / 2 - tri / 2); c.lineTo(x + tri * 0.9, by + barH / 2); c.lineTo(x, by + barH / 2 + tri / 2); c.closePath(); c.fill();
  const tx = x + tri * 1.4, tw = w - tri * 1.4;
  rrect(c, tx, by, tw, barH, barH / 2, rgba(C.ink, 0.15)); rrect(c, tx, by, tw * bk, barH, barH / 2, C.mint);
  if (lab) label(c, lab, x + w / 2, by + barH + fs * 1.25, w, U, ease(win(t, 1.6, 2.4)));
}

// A document with ruled lines, one per item when a count is read; a few lines lit in turn.
function document(c, x, y, w, h, t, o) {
  const U = o.U, fs = FLOOR * U, n = Math.max(1, o.lines || 12), lab = o.label && measure(c, o.label, FLOOR, U, 600) <= w ? o.label : null;
  const ph = h - (lab ? fs * 1.5 : 0), pw = Math.min(w, ph * 0.78), px = x + (w - pw) / 2, py = y, fold = pw * 0.16;
  const k = ease(win(t, 0, 0.8)); c.save(); c.translate(0, (1 - k) * U * 2); c.globalAlpha *= k;
  c.beginPath(); c.moveTo(px, py); c.lineTo(px + pw - fold, py); c.lineTo(px + pw, py + fold); c.lineTo(px + pw, py + ph); c.lineTo(px, py + ph); c.closePath();
  c.fillStyle = '#f2f6fb'; c.fill();
  c.fillStyle = '#cdd8e6'; c.beginPath(); c.moveTo(px + pw - fold, py); c.lineTo(px + pw - fold, py + fold); c.lineTo(px + pw, py + fold); c.closePath(); c.fill();
  const top = py + ph * 0.13, bot = py + ph * 0.94, sp = (bot - top) / n, lw = Math.max(1.2, Math.min(sp * 0.5, U * 0.75));
  rrect(c, px + pw * 0.1, py + ph * 0.05, pw * 0.5, Math.max(2, lw * 1.5), lw, C.navy);
  const lit = new Set([0, 1, 2].map((j) => Math.floor(t * 0.9 + j * n / 3) % n));
  for (let i = 0; i < n; i++) {
    const p = ease(win(t, 0.3 + i * (1.2 / n), 0.6 + i * (1.2 / n))), ly = top + (i + 0.5) * sp, len = (pw * 0.8) * (0.55 + 0.45 * hash(i)) * p;
    const on = t > 1.8 && lit.has(i);
    rrect(c, px + pw * 0.1, ly - lw / 2, len, lw, lw / 2, on ? '#2f9a6a' : '#9fb0c6');
    if (on) { c.fillStyle = rgba('#2f9a6a', 0.9); c.beginPath(); c.arc(px + pw * 0.06, ly, Math.max(1.5, lw * 0.8), 0, 7); c.fill(); }
  }
  c.restore();
  if (lab) label(c, lab, x + w / 2, py + ph + fs * 1.2, w, U, ease(win(t, 1.2, 1.8)));
}

// A repository box: a rounded card with a spine and three short lines
function repo(c, x, y, w, h, U, color, glow = 0) {
  if (glow) { c.save(); c.shadowColor = color; c.shadowBlur = U * 3 * glow; rrect(c, x, y, w, h, h * 0.14, C.navy2, color, Math.max(1.5, U * 0.35)); c.restore(); }
  else rrect(c, x, y, w, h, h * 0.14, C.navy2, color, Math.max(1.5, U * 0.35));
  rrect(c, x + w * 0.08, y + h * 0.18, w * 0.07, h * 0.64, 2, color);
  [0.3, 0.5, 0.7].forEach((f, i) => rrect(c, x + w * 0.24, y + h * f - 1.5, w * (0.6 - i * 0.12), 3, 1.5, rgba(C.ink, 0.5)));
}
// Two repositories with arrows joining into one
function merge(c, x, y, w, h, t, o) {
  const U = o.U, bw = w * 0.36, bh = Math.min(h * 0.32, bw * 0.62), k1 = ease(win(t, 0, 0.6)), k2 = ease(win(t, 0.2, 0.8));
  c.save(); c.globalAlpha *= k1; repo(c, x + (1 - k1) * -U * 3, y + h * 0.08, bw, bh, U, C.mint); c.restore();
  c.save(); c.globalAlpha *= k2; repo(c, x + (1 - k2) * -U * 3, y + h * 0.92 - bh, bw, bh, U, C.mint); c.restore();
  const tx = x + w - bw, ty = y + h / 2 - bh / 2, g = ease(win(t, 0.7, 1.7));
  [[x + bw, y + h * 0.08 + bh / 2], [x + bw, y + h * 0.92 - bh / 2]].forEach(([sx, sy]) => {
    const ex = tx - U * 1.2, ey = y + h / 2, pts = [];
    for (let i = 0; i <= 30 * g; i++) { const u = i / 30, a1 = 1 - u; pts.push([a1 * a1 * a1 * sx + 3 * a1 * a1 * u * (sx + (ex - sx) * 0.6) + 3 * a1 * u * u * (sx + (ex - sx) * 0.4) + u * u * u * ex, a1 * a1 * a1 * sy + 3 * a1 * a1 * u * sy + 3 * a1 * u * u * ey + u * u * u * ey]); }
    if (pts.length < 2) return;
    c.strokeStyle = C.mint; c.lineWidth = Math.max(2, U * 0.45); c.lineCap = 'round'; c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke();
    if (g > 0.98) { const hs = U * 1.3; c.fillStyle = C.mint; c.beginPath(); c.moveTo(ex + U * 0.6, ey); c.lineTo(ex - hs, ey - hs * 0.7); c.lineTo(ex - hs, ey + hs * 0.7); c.closePath(); c.fill(); }
  });
  const k3 = ease(win(t, 1.5, 2.1)), pulse = 0.5 + 0.5 * Math.sin(t * 2);
  c.save(); c.globalAlpha *= k3; repo(c, tx, ty, bw, bh * 1.15, U, C.mint, 0.4 + 0.4 * pulse); c.restore();
}

// A key: a ring bow, a shaft, teeth; a glint runs along it
function key(c, x, y, w, h, t, o) {
  const U = o.U, k = ease(win(t, 0, 1.0)), r = Math.min(h * 0.3, w * 0.2), cx = x + r + U, cy = y + h / 2, lw = Math.max(3, r * 0.32);
  c.save(); c.globalAlpha *= k; c.translate(cx, cy); c.rotate((1 - k) * -0.5 + 0.04 * Math.sin(t * 0.8)); c.translate(-cx, -cy);
  const sx = cx + r, ex = x + w - U, sh = lw * 1.1;
  c.shadowColor = C.mint; c.shadowBlur = U * 1.5;
  c.strokeStyle = C.mint; c.lineWidth = lw; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke();
  c.fillStyle = C.mint; c.fillRect(sx, cy - sh / 2, ex - sx, sh);
  [[0.62, 0.6], [0.78, 0.9], [0.92, 0.7]].forEach(([f, d]) => c.fillRect(sx + (ex - sx) * f - lw * 0.45, cy, lw * 0.9, r * d));
  c.shadowBlur = 0; c.fillStyle = C.navy; c.beginPath(); c.arc(cx, cy, r * 0.38, 0, 7); c.fill();
  const g = ((t * 0.5) % 1.6) / 1.6, gx = sx + (ex - sx) * g; const gr = c.createLinearGradient(gx - r, 0, gx + r, 0);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = gr; c.fillRect(Math.max(sx, gx - r), cy - sh / 2, Math.min(2 * r, ex - Math.max(sx, gx - r)), sh);
  c.restore();
}

// A pull request card: a header with a branch mark, then +/- diff rows
function pr(c, x, y, w, h, t, o) {
  const U = o.U, k = ease(win(t, 0, 0.7)), hh = h * 0.2, rows = 6, rh = (h - hh - h * 0.06) / rows;
  c.save(); c.globalAlpha *= k; c.translate(0, (1 - k) * U * 2);
  rrect(c, x, y, w, h, U, C.navy2, rgba(C.mint, 0.6), Math.max(1, U * 0.25));
  rrect(c, x, y, w, hh, [U, U, 0, 0], rgba(C.mint, 0.14));
  const bx = x + hh * 0.6, r = hh * 0.13; c.strokeStyle = C.mint; c.lineWidth = Math.max(1.5, U * 0.3);
  c.beginPath(); c.arc(bx, y + hh * 0.3, r, 0, 7); c.stroke(); c.beginPath(); c.arc(bx, y + hh * 0.75, r, 0, 7); c.stroke();
  c.beginPath(); c.arc(bx + hh * 0.55, y + hh * 0.3, r, 0, 7); c.stroke();
  c.beginPath(); c.moveTo(bx, y + hh * 0.3 + r); c.lineTo(bx, y + hh * 0.75 - r); c.moveTo(bx + hh * 0.55, y + hh * 0.3 + r); c.quadraticCurveTo(bx + hh * 0.55, y + hh * 0.62, bx + r, y + hh * 0.72); c.stroke();
  rrect(c, bx + hh * 0.9, y + hh * 0.42, w * 0.45, Math.max(3, hh * 0.14), 2, rgba(C.ink, 0.6));
  const kinds = ['+', '+', '-', '+', '+', '-'];
  kinds.forEach((s, i) => {
    const p = ease(win(t, 0.5 + i * 0.18, 0.8 + i * 0.18)), ry = y + hh + h * 0.03 + i * rh, plus = s === '+', col = plus ? C.mint : C.warn;
    c.save(); c.globalAlpha *= p;
    rrect(c, x + U * 0.5, ry + rh * 0.08, w - U, rh * 0.84, 2, rgba(col, 0.13));
    const mx = x + U * 1.6, my = ry + rh / 2, ms = Math.min(rh * 0.22, U * 0.9); c.strokeStyle = col; c.lineWidth = Math.max(1.5, ms * 0.45);
    c.beginPath(); c.moveTo(mx - ms, my); c.lineTo(mx + ms, my); if (plus) { c.moveTo(mx, my - ms); c.lineTo(mx, my + ms); } c.stroke();
    rrect(c, mx + ms * 2.5, my - Math.max(1.5, rh * 0.09), (w - U * 5) * (0.35 + 0.5 * hash(i + 7)) * p, Math.max(3, rh * 0.18), 2, rgba(col, 0.75));
    c.restore();
  });
  c.restore();
}

// Brief cards, fanned, each with a header band and lines
function briefs(c, x, y, w, h, t, o) {
  const U = o.U, n = o.n || 3, cw = Math.min(w * 0.42, h * 0.72), ch = cw * 1.3 > h * 0.92 ? h * 0.92 : cw * 1.3;
  for (let i = 0; i < n; i++) {
    const p = ease(win(t, 0.2 + i * 0.35, 0.9 + i * 0.35)), mid = (n - 1) / 2, ang = (i - mid) * 0.16, cx = x + w / 2 + (i - mid) * cw * 0.62, cy = y + h / 2 + (1 - p) * U * 4 + Math.abs(i - mid) * U * 0.8;
    const bob = Math.sin(t * 1.1 + i * 2) * U * 0.25;
    c.save(); c.globalAlpha *= p; c.translate(cx, cy + bob); c.rotate(ang);
    rrect(c, -cw / 2, -ch / 2, cw, ch, U * 0.8, '#f2f6fb', rgba(C.mint, 0.9), Math.max(1.5, U * 0.3));
    rrect(c, -cw / 2, -ch / 2, cw, ch * 0.2, [U * 0.8, U * 0.8, 0, 0], C.mint);
    for (let j = 0; j < 5; j++) rrect(c, -cw * 0.38, -ch / 2 + ch * (0.34 + j * 0.12), cw * 0.76 * (0.5 + 0.5 * hash(i * 5 + j)), Math.max(2, ch * 0.03), 2, '#9fb0c6');
    c.restore();
  }
}

// A page with question marks popping in, one per question when the title gives a count
function questions(c, x, y, w, h, t, o) {
  const U = o.U, n = o.n || 3, ph = h, pw = Math.min(w, ph * 0.8), px = x + (w - pw) / 2, k = ease(win(t, 0, 0.7));
  c.save(); c.globalAlpha *= k; c.translate(0, (1 - k) * U * 2);
  rrect(c, px, y, pw, ph, U * 0.6, '#f2f6fb');
  for (let j = 0; j < 9; j++) rrect(c, px + pw * 0.1, y + ph * (0.1 + j * 0.095), pw * 0.8 * (0.45 + 0.5 * hash(j + 31)), Math.max(2, ph * 0.018), 2, '#cdd8e6');
  const cols = n <= 3 ? n : Math.ceil(n / 2), rws = Math.ceil(n / cols), qs = Math.max(FLOOR * U, Math.min(pw / cols * 0.75, ph / rws * 0.62));
  for (let i = 0; i < n; i++) {
    const p = ease(win(t, 0.5 + i * 0.22, 0.85 + i * 0.22)), ci = i % cols, ri = Math.floor(i / cols);
    const qx = px + pw * (ci + 0.5) / cols, qy = y + ph * (ri + 0.5) / rws + qs * 0.35 + Math.sin(t * 1.4 + i) * U * 0.3;
    c.save(); c.globalAlpha *= p; c.translate(qx, qy); c.scale(0.5 + 0.5 * p, 0.5 + 0.5 * p);
    c.fillStyle = '#2f9a6a'; c.textAlign = 'center'; c.font = `800 ${Math.round(qs)}px ${FONT}`; c.fillText('?', 0, 0); c.restore();
  }
  c.restore();
}
