// What waits on Dinis: a numbered list (up to ten), what in ink (whole when the row has room, else two lines), where it came from (or who) and since, dim, revealed one row at a time from 0.3 s,
// all visible by 4 s. Two columns in landscape when there are more than four. The numbers are amber: they are Dinis's.
import { C, component, head, text, wrap, measure, ease, win, fmt, arr, day, FLOOR } from '../ed-kit/kit.js';

const MAXN = 10, PAGE = 5; // v0.2: five asks a page, so each is read whole (the payoff is never cut short)
const S = component({
  id: 'ed-waiting', title: 'What waits on you', seconds: 16,
  beat: 'Every open item waiting on Dinis, one row at a time: what it is, who asked, and since when.',
}, (c, F, t, D) => {
  const U = F.U, all = arr(D.waiting_on_dinis).filter(Boolean), n = all.length, nw = fmt(n);
  const yh = head(c, F, [nw, n === 1 ? 'ask' : 'asks', n === 1 ? 'waits' : 'wait', 'on', 'you.'], nw, t);
  if (!n) { text(c, 'Nothing waits on you in this reading.', F.x0, yh + 9 * U, { size: FLOOR, weight: 500, color: C.dim, U, alpha: ease(win(t, 0.3, 1)) }); return; }
  const shown = all.slice(0, MAXN), more = n - shown.length, fs = FLOOR, lh0 = fs * U * 1.2; // 16 s: 8 s a page (panel, round 2)
  const pages = Math.ceil(shown.length / PAGE), T = 16 / pages, pg = Math.min(pages - 1, Math.floor(t / T)), off = pg * PAGE;
  const items = shown.slice(off, off + PAGE); t = t - pg * T;
  if (pages > 1) text(c, `${off + 1} to ${off + items.length} of ${fmt(shown.length)}`, F.x1, yh, { size: fs, weight: 600, color: C.dim, U, align: 'right' });
  const top = yh + 3.6 * U, bottom = F.bottom - (more > 0 ? lh0 + 0.6 * U : 0);
  const cols = 1, perCol = Math.ceil(items.length / cols), cg = 6 * U;
  const colW = (F.w - cg * (cols - 1)) / cols, rh = Math.min((bottom - top) / perCol, 18 * U);
  const badge = 4.8 * U, tx = badge + 1.6 * U, tw = colW - tx;
  // lines a row can hold; tight rows (ten items) close the line spacing a little, never below 1.08
  const lh = Math.min(lh0, Math.max(fs * U * 1.08, (rh - 0.6 * U) / 2)), cap = Math.max(2, Math.floor((rh - 0.6 * U) / lh));
  const step = items.length > 1 ? 2.2 / (items.length - 1) : 0;
  items.forEach((it, i) => {
    const col = Math.floor(i / perCol), r = i % perCol, x = F.x0 + col * (colW + cg), y = top + r * rh;
    const a = ease(win(t, 0.3 + i * step, 0.9 + i * step)), dy = (1 - a) * 1.5 * U;
    const since = it.since ? `since ${day(it.since, { month: true })}` : 'since n/a', who = `${it.from || it.who || 'n/a'} · ${since}`; // the source tag (studio pipeline, production office, maestro note), else who
    // the whole of what when it fits: who on its own line, or after the last line of what when that line has room for it
    const full = wrap(c, it.what ?? 'n/a', fs, U, tw, { weight: 600 }), ww = measure(c, who, fs, U, 500), gap = 2 * U;
    let ls = full, inline = false;
    if (full.length + 1 > cap) {
      if (full.length <= cap && measure(c, full[full.length - 1], fs, U, 600) + gap + ww <= tw) inline = true;
      else { // fill every line the row has, cutting the last one short (with an ellipsis) to leave room for the tag after it
        const ws = full.slice(0, cap)[Math.min(cap, full.length) - 1].split(' ');
        while (ws.length && measure(c, ws.join(' ') + ' …', fs, U, 600) + gap + ww > tw) ws.pop();
        if (ws.length) { ls = [...full.slice(0, Math.min(cap, full.length) - 1), ws.join(' ') + ' …']; inline = true; }
        else ls = wrap(c, it.what ?? 'n/a', fs, U, tw, { weight: 600, lines: cap - 1 });
      }
    }
    const nl = ls.length + (inline ? 0 : 1), y0 = y + (rh - nl * lh) / 2 + 0.8 * lh + dy, cy = y0 - fs * U * 0.36;
    c.save(); c.globalAlpha = a; c.strokeStyle = C.amber; c.lineWidth = Math.max(1, 0.3 * U);
    c.beginPath(); c.arc(x + badge / 2, cy, badge / 2, 0, 7); c.stroke(); c.restore();
    text(c, String(off + i + 1), x + badge / 2, cy + 0.1 * U, { size: fs, weight: 800, color: C.amber, U, align: 'center', base: 'middle', alpha: a });
    ls.forEach((l, j) => text(c, l, x + tx, y0 + j * lh, { size: fs, weight: 600, U, alpha: a, max: tw }));
    const wx = inline ? x + tx + measure(c, ls[ls.length - 1], fs, U, 600) + gap : x + tx, wy = y0 + (inline ? ls.length - 1 : ls.length) * lh;
    text(c, who, wx, wy, { size: fs, weight: 500, color: C.dim, U, alpha: a, max: x + colW - wx });
  });
  if (more > 0) text(c, `+${fmt(more)} more, each with its link on the debrief page`, F.x0, F.bottom - 0.4 * lh0, { size: fs, weight: 600, color: C.dim, U, max: F.w, alpha: pg === pages - 1 ? ease(win(t, 3.4, 4)) : 0 });
});
export const meta = S.meta, create = S.create;
