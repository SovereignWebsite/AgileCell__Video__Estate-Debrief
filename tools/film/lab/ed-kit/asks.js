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
  const thumbs = items.some((it) => it.st), TW = (full && F.P ? 9.5 : 8) * U, TH = (full ? 6.6 : 5.6) * U, pad = (F.P ? 1.15 : 1.0) * U;
  const b = a.blocks || {}, since = b.since || a.since, unb = Number(a.unblocks) || 0;
  const cardX = F.P ? F.x0 + 5.4 * U : F.x0 + F.w * 0.36 + 9 * U, cw = F.x1 - cardX, ow = F.w * 0.36;
  // one card's size: the choice, its short line (full mode), the "our reading" pill inline when it fits, else on the top edge
  const sizeOf = (it, withShort) => {
    const txw = cw - 2 * pad - (thumbs ? TW + pad : 0), cl = whole(c, it.choice, U, txw, 700), sl = withShort && it.short ? whole(c, it.short, U, txw, 500) : [];
    const rw = pillW(c, 'our reading', U), inl = it.reading && sl.length && measure(c, sl[sl.length - 1], FLOOR, U, 500) + U + rw <= txw ? 's' : it.reading && sl.length && measure(c, cl[cl.length - 1], FLOOR, U, 700) + U + rw <= txw ? 'c' : null;
    const nl = cl.length + sl.length, th = (nl - 1) * lh + fs * 1.05, rp = (it.reading && sl.length && !inl) || it.rec ? fs * 0.62 : 0, h = Math.max(it.st ? TH : 0, th + rp) + 2 * pad;
    return { cl, sl, h, mt: it.rec ? fs * 0.72 : 0, rp, inl };
  };
  const tailH = (withNoRec) => (tails.length + (withNoRec ? 1 : 0)) * (lh + 0.4 * U);
  // stack the cards in [top, bot]: centred in landscape, from the top with gaps spread in portrait
  const stack = (top, bot, withShort, withNoRec, drop = false) => {
    let rows = items.map((it) => ({ it, ...sizeOf(it, withShort) }));
    const sum = (r) => r.reduce((s, q) => s + q.h + q.mt, 0) + tailH(withNoRec);
    if (drop && withShort && sum(rows) + 1.4 * U * rows.length > bot - top) rows = rows.map((q) => ({ ...q, ...sizeOf(q.it, false) }));
    const tot = sum(rows), avail = bot - top, k = rows.length, g = clamp((avail - tot) / (k + (F.P ? 0.5 : 1)), 1.4 * U, (F.P ? 5 : 4) * U);
    let y = F.P ? top : top + Math.max(0, (avail - tot - g * (k - 1)) / 2); const pos = new Map();
    rows.forEach((q) => { y += q.mt; pos.set(q.it, { y, h: q.h, cl: q.cl, sl: q.sl, rp: q.rp, inl: q.inl }); y += q.h + g; });
    return { pos, end: y - g, fits: tot + g * (k - 1) <= avail + 1 };
  };
  const link = full ? `Full link on the debrief page (ask ${idx + 1})` : `Detail on the debrief page (ask ${idx + 1})`, uLbl = `Unblocks ${fmt(unb)}`;
  const chipsS = [since ? `since ${day(since, { month: true })}` : null, a.time_to_act ? `takes ${a.time_to_act}` : null].filter(Boolean);
  const chipsW = chipsS.reduce((s, x) => s + chipW(c, x, U) + U, 0), chipH = fs * 1.36;
  const firstOf = (s) => { const f = (String(s || '').trim().split(/(?<=[.;!?])\s+(?=[A-Za-z'"(])/)[0] || '').replace(/[;]$/, '').trim(); return f && !/[.!?]$/.test(f) ? f + '.' : f; };
  // beat 1's line of what it is: the first sentence of the context, at most two lines, else the title alone
  const ctx1 = firstOf(a.context); let ctxL = ctx1 ? whole(c, ctx1, U, F.w, 500) : [];
  if (!ctxL.length || ctxL.length > 2) ctxL = whole(c, title, U, F.w, 500).slice(0, 2);
  // the footer (beat 3): why you, what it blocks, since and takes, the link, what it unblocks
  const why1 = firstOf(a.why_dinis), whyL = wrap(c, `Why you: ${why1 || NW}`, FLOOR, U, F.w, { weight: 500, lines: 2 });
  const blkL = whole(c, `Blocks: ${b.what || NW}`, U, F.w, 500), chipsInl = chipsS.length && measure(c, blkL[blkL.length - 1], FLOOR, U, 500) + 2 * U + chipsW <= F.w;
  const runCols = Math.max(4, Math.floor((F.w - measure(c, uLbl, FLOOR, U, 700) - 4 * U) / (PITCH * U)) + 1), runRows = Math.ceil(Math.min(24, unb) / Math.min(runCols, 12)) || 1;
  const stripRun = lh + (runRows - 1) * PITCH * U + lh + 0.8 * U;
  let foot;
  // landscape footer: why you, blocks and the chips packed into rows across the frame, each item whole
  const rowH = Math.max(lh, chipH + 0.5 * U), toks = [];
  [['Why you:', whyL, why1 ? C.ink : C.dim], ['Blocks:', blkL, b.what ? C.ink : C.dim]].forEach(([label, ls, color]) => toks.push({ label, ls, color, w: ls.length === 1 ? measure(c, ls[0], FLOOR, U, 500) : Infinity }));
  chipsS.forEach((s0) => toks.push({ chip: s0, w: chipW(c, s0, U) }));
  const frows = []; { let cur = [], cw0 = 0; toks.forEach((tk) => { if (tk.w === Infinity) { if (cur.length) frows.push(cur); tk.ls.forEach((l, i) => frows.push([{ ...tk, ls: [l], first: i === 0 }])); cur = []; cw0 = 0; return; } if (cur.length && cw0 + 2 * U + tk.w > F.w) { frows.push(cur); cur = []; cw0 = 0; } cur.push({ ...tk, first: true }); cw0 += (cur.length > 1 ? 2 * U : 0) + tk.w; }); if (cur.length) frows.push(cur); }
  if (!F.P) foot = frows.length * rowH + 0.2 * U;
  else { const linkInl = chipsW + U + measure(c, link, FLOOR, U, 500) <= F.w; foot = lh + (runRows - 1) * PITCH * U + 0.6 * U + whyL.length * lh + blkL.length * lh + (chipsS.length ? chipH + 0.8 * U : 0) + (linkInl && chipsS.length ? 0 : lh) + 0.4 * U; }
  const leftInfo = lh + PITCH * U * (Math.ceil(Math.min(24, unb) / 12) - 1) + 2.6 * U + lh + 1.6 * U + (rec ? 0 : lh + 0.4 * U);
  // geometry per phase: 'b2' (beats 1 and 2), 'b3', 'run'
  const geom = (ph) => {
    const noRec = F.P && ph === 'b3' && !rec, withShort = ph !== 'run';
    const bot = ph === 'run' ? F.bottom - stripRun - 1.6 * U : ph === 'b2' ? F.bottom - ctxL.length * lh - 1.4 * U : (F.P ? F.bottom : Math.max(F.bottom, F.H * 0.77)) - foot - 1.4 * U; // landscape beat 3: the footer may use the room the label pill had (no pill on scenes from v0.15; captions start about 0.82 H), so a two-line Blocks never runs over the cards (v0.17, cl-1.critic)
    if (!F.P) {
      let OB;
      if (ph === 'b3') { const oh = clamp(bot - R0 - leftInfo, 0, ow * 0.68); OB = { x: F.x0 + (ow - Math.min(ow, oh / 0.6)) / 2, y: R0, w: Math.min(ow, oh / 0.6), h: oh }; }
      else { const oh = Math.min(bot - R0 - 1.5 * U, ow * 0.68); OB = { x: F.x0, y: R0 + (bot - R0 - oh) / 2, w: ow, h: oh }; }
      return { OB, N: [F.x0 + ow + 2.8 * U, ph === 'b3' ? R0 + (bot - R0) / 2 : OB.y + OB.h / 2], S: stack(R0, bot, withShort, noRec), bot };
    }
    const at = (fr) => { const oh = fr * F.h, w = fr < 0.12 ? F.w * 0.4 : F.w * 0.92, OB = { x: F.x0 + (fr < 0.12 ? 0 : F.w * 0.04), y: R0 + 0.4 * U, w, h: oh }, N = [F.x0 + 1.5 * U, OB.y + oh + (oh > 0 ? 3 : 1) * U];
      return { OB, N, S: stack(N[1] + 2.2 * U, bot, withShort, noRec), bot }; };
    for (let fr = 0.42; fr >= 0.08; fr -= 0.01) { const G = at(fr); if (G.S.fits) return G; }
    return at(0);
  };
  const G2 = full ? geom('b2') : geom('run'), G3 = full ? geom('b3') : G2;
  const m = full ? ease(win(tl, 11.9, 12.6)) : 0, L = (p, q) => p + (q - p) * m;
  const OB = { x: L(G2.OB.x, G3.OB.x), y: L(G2.OB.y, G3.OB.y), w: L(G2.OB.w, G3.OB.w), h: L(G2.OB.h, G3.OB.h) }, N = [L(G2.N[0], G3.N[0]), L(G2.N[1], G3.N[1])];
  // the thing itself (faded only if beat 3 leaves it no room)
  if (OB.h > 3 * U) drawObject(c, ob.kind, OB.x, OB.y, OB.w, OB.h, tl, al0 * clamp((OB.h - 3 * U) / (4 * U)), { ...ob, U });
  // beats 1 and 2: the line of what it is, at the foot; beat 3 gives that place to the footer
  if (full) { const ca = ease(win(tl, 0.3, 0.8)) * (1 - win(tl, 11.5, 11.9)); ctxL.forEach((l, i) => text(c, l, F.x0, F.bottom - (ctxL.length - 1 - i) * lh - 0.3 * U, { size: FLOOR, weight: 500, color: C.ink, U, alpha: ca })); }
  const B2 = full ? 1.5 : 0.3;
  amberNode(c, N[0], N[1], U, tl, ease(win(tl, B2 - 0.5, B2)));
  // the fork: a path and an outcome card per option, all drawn by about 30% of the card and held to its end
  const glow = full ? ease(win(tl, 12.2, 12.9)) : 0;
  items.forEach((it, j) => {
    const P2 = G2.S.pos.get(it), P3 = G3.S.pos.get(it) || P2; if (!P2) return;
    const y = L(P2.y, P3.y), h = L(P2.h, P3.h), cy = y + h / 2;
    const g0 = full ? B2 + 0.1 + j * 0.8 : 0.3 + j * 0.15, gd = full ? 0.8 : 0.45, g = ease(win(tl, g0, g0 + gd)), ta = ease(win(tl, g0 + gd * 0.7, g0 + gd + 0.35));
    const rg = it.rec ? ease(win(tl, g0 + gd * 0.6, g0 + gd + 0.4)) : 0, dimO = full && rec && !it.rec ? 1 - 0.2 * glow : 1;
    const A = [cardX, cy], P = !F.P ? [N, [N[0] + (A[0] - N[0]) * 0.55, N[1]], [N[0] + (A[0] - N[0]) * 0.4, cy], A] : [N, [N[0], N[1] + (cy - N[1]) * 0.8], [N[0], cy], A];
    path(c, P, g, rg > 0 ? rgba(C.mint, 0.5 + 0.5 * rg) : `rgba(255,255,255,${0.42 * dimO})`, Math.max(2, U * (0.38 + 0.75 * rg + 0.25 * glow * (it.rec ? 1 : 0))));
    if (ta <= 0) return;
    c.save(); c.globalAlpha = clamp(ta) * dimO; const sc = 0.94 + 0.06 * ta; c.translate(cardX, cy); c.scale(sc, sc); c.translate(-cardX, -cy);
    if (it.rec && glow > 0) { c.strokeStyle = rgba(C.mint, 0.22 * glow); c.lineWidth = U * 1.4; c.beginPath(); c.roundRect(cardX - U * 0.5, y - U * 0.5, cw + U, h + U, 1.8 * U); c.stroke(); }
    const gr = c.createLinearGradient(cardX, y, cardX, y + h); gr.addColorStop(0, '#203c70'); gr.addColorStop(1, '#172d56');
    c.beginPath(); c.roundRect(cardX, y, cw, h, 1.4 * U); c.fillStyle = gr; c.fill();
    c.strokeStyle = rg > 0 ? rgba(C.mint, 0.3 + 0.7 * rg) : 'rgba(255,255,255,0.28)'; c.lineWidth = rg > 0 ? 1.5 + 1.5 * rg : 1.5; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1; c.beginPath(); c.moveTo(cardX + 1.4 * U, y + 2.5); c.lineTo(cardX + cw - 1.4 * U, y + 2.5); c.stroke();
    c.fillStyle = rg > 0.5 ? C.mint : C.navy; c.strokeStyle = rg > 0 ? C.mint : 'rgba(255,255,255,0.7)'; c.lineWidth = 2; c.beginPath(); c.arc(cardX, cy, U * 1.0, 0, 7); c.fill(); c.stroke();
    c.restore();
    const al = clamp(ta) * dimO, tx = cardX + pad + (thumbs ? TW + pad : 0);
    if (it.st) drawState(c, it.st, cardX + pad, cy - TH / 2, TW, TH, tl - (g0 + gd * 0.7), al, { U });
    const cl = P2.cl, sl = P2.sl, ty = cy + (P2.rp || 0) / 2 - (cl.length + sl.length - 1) * lh / 2 + fs * 0.36;
    cl.forEach((l, i) => text(c, l, tx, ty + i * lh, { size: FLOOR, weight: 700, color: C.ink, U, alpha: al }));
    sl.forEach((l, i) => text(c, l, tx, ty + (cl.length + i) * lh, { size: FLOOR, weight: 500, color: C.dim, U, alpha: al }));
    // pills: the recommendation (mint, top edge); "our reading" (outlined, inline after the short line, else top edge)
    let px = cardX + cw - 1.6 * U;
    if (it.rec && recLbl && rg > 0) { const s = full ? recLbl : 'recommended', w = pillW(c, s, U); px -= w; pill(c, s, px, y, U, rg * ta); px -= U; }
    if (it.reading && sl.length) {
      const s = 'our reading', w = pillW(c, s, U), st = { fill: '#203c70', color: C.dim, line: rgba(C.dim, 0.8) };
      if (P2.inl === 's') pill(c, s, tx + measure(c, sl[sl.length - 1], FLOOR, U, 500) + U, ty + (cl.length + sl.length - 1) * lh - fs * 0.36, U, al, st);
      else if (P2.inl === 'c') pill(c, s, tx + measure(c, cl[cl.length - 1], FLOOR, U, 700) + U, ty + (cl.length - 1) * lh - fs * 0.36, U, al, st);
      else { px = px - w < tx ? cardX + 1.6 * U : px - w; pill(c, s, px, y, U, al, st); }
    }
  });
  // after the cards: "+N options" and "No recommendation written."
  let ty = L(G2.S.end, G3.S.end) + 1.2 * U + fs * 0.85;
  tails.forEach((s) => { text(c, s, cardX, ty, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(tl, B2 + 1.4, B2 + 1.9)) }); ty += lh + 0.4 * U; });
  if (full && !rec && F.P) { text(c, 'No recommendation written.', cardX, ty, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(tl, 12.6, 13.1)) }); ty += lh + 0.4 * U; }
  // what it unblocks, and the footer
  const t0 = full ? 12.8 : 1.2, ua = full ? ease(win(tl, 12.3, 12.9)) : ease(win(tl, 0.9, 1.3)), fa = full ? ease(win(tl, 12.0, 12.6)) : 0;
  const labelled = (ls, x, y, label, al, color) => ls.forEach((l, i) => { if (i === 0 && l.startsWith(label)) { const w = text(c, label, x, y, { size: FLOOR, weight: 700, color: C.mint, U, alpha: al }); text(c, l.slice(label.length), x + w, y, { size: FLOOR, weight: 500, color, U, alpha: al }); } else text(c, l, x, y + i * lh, { size: FLOOR, weight: 500, color, U, alpha: al }); });
  const chipsRow = (x, y, al) => { let cx = x; chipsS.forEach((s) => { cx += chip(c, s, cx, y, U, al) + U; }); return cx; };
  if (!full) {
    const y = G2.bot + 1.6 * U + fs * 0.85, w = text(c, uLbl, F.x0, y, { size: FLOOR, weight: 700, color: C.mint, U, alpha: ua });
    const pr = points(c, F.x0 + w + 2.4 * U, y - fs * 0.36, unb, U, t0, tl, ua, Math.min(12, runCols));
    if (pr.more) text(c, pr.more, F.x0 + w + 4 * U + pr.w, y + pr.h, { size: FLOOR, weight: 700, color: C.mint, U, alpha: ua });
    text(c, link, F.x0, y + pr.h + lh + 0.8 * U, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(tl, 1.2, 1.6)) });
    return;
  }
  const whyC = why1 ? C.ink : C.dim, blkC = b.what ? C.ink : C.dim;
  if (!F.P) {
    // left column, under the object: what it unblocks and the link
    let y = G3.OB.y + G3.OB.h + 1.6 * U + fs * 0.85; text(c, uLbl, F.x0, y, { size: FLOOR, weight: 700, color: C.mint, U, alpha: ua });
    const pr = points(c, F.x0 + DOT * U, y + 2.6 * U, unb, U, t0, tl, ua, 12);
    if (pr.more) text(c, pr.more, F.x0 + pr.w + 3 * U, y + 2.6 * U + pr.h + fs * 0.36, { size: FLOOR, weight: 700, color: C.mint, U, alpha: ua });
    text(c, link, F.x0, y + 2.6 * U + pr.h + 2.4 * U + fs * 0.85, { size: FLOOR, weight: 500, color: C.dim, U, alpha: fa });
    if (!rec) text(c, 'No recommendation written.', F.x0, y + 2.6 * U + pr.h + 2.8 * U + fs * 0.85 + lh, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(tl, 12.6, 13.1)) });
    // the footer across the frame: why you, what it blocks, since and takes
    y = G3.bot + 1.4 * U + fs * 0.85;
    frows.forEach((row) => { let x = F.x0; row.forEach((tk) => { if (tk.chip) x += chip(c, tk.chip, x, y - fs * 0.36 - chipH / 2, U, fa) + 2 * U; else { if (tk.first) labelled(tk.ls, x, y, tk.label, fa, tk.color); else text(c, tk.ls[0], x, y, { size: FLOOR, weight: 500, color: tk.color, U, alpha: fa }); x += tk.w + 2 * U; } }); y += rowH; });
  } else {
    let y = Math.max(ty, G3.bot + 1.4 * U + fs * 0.85); const w = text(c, uLbl, F.x0, y, { size: FLOOR, weight: 700, color: C.mint, U, alpha: ua });
    const pr = points(c, F.x0 + w + 2.4 * U, y - fs * 0.36, unb, U, t0, tl, ua, Math.min(12, runCols));
    if (pr.more) text(c, pr.more, F.x1, y + pr.h + 2.6 * U, { size: FLOOR, weight: 700, color: C.mint, U, align: 'right', alpha: ua });
    y += pr.h + lh + 0.6 * U; labelled(whyL, F.x0, y, 'Why you:', fa, whyC); y += whyL.length * lh;
    labelled(blkL, F.x0, y, 'Blocks:', fa, blkC); y += (blkL.length - 1) * lh;
    let cx = F.x0; if (chipsS.length) { cx = chipsRow(F.x0, y + 0.8 * U + fs * 0.15, fa); }
    const linkInl = chipsS.length && cx + measure(c, link, FLOOR, U, 500) <= F.x1;
    if (linkInl) text(c, link, cx + 0.4 * U, y + 0.8 * U + fs * 0.15 + chipH / 2 + fs * 0.36, { size: FLOOR, weight: 500, color: C.dim, U, alpha: fa });
    else text(c, link, F.x0, y + (chipsS.length ? chipH + 0.8 * U : 0) + lh, { size: FLOOR, weight: 500, color: C.dim, U, alpha: fa });
  }
}

// fade from navy: draw the ground over the frame at (1 - a)
export function fadeIn(c, F, a) {
  if (a >= 1) return; c.save(); c.globalAlpha = clamp(1 - a); const g = c.createLinearGradient(0, 0, 0, F.H); g.addColorStop(0, C.navy); g.addColorStop(1, C.navy2); c.fillStyle = g; c.fillRect(0, 0, F.W, F.H); c.restore();
}
