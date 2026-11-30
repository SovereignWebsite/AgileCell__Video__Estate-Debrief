// The asks, one card each (v0.4, from Dinis's note on v0.2: "the idea is to include these details in a way that i have
// the required context, in order to make an informed decisions"). Each card: what the thing is, why it waits on Dinis,
// the options and what follows each, the team's recommendation (only when one was written), what it blocks and since
// when, how long it takes, and where to act. Every field is read from estate.json; a field the sources do not give
// reads "not written", never a guess. One module serves every ask: a scene's span picks the ask (CARD seconds each).
import { C, component, headline, text, para, wrap, measure, ease, win, fmt, arr, day, FLOOR, MONO } from '../ed-kit/kit.js';

export const CARD = 14;
const S = component({
  id: 'ed-asks', title: 'Each ask, with what you need to decide', seconds: CARD * 10,
  beat: 'One card per ask: what it is, why you, the options and what follows, the recommendation, what it blocks, the time it takes and where to act.',
}, (c, F, t, D) => {
  const U = F.U, fs = FLOOR, asks = arr(D.waiting_on_dinis).filter(Boolean).slice(0, 10), n = asks.length;
  if (!n) { headline(c, F, ['Nothing', 'waits', 'on', 'you.'], null, F.top + 7 * U); return; }
  const k = Math.min(n - 1, Math.max(0, Math.floor(t / CARD))), tl = t - k * CARD, a = asks[k];
  const fade = (s0) => ease(win(tl, s0, s0 + 0.6)), NW = 'not written';
  // the top line: where this card sits, and how the asks are ordered
  const order = D.waiting_order ? String(D.waiting_order) : 'in the order the sources give';
  text(c, `Ask ${k + 1} of ${fmt(n)} · ${a.kind || 'ask'}`, F.x0, F.top + 1.2 * U, { size: fs, weight: 700, color: C.mint, U, alpha: fade(0) });
  if (!F.P) text(c, order.replace(/^./, (x) => x.toUpperCase()), F.x1, F.top + 1.2 * U, { size: fs, weight: 500, color: C.dim, U, align: 'right', max: F.w * 0.5, alpha: fade(0) });
  // the headline: the ask's number in amber (it is Dinis's) and its short title
  const title = String(a.title || a.what || 'n/a'), num = `${k + 1}.`;
  const yh = headline(c, F, [num, ...title.split(/\s+/)], num, F.top + (F.P ? 9.5 : 8.6) * U, { size: F.P ? 5.6 : 5.4, alpha: fade(0), max: F.w });
  // a labelled paragraph: the label in mint bold, the words in ink (or "not written", dim)
  const field = (label, body, x, y, w, lines, s0) => {
    const al = fade(s0), has = body != null && String(body).trim() !== '', lw = measure(c, label + ' ', fs, U, 700);
    text(c, label, x, y, { size: fs, weight: 700, color: C.mint, U, alpha: al });
    if (!has) { text(c, NW, x + lw, y, { size: fs, weight: 500, color: C.dim, U, alpha: al }); return y; }
    // first line beside the label, the rest at full width under it; the last allowed line ends in an ellipsis if it must
    const words = String(body).split(/\s+/), first = wrap(c, String(body), fs, U, w - lw, { weight: 500 })[0] || '';
    const used = first.split(/\s+/).length, rest = words.slice(used).join(' ');
    text(c, first, x + lw, y, { size: fs, weight: 500, color: C.ink, U, alpha: al });
    if (!rest || lines < 2) return y;
    return para(c, rest, x, y + fs * U * 1.3, { size: fs, U, max: w, color: C.ink, weight: 500, lh: 1.3, alpha: al, lines: lines - 1 });
  };
  const lh = fs * U * 1.3, gap = 1.6 * U;
  const opts = arr(a.options).filter(Boolean), rec = a.recommendation && a.recommendation.choice ? a.recommendation : null;
  const isRec = (o) => rec && String(o.choice || '').toLowerCase().trim() === String(rec.choice).toLowerCase().trim();
  const recLine = () => (rec ? `${rec.by || 'The team'} recommends: ${rec.choice}${rec.why ? `, because ${String(rec.why).replace(/^because\s+/i, '').replace(/^([A-Z])(?=[a-z])/, (m) => m.toLowerCase()).replace(/\.+$/, '')}` : ''}.` : null);
  const optionsBlock = (x, y, w, s0, withRec, optLines = 2) => {
    const al = fade(s0); text(c, 'Options', x, y, { size: fs, weight: 700, color: C.mint, U, alpha: al });
    if (!opts.length) { text(c, NW, x + measure(c, 'Options ', fs, U, 700), y, { size: fs, weight: 500, color: C.dim, U, alpha: al }); return y; }
    let yy = y;
    opts.slice(0, 3).forEach((o) => {
      yy += lh; const mark = isRec(o) ? '✓ ' : '○ ', m = measure(c, mark, fs, U, 700);
      text(c, mark, x, yy, { size: fs, weight: 700, color: isRec(o) ? C.mint : C.dim, U, alpha: al });
      const s = `${o.choice || 'n/a'}${o.then ? `: ${/^our reading:/i.test(String(o.then)) ? '(our reading) ' : ''}then ${String(o.then).replace(/^our reading:\s*/i, '').replace(/^then\s+/i, '').replace(/^([A-Z])(?=[a-z])/, (m) => m.toLowerCase())}` : ''}${isRec(o) ? ' (recommended)' : ''}`;
      yy = para(c, s, x + m, yy, { size: fs, U, max: w - m, color: C.ink, weight: 500, lh: 1.3, alpha: al, lines: optLines });
    });
    if (!withRec) return yy;
    yy += lh; return field('Advice', recLine() || 'No recommendation written.', x, yy, w, 2, s0 + 0.2);
  };
  const b = a.blocks || {}, who = arr(b.who).filter(Boolean);
  const since = b.since || a.since, sinceS = since ? day(since, { month: true }) : null;
  const blocksS = b.what ? `${b.what}${who.length ? ` (${who.slice(0, 3).join(', ')}${who.length > 3 ? `, +${who.length - 3}` : ''})` : ''}` : null;
  const link = a.act_link || a.link || null, linkS = link ? String(link).replace(/^https:\/\//, '') : null;
  const side = (x, y, w, s0, withRec) => {
    let yy = field('Waiting since', [sinceS, a.time_to_act ? `takes ${a.time_to_act}` : null].filter(Boolean).join(' · ') || null, x, y, w, 1, s0) + lh + gap * 0.4;
    yy = field('Blocks', blocksS, x, yy, w, 2, s0 + 0.2) + lh + gap * 0.4;
    if (withRec) yy = field('Advice', recLine() || 'No recommendation written.', x, yy, w, 3, s0 + 0.3) + lh + gap * 0.4;
    const al = fade(s0 + 0.6); text(c, 'Act here', x, yy, { size: fs, weight: 700, color: C.mint, U, alpha: al });
    if (!linkS) { text(c, NW, x + measure(c, 'Act here ', fs, U, 700), yy, { size: fs, weight: 500, color: C.dim, U, alpha: al }); return yy; }
    // the link, broken only after a slash or a dot, never cut
    const parts = linkS.split(/(?<=[/.])/), out = ['']; for (const p of parts) { const cur = out[out.length - 1]; if (cur && measure(c, cur + p, fs, U, 500, MONO) > w) out.push(p); else out[out.length - 1] = cur + p; }
    out.slice(0, 3).forEach((l, i) => text(c, l, x, yy + (i + 1) * lh, { size: fs, weight: 500, color: C.mint, U, font: MONO, alpha: al }));
    return yy + Math.min(3, out.length) * lh;
  };
  // two halves (v0.4): first what it is, why you and the options; then the advice, what it blocks, the time and the link.
  // Full width in both cuts, so every field is read whole at the floor size.
  const y0 = yh + (F.P ? 5.4 : 6) * U, half = CARD / 2, A = tl < half;
  const out = A ? Math.min(1, Math.max(0, (half - tl) / 0.4)) : 1; c.save(); c.globalAlpha = out;
  if (A) {
    let y = field('What it is', a.context, F.x0, y0, F.w, F.P ? 4 : 3, 0.3) + lh + gap;
    y = field('Why you', a.why_dinis, F.x0, y, F.w, F.P ? 3 : 2, 0.6) + lh + gap;
    optionsBlock(F.x0, y, F.w, 0.9, false, F.P ? 3 : 2);
  } else {
    const s0 = half + 0.1;
    let y = field('Advice', recLine() || 'No recommendation written.', F.x0, y0, F.w, F.P ? 4 : 3, s0) + lh + gap;
    side(F.x0, y, F.w, s0 + 0.3, false);
  }
  c.restore();
});
export const meta = S.meta, create = S.create;
