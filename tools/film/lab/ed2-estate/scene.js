// v0.10, the estate appears: the living map builds. Regions (accounts, area by agents) with their names and counts,
// then the agents light up, the cells pop out as hexagons, a legend holds for 3 s, and the repositories settle as dust
// that gathers into four clusters by kind; in the last 2 s, small clocks (one per written wake schedule) settle on the
// regions of the accounts that write them. Every figure from estate.json. By cl-1.productions.estate-debrief (an AI agent).
import { C, component, head, text, para, ease, win, fmt, arr, num, FLOOR } from '../ed-kit/kit.js';
import { mapFor, drawMap, fadeIn, pill, hexPath, rgba } from '../ed-map/layout.js';

const PLURAL = { 'site': 'sites', 'agent home': 'agent homes', 'account home': 'account homes', 'cell': 'cells' };

const S = component({
  id: 'ed2-estate', title: 'The estate appears: the living map', seconds: 10,
  beat: 'The map builds: accounts as regions, agents as lights, cells as hexagons, repositories as dust gathering by kind, then a clock for each written wake schedule.',
}, (c, F, t, D) => {
  const U = F.U, L = mapFor(D, F), B = L.box;
  const n = { a: arr(D.accounts).length, g: num(D.agents?.total), c: arr(D.cells).length, r: num(D.repositories?.total) };
  // the clocks' accounts (the last 2 s) and their pill, worked out first so the dust clusters keep clear of them
  const sch = arr(D.schedules?.by_account).filter((x) => num(x?.count) > 0), total = num(D.schedules?.total) ?? sch.reduce((a, x) => a + num(x.count), 0);
  const hosts = sch.map((x) => ({ x, g: L.regions.find((r) => r.id === x.account) })).filter((h) => h.g);
  const host = hosts.reduce((m, h) => (!m || num(h.x.count) > num(m.x.count) ? h : m), null)?.g;
  const sLab = `${fmt(total)} ${total === 1 ? 'schedule' : 'schedules'} written down`, sp_ = pill(c, F, 0, 0, sLab, { alpha: 0 });
  const sRect = host ? { x: Math.min(F.x1 - sp_.w, Math.max(F.x0, host.x - sp_.w / 2)), y: Math.max(B.y - 1 * U, host.y - host.r - sp_.h - 0.6 * U), w: sp_.w, h: sp_.h } : null;
  // dust homes: four clusters by repository kind, each at the clearest spot (away from the clock regions, their pill
  // and each other), with its count pill under it
  const kinds = arr(D.repositories?.by_kind).filter((k) => num(k?.count) > 0), homes = {}, ph = sp_.h;
  const rectD = (px, py, R) => Math.hypot(px - Math.max(R.x, Math.min(px, R.x + R.w)), py - Math.max(R.y, Math.min(py, R.y + R.h)));
  kinds.forEach((k) => {
    const cr = 0.75 * U * Math.sqrt(num(k.count)) + 1 * U, lw = pill(c, F, 0, 0, `${fmt(k.count)} ${PLURAL[k.kind] || k.kind}`, { alpha: 0 }).w; let best = null;
    for (let gy = 0; gy <= 10; gy++) for (let gx = 0; gx <= 16; gx++) {
      const x = B.x + Math.max(cr, lw / 2) + gx / 16 * (B.w - 2 * Math.max(cr, lw / 2)), y = B.y + cr + gy / 10 * (B.h + 2 * U - 2 * cr - ph);
      let cl = 1e9;
      hosts.forEach((h) => { cl = Math.min(cl, Math.hypot(x - h.g.x, y - h.g.y) - h.g.r - cr); });
      if (sRect) cl = Math.min(cl, rectD(x, y, sRect) - cr, rectD(x, y + cr + ph / 2, sRect) - ph / 2);
      Object.values(homes).forEach((o) => { cl = Math.min(cl, Math.hypot(x - o.x, y - o.y) - o.cr - cr - 1 * U, Math.abs(x - o.x) - (lw + o.lw) / 2 + (Math.abs(y - o.y) > cr + o.cr + ph ? 1e6 : 0)); });
      if (!best || cl > best.cl) best = { x, y, cl };
    }
    homes[k.kind] = { x: best.x, y: best.y, cr, lw, k, seen: 0 };
  });
  const idx = new Map(); L.dust.forEach((p) => { const h = homes[p.kind]; if (h) idx.set(p, h.seen++); });
  const dustHome = (p) => { const h = homes[p.kind]; if (!h) return null; const j = idx.get(p), rr = 0.75 * U * Math.sqrt(j + 0.5), th = j * 2.399963; return { x: h.x + rr * Math.cos(th), y: h.y + rr * Math.sin(th) }; };
  const gather = win(t, 6.9, 8.0), late = ease(gather);
  drawMap(c, F, L, t, {
    regions: win(t, 0.2, 2.4), labels: win(t, 0.8, 2.6) * (1 - ease(win(t, 4.9, 5.4))), lights: win(t, 2.4, 5.0), cells: win(t, 5.0, 6.6),
    dust: win(t, 6.0, 7.0), dustTo: gather, dustHome, alpha: 1 - 0.7 * late, dustAlpha: 1 / (1 - 0.7 * late),
  });
  // the four dust clusters, labelled with their counts, near the end
  kinds.forEach((k, i) => { const h = homes[k.kind], a = ease(win(t, 8.0 + i * 0.12, 8.5 + i * 0.12)); if (a <= 0) return;
    const r = h.cr, s = `${fmt(k.count)} ${num(k.count) === 1 ? k.kind : (PLURAL[k.kind] || k.kind)}`, w = pill(c, F, 0, 0, s, { alpha: 0 }).w;
    pill(c, F, h.x - w / 2, h.y + r, s, { alpha: a }); });
  // headline (no accent), then the foot of the band: the counts line, the legend held 3 s in its place
  head(c, F, ['Your', 'estate,', 'as', 'its', 'agents', 'describe', 'it'], null, t, { size: F.P ? 6.4 : 6.2 });
  const yFoot = B.y + B.h + (F.P ? 4.6 : 4.2) * U, leg = ease(win(t, 4.8, 5.2)) * (1 - ease(win(t, 7.7, 8.0)));
  const counts = `${fmt(n.a)} accounts, ${fmt(n.g)} agents, ${fmt(n.c)} cells, ${fmt(n.r)} repositories`;
  const ca = ease(win(t, 2.6, 3.3)) * (1 - leg);
  para(c, counts, F.x0, yFoot + FLOOR * U * 0.8, { size: FLOOR, U, max: F.w, color: C.ink, weight: 600, alpha: ca, lh: 1.2 });
  if (leg > 0) {
    // three pills, each with its mark drawn at the left: a light, a hexagon, a pinch of dust
    const items = [['agent light', 'light'], ['cell hex', 'hex'], ['repository dust', 'dust']], gap = 1.4 * U, mark = 3.4 * U;
    const ws = items.map(([s]) => pill(c, F, 0, 0, s, { alpha: 0, lead: mark }).w), tot = ws.reduce((a, b) => a + b, 0) + gap * 2;
    let x = F.x0, y = yFoot - 1.2 * U; const two = tot > F.w;
    items.forEach(([s, kind], i) => {
      if (two && i === 2) { x = F.x0; y += 6 * U; }
      const { w, h } = pill(c, F, x, y, s, { alpha: leg, lead: mark }), cx = x + 1.1 * U + mark * 0.45, cy = y + h / 2;
      c.save(); c.globalAlpha = leg;
      if (kind === 'light') { const g = c.createRadialGradient(cx, cy, 0, cx, cy, 1.6 * U); g.addColorStop(0, rgba(C.mint, 0.8)); g.addColorStop(1, rgba(C.mint, 0)); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 1.6 * U, 0, 6.283); c.fill(); c.fillStyle = '#e9fff3'; c.beginPath(); c.arc(cx, cy, 0.5 * U, 0, 6.283); c.fill(); }
      else if (kind === 'hex') { hexPath(c, cx, cy, 1.3 * U); c.fillStyle = rgba(C.mint, 0.55); c.fill(); c.strokeStyle = C.mint; c.lineWidth = Math.max(1, 0.18 * U); c.stroke(); }
      else { [[-0.7, -0.4], [0.5, -0.6], [0, 0.3], [-0.5, 0.8], [0.8, 0.6]].forEach(([dx, dy]) => { c.fillStyle = rgba(C.dim, 0.75); c.beginPath(); c.arc(cx + dx * U, cy + dy * U, 0.32 * U, 0, 6.283); c.fill(); }); }
      c.restore(); x += w + gap;
    });
  }
  // the last 2 s: one small clock per written wake schedule, on the region of the account that writes it, and one pill.
  // estate.json counts rhythms for the estate, not per account, so every clock here ticks at one calm pace.
  let ci = 0;
  hosts.forEach(({ x, g }) => { const m = num(x.count);
    const cols = Math.ceil(Math.sqrt(m)), rows = Math.ceil(m / cols), rc = Math.min(2.6 * U, g.r * 0.7 / Math.max(cols, rows)), sp = rc * 2.5;
    for (let j = 0; j < m; j++, ci++) {
      const a = ease(win(t, 8.0 + ci * 0.08, 8.5 + ci * 0.08)); if (a <= 0) continue;
      const x0 = g.x + ((j % cols) - (cols - 1) / 2) * sp, y0 = g.y + (Math.floor(j / cols) - (rows - 1) / 2) * sp, r = rc * (0.7 + 0.3 * a);
      c.save(); c.globalAlpha = a; c.fillStyle = C.navy; c.beginPath(); c.arc(x0, y0, r, 0, 6.283); c.fill(); c.strokeStyle = C.mint; c.lineWidth = Math.max(1.5, 0.3 * U); c.stroke();
      const m1 = t * 0.15 * 6.283 + ci * 1.3, h1 = m1 / 12 + ci; c.lineCap = 'round';
      c.strokeStyle = C.ink; c.lineWidth = Math.max(1.5, 0.32 * U); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + r * 0.45 * Math.sin(h1), y0 - r * 0.45 * Math.cos(h1)); c.stroke();
      c.strokeStyle = C.mint; c.lineWidth = Math.max(1.2, 0.24 * U); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + r * 0.72 * Math.sin(m1), y0 - r * 0.72 * Math.cos(m1)); c.stroke(); c.restore();
    } });
  if (sRect && total) pill(c, F, sRect.x, sRect.y, sLab, { alpha: ease(win(t, 8.3, 8.8)), stroke: C.mint });
  fadeIn(c, F, t);
});
export const meta = S.meta, create = S.create;
