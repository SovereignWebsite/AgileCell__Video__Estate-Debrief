// The asks, drawn (v0.10, "make it visual"): the thing itself, then one path per option to what follows, then what the ask
// unblocks. Shared by ed2-asks (the top three asks, three beats, 16 s each) and ed2-asksrun (the rest, a fast run, 6 s each).
// Every word is read from estate.json; a field the data lacks reads "not written". Amber is only the ask's number and its
// node (Dinis's); the recommended path is mint and thicker with a mint pill; outcome words are white.
// Apache-2.0. By cl-1.productions.estate-debrief (an AI agent).
import { C, text, measure, wrap, ease, win, fmt, arr, day, clamp, FLOOR, FONT } from './kit.js';
import { drawObject, pickObject, rgba } from './objects.js';

export const asksOf = (D) => arr(D.waiting_on_dinis).filter(Boolean).slice(0, 10);
const NW = 'not written';
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const lineH = (U) => FLOOR * U * 1.27;

// the outcome's "then", with "(our reading)" kept where the data starts with "Our reading:"
function thenOf(o) {
  const s = String(o?.then ?? '').trim(); if (!s) return null;
  return /^our reading:/i.test(s) ? '(our reading) ' + s.replace(/^our reading:\s*/i, '') : s;
}
// wrapped lines, whole (no ellipsis): words never cut
const whole = (c, s, U, w, weight) => wrap(c, s, FLOOR, U, w, { weight });

// a headline: the ask's number in amber, the title in white; shrinks a little before it wraps
function headFit(c, F, num, title, maxLines) {
  const U = F.U, ws = [num, ...String(title).split(/\s+/).filter(Boolean)];
  let s = 5.2, lines;
  for (; s >= 4.2; s -= 0.2) {
    c.save(); c.font = `700 ${Math.round(s * U)}px ${FONT}`; lines = [[]];
    for (const w of ws) { const cur = lines[lines.length - 1]; if (cur.length && c.measureText([...cur, w].join(' ')).width > F.w) lines.push([w]); else cur.push(w); }
    c.restore(); if (lines.length <= maxLines) break;
  }
  return { s: Math.max(4.2, s), lines };
}
function headDraw(c, F, hf, y, al) {
  const U = F.U, lh = hf.s * U * 1.15; c.save(); c.font = `700 ${Math.round(hf.s * U)}px ${FONT}`; c.globalAlpha = clamp(al); c.textAlign = 'left';
  hf.lines.forEach((ln, li) => { let x = F.x0; ln.forEach((w, i) => { const piece = (i ? ' ' : '') + w; c.fillStyle = li === 0 && i === 0 ? C.amber : C.ink; c.fillText(piece, x, y + li * lh); x += c.measureText(piece).width; }); });
  c.restore(); return y + (hf.lines.length - 1) * lh;
}

// a cubic path from the ask's node to an outcome, drawn up to fraction g
function path(c, P, g, { color, lw }) {
  if (g <= 0) return; const [a, b, d, e] = P; c.save(); c.strokeStyle = color; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i <= 48 * g; i++) { const u = i / 48, m = 1 - u, x = m * m * m * a[0] + 3 * m * m * u * b[0] + 3 * m * u * u * d[0] + u * u * u * e[0], y = m * m * m * a[1] + 3 * m * m * u * b[1] + 3 * m * u * u * d[1] + u * u * u * e[1]; i ? c.lineTo(x, y) : c.moveTo(x, y); }
  c.stroke(); c.restore();
}
function amberNode(c, x, y, U, t, al) {
  c.save(); c.globalAlpha = clamp(al); const pr = 1 + 0.25 * (0.5 + 0.5 * Math.sin(t * 2.2));
  const g = c.createRadialGradient(x, y, 0, x, y, U * 3.2 * pr); g.addColorStop(0, rgba(C.amber, 0.45)); g.addColorStop(1, rgba(C.amber, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, U * 3.2 * pr, 0, 7); c.fill();
  c.fillStyle = C.amber; c.beginPath(); c.arc(x, y, U * 1.35, 0, 7); c.fill(); c.restore();
}
function outNode(c, x, y, U, al, rec) {
  c.save(); c.globalAlpha = clamp(al); c.fillStyle = rec ? C.mint : C.navy; c.strokeStyle = C.mint; c.lineWidth = Math.max(2, U * 0.3);
  c.beginPath(); c.arc(x, y, U * (rec ? 1.1 : 0.9), 0, 7); c.fill(); c.stroke(); c.restore();
}
function pill(c, s, x, y, U, al, { fill = C.mint, color = C.navy } = {}) {
  const fs = FLOOR * U, w = measure(c, s, FLOOR, U, 700) + fs * 0.9, h = fs * 1.4;
  c.save(); c.globalAlpha = clamp(al); c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fill(); c.restore();
  text(c, s, x + fs * 0.45, y + h / 2 + fs * 0.36, { size: FLOOR, weight: 700, color, U, alpha: al }); return w;
}
function chip(c, s, x, y, U, al) {
  const fs = FLOOR * U, w = measure(c, s, FLOOR, U, 600) + fs * 0.9, h = fs * 1.4;
  c.save(); c.globalAlpha = clamp(al); c.strokeStyle = rgba(C.dim, 0.7); c.lineWidth = 1.5; c.fillStyle = 'rgba(255,255,255,0.05)'; c.beginPath(); c.roundRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, h / 2); c.fill(); c.stroke(); c.restore();
  text(c, s, x + fs * 0.45, y + h / 2 + fs * 0.36, { size: FLOOR, weight: 600, color: C.ink, U, alpha: al }); return w;
}
// lines at the floor; the "(our reading)" prefix dim, the rest in the given colour
function lines(c, ls, x, y, U, al, { color = C.ink, weight = 500 } = {}) {
  const lh = lineH(U);
  ls.forEach((l, i) => {
    const yy = y + i * lh;
    if (i === 0 && l.startsWith('(our reading)')) { const pre = '(our reading)'; const w = text(c, pre, x, yy, { size: FLOOR, weight: 600, color: C.dim, U, alpha: al }); text(c, l.slice(pre.length), x + w, yy, { size: FLOOR, weight, color, U, alpha: al }); }
    else text(c, l, x, yy, { size: FLOOR, weight, color, U, alpha: al });
  });
  return y + (ls.length - 1) * lh;
}
// a labelled block: the label in mint bold on the first line, the words in the given colour
function labelled(c, label, ls, x, y, U, al, color) {
  const lh = lineH(U);
  ls.forEach((l, i) => { const yy = y + i * lh; if (i === 0 && l.startsWith(label)) { const w = text(c, label, x, yy, { size: FLOOR, weight: 700, color: C.mint, U, alpha: al }); text(c, l.slice(label.length), x + w, yy, { size: FLOOR, weight: 500, color, U, alpha: al }); } else text(c, l, x, yy, { size: FLOOR, weight: 500, color, U, alpha: al }); });
}
// the unblocks points: up to 24 drawn, one lit after another, "+N" beyond
function points(c, x, y, n, U, t0, t, al, { cols = 12, dir = 1 } = {}) {
  const shown = Math.min(24, Math.max(0, n)), sp = U * 2.5, rows = Math.ceil(shown / cols);
  for (let i = 0; i < shown; i++) {
    const cx = x + dir * (i % cols) * sp, cy = y + Math.floor(i / cols) * sp, on = clamp((t - t0 - i * (2 / Math.max(1, shown))) / 0.25);
    c.save(); c.globalAlpha = clamp(al);
    if (on > 0) { const g = c.createRadialGradient(cx, cy, 0, cx, cy, U * 1.3); g.addColorStop(0, rgba(C.mint, 0.5 * on)); g.addColorStop(1, rgba(C.mint, 0)); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, U * 1.3, 0, 7); c.fill(); }
    c.fillStyle = on > 0 ? rgba(C.mint, 0.35 + 0.65 * on) : 'rgba(255,255,255,0.18)'; c.beginPath(); c.arc(cx, cy, U * (0.5 + 0.25 * on), 0, 7); c.fill(); c.restore();
  }
  return { w: (Math.min(cols, shown) - 1) * sp, h: Math.max(0, rows - 1) * sp, more: n > 24 ? `+${fmt(n - 24)}` : null };
}

// Outcomes: at most three options; a recommendation's option always among them; "+N options ..." beyond
function outcomes(a, k) {
  const opts = arr(a.options).filter(Boolean), rec = a.recommendation && a.recommendation.choice ? a.recommendation : null;
  const ri = rec ? opts.findIndex((o) => norm(o.choice) === norm(rec.choice) || (norm(o.choice) && (norm(o.choice).includes(norm(rec.choice)) || norm(rec.choice).includes(norm(o.choice))))) : -1;
  const cap = rec && ri < 0 ? 2 : 3; let shown = opts.map((o, i) => ({ o, i })).slice(0, cap);
  if (ri >= cap) shown = [...shown.slice(0, cap - 1), { o: opts[ri], i: ri }];
  return { opts, rec, ri, shown, more: opts.length - shown.length };
}

// draw one ask. mode 'full' (16 s, three beats) or 'run' (6 s: the thing, the choices, the unblocks)
export function drawAsk(c, F, D, idx, tl, mode = 'full') {
  const U = F.U, fs = FLOOR * U, lh = lineH(U), asks = asksOf(D), n = asks.length, a = asks[idx], full = mode === 'full';
  if (!a) return;
  const ob = pickObject(a), num = `${idx + 1}.`, title = String(a.title || a.what || 'n/a');
  // top line and headline
  const al0 = ease(win(tl, 0, 0.5));
  text(c, `Ask ${idx + 1} of ${fmt(n)} · ${a.kind || 'ask'}`, F.x0, F.top + fs, { size: FLOOR, weight: 700, color: C.mint, U, alpha: al0 });
  const hf = headFit(c, F, num, title, F.P ? 3 : 2), yH = headDraw(c, F, hf, F.top + fs + hf.s * U * 1.3, al0);
  const R0 = yH + (F.P ? 3 : 2.8) * U;
  const { rec, ri, shown, more } = outcomes(a, idx);
  // beats
  const B2 = full ? 3 : 0.8, B3 = full ? 12 : 99, m = full ? ease(win(tl, 11.8, 12.6)) : 0;
  const thenA = full ? 1 - win(tl, 11.6, 12.1) : 0;
  // the bottom strip: why you (beat 2, landscape) or what it unblocks (beat 3), or the run's line
  const b = a.blocks || {}, since = b.since || a.since, unb = Number(a.unblocks) || 0;
  const whyS = a.why_dinis && String(a.why_dinis).trim() ? String(a.why_dinis).trim() : null;
  const whyLines = (w) => whole(c, `Why you: ${whyS || NW}`, U, w, 500);
  const gridW = 11 * U * 2.5;
  // geometry
  let OB, N, ox, tx, tw, top3, bot2, bot3, beside = null;
  if (!F.P) {
    const ow = F.w * 0.28; ox = F.x0 + ow + 10 * U; tx = ox + 2.4 * U; tw = F.x1 - tx;
    const wl = whyLines(F.w), why2 = full ? wl.length * lh + 1.2 * U : 0;
    const blk = b.what ? whole(c, `Blocks: ${b.what}`, U, F.w - gridW - 6 * U, 500).slice(0, 2) : [];
    const strip3 = full ? (blk.length + 2) * lh + 1.6 * U : 2 * lh + 3 * U;
    bot2 = F.bottom - why2 - 1.6 * U; bot3 = F.bottom - strip3 - 1.6 * U;
    const bot = full ? bot2 + (bot3 - bot2) * m : bot3, rh = bot - R0, oh = Math.min(rh - 2 * U, ow * 0.72);
    OB = { x: F.x0, y: R0 + (rh - oh) / 2, w: ow, h: oh }; N = [OB.x + ow + 2.6 * U, OB.y + oh / 2];
    top3 = R0; beside = { wl, blk };
  } else {
    const big = { x: F.x0 + F.w * 0.09, y: R0 + U, w: F.w * 0.82, h: Math.min(F.H * 0.44 - R0 - 3 * U, F.w * 0.82 * 0.6) };
    const tw0 = F.w * 0.44, small = { x: F.x0 + 3.5 * U, y: R0 + 0.6 * U, w: tw0, h: Math.min(tw0 * 0.62, F.H * 0.44 - R0 - 5 * U) };
    const wl = whole(c, `Why you: ${whyS || NW}`, U, F.x1 - (small.x + tw0 + 3 * U), 500);
    if (full) small.h = Math.max(small.h, Math.min(wl.length * lh, F.H * 0.44 - R0 - 5 * U));
    const sm = full ? ease(win(tl, 2.6, 3.4)) : 1, L = (p, q) => p + (q - p) * sm;
    if (!full) Object.assign(small, { x: F.x0 + 3.5 * U, w: F.w - 3.5 * U, h: Math.min(F.H * 0.44 - R0 - 5 * U, F.w * 0.5) });
    OB = full ? { x: L(big.x, small.x), y: L(big.y, small.y), w: L(big.w, small.w), h: L(big.h, small.h) } : small;
    N = [F.x0 + 1.4 * U, OB.y + OB.h + 3.4 * U]; ox = F.x0 + 5 * U; tx = ox + 2.4 * U; tw = F.x1 - tx;
    const blk = b.what ? whole(c, `Blocks: ${b.what}`, U, F.w, 500).slice(0, 2) : [];
    const strip3 = full ? (blk.length + 3) * lh + 2.5 * U * 1 + 3.4 * U : 2 * lh + 3 * U;
    top3 = N[1] + 2.4 * U; bot2 = F.bottom - U; bot3 = F.bottom - strip3 - 1.6 * U; beside = { wl, blk, small };
  }
  // the object, and its beat-1 line of context
  drawObject(c, ob.kind, OB.x, OB.y, OB.w, OB.h, tl, al0, { ...ob, U });
  if (full && tl < 3.4) {
    const ctx = String(a.context || '').trim(), first = (ctx.split(/(?<=[.!?])\s+(?=[A-Z'"])/)[0] || ctx) || NW, ca = ease(win(tl, 0.5, 1.1)) * (1 - win(tl, 2.6, 3.1));
    if (!F.P) { const ls = wrap(c, first, FLOOR, U, tw, { weight: 500, lines: 2 }); lines(c, ls, tx - 2.4 * U, N[1] - (ls.length - 1) * lh / 2 + fs * 0.36, U, ca, { color: ctx ? C.ink : C.dim }); }
    else { const ls = wrap(c, first, FLOOR, U, F.w, { weight: 500, lines: 2 }); lines(c, ls, F.x0, OB.y + OB.h + 3.4 * U + fs, U, ca, { color: ctx ? C.ink : C.dim }); }
  }
  // the ask's node
  amberNode(c, N[0], N[1], U, tl, ease(win(tl, B2 - 0.6, B2)));
  // outcome items: L2 (choice and then) and L3 (choice only, plus the recommendation)
  const recLbl = rec ? `Recommended by ${rec.by || NW}` : null, recWhy = rec && rec.why ? String(rec.why).trim() : null;
  const items = shown.map(({ o, i }) => ({ choice: String(o.choice || NW), then: thenOf(o), rec: i === ri }));
  if (rec && ri < 0) items.push({ choice: String(rec.choice), then: null, rec: true, extra: true });
  items.forEach((it) => {
    it.cl = whole(c, it.choice, U, tw, 700); it.tl = full && it.then && !it.extra ? whole(c, it.then, U, tw, 500) : [];
    it.pw = it.rec ? measure(c, recLbl, FLOOR, U, 700) + fs * 0.9 : 0;
    it.why = it.rec && recWhy && it.pw + U * 1.5 + measure(c, recWhy, FLOOR, U, 500) <= tw ? recWhy : null;
    it.whyBelow = it.rec && recWhy && !it.why && measure(c, recWhy, FLOOR, U, 500) <= tw ? recWhy : null;
    it.h2 = it.extra ? 0 : (it.cl.length + it.tl.length) * lh; it.h3 = it.cl.length * lh + (it.rec && full ? fs * 1.4 + 1.2 * U + (it.whyBelow ? lh : 0) : 0);
  });
  const tail = [];
  if (more > 0) tail.push(`+${more} option${more === 1 ? '' : 's'} on the debrief page, ask ${idx + 1}`);
  const noRec = full && !rec;
  const stack = (key, top, bot, gap) => {
    const vis = items.filter((it) => key === 'h3' || !it.extra), extra = (tail.length + (key === 'h3' && noRec ? 1 : 0)) * (lh + gap);
    let tot = vis.reduce((s, it) => s + it[key], 0) + gap * (vis.length - 1) + extra, g = gap;
    if (tot > bot - top) { g = Math.max(0.6 * U, gap - (tot - (bot - top)) / Math.max(1, vis.length + tail.length)); tot = vis.reduce((s, it) => s + it[key], 0) + g * (vis.length - 1) + (tail.length + (key === 'h3' && noRec ? 1 : 0)) * (lh + g); }
    let y = F.P ? top : Math.max(top, (top + bot) / 2 - tot / 2); const pos = new Map();
    vis.forEach((it) => { pos.set(it, y + fs * 0.85); y += it[key] + g; }); return { pos, y };
  };
  const top2 = F.P ? N[1] + 2.4 * U : R0, s2 = stack('h2', top2, full ? bot2 : bot3, 2 * U), s3 = stack('h3', top3, bot3, 1.6 * U);
  items.forEach((it, j) => {
    const y2 = s2.pos.get(it), y3 = s3.pos.get(it), by = it.extra ? y3 : full ? y2 + (y3 - y2) * m : y2, yc = by - fs * 0.36;
    const g0 = it.extra ? 12.4 : B2 + 0.2 + j * (full ? 0.9 : 0.35), g = ease(win(tl, g0, g0 + (full ? 1.1 : 0.6))), ta = ease(win(tl, g0 + (full ? 0.8 : 0.45), g0 + (full ? 1.3 : 0.8)));
    const P = !F.P ? [N, [N[0] + (ox - N[0]) * 0.55, N[1]], [N[0] + (ox - N[0]) * 0.45, yc], [ox, yc]] : [N, [N[0], N[1] + (yc - N[1]) * 0.75], [N[0], yc], [ox, yc]];
    const rg = it.rec && full ? ease(win(tl, 12.4, 13.0)) : 0;
    path(c, P, g, { color: rg > 0 ? rgba(C.mint, 0.55 + 0.45 * rg) : (full && m > 0 && !it.rec ? rgba(C.mint, 0.55 - 0.3 * m) : rgba(C.mint, 0.55)), lw: Math.max(2, U * (0.32 + 0.5 * rg)) });
    if (g > 0.95) outNode(c, ox, yc, U, ta, rg > 0.5);
    const dim = full && !it.rec ? 1 - 0.3 * m : 1;
    lines(c, it.cl, tx, by, U, ta * dim, { weight: 700 });
    if (it.tl.length) lines(c, it.tl, tx, by + it.cl.length * lh, U, ta * thenA, { color: rgba(C.ink, 0.92) });
    if (it.rec && full) {
      const pa = ease(win(tl, 12.8, 13.4)), py = by + (it.cl.length - 1) * lh + 1.0 * U;
      const pw = pill(c, recLbl, tx, py, U, pa);
      if (it.why) text(c, it.why, tx + pw + U * 1.2, py + fs * 0.7 + fs * 0.36, { size: FLOOR, weight: 500, color: C.dim, U, alpha: pa });
      if (it.whyBelow) text(c, it.whyBelow, tx, py + fs * 1.4 + fs * 1.05, { size: FLOOR, weight: 500, color: C.dim, U, alpha: pa });
    }
  });
  // what follows the list: "+N options" and "No recommendation written."
  let ty = full ? s2.y + (s3.y - s2.y) * m : s2.y; ty += fs * 0.85;
  tail.forEach((s) => { text(c, s, tx, ty, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(tl, B2 + 1.5, B2 + 2)) }); ty += lh + 1.6 * U; });
  if (noRec) text(c, 'No recommendation written.', tx, ty, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(tl, 12.8, 13.4)) });
  // why you: landscape at the foot in beat 2; portrait beside the object from beat 2 on
  if (full) {
    const wa = ease(win(tl, 3.4, 4.0)) * (F.P ? 1 : 1 - win(tl, 11.6, 12.1));
    const wl = beside.wl, wx = F.P ? beside.small.x + beside.small.w + 3 * U : F.x0, wy = F.P ? beside.small.y + fs * 0.85 : F.bottom - (wl.length - 1) * lh - 0.4 * U;
    labelled(c, 'Why you:', wl, wx, wy, U, wa, whyS ? C.ink : C.dim);
  }
  // what it unblocks
  const t0 = full ? 13.0 : 2.4, ua = ease(win(tl, full ? 12.6 : 1.8, full ? 13.2 : 2.4));
  const uLbl = `Unblocks ${fmt(unb)}`, link = full ? `Full link on the debrief page (ask ${idx + 1})` : `Detail on the debrief page (ask ${idx + 1})`;
  if (!F.P) {
    if (full) {
      let y = bot3 + 1.6 * U + fs * 0.85; const blk = beside.blk;
      if (blk.length) { labelled(c, 'Blocks:', blk, F.x0, y, U, ua, C.ink); y += blk.length * lh; }
      else { text(c, `Blocks: ${NW}`, F.x0, y, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ua }); y += lh; }
      y += 0.5 * U; let cx = F.x0; const ca = ease(win(tl, 13.4, 14));
      if (since) cx += chip(c, `since ${day(since, { month: true })}`, cx, y - fs * 0.95, U, ca) + U;
      if (a.time_to_act) chip(c, `takes ${a.time_to_act}`, cx, y - fs * 0.95, U, ca);
      y += lh + 0.6 * U; text(c, link, F.x0, y, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(tl, 13.8, 14.4)) });
      const gx = F.x1 - (Math.min(12, Math.min(24, unb)) - 1) * 2.5 * U, gy = bot3 + 1.6 * U + fs * 0.85;
      text(c, uLbl, F.x1, gy, { size: FLOOR, weight: 700, color: C.mint, U, align: 'right', alpha: ua });
      const pr = points(c, gx, gy + 2.2 * U, unb, U, t0, tl, ua);
      if (pr.more) text(c, pr.more, F.x1, gy + 2.2 * U + pr.h + 3.2 * U, { size: FLOOR, weight: 700, color: C.mint, U, align: 'right', alpha: ua });
    } else {
      const y = bot3 + 1.6 * U + fs * 0.85, w = text(c, uLbl, F.x0, y, { size: FLOOR, weight: 700, color: C.mint, U, alpha: ua });
      const pr = points(c, F.x0 + w + 2.4 * U, y - fs * 0.36, unb, U, t0, tl, ua, { cols: 24 });
      if (pr.more) text(c, pr.more, F.x0 + w + 4 * U + pr.w, y, { size: FLOOR, weight: 700, color: C.mint, U, alpha: ua });
      text(c, link, F.x0, y + lh + 1.2 * U, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(tl, 2.6, 3.2)) });
    }
  } else {
    const end = full ? s2.y + (s3.y - s2.y) * m : s2.y, extraT = (tail.length + (noRec ? 1 : 0)) * (lh + 1.6 * U);
    let y = end + extraT + 1.6 * U + fs * 0.85;
    const w = text(c, uLbl, F.x0, y, { size: FLOOR, weight: 700, color: C.mint, U, alpha: ua });
    const cols = Math.max(4, Math.min(24, Math.floor((F.x1 - (F.x0 + w + 2.4 * U)) / (2.5 * U)) - 1)), pr = points(c, F.x0 + w + 2.4 * U, y - fs * 0.36, unb, U, t0, tl, ua, { cols: Math.min(cols, 12) });
    if (pr.more) text(c, pr.more, F.x1, y + pr.h + 2.6 * U + fs * 0.36, { size: FLOOR, weight: 700, color: C.mint, U, align: 'right', alpha: ua });
    y += Math.max(lh, pr.h + 1.6 * U + lh * 0.6);
    if (full) {
      const blk = beside.blk;
      if (blk.length) { labelled(c, 'Blocks:', blk, F.x0, y, U, ua, C.ink); y += blk.length * lh; }
      else { text(c, `Blocks: ${NW}`, F.x0, y, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ua }); y += lh; }
      y += 0.5 * U; let cx = F.x0; const ca = ease(win(tl, 13.4, 14));
      if (since) cx += chip(c, `since ${day(since, { month: true })}`, cx, y - fs * 0.95, U, ca) + U;
      if (a.time_to_act) { const cw = measure(c, `takes ${a.time_to_act}`, FLOOR, U, 600) + fs * 0.9; if (cx + cw > F.x1) { cx = F.x0; y += fs * 1.7; } chip(c, `takes ${a.time_to_act}`, cx, y - fs * 0.95, U, ca); }
      y += lh + 0.8 * U;
    }
    text(c, link, F.x0, y, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(tl, full ? 13.8 : 2.6, full ? 14.4 : 3.2)) });
  }
}

// fade from navy: draw the ground over the frame at (1 - a)
export function fadeIn(c, F, a) {
  if (a >= 1) return; c.save(); c.globalAlpha = clamp(1 - a); const g = c.createLinearGradient(0, 0, 0, F.H); g.addColorStop(0, C.navy); g.addColorStop(1, C.navy2); c.fillStyle = g; c.fillRect(0, 0, F.W, F.H); c.restore();
}
