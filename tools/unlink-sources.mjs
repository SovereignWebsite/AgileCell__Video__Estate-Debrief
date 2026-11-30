// No links into other repositories' files on the public site (cl-1.critic, 30 Nov): some public source files carry session
// URLs and trigger ids, and a page or a social post must not point viewers at them. Links to github.com/<owner>/<repo>/blob|tree|raw
// of any repository but this cell's become plain text (the repository and path stay readable); in JSON, such "url" fields are
// dropped. Run by build-film.mjs on what it writes, and once over every published copy: node tools/unlink-sources.mjs <file...>.
// By cl-1.productions.estate-debrief.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const OWN = 'SovereignWebsite/AgileCell__Video__Estate-Debrief';
const isOther = (u) => /^https:\/\/(github\.com\/[^/]+\/[^/]+\/(blob|tree|raw)\/|raw\.githubusercontent\.com\/)/.test(u) && !u.includes(`/${OWN}/`);
export function unlinkHtml(html) { return html.replace(/<a href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (m, u, t) => (isOther(u.replace(/&amp;/g, '&')) ? t : m)); }
export function unlinkJson(v) {
  if (Array.isArray(v)) return v.map(unlinkJson);
  if (v && typeof v === 'object') { const o = {}; for (const [k, x] of Object.entries(v)) { if (typeof x === 'string' && isOther(x)) { if (k === 'url') continue; o[k] = ''; } else o[k] = unlinkJson(x); } return o; }
  return v;
}
export function unlinkFile(f) {
  const s = readFileSync(f, 'utf8'); let t = s;
  if (/\.html?$/.test(f)) t = unlinkHtml(s);
  else if (/\.json$/.test(f)) { const o = unlinkJson(JSON.parse(s)); t = JSON.stringify(o, null, s.includes('\n "') ? 1 : s.includes('\n  "') ? 2 : 0) + (s.endsWith('\n') ? '\n' : ''); if (JSON.stringify(o) === JSON.stringify(JSON.parse(s))) t = s; }
  if (t !== s) writeFileSync(f, t); return t !== s;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const f of process.argv.slice(2)) console.log(f, unlinkFile(f) ? 'unlinked' : 'clean');
