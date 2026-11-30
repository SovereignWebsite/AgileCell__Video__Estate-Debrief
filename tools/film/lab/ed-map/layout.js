// The living map (design v0.10): the estate drawn once, as a map, so every estate scene shares one picture.
// layout(D, F) is a pure function of the data and the frame: account regions (area by agents listed), agent lights,
// cell hexagon clusters at the edge of their account's region, repository dust, and an anchor for each ask.
// drawMap(c, F, L, t, opts) draws it, each layer with its own reveal progress, twinkling gently by t.
// Apache-2.0. By cl-1.productions.estate-debrief (an AI agent).
import { C, FLOOR, FONT, text, measure, arr, num, clamp, ease, win } from '../ed-kit/kit.js';

// a small deterministic PRNG (xorshift32) and a string hash, so the same data always draws the same map
export function rng(seed) { let s = (seed >>> 0) || 0x9e3779b9; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
export function hash(str) { let h = 2166136261; for (const ch of String(str)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// '2026-11-30T04:51Z' as { hm: '04:51', date: '30 Nov 2026', iso: '2026-11-30' }; null when unreadable
export const readAt = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(s ?? '')); return m ? { hm: `${m[4]}:${m[5]}`, date: `${+m[3]} ${MONTHS[+m[2] - 1]} ${m[1]}`, iso: `${m[1]}-${m[2]}-${m[3]}` } : null; };
// every v0.10 scene fades in from navy over its first 0.4 s
export function fadeIn(c, F, t, d = 0.4) { const a = 1 - ease(win(t, 0, d)); if (a <= 0) return; c.save(); c.globalAlpha = a; c.fillStyle = C.navy; c.fillRect(0, 0, F.W, F.H); c.restore(); }
// '1.10' > '1.9': compare version strings by their numbers
export const vnum = (v) => String(v ?? '').replace(/^v/i, '').split(/[^0-9]+/).filter(Boolean).map(Number);
export const vcmp = (a, b) => { const x = vnum(a), y = vnum(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };

// which account an agent name belongs to: a cl-N / mi-N / gpt-N / gem-N prefix, or a .a/.b/.c/.d suffix
const LETTER = { a: 'cl-1', b: 'cl-2', c: 'cl-3', d: 'cl-4', f: 'cl-6' };
export function agentAccount(name) {
  const s = String(name ?? '').toLowerCase(), m = /^((?:cl|mi|gpt|gem)-\d+)\b/.exec(s); if (m) return m[1];
  const p = /^([abcdf])\./.exec(s) || /\.([abcdf])(?:\.|$)/.exec(s); return p ? LETTER[p[1]] : null;
}
// which account an ask concerns: the studio pipeline or production office is account A's; then account-b / cl-2,
// account-c / cl-3 (and so on) from its links, who and sources; else account A
export function askAccount(a, ids) {
  const hay = [a?.link, a?.act_link, a?.what, a?.title].map((x) => String(x ?? '').toLowerCase()).join(' ');
  if (/productions\/pipeline|production[ -]office/.test(hay)) return 'cl-1';
  const m = /account-([a-k])\b/.exec(hay); if (m) { const id = 'cl-' + (m[1].charCodeAt(0) - 96); if (ids.has(id)) return id; }
  const w = agentAccount(a?.who); if (w && ids.has(w)) return w;
  return ids.has('cl-1') ? 'cl-1' : [...ids][0];
}
const slug = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const STOP = new Set(['agile', 'video', 'studio', 'the', 'how', 'cell', 'cells', 'film', 'films']);
// the cell an ask is about, when its words or link name one of its account's cells (whole slug, or a distinctive first word)
function askCell(a, cells) {
  const hay = '-' + [a?.what, a?.title, a?.link, a?.act_link].map(slug).join('-') + '-', words = new Set(hay.split('-'));
  for (const cl of cells) { const tail = slug(String(cl.name).split('__').pop()); if (tail && hay.includes('-' + tail + '-')) return cl; }
  for (const cl of cells) { const w = slug(String(cl.name).split('__').pop()).split('-')[0]; if (w.length >= 3 && !STOP.has(w) && words.has(w)) return cl; }
  return null;
}

// where the map sits: under a headline at the top of the band, leaving a label line or two at its foot
export function mapBox(F) {
  const U = F.U, y0 = F.top + (F.P ? 19 : 11.5) * U, y1 = F.bottom - (F.P ? 11 : 9.5) * U;
  return { x: F.x0, y: y0, w: F.w, h: y1 - y0 };
}

// the box the asks scenes share (cover, asks map, end card scaled down), so the ten nodes keep one place:
// under the cover's big headline (which starts at 0.23 of the height in portrait)
export function asksBox(F) {
  const U = F.U, y0 = F.P ? F.H * 0.23 + 27 * U : F.top + 16 * U, y1 = F.bottom - (F.P ? 8 : 7.5) * U;
  return { x: F.x0, y: y0, w: F.w, h: y1 - y0 };
}

const SQ3 = Math.sqrt(3);
// axial hex coordinates in spiral order (centre, then ring 1, ring 2 ...)
function spiral(n) {
  const out = [[0, 0]], dirs = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  for (let k = 1; out.length < n; k++) { let q = -k, r = k; for (let side = 0; side < 6; side++) for (let j = 0; j < k; j++) { if (out.length < n) out.push([q, r]); q += dirs[side][0]; r += dirs[side][1]; } }
  return out.slice(0, n);
}
const rings = (n) => (n <= 1 ? 0 : n <= 7 ? 1 : n <= 19 ? 2 : 3);

export function layout(D, F, { box: box0, askScene = false } = {}) {
  const U = F.U, box = box0 || mapBox(F), k = box.w / F.w; // k: how small this map is next to the band's full width
  const S = Math.min(1, Math.max(0.35, Math.min(box.w / (F.P ? 86 * U : 120 * U), box.h / (F.P ? 66 * U : 36 * U)))); // scale of marks
  const accs = arr(D.accounts).filter((a) => a && a.id), ids = new Set(accs.map((a) => a.id));
  const agents = (a) => Math.max(0, num(a.agents) || 0), maxA = Math.max(1, ...accs.map(agents)), sumA = accs.reduce((s, a) => s + agents(a), 0) || 1;
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
  const rMax = Math.min(Math.min(box.w, box.h) * (F.P ? 0.34 : 0.46), Math.sqrt((box.w * box.h * (F.P ? 0.42 : 0.34)) * maxA / sumA / Math.PI));
  const rEmpty = Math.max(1.4 * U * S, rMax * 0.13), hs = Math.max(0.9 * U, 2.1 * U * S); // hs: hex size (centre to corner)
  const n = accs.length || 1, rx = Math.max(0, box.w / 2 - rMax * 0.95), ry = Math.max(0, box.h / 2 - rMax * 0.75);
  const cellsOf = (id) => arr(D.cells).filter((cl) => cl && cl.account === id);
  const showLabels = S > 0.6;
  // bodies: one per region, one per cell cluster (held at its region's edge); relaxed apart, deterministically
  // ring order: accounts with agents and those without, interleaved, so the outlines spread around the ring
  const full = accs.filter((a) => agents(a) > 0), none = accs.filter((a) => !agents(a)), ring = [];
  for (let i = 0; i < Math.max(full.length, none.length); i++) { if (full[i]) ring.push(full[i]); if (none[i]) ring.push(none[i]); }
  const R = ring.map((a, i) => {
    const g = agents(a), r = g ? Math.max(rMax * Math.sqrt(g / maxA), 3.6 * U * S) : rEmpty, ang = Math.PI + (i / n) * Math.PI * 2;
    const hx = cx + rx * Math.cos(ang), hy = cy + ry * Math.sin(ang);
    return { a, id: a.id, label: a.label || a.id, agents: g, r, x: hx, y: hy, hx, hy, col: g ? r + 1.6 * U * S : r + 0.8 * U * S, cells: cellsOf(a.id) };
  });
  const K = R.filter((g) => g.cells.length).map((g) => { const nr = rings(g.cells.length), cr = hs * SQ3 * nr + hs; let dx = g.x - cx, dy = g.y - cy; const d = Math.hypot(dx, dy) || 1; return { g, cr, dx: dx / d || 0, dy: d > 1 ? dy / d : 1, x: 0, y: 0 }; });
  const place = (q) => { q.x = q.g.x + q.dx * (q.g.r + q.cr + 0.5 * U * S); q.y = q.g.y + q.dy * (q.g.r + q.cr + 0.5 * U * S); };
  const inBox = (b, r) => { b.x = clamp(b.x, box.x + r, box.x + box.w - r); b.y = clamp(b.y, box.y + r, box.y + box.h - r); };
  K.forEach(place);
  const gap = 1.2 * U * S;
  for (let it = 0; it < 500; it++) {
    const bodies = [...R.map((g) => ({ o: g, r: g.col, m: g.r * g.r + 1, kind: 'g' })), ...K.map((q) => ({ o: q, r: q.cr + 0.3 * U, m: q.cr * q.cr, kind: 'k' }))];
    for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
      const A = bodies[i], B = bodies[j]; if ((A.kind === 'k' && A.o.g === B.o) || (B.kind === 'k' && B.o.g === A.o)) continue;
      let dx = B.o.x - A.o.x, dy = B.o.y - A.o.y, d = Math.hypot(dx, dy); const min = A.r + B.r + gap; if (d >= min) continue;
      if (d < 1e-6) { dx = Math.cos(i * 2.4 + j); dy = Math.sin(i * 2.4 + j); d = 1; }
      const push = (min - d) * 0.5, wa = B.m / (A.m + B.m), wb = 1 - wa;
      const mv = (X, s) => { if (X.kind === 'k') { X.o.x += s * dx / d * push * 1.2; X.o.y += s * dy / d * push * 1.2; X.o.g.x += s * dx / d * push * 0.35; X.o.g.y += s * dy / d * push * 0.35; } else { X.o.x += s * dx / d * push * 2 * (X === A ? wa : wb); X.o.y += s * dy / d * push * 2 * (X === A ? wa : wb); } };
      mv(A, -1); mv(B, 1);
    }
    const pull = it < 300 ? 0.02 : 0.004; R.forEach((g) => { g.x += (g.hx - g.x) * pull; g.y += (g.hy - g.y) * pull; inBox(g, g.agents ? g.r : g.col); });
    K.forEach((q) => { let dx = q.x - q.g.x, dy = q.y - q.g.y; const d = Math.hypot(dx, dy); if (d > 1e-6) { q.dx = dx / d; q.dy = dy / d; } place(q); const ox = q.x, oy = q.y; inBox(q, q.cr); q.g.x += (q.x - ox) * 0.5; q.g.y += (q.y - oy) * 0.5; inBox(q.g, q.g.r); place(q); inBox(q, q.cr); });
  }
  // agent lights: one point per agent listed, on a jittered sunflower inside the region
  const lights = [];
  R.forEach((g) => {
    const p = rng(hash(g.id)), m = g.agents; g.lights = [];
    for (let i = 0; i < m; i++) {
      const rr = g.r * 0.8 * Math.sqrt((i + 0.5) / m), th = i * 2.399963 + p() * 0.5 + (hash(g.id) % 7);
      const L = { x: g.x + rr * Math.cos(th) + (p() - 0.5) * g.r * 0.08, y: g.y + rr * Math.sin(th) + (p() - 0.5) * g.r * 0.08, ph: p() * Math.PI * 2, sp: Math.PI * 2 * (0.25 + p() * 0.6), i: lights.length, g };
      g.lights.push(L); lights.push(L);
    }
  });
  // cell hexes: a honeycomb cluster at the region's edge; cells with films carry their latest version
  const cells = [];
  K.forEach((q) => { const sp = spiral(q.g.cells.length); q.g.cells.forEach((cl, i) => { const [a, b] = sp[i], films = arr(cl.films); const latest = films.map((f) => f?.version).filter(Boolean).sort(vcmp).pop() || null; const h = { cell: cl, x: q.x + hs * SQ3 * (a + b / 2), y: q.y + hs * 1.5 * b, films: films.length, latest, i: cells.length, g: q.g }; cells.push(h); }); });
  // repository dust: one point per repository, stratified across the box so it spreads evenly
  const total = Math.max(0, num(D.repositories?.total) || 0), kinds = [];
  arr(D.repositories?.by_kind).forEach((kd) => { for (let i = 0; i < (num(kd?.count) || 0) && kinds.length < total; i++) kinds.push(kd.kind); });
  while (kinds.length < total) kinds.push(null);
  const pd = rng(159 + total), dust = [], cols = Math.max(1, Math.round(Math.sqrt(total * box.w / box.h))), rowsN = Math.max(1, Math.ceil(total / cols));
  const order = kinds.map((kd, i) => ({ kd, o: pd() })).sort((x, y) => x.o - y.o);
  for (let i = 0; i < total; i++) { const cxi = i % cols, ryi = Math.floor(i / cols); dust.push({ x: box.x + (cxi + 0.15 + pd() * 0.7) * box.w / cols, y: box.y + (ryi + 0.15 + pd() * 0.7) * box.h / rowsN, kind: order[i].kd, ph: pd() * 6.28, i }); }
  // asks: an anchor in the region (or at the cell) each concerns, and a node nudged clear of the others
  const nodeR = S > 0.55 ? 3.9 * U : Math.max(1.1 * U, 3.9 * U * S), byId = Object.fromEntries(R.map((g) => [g.id, g]));
  const perAcc = {};
  const asks = arr(D.waiting_on_dinis).map((a, i) => {
    const acc = askAccount(a, ids), g = byId[acc] || R[0], cl = askCell(a, g ? g.cells : []), hx = cl && cells.find((h) => h.cell === cl);
    let x, y; if (hx) { x = hx.x; y = hx.y; } else { const j = perAcc[acc] = (perAcc[acc] || 0) + 1; const th = -Math.PI / 2 + j * 2.1; x = g.x + Math.cos(th) * g.r * 0.5; y = g.y + Math.sin(th) * g.r * 0.5; }
    const who = arr(a?.blocks?.who).length ? arr(a.blocks.who) : (a?.who ? [a.who] : []);
    const pts = who.map((w) => { const gg = byId[agentAccount(w)] || g, ls = gg?.lights || []; return ls.length ? { x: ls[hash(w) % ls.length].x, y: ls[hash(w) % ls.length].y, who: w } : { x: gg.x, y: gg.y, who: w }; });
    return { a, i, n: i + 1, account: acc, cell: cl, x, y, nx: x, ny: y, who: pts };
  });
  // nodes never overlap: the asks of one account fan out on a ring round its region (and its cells), on the side facing
  // open space, each with a short leader back to its anchor; then a hard separation pass. If that still cannot fit,
  // the nodes go in a numbered row under the map (L.askRow), each anchor ringed.
  const gapN = 1.8 * U * Math.max(S, 0.5), minD = nodeR * 2 + gapN, groups = {};
  asks.forEach((q) => (groups[q.account] ||= []).push(q));
  Object.entries(groups).forEach(([acc, qs]) => {
    const g = byId[acc] || R[0], q0 = K.find((k) => k.g === g); let cx = g.x, cy = g.y, rr = g.r;
    if (q0 && qs.some((q) => q.cell)) { const d = Math.hypot(q0.x - g.x, q0.y - g.y), R2 = (d + g.r + q0.cr) / 2; if (R2 > g.r && d > 0) { const f = (R2 - g.r) / d; cx = g.x + (q0.x - g.x) * f; cy = g.y + (q0.y - g.y) * f; rr = R2; } }
    if (qs.length === 1 && !qs[0].cell) { qs[0].tx = qs[0].x; qs[0].ty = qs[0].y; return; }
    const ring = rr + nodeR + gapN * 0.6, step = 2 * Math.asin(Math.min(1, minD / (2 * ring))) * 1.04;
    let ox = cx - (box.x + box.w / 2), oy = (cy - (box.y + box.h / 2)) * (box.w / box.h); if (Math.hypot(ox, oy) < 1e-6) { ox = 0; oy = 1; }
    const mean = Math.atan2(oy, ox);
    qs.map((q) => ({ q, a: Math.atan2(q.y - cy, q.x - cx) })).sort((x, y) => (((x.a - mean + 9 * Math.PI) % (2 * Math.PI)) - ((y.a - mean + 9 * Math.PI) % (2 * Math.PI))))
      .forEach(({ q }, k) => { const th = mean + (k - (qs.length - 1) / 2) * step; q.tx = cx + ring * Math.cos(th); q.ty = cy + ring * Math.sin(th); });
  });
  asks.forEach((q) => { q.nx = q.tx; q.ny = q.ty; });
  const inB = (A) => { A.nx = clamp(A.nx, box.x + nodeR, box.x + box.w - nodeR); A.ny = clamp(A.ny, box.y + nodeR, box.y + box.h - nodeR); };
  for (let it = 0; it < 900; it++) {
    asks.forEach(inB);
    for (let i = 0; i < asks.length; i++) for (let j = i + 1; j < asks.length; j++) {
      const A = asks[i], B = asks[j]; let dx = B.nx - A.nx, dy = B.ny - A.ny, d = Math.hypot(dx, dy); if (d >= minD) continue;
      if (d < 1e-6) { dx = Math.cos(i + j * 1.7); dy = Math.sin(i + j * 1.7); d = 1; } const p = (minD - d) / 2 * 1.05; A.nx -= dx / d * p; A.ny -= dy / d * p; B.nx += dx / d * p; B.ny += dy / d * p;
    }
    if (it < 700) asks.forEach((A) => { A.nx += (A.tx - A.nx) * 0.02; A.ny += (A.ty - A.ny) * 0.02; });
  }
  asks.forEach(inB);
  let ok = true; for (let i = 0; i < asks.length; i++) for (let j = i + 1; j < asks.length; j++) if (Math.hypot(asks[i].nx - asks[j].nx, asks[i].ny - asks[j].ny) < nodeR * 2 + 0.5) ok = false;
  let askRow = false;
  if (!ok) { askRow = true; const m = asks.length, sp = Math.min(minD * 1.2, box.w / Math.max(1, m)); asks.forEach((q, i) => { q.nx = box.x + box.w / 2 + (i - (m - 1) / 2) * sp; q.ny = box.y + box.h - nodeR; }); }
  // labels: one pill per account with agents (name and count, on its region), and one pill for the accounts with none
  const lh = FLOOR * U * 1.18, padX = 1.1 * U, padY = 0.55 * U, pills = [];
  const obst = [...K.map((q) => ({ x: q.x, y: q.y, r: q.cr })), ...(askScene ? asks.map((q) => ({ x: q.nx, y: q.ny, r: nodeR + 0.4 * U, wt: 60 })) : [])]; // in the asks scenes, pills keep off the nodes too
  const tryPlace = (lines, ax, ay, r, own, grid, extra) => {
    const cc = c0(), w = Math.max(...lines.map((x) => measure(cc, x, FLOOR, U, 650))) + padX * 2, h = lines.length * lh + padY * 2;
    // a name tag straddling the region's lower (or upper) edge first, then the clear spots around it
    const cand = [['s', 1], ['s', -1], [0, 1], [0, -1], [1, 0], [-1, 0], [0.75, 0.75], [-0.75, 0.75], [0.75, -0.75], [-0.75, -0.75], [0, 0]].map(([dx, dy], ci) => {
      if (dx === 's') { const rect = { x: ax - w / 2, y: ay + dy * r * 0.72 - h / 2, w, h }; return score(rect, ci); }
      const ox = dx ? ax + dx * (r + 0.4 * U) + (dx > 0 ? 0 : -w) + (Math.abs(dx) < 0.9 ? -dx * w * 0.2 : 0) : ax - w / 2;
      const oy = dy ? ay + dy * (r + 0.4 * U) + (dy > 0 ? 0 : -h) : ay - h / 2;
      return score({ x: ox, y: oy, w, h }, ci);
    });
    function score(rect, ci) { const w = rect.w, h = rect.h;
      rect.x = clamp(rect.x, box.x, box.x + box.w - w); rect.y = clamp(rect.y, box.y - 1 * U, box.y + box.h + 1.5 * U - h);
      let bad = ci * 0.5 + (extra ? extra(rect) : 0);
      if (own) { const qx = clamp(own.x, rect.x, rect.x + w), qy = clamp(own.y, rect.y, rect.y + h); bad += Math.max(0, Math.hypot(own.x - qx, own.y - qy) - own.r) * 60; } // a name stays on its own region
      const ex = Math.max(0, box.x - rect.x) + Math.max(0, rect.x + w - box.x - box.w) + Math.max(0, box.y - 1 * U - rect.y) + Math.max(0, rect.y + h - box.y - box.h - 1.5 * U); bad += ex * 1e4;
      for (const o of [...obst, ...R.filter((g) => g !== own).map((g) => ({ x: g.x, y: g.y, r: g.r * 0.9, wt: g.agents ? 120 : 20 }))]) { const qx = clamp(o.x, rect.x, rect.x + w), qy = clamp(o.y, rect.y, rect.y + h), dd = Math.hypot(o.x - qx, o.y - qy); if (dd < o.r) bad += (o.r - dd) * (o.wt || 20); }
      for (const p of pills) { const ox2 = Math.max(0, Math.min(rect.x + w, p.x + p.w) - Math.max(rect.x, p.x)), oy2 = Math.max(0, Math.min(rect.y + h, p.y + p.h) - Math.max(rect.y, p.y)); bad += ox2 * oy2 * 50; }
      return { rect, bad };
    }
    if (grid) for (let gy = 0; gy <= 8; gy++) for (let gx = 0; gx <= 12; gx++) cand.push(score({ x: box.x + gx / 12 * (box.w - w), y: box.y - U + gy / 8 * (box.h + 4 * U - h), w, h }, 0));
    const best = cand.reduce((m, q) => (q.bad < m.bad ? q : m), cand[0]).rect; const pl = { ...best, lines, lh, padX, padY }; pills.push(pl); return pl;
  };
  R.forEach((g) => { g.lab = null; });
  if (showLabels) {
    [...R].filter((g) => g.agents).sort((x, y) => y.r - x.r).forEach((g) => { g.lab = tryPlace([`${g.label} · ${g.id}`, `${g.agents} ${g.agents === 1 ? 'agent' : 'agents'}`], g.x, g.y, g.r, g); });
  }
  const empties = R.filter((g) => !g.agents); let emptyLab = null;
  if (showLabels && empties.length) {
    const ex = empties.reduce((s, g) => s + g.x, 0) / empties.length, ey = empties.reduce((s, g) => s + g.y, 0) / empties.length;
    const spread = Math.max(...empties.map((g) => Math.hypot(g.x - ex, g.y - ey) + g.r));
    emptyLab = tryPlace([`${empties.length} ${empties.length === 1 ? 'account lists' : 'accounts list'} no agents`], ex, ey, Math.min(spread, 3 * U), null, true,
      (rc) => 0.4 * Math.min(...empties.map((g) => Math.hypot(clamp(g.x, rc.x, rc.x + rc.w) - g.x, clamp(g.y, rc.y, rc.y + rc.h) - g.y))));
  }
  return { box, U, S, emptyLab, askRow, regions: R, clusters: K, cells, lights, dust, asks, nodeR, hs, total: { accounts: accs.length, agents: lights.length, cells: cells.length, repos: total } };
}
// a scratch 2D context for measuring, so layout stays pure (no drawing)
let _c = null;
function c0() { if (!_c) { const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(4, 4) : document.createElement('canvas'); _c = cv.getContext('2d'); } return _c; }

export function hexPath(c, x, y, s) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; const px = x + s * Math.cos(a), py = y + s * Math.sin(a); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); }
export const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${clamp(a)})`; };
// a label pill at the floor on navy 85%: lines from (x, y) top-left; returns { w, h }
export function pill(c, F, x, y, lines, { alpha = 1, color = C.ink, sub = C.dim, padX = 1.1 * F.U, padY = 0.55 * F.U, weight = 650, stroke = C.line, lead = 0 } = {}) {
  const U = F.U, lh = FLOOR * U * 1.18, ls = Array.isArray(lines) ? lines : [lines], w = Math.max(...ls.map((s) => measure(c, s, FLOOR, U, weight))) + padX * 2 + lead, h = ls.length * lh + padY * 2;
  if (alpha <= 0) return { w, h };
  c.save(); c.globalAlpha = clamp(alpha); c.beginPath(); c.roundRect(x, y, w, h, Math.min(h / 2, 2.2 * U)); c.fillStyle = rgba(C.navy, 0.85); c.fill();
  c.strokeStyle = stroke; c.lineWidth = Math.max(1, 0.15 * U); c.stroke(); c.restore();
  ls.forEach((s, j) => text(c, s, x + (w + lead) / 2, y + padY + lh * (j + 0.78), { size: FLOOR, U, weight: j ? 500 : weight, color: j ? sub : color, align: 'center', alpha }));
  return { w, h };
}
// a film strip: a dark band with sprocket holes along both edges, `frames` frames, the last `hot` ones lit
export function strip(c, x, y, w, h, { frames = 1, lit = frames, color = C.mint, alpha = 1 } = {}) {
  c.save(); c.globalAlpha = clamp(alpha); const hole = h * 0.16, band = h * 0.24;
  c.fillStyle = '#0a1530'; c.beginPath(); c.roundRect(x, y, w, h, h * 0.12); c.fill(); c.strokeStyle = rgba(color, 0.6); c.lineWidth = Math.max(1, h * 0.04); c.stroke();
  const nh = Math.max(2, Math.floor(w / (hole * 2.2))); c.fillStyle = rgba(C.dim, 0.55);
  for (let i = 0; i < nh; i++) { const hx = x + (i + 0.5) * w / nh - hole / 2; c.fillRect(hx, y + (band - hole) / 2, hole, hole); c.fillRect(hx, y + h - band + (band - hole) / 2, hole, hole); }
  const fx = x + h * 0.08, fw = w - h * 0.16, fy = y + band, fh = h - band * 2, n = Math.max(1, frames), g = Math.max(1, fw * 0.02);
  for (let i = 0; i < n; i++) { const x0 = fx + i * fw / n + g / 2, ww = fw / n - g; c.fillStyle = i >= n - lit ? (i === n - 1 ? color : rgba(color, 0.45)) : rgba(C.dim, 0.12); c.fillRect(x0, fy, Math.max(0, ww), fh); }
  c.restore();
}

// opts: alpha (whole map), regions / lights / cells / dust / labels / asks: reveal progress 0..1 (asks: how many have
// ignited, fractional = the next one igniting), boost: extra light brightness 0..1, numbers: ask numbers in the nodes,
// films: highlight cells with films 0..1, dustTo: 0..1 dust gathering to L.dustHome (set by a scene), lines: lines to agents
export function drawMap(c, F, L, t, o = {}) {
  const { alpha = 1, regions = 1, lights = 1, cells = 1, dust = 1, labels = 0, asks = 0, lines = 0, boost = 0, numbers = true, films = 0, askAlpha = 1, dustTo = 0, dustHome = null, dustAlpha = 1, emptyLabel = true } = o;
  const U = F.U, S = L.S; c.save();
  // dust: a quiet texture everywhere, brighter by kind, slowly breathing; can gather to homes
  if (dust > 0) {
    const br = { 'cell': 0.6, 'account home': 0.5, 'site': 0.38, 'agent home': 0.3 }, gk = ease(dustTo);
    L.dust.forEach((p) => { const k = ease(win(dust, (p.i % 37) / 37 * 0.6, (p.i % 37) / 37 * 0.6 + 0.4)); if (k <= 0) return; const a = (br[p.kind] ?? 0.3) * (0.8 + 0.2 * Math.sin(t * 0.9 + p.ph)) * k * alpha * dustAlpha * (1 + gk * 0.8);
      const h = dustHome && dustHome(p), x = h ? p.x + (h.x - p.x) * gk : p.x, y = h ? p.y + (h.y - p.y) * gk : p.y;
      c.fillStyle = rgba(C.dim, a * 0.7); c.beginPath(); c.arc(x, y, Math.max(1, 0.3 * U * S) * (p.kind === 'cell' ? 1.25 : 1), 0, 6.283); c.fill(); });
  }
  // regions: soft circles; an account with no agents is a small dashed outline
  L.regions.forEach((g, i) => {
    const k = ease(win(regions, i / L.regions.length * 0.55, i / L.regions.length * 0.55 + 0.45)); if (k <= 0) return; const r = g.r * (0.6 + 0.4 * k);
    c.globalAlpha = alpha * k;
    if (g.agents) {
      const gr = c.createRadialGradient(g.x, g.y, r * 0.1, g.x, g.y, r); gr.addColorStop(0, rgba(C.mint, 0.2 + 0.08 * boost)); gr.addColorStop(1, rgba(C.mint, 0.05));
      c.fillStyle = gr; c.beginPath(); c.arc(g.x, g.y, r, 0, 6.283); c.fill();
      c.strokeStyle = rgba(C.mint, 0.55); c.lineWidth = Math.max(1, 0.22 * U * S); c.stroke();
    } else { c.setLineDash([0.5 * U * S, 0.5 * U * S]); c.strokeStyle = rgba(C.dim, 0.6); c.lineWidth = Math.max(1, 0.2 * U * S); c.beginPath(); c.arc(g.x, g.y, r, 0, 6.283); c.stroke(); c.setLineDash([]); }
  });
  c.globalAlpha = 1;
  // cells: hexagons popping out; state by shape: forming hollow dashed, active solid, finished or with films solid plus
  // a film badge, dormant dim
  if (cells > 0) L.cells.forEach((h, i) => {
    const v = win(cells, i / Math.max(1, L.cells.length) * 0.6, i / Math.max(1, L.cells.length) * 0.6 + 0.4); if (v <= 0) return;
    const pop = v < 1 ? ease(v) * (1 + 0.25 * Math.sin(v * Math.PI)) : 1, ph = String(h.cell?.phase || '').toLowerCase(), s = L.hs * 0.88 * pop, lw = Math.max(1, 0.18 * U * S);
    const hot = films > 0 && h.films > 0, base = alpha * clamp(v * 2) * (films > 0 && !h.films ? 1 - 0.5 * films : 1);
    c.globalAlpha = base; hexPath(c, h.x, h.y, s);
    if (ph === 'forming') { c.setLineDash([s * 0.35, s * 0.25]); c.strokeStyle = rgba(C.mint, 0.85); c.lineWidth = lw; c.stroke(); c.setLineDash([]); }
    else if (ph === 'dormant') { c.fillStyle = rgba(C.dim, 0.16); c.fill(); c.strokeStyle = rgba(C.dim, 0.4); c.lineWidth = lw; c.stroke(); }
    else { c.fillStyle = rgba(C.mint, hot ? 0.75 + 0.25 * films : 0.55); c.fill(); c.strokeStyle = C.mint; c.lineWidth = lw; c.stroke(); }
    if (h.films > 0 || ph === 'finished') { const bw = s * 1.0, bh = s * 0.5; c.fillStyle = C.navy; c.fillRect(h.x - bw / 2, h.y - bh / 2, bw, bh); c.fillStyle = rgba(C.ink, 0.9);
      const nh = 3; for (let j = 0; j < nh; j++) { const hx = h.x - bw / 2 + (j + 0.5) * bw / nh - bh * 0.09; c.fillRect(hx, h.y - bh * 0.38, bh * 0.18, bh * 0.18); c.fillRect(hx, h.y + bh * 0.2, bh * 0.18, bh * 0.18); } }
  });
  c.globalAlpha = 1;
  // lights: one per agent, twinkling at most once a second and by at most 30%; boost brightens them all (the pulse)
  if (lights > 0) L.lights.forEach((p, i) => {
    const k = ease(win(lights, (i / Math.max(1, L.lights.length)) * 0.7, (i / Math.max(1, L.lights.length)) * 0.7 + 0.3)); if (k <= 0) return;
    const tw = 0.85 + 0.15 * Math.sin(t * p.sp + p.ph), a = alpha * k * clamp(tw * (0.85 + boost * 0.3)), rr = Math.max(1.2, 0.42 * U * S) * (1 + boost * 0.6);
    const gr = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr * 4); gr.addColorStop(0, rgba(C.mint, (0.45 + 0.35 * boost) * a)); gr.addColorStop(1, rgba(C.mint, 0));
    c.fillStyle = gr; c.beginPath(); c.arc(p.x, p.y, rr * 4, 0, 6.283); c.fill();
    c.fillStyle = rgba('#e9fff3', a); c.beginPath(); c.arc(p.x, p.y, rr, 0, 6.283); c.fill();
  });
  // labels: a pill per account with agents, and one for the accounts with none
  if (labels > 0) {
    const ls = L.regions.filter((g) => g.lab); ls.forEach((g, i) => {
      // a name pill that an ask node would cover gives way as that node ignites (the nodes are what matters)
      const R0 = g.lab, give = L.asks.reduce((m, q, j) => { const qx = clamp(q.nx, R0.x, R0.x + R0.w), qy = clamp(q.ny, R0.y, R0.y + R0.h); return Math.hypot(q.nx - qx, q.ny - qy) < L.nodeR + 0.3 * U ? Math.max(m, clamp((asks - j) * 2)) : m; }, 0);
      const a = alpha * ease(win(labels, i / (ls.length + 1) * 0.5, i / (ls.length + 1) * 0.5 + 0.5)) * (1 - give); pill(c, F, g.lab.x, g.lab.y, g.lab.lines, { alpha: a }); });
    if (L.emptyLab && emptyLabel) pill(c, F, L.emptyLab.x, L.emptyLab.y, L.emptyLab.lines, { alpha: alpha * ease(win(labels, 0.5, 1)), color: C.dim });
  }
  // asks: amber nodes igniting one by one, the number inside in navy; lines to agents only when asked for
  if (asks > 0) L.asks.forEach((q, i) => {
    const v = clamp(asks - i); if (v <= 0) return; const k = clamp(v * 2.5), aa = alpha * askAlpha;
    if (lines > 0) { c.strokeStyle = rgba(C.amber, 0.55 * k * aa * lines); c.lineWidth = Math.max(1, 0.18 * U * S);
      q.who.forEach((p) => { c.beginPath(); c.moveTo(q.nx, q.ny); c.lineTo(p.x, p.y); c.stroke(); c.fillStyle = rgba(C.ink, 0.9 * k * aa * lines); c.beginPath(); c.arc(p.x, p.y, Math.max(1.5, 0.45 * U * S), 0, 6.283); c.fill(); }); }
    if (L.askRow) { c.strokeStyle = rgba(C.amber, 0.9 * k * aa); c.lineWidth = Math.max(1, 0.2 * U * S); c.beginPath(); c.arc(q.x, q.y, Math.max(3, 1.1 * U * S), 0, 6.283); c.stroke(); }
    if (Math.hypot(q.nx - q.x, q.ny - q.y) > L.nodeR * 0.9) { c.strokeStyle = rgba(C.amber, 0.8 * k * aa); c.lineWidth = Math.max(1, 0.24 * U * S); c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.nx, q.ny); c.stroke(); c.fillStyle = rgba(C.amber, 0.85 * k * aa); c.beginPath(); c.arc(q.x, q.y, Math.max(1.2, 0.3 * U * S), 0, 6.283); c.fill(); }
    const breathe = 1 + 0.04 * Math.sin(t * 2 + i), r = L.nodeR * (v < 1 ? 0.45 + 0.55 * ease(v) + 0.18 * Math.sin(v * Math.PI) : breathe);
    const gr = c.createRadialGradient(q.nx, q.ny, r * 0.6, q.nx, q.ny, r * 2.2); gr.addColorStop(0, rgba(C.amber, 0.35 * k * aa)); gr.addColorStop(1, rgba(C.amber, 0));
    c.fillStyle = gr; c.beginPath(); c.arc(q.nx, q.ny, r * 2.2, 0, 6.283); c.fill();
    c.fillStyle = rgba(C.amber, k * aa); c.beginPath(); c.arc(q.nx, q.ny, r, 0, 6.283); c.fill();
    c.strokeStyle = rgba(C.navy, 0.9 * k * aa); c.lineWidth = Math.max(1, 0.2 * U * S); c.stroke();
    if (numbers && L.nodeR >= 2.4 * U) text(c, String(q.n), q.nx, q.ny + FLOOR * U * 0.37, { size: Math.min(4.2, L.nodeR / U * 1.05), U, weight: 800, color: C.navy, align: 'center', alpha: k * aa });
  });
  c.restore();
}

// the same layout for the same data and frame size (layout is pure; this only saves recomputing it every frame)
const memo = new WeakMap();
export function mapFor(D, F, opts = {}) {
  const key = [F.W, F.H, opts.askScene ? 'a' : '', opts.box ? [opts.box.x, opts.box.y, opts.box.w, opts.box.h].map(Math.round).join(',') : ''].join('|');
  let m = memo.get(D); if (!m) { m = new Map(); memo.set(D, m); }
  if (!m.has(key)) m.set(key, layout(D, F, opts));
  return m.get(key);
}

// the legend as one pill: a light, a hexagon and a pinch of dust, each mark before its words
export function legendPill(c, F, x, y, alpha = 1, measureOnly = false) {
  const U = F.U, items = [['agent light', 'light'], ['cell hex', 'hex'], ['repository dust', 'dust']], mark = 3.2 * U, gap = 2 * U, padX = 1.2 * U, padY = 0.55 * U;
  const ws = items.map(([s]) => measure(c, s, FLOOR, U, 650)), w = padX * 2 + ws.reduce((a, b) => a + b, 0) + items.length * mark + gap * (items.length - 1), h = FLOOR * U * 1.18 + padY * 2;
  if (measureOnly || alpha <= 0) return { w, h };
  c.save(); c.globalAlpha = clamp(alpha); c.beginPath(); c.roundRect(x, y, w, h, h / 2); c.fillStyle = rgba(C.navy, 0.85); c.fill(); c.strokeStyle = C.line; c.lineWidth = Math.max(1, 0.15 * U); c.stroke();
  let xx = x + padX; const cy = y + h / 2;
  items.forEach(([s, kind], i) => {
    const cx = xx + mark * 0.45;
    if (kind === 'light') { const g = c.createRadialGradient(cx, cy, 0, cx, cy, 1.5 * U); g.addColorStop(0, rgba(C.mint, 0.8)); g.addColorStop(1, rgba(C.mint, 0)); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 1.5 * U, 0, 6.283); c.fill(); c.fillStyle = '#e9fff3'; c.beginPath(); c.arc(cx, cy, 0.5 * U, 0, 6.283); c.fill(); }
    else if (kind === 'hex') { hexPath(c, cx, cy, 1.2 * U); c.fillStyle = rgba(C.mint, 0.55); c.fill(); c.strokeStyle = C.mint; c.lineWidth = Math.max(1, 0.18 * U); c.stroke(); }
    else { [[-0.7, -0.4], [0.5, -0.6], [0, 0.3], [-0.5, 0.8], [0.8, 0.6]].forEach(([dx, dy]) => { c.fillStyle = rgba(C.dim, 0.8); c.beginPath(); c.arc(cx + dx * U, cy + dy * U, 0.32 * U, 0, 6.283); c.fill(); }); }
    c.restore(); text(c, s, xx + mark, cy + FLOOR * U * 0.36, { size: FLOOR, U, weight: 650, color: C.ink, alpha }); c.save(); c.globalAlpha = clamp(alpha);
    xx += mark + ws[i] + gap;
  });
  c.restore(); return { w, h };
}
