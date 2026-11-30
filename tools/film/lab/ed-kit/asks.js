// The asks, drawn (v0.11, "make it visual"): the thing itself as the hero, then a fork: curved paths from the ask's amber
// node to one outcome card per option (the choice in bold, one short line, a small picture of the thing in its new state
// where the option changes it), then what the ask unblocks. Shared by ed2-asks (the top three asks, three beats, 16 s
// each) and ed2-asksrun (the rest, a fast run, 4 s each, choices only).
// Every word is read from estate.json: an option's one line is option.short (the analyst's, 8 words or fewer), else the
// first clause of its "then" cut at a word boundary, never an ellipsis; "(our reading)" is a pill when option.reading is
// true (or "then" starts "Our reading:"). A field the data lacks reads "not written". Amber is only the ask's number and
// its node; the recommended path is mint and thicker, with a mint "Recommended by" pill; outcome words are white.
// Apache-2.0. By cl-1.productions.estate-debrief (an AI agent).
import { C, text, measure, wrap, ease, win, fmt, arr, day, clamp, FLOOR, FONT } from './kit.js';
import { drawObject, drawState, stateOf, pickObject, rgba } from './objects.js';

export const asksOf = (D) => arr(D.waiting_on_dinis).filter(Boolean).slice(0, 10);
const NW = 'not written';
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const lineH = (U) => FLOOR * U * 1.27;
const STOP = new Set('and or the a an of to in on with for only but then that whether if as at by your its their is are'.split(' '));

// an option's one short line: option.short, else the first clause of "then" at 8 words or fewer, cut at a word boundary
export function shortOf(o) {
  if (o?.short && String(o.short).trim()) return String(o.short).trim();
  let s = String(o?.then ?? '').trim().replace(/^our reading:\s*/i, ''); if (!s) return null;
  s = s.split(/;\s|\.\s|\.$/)[0].trim(); let w = s.split(/\s+/);
  if (w.length > 8) { const k = s.indexOf(', '); if (k > 0) { const b = s.slice(0, k).split(/\s+/); if (b.length >= 4 && b.length <= 8) w = b; } }
  if (w.length > 8) w = w.slice(0, 8);
  while (w.length > 3 && STOP.has(w[w.length - 1].toLowerCase().replace(/[^a-z]/g, ''))) w.pop();
  return w.join(' ').replace(/[,:;]+$/, '').replace(/^./, (m) => m.toUpperCase());
}
const readingOf = (o) => o?.reading === true || (o?.reading == null && /^our reading:/i.test(String(o?.then || '').trim()));
const whole = (c, s, U, w, weight) => wrap(c, s, FLOOR, U, w, { weight });

// the headline: the ask's number in amber, the title in white; shrinks a little before it wraps
function headFit(c, F, num, title, maxLines) {
  const U = F.U, ws = [num, ...String(title).split(/\s+/).filter(Boolean)]; let s = 5.2, lines;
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
function path(c, P, g, color, lw) {
  if (g <= 0) return; const [a, b, d, e] = P; c.save(); c.strokeStyle = color; c.lineWidth = lw; c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i <= 48 * g; i++) { const u = i / 48, m = 1 - u, x = m * m * m * a[0] + 3 * m * m * u * b[0] + 3 * m * u * u * d[0] + u * u * u * e[0], y = m * m * m * a[1] + 3 * m * m * u * b[1] + 3 * m * u * u * d[1] + u * u * u * e[1]; i ? c.lineTo(x, y) : c.moveTo(x, y); }
  c.stroke(); c.restore();
}
function amberNode(c, x, y, U, t, al) {
  c.save(); c.globalAlpha = clamp(al); const pr = 1 + 0.25 * (0.5 + 0.5 * Math.sin(t * 2.2));
  const g = c.createRadialGradient(x, y, 0, x, y, U * 3.4 * pr); g.addColorStop(0, rgba(C.amber, 0.45)); g.addColorStop(1, rgba(C.amber, 0)); c.fillStyle = g; c.beginPath(); c.arc(x, y, U * 3.4 * pr, 0, 7); c.fill();
  c.fillStyle = C.amber; c.beginPath(); c.arc(x, y, U * 1.5, 0, 7); c.fill(); c.restore();
}
function pillW(c, s, U) { return measure(c, s, FLOOR, U, 700) + FLOOR * U * 0.9; }
function pill(c, s, x, yc, U, al, { fill = C.mint, color = C.navy, line = null } = {}) {
  const fs = FLOOR * U, w = pillW(c, s, U), h = fs * 1.36;
  c.save(); c.globalAlpha = clamp(al); c.fillStyle = fill; c.beginPath(); c.roundRect(x, yc - h / 2, w, h, h / 2); c.fill();
  if (line) { c.strokeStyle = line; c.lineWidth = 1.5; c.stroke(); } c.restore();
  text(c, s, x + fs * 0.45, yc + fs * 0.36, { size: FLOOR, weight: 700, color, U, alpha: al }); return w;
}
function chip(c, s, x, y, U, al) {
  const fs = FLOOR * U, w = measure(c, s, FLOOR, U, 600) + fs * 0.9, h = fs * 1.36;
  c.save(); c.globalAlpha = clamp(al); c.strokeStyle = rgba(C.dim, 0.7); c.lineWidth = 1.5; c.fillStyle = 'rgba(255,255,255,0.05)'; c.beginPath(); c.roundRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5, h / 2); c.fill(); c.stroke(); c.restore();
  text(c, s, x + fs * 0.45, y + h / 2 + fs * 0.36, { size: FLOOR, weight: 600, color: C.ink, U, alpha: al }); return w;
}
const chipW = (c, s, U) => measure(c, s, FLOOR, U, 600) + FLOOR * U * 0.9;
// the unblocks points: 12 px or more across at 720, up to 24, one lit after another, "+N" beyond
const DOT = 0.85, PITCH = 2.7;
function points(c, x, y, n, U, t0, t, al, cols) {
  const shown = Math.min(24, Math.max(0, n)), sp = U * PITCH;
  for (let i = 0; i < shown; i++) {
    const cx = x + (i % cols) * sp, cy = y + Math.floor(i / cols) * sp, on = clamp((t - t0 - i * (1.6 / Math.max(1, shown))) / 0.25);
    c.save(); c.globalAlpha = clamp(al);
    if (on > 0) { const g = c.createRadialGradient(cx, cy, 0, cx, cy, U * 1.6); g.addColorStop(0, rgba(C.mint, 0.5 * on)); g.addColorStop(1, rgba(C.mint, 0)); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, U * 1.6, 0, 7); c.fill(); }
    c.fillStyle = on > 0 ? rgba(C.mint, 0.4 + 0.6 * on) : 'rgba(255,255,255,0.2)'; c.beginPath(); c.arc(cx, cy, U * DOT, 0, 7); c.fill(); c.restore();
  }
  return { w: (Math.min(cols, shown) - 1) * sp, h: (Math.ceil(shown / cols) - 1) * sp, more: n > 24 ? `+${fmt(n - 24)}` : null };
}

// Outcomes: at most three; a recommendation always among them (its own card when it matches no option); "+N options" beyond
function outcomes(a) {
  const opts = arr(a.options).filter(Boolean), rec = a.recommendation && a.recommendation.choice ? a.recommendation : null;
  const ri = rec ? opts.findIndex((o) => norm(o.choice) && (norm(o.choice) === norm(rec.choice) || norm(o.choice).includes(norm(rec.choice)) || norm(rec.choice).includes(norm(o.choice)))) : -1;
  const cap = rec && ri < 0 ? 2 : 3; let shown = opts.map((o, i) => ({ o, i })).slice(0, cap);
  if (ri >= cap) shown = [...shown.slice(0, cap - 1), { o: opts[ri], i: ri }];
  return { rec, ri, shown, more: opts.length - shown.length };
}

export function drawAsk(c, F, D, idx, tl, mode = 'full') {
  const U = F.U, fs = FLOOR * U, lh = lineH(U), asks = asksOf(D), n = asks.length, a = asks[idx], full = mode === 'full';
  if (!a) return;
  const ob = pickObject(a), title = String(a.title || a.what || 'n/a'), al0 = ease(win(tl, 0, 0.5));
  text(c, `Ask ${idx + 1} of ${fmt(n)} · ${a.kind || 'ask'}`, F.x0, F.top + fs, { size: FLOOR, weight: 700, color: C.mint, U, alpha: al0 });
  const hf = headFit(c, F, `${idx + 1}.`, title, F.P ? 3 : 2), yH = headDraw(c, F, hf, F.top + fs + hf.s * U * 1.3, al0), R0 = yH + 2.8 * U;
  const { rec, ri, shown, more } = outcomes(a), recLbl = rec ? `Recommended by ${rec.by || NW}` : null;
  const items = shown.map(({ o, i }) => ({ choice: String(o.choice || NW), short: full ? shortOf(o) : null, reading: full && readingOf(o), rec: i === ri, st: stateOf(ob, o.choice) }));
  if (rec && ri < 0) items.push({ choice: String(rec.choice), short: null, reading: false, rec: true, extra: true, st: stateOf(ob, rec.choice) });
  const tails = []; if (more > 0) tails.push(`+${more} option${more === 1 ? '' : 's'} on the debrief page, ask ${idx + 1}`);
  const thumbs = items.some((it) => it.st), TW = (full ? 9.5 : 8) * U, TH = (full ? 6.6 : 5.6) * U, pad = 1.15 * U;
  const b = a.blocks || {}, since = b.since || a.since, unb = Number(a.unblocks) || 0;
  const cardX = F.P ? F.x0 + 5.4 * U : F.x0 + F.w * 0.36 + 9 * U, cw = F.x1 - cardX;
  // one card's size for a variant: with or without its short line; with or without the pills on its top edge
  const sizeOf = (it, withShort, withRec) => {
    const txw = cw - 2 * pad - (thumbs ? TW + pad : 0), cl = whole(c, it.choice, U, txw, 700), sl = withShort && it.short ? whole(c, it.short, U, txw, 500) : [];
    const nl = cl.length + sl.length, th = (nl - 1) * lh + fs * 1.05, rp = (withShort && it.reading && sl.length) || (withRec && it.rec) ? fs * 0.62 : 0, h = Math.max(it.st ? TH : 0, th + rp) + 2 * pad;
    const mt = withRec && it.rec ? fs * 0.72 : 0;
    return { cl, sl, h, mt, txw, rp };
  };
  const tailH = (withNoRec) => (tails.length + (withNoRec ? 1 : 0)) * (lh + 0.4 * U);
  // stack the cards in [top, bot]: try with short lines, else without; spread the gaps to fill (portrait) or centre (landscape)
  const stack = (top, bot, withShort, withRec, withNoRec, drop = true) => {
    let rows = items.map((it) => ({ it, ...sizeOf(it, withShort, withRec) }));
    const sum = (r) => r.reduce((s, q) => s + q.h + q.mt, 0) + tailH(withNoRec);
    if (drop && withShort && sum(rows) + 1.4 * U * rows.length > bot - top) rows = rows.map((q) => ({ ...q, ...sizeOf(q.it, false, withRec) }));
    const tot = sum(rows), avail = bot - top, k = rows.length, g = clamp((avail - tot) / (k + (F.P ? 0.5 : 1)), 1.4 * U, (F.P ? 5 : 4) * U);
    let y = F.P ? top : top + Math.max(0, (avail - tot - g * (k - 1)) / 2); const pos = new Map();
    rows.forEach((q) => { y += q.mt; pos.set(q.it, { y, h: q.h, cl: q.cl, sl: q.sl, txw: q.txw, rp: q.rp }); y += q.h + g; });
    return { pos, end: y - g, fits: tot + g * (k - 1) <= avail + 1 };
  };
  // the bottom strip's height (beat 3 and the run)
  const blk = (w) => (b.what ? whole(c, `Blocks: ${b.what}`, U, w, 500).slice(0, 2) : [`Blocks: ${NW}`]);
  const link = full ? `Full link on the debrief page (ask ${idx + 1})` : `Detail on the debrief page (ask ${idx + 1})`;
  const chipsS = [since ? `since ${day(since, { month: true })}` : null, a.time_to_act ? `takes ${a.time_to_act}` : null].filter(Boolean);
  const dotsLW = 11 * PITCH * U, chipsW = chipsS.reduce((s, x) => s + chipW(c, x, U) + U, 0);
  const lsW = F.w - dotsLW - 5 * U, lsBlk = blk(lsW), lsInline = chipsW + 2 * U + measure(c, link, FLOOR, U, 500) <= lsW;
  const strip3L = lsBlk.length * lh + 0.6 * U + fs * 1.36 + (lsInline ? 0 : lh) + 0.4 * U;
  const runCols = Math.max(4, Math.floor((F.w - measure(c, `Unblocks ${fmt(unb)}`, FLOOR, U, 700) - 4 * U) / (PITCH * U)) + 1), runRows = Math.ceil(Math.min(24, unb) / Math.min(runCols, 24)) || 1;
  const stripRun = lh + (runRows - 1) * PITCH * U + lh + 0.8 * U;
  const psBlk = blk(F.w), strip3P = psBlk.length * lh + 0.6 * U + fs * 1.36 + 0.4 * U + lh;
  // geometry per phase: 'b2' (beats 1 and 2), 'b3', 'run'
  const geom = (ph) => {
    const withShort = ph !== 'run', withRec = true, noRec = ph === 'b3' && !rec;
    if (!F.P) {
      const ow = F.w * 0.36, strip = ph === 'b3' ? strip3L + 1.6 * U : ph === 'run' ? stripRun + 1.6 * U : 0, bot = F.bottom - strip;
      const oh = Math.min(bot - R0 - 1.5 * U, ow * 0.68), OB = { x: F.x0, y: R0 + (bot - R0 - oh) / 2, w: ow, h: oh };
      return { OB, N: [F.x0 + ow + 2.8 * U, OB.y + oh / 2], S: stack(R0, bot, withShort, withRec, noRec), bot };
    }
    if (ph === 'b3') {
      const OB = { x: F.x0, y: R0 + 0.4 * U, w: F.w * 0.46, h: Math.min(F.h * 0.22, F.w * 0.46 * 0.62) }, N = [F.x0 + 1.5 * U, OB.y + OB.h + 3 * U];
      const bot = F.bottom - strip3P - 1.6 * U; return { OB, N, S: stack(N[1] + 2.2 * U, bot, true, true, noRec), bot };
    }
    const bot = F.bottom - (ph === 'run' ? stripRun + 1.6 * U : 0);
    const at = (fr, drop) => { const oh = fr * F.h, OB = { x: F.x0 + F.w * 0.04, y: R0 + 0.4 * U, w: F.w * 0.92, h: oh }, N = [F.x0 + 1.5 * U, OB.y + oh + 3 * U];
      return { OB, N, S: stack(N[1] + 2.2 * U, bot, withShort, withRec, noRec, drop), bot }; };
    for (let fr = 0.42; fr >= 0.24; fr -= 0.01) { const G = at(fr, false); if (G.S.fits) return G; }
    return at(0.42, true);
  };
  const G2 = full ? geom('b2') : geom('run'), G3 = full ? geom('b3') : G2;
  const m = full ? ease(win(tl, 11.9, 12.6)) : 0, L = (p, q) => p + (q - p) * m;
  const OB = { x: L(G2.OB.x, G3.OB.x), y: L(G2.OB.y, G3.OB.y), w: L(G2.OB.w, G3.OB.w), h: L(G2.OB.h, G3.OB.h) }, N = [L(G2.N[0], G3.N[0]), L(G2.N[1], G3.N[1])];
  // the thing itself
  drawObject(c, ob.kind, OB.x, OB.y, OB.w, OB.h, tl, al0, { ...ob, U });
  // beat 1: one line of what it is
  if (full && tl < 3.3) {
    const ctx = String(a.context || '').trim(), first = (ctx.split(/(?<=[.!?])\s+(?=[A-Z'"])/)[0] || ctx) || NW, ca = ease(win(tl, 0.5, 1.1)) * (1 - win(tl, 2.6, 3.1));
    const w = F.P ? F.w : cw, ls = wrap(c, first, FLOOR, U, w, { weight: 500, lines: 2 }), x = F.P ? F.x0 : cardX, y = F.P ? N[1] + 2 * U + fs : N[1] - (ls.length - 1) * lh / 2 + fs * 0.36;
    ls.forEach((l, i) => text(c, l, x, y + i * lh, { size: FLOOR, weight: 500, color: ctx ? C.ink : C.dim, U, alpha: ca }));
  }
  const B2 = full ? 3 : 0.3;
  amberNode(c, N[0], N[1], U, tl, ease(win(tl, B2 - 0.5, B2)));
  // the fork: a path and an outcome card per option
  const shortA = full ? 1 - win(tl, 11.5, 11.9) : 0;
  items.forEach((it, j) => {
    const p2 = G2.S.pos.get(it), p3 = G3.S.pos.get(it); if (!p3 && !p2) return;
    const P2 = p2 || p3, P3 = p3 || p2, y = L(P2.y, P3.y), h = L(P2.h, P3.h), cy = y + h / 2;
    const g0 = full ? B2 + 0.2 + j * 0.9 : 0.3 + j * 0.15, gd = full ? 1.0 : 0.45, g = ease(win(tl, g0, g0 + gd)), ta = ease(win(tl, g0 + gd * 0.7, g0 + gd + 0.35));
    const rg = it.rec ? ease(win(tl, g0 + gd * 0.6, g0 + gd + 0.4)) : 0, dimO = full ? 1 - 0.35 * m * (it.rec ? 0 : 1) * (rec ? 1 : 0) : 1;
    const A = [cardX, cy], P = !F.P ? [N, [N[0] + (A[0] - N[0]) * 0.55, N[1]], [N[0] + (A[0] - N[0]) * 0.4, cy], A] : [N, [N[0], N[1] + (cy - N[1]) * 0.8], [N[0], cy], A];
    path(c, P, g, rg > 0 ? rgba(C.mint, 0.5 + 0.5 * rg) : `rgba(255,255,255,${0.42 * dimO})`, Math.max(2, U * (0.38 + 0.75 * rg)));
    if (ta <= 0) return;
    // the card
    c.save(); c.globalAlpha = clamp(ta) * dimO; const sc = 0.94 + 0.06 * ta; c.translate(cardX, cy); c.scale(sc, sc); c.translate(-cardX, -cy);
    const gr = c.createLinearGradient(cardX, y, cardX, y + h); gr.addColorStop(0, '#203c70'); gr.addColorStop(1, '#172d56');
    c.beginPath(); c.roundRect(cardX, y, cw, h, 1.4 * U); c.fillStyle = gr; c.fill();
    c.strokeStyle = rg > 0 ? rgba(C.mint, 0.3 + 0.7 * rg) : 'rgba(255,255,255,0.28)'; c.lineWidth = rg > 0 ? 1.5 + 1.5 * rg : 1.5; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1; c.beginPath(); c.moveTo(cardX + 1.4 * U, y + 2.5); c.lineTo(cardX + cw - 1.4 * U, y + 2.5); c.stroke();
    c.fillStyle = rg > 0.5 ? C.mint : C.navy; c.strokeStyle = rg > 0 ? C.mint : 'rgba(255,255,255,0.7)'; c.lineWidth = 2; c.beginPath(); c.arc(cardX, cy, U * 1.0, 0, 7); c.fill(); c.stroke();
    c.restore();
    const al = clamp(ta) * dimO, tx = cardX + pad + (thumbs ? TW + pad : 0);
    if (it.st) drawState(c, it.st, cardX + pad, cy - TH / 2, TW, TH, tl - (g0 + gd * 0.7), al, { U });
    const cl = (p2 && p3 && p2.cl.length !== p3.cl.length && m > 0.5) ? P3.cl : P2.cl, sl = P2.sl, nl = cl.length + (sl.length && shortA > 0 ? sl.length : 0);
    let ty = cy + L(P2.rp || 0, P3.rp || 0) / 2 - ((cl.length + (sl.length ? sl.length * (full ? (1 - m) : 1) : 0)) - 1) * lh / 2 + fs * 0.36;
    cl.forEach((l, i) => text(c, l, tx, ty + i * lh, { size: FLOOR, weight: 700, color: C.ink, U, alpha: al }));
    sl.forEach((l, i) => text(c, l, tx, ty + (cl.length + i) * lh, { size: FLOOR, weight: 500, color: C.dim, U, alpha: al * shortA }));
    // pills on the card's top edge: the recommendation (mint), "our reading" (outlined)
    let px = cardX + cw - 1.6 * U;
    if (it.rec && recLbl && rg > 0) { const s = full ? recLbl : 'recommended', w = pillW(c, s, U); px -= w; pill(c, s, px, y, U, rg * ta); px -= U; }
    if (it.reading && sl.length && shortA > 0) { const s = 'our reading', w = pillW(c, s, U); px = px - w < tx ? cardX + 1.6 * U : px - w; pill(c, s, px, y, U, ta * shortA * dimO, { fill: '#203c70', color: C.dim, line: rgba(C.dim, 0.8) }); }
  });
  // after the cards: "+N options" and "No recommendation written."
  const endY = (full ? L(G2.S.end, G3.S.end) : G2.S.end) + 1.2 * U + fs * 0.85; let ty = endY;
  tails.forEach((s) => { text(c, s, cardX, ty, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(tl, B2 + 1.4, B2 + 1.9)) }); ty += lh + 0.4 * U; });
  if (full && !rec) { text(c, 'No recommendation written.', cardX, ty, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(tl, 12.8, 13.3)) }); ty += lh + 0.4 * U; }
  // what it unblocks
  const t0 = full ? 13.0 : 1.2, ua = full ? ease(win(tl, 12.6, 13.2)) : ease(win(tl, 0.9, 1.3)), uLbl = `Unblocks ${fmt(unb)}`;
  const labelled = (ls, x, y, al) => ls.forEach((l, i) => { if (i === 0 && l.startsWith('Blocks:')) { const w = text(c, 'Blocks:', x, y, { size: FLOOR, weight: 700, color: C.mint, U, alpha: al }); text(c, l.slice(7), x + w, y, { size: FLOOR, weight: 500, color: b.what ? C.ink : C.dim, U, alpha: al }); } else text(c, l, x, y + i * lh, { size: FLOOR, weight: 500, color: C.ink, U, alpha: al }); });
  const chipsRow = (x, y, al) => { let cx = x; chipsS.forEach((s) => { cx += chip(c, s, cx, y, U, al) + U; }); return cx; };
  if (!full) {
    const y = G2.bot + 1.6 * U + fs * 0.85, w = text(c, uLbl, F.x0, y, { size: FLOOR, weight: 700, color: C.mint, U, alpha: ua });
    const pr = points(c, F.x0 + w + 2.4 * U, y - fs * 0.36, unb, U, t0, tl, ua, Math.min(24, runCols));
    if (pr.more) text(c, pr.more, F.x0 + w + 4 * U + pr.w, y + pr.h, { size: FLOOR, weight: 700, color: C.mint, U, alpha: ua });
    text(c, link, F.x0, y + pr.h + lh + 0.8 * U, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(tl, 1.2, 1.6)) });
  } else if (!F.P) {
    let y = G3.bot + 1.6 * U + fs * 0.85; labelled(lsBlk, F.x0, y, ua); y += lsBlk.length * lh + 0.6 * U - fs * 0.85;
    const ca = ease(win(tl, 13.4, 14)), la = ease(win(tl, 13.8, 14.4)), cx = chipsRow(F.x0, y, ca);
    if (lsInline) text(c, link, cx + U, y + fs * 0.68 + fs * 0.36, { size: FLOOR, weight: 500, color: C.dim, U, alpha: la });
    else text(c, link, F.x0, y + fs * 1.36 + lh * 0.9, { size: FLOOR, weight: 500, color: C.dim, U, alpha: la });
    const gy = G3.bot + 1.6 * U + fs * 0.85, cols = Math.min(12, Math.max(1, Math.min(24, unb))), gx = F.x1 - (cols - 1) * PITCH * U;
    text(c, uLbl, F.x1 + DOT * U, gy, { size: FLOOR, weight: 700, color: C.mint, U, align: 'right', alpha: ua });
    const pr = points(c, gx, gy + 2.6 * U, unb, U, t0, tl, ua, 12);
    if (pr.more) text(c, pr.more, F.x1, gy + 2.6 * U + pr.h + 3.6 * U, { size: FLOOR, weight: 700, color: C.mint, U, align: 'right', alpha: ua });
  } else {
    // portrait beat 3: the points beside the object, the blocks line, chips and the link under the cards
    const bx = G3.OB.x + G3.OB.w + 3 * U, by = G3.OB.y + fs * 0.85, bw = F.x1 - bx, cols = Math.max(1, Math.floor(bw / (PITCH * U)) + 0);
    const ka = ua * m; text(c, uLbl, bx, by, { size: FLOOR, weight: 700, color: C.mint, U, alpha: ka });
    const pr = points(c, bx + DOT * U, by + 2.6 * U, unb, U, t0, tl, ka, Math.min(12, cols));
    if (pr.more) text(c, pr.more, bx, by + 2.6 * U + pr.h + 3.8 * U, { size: FLOOR, weight: 700, color: C.mint, U, alpha: ka });
    let y = ty + 1.2 * U; labelled(psBlk, F.x0, y, ua); y += psBlk.length * lh + 0.6 * U - fs * 0.85;
    chipsRow(F.x0, y, ease(win(tl, 13.4, 14)));
    text(c, link, F.x0, y + fs * 1.36 + lh * 0.9, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(tl, 13.8, 14.4)) });
  }
}

// fade from navy: draw the ground over the frame at (1 - a)
export function fadeIn(c, F, a) {
  if (a >= 1) return; c.save(); c.globalAlpha = clamp(1 - a); const g = c.createLinearGradient(0, 0, 0, F.H); g.addColorStop(0, C.navy); g.addColorStop(1, C.navy2); c.fillStyle = g; c.fillRect(0, 0, F.W, F.H); c.restore();
}
