// Small objects drawn in code (no images) for the asks of the estate debrief, v0.10 ("make it visual").
// drawObject(c, kind, x, y, w, h, t, a, o) draws inside the box (x, y, w, h), building in gently over its first second or
// two of t (seconds since it appeared), at alpha a. pickObject(ask) chooses the object and gathers its real material from
// the ask (title, versions, time to act, a count, a repository name, an agent's name); nothing is typed in here.
// Every word is drawn at the floor or larger, and only when it fits; a word never carries a shadow or glow. Depth comes
// from one light at the top left (a lighter top edge, a gradient body) and a soft contact shadow under each object.
// Apache-2.0. By cl-1.productions.estate-debrief (an AI agent).
import { C, FLOOR, FONT, MONO, clamp, ease, win, text, measure, rrect } from './kit.js';

const WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const count = (s) => { const m = String(s || '').match(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b(?=\s+(?:open\s+|waiting\s+|film\s+)*(?:questions|cells|films|briefs))/i); return m ? (WORDS[m[1].toLowerCase()] || Number(m[1])) : null; };
const versions = (s) => [...new Set(String(s || '').match(/\bv\d+(?:\.\d+)*\b/g) || [])];
export const rgba = (hex, al) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${al})`; };
const hash = (i) => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
const repoNames = (s) => [...new Set(String(s || '').match(/\b[A-Za-z][A-Za-z0-9]*(?:__[A-Za-z0-9]+)+\b/g) || [])];

// Which object an ask is, by its kind and the words of its title (and context), with its real material.
export function pickObject(a) {
  const kind = String(a?.kind || '').toLowerCase(), title = String(a?.title || a?.what || ''), ctx = String(a?.context || ''), both = `${title} ${ctx}`;
  if (kind === 'watch and sign' || (/watch/.test(kind) && /sign/.test(kind))) {
    let v = versions(a?.time_to_act); if (!v.length) v = versions(title); if (!v.length) v = versions(ctx);
    const dur = String(a?.time_to_act || '').match(/\b\d+:\d\d\b/);
    return { kind: 'film', title, versions: v.slice(0, 2), label: a?.time_to_act ? String(a.time_to_act) : null, dur: dur ? dur[0] : null };
  }
  if (kind === 'decide') {
    if (/merge/i.test(title)) return { kind: 'merge', names: repoNames(ctx).slice(0, 2) };
    const m = ctx.match(/(\d+)\s+(?:draft\s+)?(?:behaviour\s+)?polic/i), n = m ? Number(m[1]) : null, r = ctx.match(/(\d+)\s+core rules/i);
    const head = (ctx.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+\b/) || [])[0] || null;
    return { kind: 'document', lines: n || 12, head, label: n ? [`${n} policies`, r ? `${r[1]} core rules` : null].filter(Boolean).join(' · ') : null };
  }
  if (kind === 'give access') {
    if (/\bkey\b|sign/i.test(title)) return { kind: 'key', who: a?.who ? String(a.who) : null };
    if (/\bPR\b|pull request|\bIaC\b/i.test(both)) return { kind: 'pr', repo: repoNames(ctx)[0] || repoNames(title)[0] || null };
    return { kind: 'key', who: a?.who ? String(a.who) : null };
  }
  if (kind === 'start work') { const slugs = [...ctx.matchAll(/\(([a-z0-9]+(?:-[a-z0-9]+)+)\)/g)].map((m) => m[1]); return { kind: 'briefs', n: clamp(count(title) || slugs.length || 3, 1, 4), slugs }; }
  if (kind === 'send notes') return { kind: 'questions', n: clamp(count(title) || 3, 1, 8), head: title.split(':')[0].trim() || null };
  return { kind: 'document', lines: 12, head: null, label: null };
}

export function drawObject(c, kind, x, y, w, h, t, a = 1, o = {}) {
  if (w <= 4 || h <= 4 || a <= 0) return;
  c.save(); c.globalAlpha = clamp(a);
  const f = { film, document, merge, key, pr, briefs, questions }[kind] || document;
  f(c, x, y, w, h, t, { U: 7.2, ...o }); c.restore();
}

// ---- material: one light from the top left, a contact shadow, a panel body, a 1 px highlight on the top edge
function shadow(c, cx, cy, rx, ry, al = 0.5) {
  c.save(); c.translate(cx, cy); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(3,8,22,${al})`); g.addColorStop(1, 'rgba(3,8,22,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, 7); c.fill(); c.restore();
}
function panel(c, x, y, w, h, r, { top = '#223f72', bottom = '#14264a', edge = 'rgba(255,255,255,0.8)', lw = 2, ground = true } = {}) {
  if (ground) shadow(c, x + w / 2 + w * 0.03, y + h + Math.max(4, h * 0.04), w * 0.55, Math.max(5, h * 0.06), 0.55);
  const g = c.createLinearGradient(x, y, x + w * 0.3, y + h); g.addColorStop(0, top); g.addColorStop(1, bottom);
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + r, y + 3.5); c.lineTo(x + w - r, y + 3.5); c.stroke();
  if (edge) { c.strokeStyle = edge; c.lineWidth = lw; c.beginPath(); c.roundRect(x + lw / 2, y + lw / 2, w - lw, h - lw, r); c.stroke(); }
}
const paper = (c, x, y, w, h) => { const g = c.createLinearGradient(x, y, x + w * 0.4, y + h); g.addColorStop(0, '#f6f9fc'); g.addColorStop(1, '#d9e2ee'); return g; };
// words wrapped to a width (breaking only at spaces, or after "__" in a repository name); null when they cannot fit in n lines
function fitLines(c, s, w, U, n, { weight = 600, font = FONT } = {}) {
  if (!s) return null; const toks = String(s).split(/(?<=__)|\s+/).filter(Boolean), out = [];
  for (const tk of toks) { const sep = out.length && !out[out.length - 1].endsWith('__') ? ' ' : ''; if (out.length && measure(c, out[out.length - 1] + sep + tk, FLOOR, U, weight, font) <= w) out[out.length - 1] += sep + tk; else out.push(tk); }
  return out.length <= n && out.every((l) => measure(c, l, FLOOR, U, weight, font) <= w) ? out : null;
}
const words = (c, lines, x, y, U, al, { color = C.ink, weight = 600, font = FONT, align = 'left', lh = 1.25 } = {}) =>
  lines.forEach((l, i) => text(c, l, x, y + i * FLOOR * U * lh, { size: FLOOR, weight, color, U, align, font, alpha: c.globalAlpha * al }));

// A film strip: sprocket holes along both edges, the film's real title on its frame, version badges on its top edge,
// and a duration bar under it filling to the real watch time (time_to_act), with that time written beside it.
function film(c, x, y, w, h, t, o) {
  const U = o.U, fs = FLOOR * U, vs = o.versions || [], bar = o.bar !== false, k = ease(win(t, 0, 1.1));
  let lab = bar && o.label ? fitLines(c, o.label, w, U, 1, { weight: 600 }) : null;
  if (lab && h - (vs.length ? fs * 0.7 : 0) - fs * 1.45 - U * 3.2 < 30) lab = null; // no room: the bar alone
  const badgeH = vs.length ? fs * 1.4 : 0, labH = lab ? fs * 1.45 : 0, barH = bar ? Math.max(6, U * 1.0) : 0, barGap = bar ? Math.max(10, U * 2.2) : 0;
  const sh = Math.max(30, Math.min(h - badgeH * 0.5 - labH - barH - barGap, w * 0.62)), sy = y + badgeH * 0.5 + Math.max(0, (h - badgeH * 0.5 - labH - barH - barGap - sh) / 2);
  const band = Math.max(10, Math.min(sh * 0.17, U * 3.2)), hole = band * 0.5, pitch = hole * 2.1;
  c.save(); c.beginPath(); c.rect(x - 20, sy - 30, (w + 40) * k, sh + 60); c.clip();
  shadow(c, x + w * 0.53, sy + sh + 6, w * 0.55, 8, 0.55);
  const g = c.createLinearGradient(0, sy, 0, sy + sh); g.addColorStop(0, '#162a4f'); g.addColorStop(1, '#0b1731');
  c.beginPath(); c.roundRect(x, sy, w, sh, 7); c.fillStyle = g; c.fill();
  const off = (t * hole * 1.4) % pitch;
  for (let hx = x + hole * 0.6 + off - pitch; hx < x + w - hole * 1.2; hx += pitch) {
    if (hx < x + hole * 0.5) continue;
    for (const hy of [sy + (band - hole) / 2, sy + sh - band + (band - hole) / 2]) {
      c.fillStyle = C.navy; c.beginPath(); c.roundRect(hx, hy, hole, hole, 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 1; c.beginPath(); c.moveTo(hx + 2, hy + hole + 0.5); c.lineTo(hx + hole - 2, hy + hole + 0.5); c.stroke();
    }
  }
  // the frame: a lit picture with the film's real title on it, when it fits at the floor
  const fx = x + U * 0.8, fy = sy + band, fw = w - U * 1.6, fh = sh - 2 * band;
  const d = c.createLinearGradient(fx, fy, fx + fw, fy + fh); d.addColorStop(0, '#1d3a6c'); d.addColorStop(1, '#0a1630'); c.fillStyle = d; c.fillRect(fx, fy, fw, fh);
  const lt = c.createRadialGradient(fx + fw * 0.25, fy + fh * 0.15, 0, fx + fw * 0.25, fy + fh * 0.15, fw * 0.8); lt.addColorStop(0, 'rgba(143,184,255,0.2)'); lt.addColorStop(1, 'rgba(143,184,255,0)'); c.fillStyle = lt; c.fillRect(fx, fy, fw, fh);
  for (let yy = fy + 2; yy < fy + fh; yy += 4) { c.fillStyle = 'rgba(255,255,255,0.025)'; c.fillRect(fx, yy, fw, 1); }
  const tl = o.title ? (fitLines(c, o.title, fw - U * 3, U, Math.max(1, Math.floor((fh - U) / (fs * 1.25))), { weight: 700 })) : null;
  if (!o.title) { c.fillStyle = rgba(C.mint, 0.35); c.beginPath(); c.moveTo(fx + fw * 0.08, fy + fh); c.lineTo(fx + fw * 0.35, fy + fh * 0.45); c.lineTo(fx + fw * 0.55, fy + fh * 0.75); c.lineTo(fx + fw * 0.72, fy + fh * 0.55); c.lineTo(fx + fw * 0.95, fy + fh); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.arc(fx + fw * 0.8, fy + fh * 0.3, fh * 0.1, 0, 7); c.fill(); }
  if (tl) words(c, tl, fx + fw / 2, fy + fh / 2 - (tl.length - 1) * fs * 0.62 + fs * 0.36, U, ease(win(t, 0.6, 1.2)), { weight: 700, align: 'center' });
  c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1; c.strokeRect(fx - 0.5, fy - 0.5, fw + 1, fh + 1);
  c.strokeStyle = 'rgba(255,255,255,0.3)'; c.beginPath(); c.moveTo(x + 9, sy + 3.5); c.lineTo(x + w - 9, sy + 3.5); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 2; c.beginPath(); c.roundRect(x + 1, sy + 1, w - 2, sh - 2, 7); c.stroke();
  c.restore();
  // version badges on the strip's top edge, at the right
  let bx = x + w - U * 1.2;
  for (let i = vs.length - 1; i >= 0; i--) {
    const bw = measure(c, vs[i], FLOOR, U, 800) + fs * 0.8, p = ease(win(t, 0.9 + i * 0.3, 1.3 + i * 0.3)); bx -= bw;
    if (bx < x) break;
    c.save(); c.translate(bx + bw / 2, sy); c.scale(0.6 + 0.4 * p, 0.6 + 0.4 * p); c.globalAlpha *= p;
    rrect(c, -bw / 2, -badgeH / 2, bw, badgeH, badgeH / 2, C.mint); text(c, vs[i], 0, fs * 0.36, { size: FLOOR, weight: 800, color: C.navy, U, align: 'center', alpha: c.globalAlpha }); c.restore();
    bx -= U * 1.2;
  }
  if (!bar) return;
  // the duration bar: a play mark, a track, a fill to the real watch time; the time written under it
  const by = sy + sh + barGap, tri = barH * 2.2, bk = ease(win(t, 1.0, 2.4));
  c.fillStyle = C.mint; c.beginPath(); c.moveTo(x, by + barH / 2 - tri / 2); c.lineTo(x + tri * 0.9, by + barH / 2); c.lineTo(x, by + barH / 2 + tri / 2); c.closePath(); c.fill();
  const tx = x + tri * 1.4, tw = w - tri * 1.4;
  rrect(c, tx, by, tw, barH, barH / 2, 'rgba(255,255,255,0.15)'); rrect(c, tx, by, tw * bk, barH, barH / 2, C.mint);
  if (lab) words(c, lab, x, by + barH + fs * 1.2, U, ease(win(t, 1.6, 2.4)), { color: C.dim, weight: 600 });
}

// A document with ruled lines, one per policy when the context gives a count; its real heading; a few lines lit in turn.
function document(c, x, y, w, h, t, o) {
  const U = o.U, fs = FLOOR * U, n = Math.max(1, o.lines || 12), lab = o.label ? fitLines(c, o.label, w, U, 1) : null;
  const ph = h - (lab ? fs * 1.5 : 0), pw = Math.min(w * 0.92, ph * 1.35), px = x + (w - pw) / 2, py = y, fold = Math.min(pw, ph) * 0.14;
  const k = ease(win(t, 0, 0.8)); c.save(); c.translate(0, (1 - k) * U * 2); c.globalAlpha *= k;
  shadow(c, px + pw * 0.53, py + ph + 6, pw * 0.55, 8, 0.6);
  c.beginPath(); c.moveTo(px, py); c.lineTo(px + pw - fold, py); c.lineTo(px + pw, py + fold); c.lineTo(px + pw, py + ph); c.lineTo(px, py + ph); c.closePath();
  c.fillStyle = paper(c, px, py, pw, ph); c.fill();
  c.fillStyle = '#b9c7d9'; c.beginPath(); c.moveTo(px + pw - fold, py); c.lineTo(px + pw - fold, py + fold); c.lineTo(px + pw, py + fold); c.closePath(); c.fill();
  const hl = o.head ? fitLines(c, o.head, pw * 0.86 - fold * 0.6, U, 2, { weight: 800 }) : null, headH = hl ? hl.length * fs * 1.2 + U : ph * 0.08;
  if (hl) words(c, hl, px + pw * 0.08, py + U * 1.2 + fs * 0.85, U, 1, { color: C.navy, weight: 800, lh: 1.2 });
  else rrect(c, px + pw * 0.1, py + ph * 0.05, pw * 0.5, U * 1.2, U * 0.6, C.navy);
  const top = py + headH + U * 1.6, bot = py + ph - U * 1.4, sp = (bot - top) / n, lw = Math.max(1.5, Math.min(sp * 0.5, U * 0.75));
  const lit = new Set([0, 1, 2].map((j) => Math.floor(t * 0.9 + j * n / 3) % n));
  for (let i = 0; i < n; i++) {
    const p = ease(win(t, 0.3 + i * (1.2 / n), 0.6 + i * (1.2 / n))), ly = top + (i + 0.5) * sp, len = (pw * 0.8) * (0.55 + 0.45 * hash(i)) * p, on = t > 1.8 && lit.has(i);
    rrect(c, px + pw * 0.1, ly - lw / 2, len, lw, lw / 2, on ? '#2f9a6a' : '#9fb0c6');
    if (on) { c.fillStyle = '#2f9a6a'; c.beginPath(); c.arc(px + pw * 0.055, ly, Math.max(2, lw * 0.9), 0, 7); c.fill(); }
  }
  c.restore();
  if (lab) words(c, lab, x + w / 2, py + ph + fs * 1.25, U, ease(win(t, 1.2, 1.8)), { color: C.dim, align: 'center' });
}

// A repository card: a panel with a spine, and its real name when it fits
function repo(c, x, y, w, h, U, name, { glow = 0 } = {}) {
  panel(c, x, y, w, h, U * 1.2, { edge: glow ? C.mint : 'rgba(255,255,255,0.8)' });
  if (glow) { c.save(); c.strokeStyle = rgba(C.mint, 0.35 * glow); c.lineWidth = U * 0.8; c.beginPath(); c.roundRect(x - U * 0.4, y - U * 0.4, w + U * 0.8, h + U * 0.8, U * 1.5); c.stroke(); c.restore(); }
  rrect(c, x + U * 1.2, y + U * 1.2, U * 0.7, h - U * 2.4, 2, C.mint);
  const nl = name ? fitLines(c, name, w - U * 4.2, U, Math.max(1, Math.floor((h - U * 1.2) / (FLOOR * U * 1.12))), { weight: 600 }) : null;
  if (nl) words(c, nl, x + U * 3, y + h / 2 - (nl.length - 1) * FLOOR * U * 0.56 + FLOOR * U * 0.34, U, 1, { weight: 600, lh: 1.12 });
  else [0.32, 0.5, 0.68].forEach((f, i) => rrect(c, x + U * 3, y + h * f - 1.5, (w - U * 5) * (0.8 - i * 0.18), 3, 1.5, 'rgba(255,255,255,0.5)'));
}
// Two real repositories with arrows joining into one
function merge(c, x, y, w, h, t, o) {
  const U = o.U, nm = o.names || [], bw = w * 0.76, bh = (h - U * 1.6) / 2, k1 = ease(win(t, 0, 0.6)), k2 = ease(win(t, 0.2, 0.8));
  c.save(); c.globalAlpha *= k1; repo(c, x + (1 - k1) * -U * 3, y, bw, bh, U, nm[0]); c.restore();
  c.save(); c.globalAlpha *= k2; repo(c, x + (1 - k2) * -U * 3, y + h - bh, bw, bh, U, nm[1]); c.restore();
  const mw = w - bw - U * 3.6, mh = Math.min(bh * 0.9, mw * 1.1), mx = x + w - mw, my = y + h / 2 - mh / 2, g = ease(win(t, 0.7, 1.7));
  [[x + bw, y + bh / 2], [x + bw, y + h - bh / 2]].forEach(([sx, sy]) => {
    const ex = mx - U * 0.8, ey = y + h / 2, pts = [];
    for (let i = 0; i <= 30 * g; i++) { const u = i / 30, b = 1 - u; pts.push([b * b * b * sx + 3 * b * b * u * (sx + (ex - sx) * 0.7) + 3 * b * u * u * (sx + (ex - sx) * 0.3) + u * u * u * ex, b * b * b * sy + 3 * b * b * u * sy + 3 * b * u * u * ey + u * u * u * ey]); }
    if (pts.length < 2) return;
    c.strokeStyle = C.mint; c.lineWidth = Math.max(2, U * 0.45); c.lineCap = 'round'; c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke();
  });
  if (g > 0.98) { const hs = U * 1.1, ex = mx - U * 0.4, ey = y + h / 2; c.fillStyle = C.mint; c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - hs * 1.3, ey - hs); c.lineTo(ex - hs * 1.3, ey + hs); c.closePath(); c.fill(); }
  const k3 = ease(win(t, 1.5, 2.1)), pulse = 0.5 + 0.5 * Math.sin(t * 2);
  c.save(); c.globalAlpha *= k3; repo(c, mx, my, mw, mh, U, null, { glow: 0.5 + 0.5 * pulse }); c.restore();
}

// A key card for an agent's signing key: a punched hole with a key in it, "public key" and the agent's name. No fingerprint
// (the data has none) and never a private part.
function key(c, x, y, w, h, t, o) {
  const U = o.U, fs = FLOOR * U, k = ease(win(t, 0, 0.9)), ch = Math.min(h, Math.max(fs * 3.6, Math.min(w * 0.42, fs * 4.6))), cy = y + (h - ch) / 2;
  c.save(); c.globalAlpha *= k; c.translate(0, (1 - k) * U * 2);
  panel(c, x, cy, w, ch, U * 1.8, { edge: C.mint });
  c.strokeStyle = rgba(C.mint, 0.28); c.lineWidth = 1; c.beginPath(); c.roundRect(x + 6.5, cy + 6.5, w - 13, ch - 13, U * 1.3); c.stroke();
  const hr = Math.min(ch * 0.26, U * 4), hx = x + hr + U * 2.2, hy = cy + ch / 2;
  c.fillStyle = C.navy; c.beginPath(); c.arc(hx, hy, hr, 0, 7); c.fill();
  const ih = c.createLinearGradient(0, hy - hr, 0, hy + hr); ih.addColorStop(0, 'rgba(0,0,0,0.5)'); ih.addColorStop(0.5, 'rgba(0,0,0,0)'); c.strokeStyle = ih; c.lineWidth = 3; c.beginPath(); c.arc(hx, hy, hr - 1.5, 0, 7); c.stroke();
  c.strokeStyle = rgba(C.mint, 0.7); c.lineWidth = 1.5; c.beginPath(); c.arc(hx, hy, hr, 0, 7); c.stroke();
  // the key in the hole, turning in a little as it builds
  const s = hr * 1.25; c.save(); c.translate(hx, hy); c.rotate((1 - ease(win(t, 0.4, 1.4))) * -1.2); c.strokeStyle = C.mint; c.lineWidth = Math.max(2, U * 0.32); c.lineCap = 'round';
  c.beginPath(); c.arc(-s * 0.3, 0, s * 0.2, 0, 7); c.stroke(); c.beginPath(); c.moveTo(-s * 0.1, 0); c.lineTo(s * 0.42, 0); c.moveTo(s * 0.28, 0); c.lineTo(s * 0.28, s * 0.17); c.moveTo(s * 0.42, 0); c.lineTo(s * 0.42, s * 0.17); c.stroke(); c.restore();
  const tx = hx + hr + U * 2, room = x + w - U * 1.6 - tx, a1 = ease(win(t, 0.8, 1.4));
  const nl = o.who ? fitLines(c, o.who, room, U, 2, { font: MONO, weight: 500 }) : null, pk = fitLines(c, 'public key', room, U, 1);
  const lines = (pk ? 1 : 0) + (nl ? nl.length : 0), y0 = hy - (lines - 1) * fs * 0.62 + fs * 0.36;
  if (pk) words(c, pk, tx, y0, U, a1, { color: C.mint, weight: 700 });
  if (nl) words(c, nl, tx, y0 + (pk ? fs * 1.25 : 0), U, a1, { font: MONO, weight: 500 });
  c.restore();
}

// A pull request card: a branch mark and the real repository name, then +/- diff rows
function pr(c, x, y, w, h, t, o) {
  const U = o.U, fs = FLOOR * U, k = ease(win(t, 0, 0.7)), hh = Math.max(fs * 1.9, h * 0.2), rows = Math.max(3, Math.min(6, Math.floor((h - hh - U) / (U * 3.2)))), rh = (h - hh - U * 1.2) / rows;
  c.save(); c.globalAlpha *= k; c.translate(0, (1 - k) * U * 2);
  panel(c, x, y, w, h, U * 1.2);
  c.save(); c.beginPath(); c.roundRect(x + 2, y + 2, w - 4, hh, [U, U, 0, 0]); c.fillStyle = rgba(C.mint, 0.16); c.fill(); c.restore();
  const bx = x + U * 2.2, r = Math.min(hh * 0.11, U * 0.8), my = y + hh / 2; c.strokeStyle = C.mint; c.lineWidth = Math.max(1.5, U * 0.3);
  c.beginPath(); c.arc(bx, my - hh * 0.22, r, 0, 7); c.stroke(); c.beginPath(); c.arc(bx, my + hh * 0.22, r, 0, 7); c.stroke(); c.beginPath(); c.arc(bx + U * 1.8, my - hh * 0.22, r, 0, 7); c.stroke();
  c.beginPath(); c.moveTo(bx, my - hh * 0.22 + r); c.lineTo(bx, my + hh * 0.22 - r); c.moveTo(bx + U * 1.8, my - hh * 0.22 + r); c.quadraticCurveTo(bx + U * 1.8, my + hh * 0.1, bx + r, my + hh * 0.2); c.stroke();
  const nx = bx + U * 3.6, nl = o.repo ? fitLines(c, o.repo, x + w - U - nx, U, 1, { font: MONO, weight: 600 }) : null;
  if (nl) words(c, nl, nx, my + fs * 0.36, U, 1, { font: MONO, weight: 600 }); else rrect(c, nx, my - 2, w * 0.45, 4, 2, 'rgba(255,255,255,0.6)');
  const kinds = ['+', '+', '-', '+', '+', '-'];
  for (let i = 0; i < rows; i++) {
    const s = kinds[i], p = ease(win(t, 0.5 + i * 0.18, 0.8 + i * 0.18)), ry = y + hh + U * 0.6 + i * rh, plus = s === '+', col = plus ? C.mint : C.warn;
    c.save(); c.globalAlpha *= p;
    rrect(c, x + U * 0.8, ry + rh * 0.1, w - U * 1.6, rh * 0.8, 3, rgba(col, 0.13));
    const mx = x + U * 2.2, ry2 = ry + rh / 2, ms = Math.min(rh * 0.22, U * 0.8); c.strokeStyle = col; c.lineWidth = Math.max(1.5, ms * 0.45);
    c.beginPath(); c.moveTo(mx - ms, ry2); c.lineTo(mx + ms, ry2); if (plus) { c.moveTo(mx, ry2 - ms); c.lineTo(mx, ry2 + ms); } c.stroke();
    rrect(c, mx + ms * 2.5, ry2 - Math.max(1.5, rh * 0.09), (w - U * 6) * (0.35 + 0.5 * hash(i + 7)) * p, Math.max(3, rh * 0.18), 2, rgba(col, 0.75));
    c.restore();
  }
  c.restore();
}

// Brief cards, stacked with a slight fan, each with its film's real name (the slug the context gives)
function briefs(c, x, y, w, h, t, o) {
  const U = o.U, fs = FLOOR * U, n = o.n || 3, sl = o.slugs || [], step = Math.min((h - U) / n, fs * 2.6), ch = step * 0.86, cw = w - U * 2 * (n - 1);
  for (let i = 0; i < n; i++) {
    const p = ease(win(t, 0.2 + i * 0.35, 0.9 + i * 0.35)), cx = x + i * U * 2, cy = y + (h - step * n) / 2 + i * step + (1 - p) * U * 3;
    c.save(); c.globalAlpha *= p; c.translate(cx + cw / 2, cy + ch / 2); c.rotate((i - (n - 1) / 2) * 0.025 + Math.sin(t * 1.1 + i * 2) * 0.006); c.translate(-cw / 2, -ch / 2);
    shadow(c, cw * 0.52, ch + 4, cw * 0.5, 5, 0.5);
    c.beginPath(); c.roundRect(0, 0, cw, ch, U * 0.8); c.fillStyle = paper(c, 0, 0, cw, ch); c.fill();
    rrect(c, 0, 0, U * 1.6, ch, [U * 0.8, 0, 0, U * 0.8], C.mint);
    const nl = sl[i] ? fitLines(c, sl[i], cw - U * 4.5, U, 1, { font: MONO, weight: 600 }) : null;
    if (nl) words(c, nl, U * 3, ch / 2 + fs * 0.36, U, 1, { color: C.navy, font: MONO, weight: 600 });
    else for (let j = 0; j < 2; j++) rrect(c, U * 3, ch * (0.35 + j * 0.3) - 2, (cw - U * 5) * (0.5 + 0.4 * hash(i * 5 + j)), 4, 2, '#9fb0c6');
    c.restore();
  }
}

// A page with its real heading and question marks popping in, one per question the title counts. The page is a dark
// panel so the marks are mint (amber is only ever the ask's own node and number).
function questions(c, x, y, w, h, t, o) {
  const U = o.U, fs = FLOOR * U, n = o.n || 3, ph = h, pw = Math.min(w, ph * 1.3), px = x + (w - pw) / 2, k = ease(win(t, 0, 0.7));
  c.save(); c.globalAlpha *= k; c.translate(0, (1 - k) * U * 2);
  panel(c, px, y, pw, ph, U * 0.9);
  const hl = o.head ? fitLines(c, o.head, pw - U * 4, U, 2, { weight: 800 }) : null, headH = hl ? hl.length * fs * 1.2 + U * 1.4 : U * 2;
  if (hl) words(c, hl, px + U * 2, y + U * 1.2 + fs * 0.85, U, 1, { color: C.ink, weight: 800, lh: 1.2 });
  const top = y + headH + U, bh = y + ph - U - top;
  for (let j = 0; j < 2; j++) rrect(c, px + U * 2, top + bh * (0.82 + j * 0.12), (pw - U * 4) * (0.45 + 0.5 * hash(j + 31)), Math.max(2, U * 0.4), 2, 'rgba(255,255,255,0.22)');
  const qs = Math.max(fs, Math.min((pw - U * 4) / n * 0.9, bh * 0.6));
  for (let i = 0; i < n; i++) {
    const p = ease(win(t, 0.5 + i * 0.22, 0.85 + i * 0.22)), qx = px + U * 2 + (pw - U * 4) * (i + 0.5) / n, qy = top + bh * 0.4 + qs * 0.36 + Math.sin(t * 1.4 + i) * U * 0.3;
    c.save(); c.globalAlpha *= p; c.translate(qx, qy); c.scale(0.5 + 0.5 * p, 0.5 + 0.5 * p);
    c.fillStyle = C.mint; c.textAlign = 'center'; c.font = `800 ${Math.round(qs)}px ${FONT}`; c.fillText('?', 0, 0); c.restore();
  }
  c.restore();
}

// ---- outcomes: the object in its new state, small, for an outcome card. stateOf(object, choice) names the state from the
// option's own words, or null when the option is not a change to the thing (then the card has no picture).
export function stateOf(ob, choice) {
  const s = String(choice || '').toLowerCase(), k = ob?.kind;
  if (k === 'document') return /leave|draft/.test(s) ? 'grey' : /enforce/.test(s) && !/mode/.test(s) ? 'stamp' : null;
  if (k === 'film') return /\bsign/.test(s) ? 'tick' : /change/.test(s) ? 'note' : /question|answer/.test(s) ? 'asked' : /watch/.test(s) ? 'play' : null;
  if (k === 'merge') return /merge/.test(s) ? 'merged' : null;
  if (k === 'key') return /\byes\b|run|sign|let/.test(s) ? 'turned' : null;
  if (k === 'pr') return /merge/.test(s) ? 'prmerged' : null;
  if (k === 'briefs') return /give the word|start/.test(s) ? 'start' : null;
  if (k === 'questions') return /answer/.test(s) ? 'answered' : /leave/.test(s) ? 'grey' : null;
  return null;
}
const tick = (c, cx, cy, r, U, { fill = C.mint, mark = C.navy } = {}) => {
  c.fillStyle = fill; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
  c.strokeStyle = mark; c.lineWidth = Math.max(2, r * 0.28); c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(cx - r * 0.45, cy + r * 0.02); c.lineTo(cx - r * 0.1, cy + r * 0.38); c.lineTo(cx + r * 0.48, cy - r * 0.35); c.stroke();
};
const playMark = (c, cx, cy, r) => { c.fillStyle = C.mint; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.fillStyle = C.navy; c.beginPath(); c.moveTo(cx - r * 0.3, cy - r * 0.45); c.lineTo(cx + r * 0.5, cy); c.lineTo(cx - r * 0.3, cy + r * 0.45); c.closePath(); c.fill(); };
function miniPage(c, x, y, w, h, U, { grey = false, dark = false } = {}) {
  shadow(c, x + w * 0.55, y + h + 3, w * 0.5, 4, 0.5);
  c.beginPath(); c.roundRect(x, y, w, h, 3); c.fillStyle = dark ? '#1c3868' : grey ? '#7d8aa0' : paper(c, x, y, w, h); c.fill();
  if (grey) { c.save(); c.setLineDash([4, 3]); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1.5; c.stroke(); c.restore(); }
  for (let i = 0; i < 5; i++) rrect(c, x + w * 0.14, y + h * (0.18 + i * 0.15), w * (0.5 + 0.22 * hash(i + 3)), Math.max(1.5, h * 0.035), 1, grey ? 'rgba(255,255,255,0.35)' : dark ? 'rgba(255,255,255,0.3)' : '#9fb0c6');
}
function miniStrip(c, x, y, w, h, U) {
  shadow(c, x + w * 0.55, y + h + 3, w * 0.5, 4, 0.5);
  c.beginPath(); c.roundRect(x, y, w, h, 3); c.fillStyle = '#0b1731'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.5; c.stroke();
  const b = h * 0.2; c.fillStyle = '#1d3a6c'; c.fillRect(x + 2, y + b, w - 4, h - 2 * b);
  for (let hx = x + 3; hx < x + w - 4; hx += h * 0.22) { c.fillStyle = C.navy; c.fillRect(hx, y + b * 0.3, h * 0.1, b * 0.45); c.fillRect(hx, y + h - b * 0.75, h * 0.1, b * 0.45); }
}
function miniCard(c, x, y, w, h, U, edge = 'rgba(255,255,255,0.8)') { panel(c, x, y, w, h, Math.min(6, h * 0.15), { edge, lw: 1.5 }); }
export function drawState(c, st, x, y, w, h, t, a = 1, o = {}) {
  if (!st || a <= 0) return; const U = o.U || 7.2, k = ease(win(t, 0, 0.6));
  c.save(); c.globalAlpha = clamp(a) * k; c.translate(0, (1 - k) * U);
  const r = Math.min(w, h) * 0.24;
  if (st === 'stamp' || st === 'grey' || st === 'answered') {
    const pw = Math.min(w * 0.7, h * 0.85), px = x + (w - pw) / 2 - r * 0.3; miniPage(c, px, y, pw, h, U, { grey: st === 'grey', dark: st === 'answered' });
    if (st === 'stamp') { c.save(); c.translate(px + pw * 0.78, y + h * 0.68); c.rotate(-0.25); c.strokeStyle = C.mint; c.lineWidth = Math.max(2, r * 0.2); c.beginPath(); c.arc(0, 0, r * 1.05, 0, 7); c.stroke(); tick(c, 0, 0, r * 0.75, U); c.restore(); }
    if (st === 'answered') for (let i = 0; i < 3; i++) tick(c, px + pw * 0.8, y + h * (0.22 + i * 0.28), Math.max(3, h * 0.09), U);
  } else if (st === 'tick' || st === 'note' || st === 'play' || st === 'asked') {
    const sh = h * 0.62; miniStrip(c, x, y + (h - sh) / 2 - h * 0.08, w * 0.86, sh, U);
    if (st === 'tick') tick(c, x + w - r, y + h - r, r, U);
    if (st === 'play') playMark(c, x + w * 0.43, y + h / 2 - h * 0.08, r * 0.9);
    if (st === 'note' || st === 'asked') { c.save(); c.translate(x + w - r * 1.3, y + h - r * 1.2); c.rotate(0.12); const nw = r * 2.3, nh = r * 2.1;
      shadow(c, 0, nh * 0.55, nw * 0.5, 3, 0.5); c.fillStyle = paper(c, -nw / 2, -nh / 2, nw, nh); c.fillRect(-nw / 2, -nh / 2, nw, nh);
      if (st === 'note') for (let i = 0; i < 3; i++) rrect(c, -nw * 0.35, -nh * 0.25 + i * nh * 0.22, nw * (0.7 - i * 0.12), 2, 1, '#2f9a6a');
      else { c.fillStyle = '#2f9a6a'; c.beginPath(); c.arc(0, nh * 0.25, nw * 0.07, 0, 7); c.fill(); c.strokeStyle = '#2f9a6a'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, -nh * 0.12, nw * 0.17, Math.PI * 1.1, Math.PI * 2.3); c.lineTo(0, nh * 0.1); c.stroke(); }
      c.restore(); }
  } else if (st === 'merged') {
    const bw = w * 0.56, bh = h * 0.62, bx = x + w - bw, by = y + (h - bh) / 2;
    c.strokeStyle = C.mint; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + h * 0.12); c.quadraticCurveTo(x + w * 0.3, y + h * 0.12, bx - 2, y + h / 2); c.moveTo(x, y + h * 0.88); c.quadraticCurveTo(x + w * 0.3, y + h * 0.88, bx - 2, y + h / 2); c.stroke();
    miniCard(c, bx, by, bw, bh, U, C.mint); rrect(c, bx + bw * 0.14, by + bh * 0.2, bw * 0.08, bh * 0.6, 1, C.mint);
    for (let i = 0; i < 3; i++) rrect(c, bx + bw * 0.34, by + bh * (0.28 + i * 0.22), bw * 0.5, 2, 1, 'rgba(255,255,255,0.55)');
  } else if (st === 'turned') {
    const cw = w * 0.92, ch = h * 0.72, cx0 = x, cy0 = y + (h - ch) / 2; miniCard(c, cx0, cy0, cw, ch, U, C.mint);
    const hr = ch * 0.32, hx = cx0 + hr + ch * 0.18, hy = cy0 + ch / 2; c.fillStyle = C.navy; c.beginPath(); c.arc(hx, hy, hr, 0, 7); c.fill(); c.strokeStyle = C.mint; c.lineWidth = 2; c.stroke();
    c.save(); c.translate(hx, hy); c.rotate(Math.PI / 2); const s = hr * 1.3; c.strokeStyle = C.mint; c.lineWidth = 2; c.beginPath(); c.arc(-s * 0.3, 0, s * 0.2, 0, 7); c.moveTo(-s * 0.1, 0); c.lineTo(s * 0.42, 0); c.moveTo(s * 0.3, 0); c.lineTo(s * 0.3, s * 0.15); c.stroke(); c.restore();
    tick(c, cx0 + cw * 0.72, hy, Math.max(4, ch * 0.24), U);
  } else if (st === 'prmerged') {
    const cw = w * 0.86, ch = h * 0.86, cx0 = x, cy0 = y + (h - ch) / 2; miniCard(c, cx0, cy0, cw, ch, U);
    for (let i = 0; i < 3; i++) rrect(c, cx0 + cw * 0.12, cy0 + ch * (0.3 + i * 0.2), cw * (0.6 - i * 0.1), 2.5, 1, i === 1 ? rgba(C.warn, 0.8) : rgba(C.mint, 0.8));
    const mx = x + w - r, my = y + h - r; c.fillStyle = C.mint; c.beginPath(); c.arc(mx, my, r, 0, 7); c.fill();
    c.strokeStyle = C.navy; c.lineWidth = 2; const q = r * 0.32; c.beginPath(); c.arc(mx - q, my - q * 1.3, q * 0.4, 0, 7); c.moveTo(mx - q, my - q * 0.9); c.lineTo(mx - q, my + q * 1.4); c.moveTo(mx - q, my - q * 0.6); c.quadraticCurveTo(mx + q * 1.2, my - q * 0.4, mx + q * 1.2, my + q * 1.2); c.stroke();
  } else if (st === 'start') {
    for (let i = 0; i < 3; i++) { const cw = w * 0.6, ch = h * 0.5, cx0 = x + i * w * 0.14, cy0 = y + i * h * 0.2; c.beginPath(); c.roundRect(cx0, cy0, cw, ch, 3); c.fillStyle = paper(c, cx0, cy0, cw, ch); c.fill(); rrect(c, cx0, cy0, cw * 0.1, ch, [3, 0, 0, 3], C.mint); }
    playMark(c, x + w - r, y + h - r, r);
  }
  c.restore();
}
