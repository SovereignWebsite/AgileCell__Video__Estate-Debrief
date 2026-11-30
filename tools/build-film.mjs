// Build the estate debrief from data: node tools/build-film.mjs <version> [--data data/estate.json] [--note "what changed"]
// Reads data/estate.json (made by cl-1.data-analyst), checks it against the never-list, and writes:
//   site/data/estate.json, site/data/excluded.md          the data set, as published
//   site/video/<version>/                                 the film: player2.js, scene components, scenes.json, estate.json, page
//   site/video/index.html                                 the live player (this version) and every earlier version listed
//   site/debrief/index.html                               the written debrief: numbers, charts, links, what needs Dinis today
// A version that exists is never rebuilt unless --force, so earlier versions stay as they were watched.
// Every figure on the film and the page is read from the data: nothing here types a number. By cl-1.productions.estate-debrief.
import { readFileSync, writeFileSync, mkdirSync, cpSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scrubData } from './scrub-roles.mjs';
import { unlinkFile } from './unlink-sources.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const version = args[0]; if (!/^v\d+\.\d+$/.test(version || '')) { console.error('usage: node tools/build-film.mjs v0.1 [--data file] [--note text] [--force]'); process.exit(2); }
const dataPath = resolve(root, opt('--data', 'data/estate.json')), note = opt('--note', ''), force = args.includes('--force');
const SITE = 'https://estate-debrief.video.cells.sovereignweb.site';
const REPO = 'https://github.com/SovereignWebsite/AgileCell__Video__Estate-Debrief';
const D = JSON.parse(readFileSync(dataPath, 'utf8'));

// ---- curation: the lead's guard on top of the analyst's rules. What it drops or folds is logged; the published
// estate.json is this curated copy, never the raw file.
const curated = [];
{
  const PERSONAL = /^Site__(Artist|Designer|Founder|Talent|Author|Manager|CV|Invest|Organisation|Template|Tool|Platform|Company|Startups?|Sport|History)__/i;
  if (D.agents?.by_team) {
    const keep = [], fold = { team: 'Customer and tool sites', count: 0, names: [] };
    for (const t of D.agents.by_team) {
      if (/^Site__/.test(t.team) || PERSONAL.test(t.team)) { fold.count += t.count || 0; continue; }
      const team = String(t.team).replace(/__Claude__\d+$/, '').replace(/-/g, ' ').replace(/^(.)(.*)$/, (m, a, b) => a.toUpperCase() + b.toLowerCase()).replace(/\babp\b/i, 'ABP').replace(/\bcrm\b/i, 'CRM');
      const prev = keep.find((k) => k.team === team); if (prev) prev.count += t.count || 0; else keep.push({ team, count: t.count || 0, ...(t.family ? { family: t.family } : {}) });
    }
    if (fold.count) { keep.push({ team: fold.team, count: fold.count, family: 'sites and customers' }); curated.push(`agents.by_team: ${fold.count} seat(s) named after sites folded into "${fold.team}"`); }
    D.agents.by_team = keep;
  }
  const SECRETISH = /([A-Z][A-Z0-9_]{3,}=\S+|\b[A-Z][A-Z0-9]*_(KEY|SECRET|TOKEN|ID)\b|\bvault key\b)/;
  if (Array.isArray(D.waiting_on_dinis)) {
    const before = D.waiting_on_dinis.length;
    D.waiting_on_dinis = D.waiting_on_dinis.filter((w) => w.current !== false && !SECRETISH.test(w.what || '') && !PERSONAL.test(w.what || ''));
    if (D.waiting_on_dinis.length !== before) curated.push(`waiting_on_dinis: ${before - D.waiting_on_dinis.length} item(s) left out (not current, or naming a secret or a private person)`);
  }
  // "[left out]" markers: drop the marker and tidy what is left, so the prose reads cleanly
  const tidy = (v) => (typeof v === 'string' ? v.replace(/(\s*\[left out\])+/g, '').replace(/\(\s+/g, '(').replace(/\(\s*\)/g, '').replace(/,\s*,/g, ',').replace(/\s+([,.;])/g, '$1').replace(/,\s*$/, '').trim() : Array.isArray(v) ? v.map(tidy) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tidy(x)])) : v);
  const s0 = JSON.stringify(D); Object.assign(D, tidy(D)); if (JSON.stringify(D) !== s0) curated.push('"[left out]" markers removed from prose');
  // a voice or model provider named in prose comes close to the never-list's service names: when unsure, leave it out
  const s1 = JSON.stringify(D); const s2 = s1.replace(/OpenRouter voice/g, 'AI voice').replace(/\bOpenRouter\b/g, 'a model service');
  if (s2 !== s1) { Object.assign(D, JSON.parse(s2)); curated.push('a model service named in prose replaced by a plain description'); }
  // no links to source files: drop each source's url (repository, path and commit stay, as text)
  { let n = 0; for (const x of D.sources || []) if ('url' in x) { delete x.url; n++; } if (n) curated.push(`sources: ${n} links to source files removed; repository and path kept as text`); }
  // the never-list: no per-agent map of reach. Account roles keep families only (cl-1.critic, 30 Nov): no agent ids, services or vault contents
  curated.push(...scrubData(D));
  // b.security's ruling (30 Nov, 15:24 UTC, relayed by cl-1.maestro): account B's policy exists and is enforced in its first
  // repository, not yet in the others its agents work in. Its sources, read 30 Nov: Site__Agent__ABP's account-b now.md
  // (hooks installed in that repository, partly log-only; breakers R3, R5, R6 and R8 on there) and policies/README.md (the
  // drafts for account B's agents: none enforced until Dinis says so). So "on", not "enforced"; the options say "no more".
  for (const w of D.waiting_on_dinis || []) {
    if (w.blocks && /^no policy for .* is enforced\.?$|stay drafts\.?$/i.test(w.blocks.what || '') && /account b/i.test(w.blocks.what)) { w.blocks.what = "Account B's agent policy is on, in log-only mode, in its first repository, and not yet in the others."; curated.push(`${w.id}: the enforcement line as b.security states it, in the words its sources support`); }
    if (/none is enforced until you say so/i.test(w.why_dinis || '')) w.why_dinis = w.why_dinis.replace(/none is enforced until you say so/i, 'they wait for your word');
    if (w.id === 'abp-policies') for (const o of w.options || []) for (const k of ['short', 'then']) if (o[k]) o[k] = o[k].replace(/\bNothing enforced\b/g, 'No more enforced').replace(/\bnothing is enforced\b/g, 'no more is enforced').replace(/\bNone enforced\b/g, 'No more enforced').replace(/\bNone is enforced\b/g, 'No more is enforced');
  }
  // ask 3's "a film for" an organisation: put to Dinis by cl-1.maestro (15:44 UTC); kept as the source says it until his word
  // the studio writes "review" for most versions; on its own a viewer reads it as "waiting for me" (audience panel, round 3)
  for (const c of D.cells || []) for (const f of c.films || []) if (/^review$/i.test(f.status || '')) f.status = 'in studio review';
  // the count mixes agents, films, questions and repositories: an order, not a priority (story editor, round 3)
  if (D.waiting_order) D.waiting_order = /unblock|names as waiting/i.test(D.waiting_order) ? 'ordered by things unblocked, not by priority' : String(D.waiting_order).split(' (')[0].split(';')[0];
  // agent names lists are not shown: counts and families only
  for (const t of D.agents?.by_team || []) delete t.names;
  D.curated_by = { agent: 'cl-1.productions.estate-debrief', what: curated };
}
const raw = JSON.stringify(D, null, 1) + '\n';

// ---- the never-list (the brief; b.security's census ruling of 29 Nov). Any hit stops the build.
const NEVER = [
  [/session_[0-9A-Za-z]{8,}/, 'a session id'], [/claude\.ai\/(code|chat|project)/, 'a Claude URL'], [/\btrig_[0-9A-Za-z]{6,}/, 'a trigger id'],
  [/\benv_[0-9A-Za-z]{6,}/, 'an environment id'], [/[A-Za-z0-9._%+-]+@(?!SovereignWebsite\.dinis\b|account-[a-z]\.dinis\b)[A-Za-z0-9-]+\.[A-Za-z.]{2,}/, 'an email address'],
  [/\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9-]{20,}|xox[abp]-[A-Za-z0-9-]+|AKIA[0-9A-Z]{16})\b/, 'a token'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'], [/\b(vault[_ -]?key|api[_-]?key|access[_-]?token|password)\s*[:=]/i, 'a secret field'],
  [/\b(allowlist|allowed_hosts|mcp server|connector id)\b/i, 'network or connector detail'], [/\b(Pro|Max|Team|Enterprise) plan\b/, 'a plan tier'],
];
// the one exception (Dinis, 30 Nov): an ask's agent session link, in its own field or as the page's "sess" link
const allowSess = (t) => String(t).replace(/("session_url":\s*"|<a class="sess" href=")https:\/\/claude\.ai\/code\/session_[A-Za-z0-9]+"/g, '$1(session link)"');
function scan(text0, where) { const text = allowSess(text0); const hits = NEVER.filter(([re]) => re.test(text)).map(([re, what]) => `${where}: ${what} (${text.match(re)[0].slice(0, 6)}...)`); return hits; }
const hits = [...scan(raw, 'data/estate.json'), ...(/Site__(Artist|Designer|Founder|Talent|Author|Manager|CV)__/.test(raw) ? ['data/estate.json: a private person\'s site name'] : [])];
if (hits.length) { console.error('Never-list check failed; nothing built:\n ' + hits.join('\n ')); process.exit(1); }

// ---- small helpers
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const n = (v) => (v == null || Number.isNaN(+v) ? null : +v), fmt = (v) => (n(v) == null ? 'n/a' : (+v).toLocaleString('en-GB'));
const sum = (a, k) => (a || []).reduce((s, x) => s + (n(x[k]) || 0), 0);
const plural = (v, one, many) => `${fmt(v)} ${+v === 1 ? one : many || one + 's'}`;
const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const src = Object.fromEntries((D.sources || []).map((s) => [s.id, s]));
// no links to source files (cl-1.critic, 30 Nov): some public source files carry session URLs and trigger ids, so a page or a
// social post must not point viewers at them. Sources are named as repository and path, in text.
const srcUrl = () => '';
const srcUrlOld = (s) => (s.url && !/[*]/.test(s.url) ? s.url : s.repo && /[*]/.test(s.url || s.path || '') ? `https://github.com/${s.repo}` : null) || (s.repo ? `https://github.com/${s.repo}/blob/${s.ref || 'dev'}/${s.path || ''}` : '');
const sourcesOf = (ids) => (ids || []).map((id) => src[id]).filter(Boolean).map((s) => ({ title: `${s.repo || ''} ${s.path || ''}`.trim(), url: srcUrl(s) }));
const day = (d) => { const x = new Date(d + 'T12:00:00Z'); return isNaN(x) ? d : x.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }); };

// ---- the numbers the words use (all from D)
const accounts = D.accounts || [], cells = D.cells || [], waiting = (D.waiting_on_dinis || []).slice(0, 10);
// a film is one title in a cell; its versions are rows in the data. Latest version = highest vN.M.
const vnum = (v) => { const m = String(v || '').match(/(\d+)\.(\d+)/); return m ? +m[1] * 1000 + +m[2] : -1; };
const films = cells.flatMap((c) => { const by = {}; for (const f of c.films || []) { const k = f.title || c.title; (by[k] = by[k] || []).push(f); } return Object.entries(by).map(([title, vs]) => { const last = [...vs].sort((a, b) => vnum(b.version) - vnum(a.version))[0]; return { title, cell: c.title || c.name, version: last.version, status: last.status, versions: vs.length }; }); });
const filmVersions = films.reduce((a, f) => a + f.versions, 0);
const byStatus = (a, k = 'status') => { const m = {}; for (const x of a) { const s = (x[k] || 'unknown').toLowerCase(); m[s] = (m[s] || 0) + 1; } return Object.entries(m).sort((p, q) => q[1] - p[1]); };
const teamsRaw = [...(D.agents?.by_team || [])].sort((a, b) => (b.count || 0) - (a.count || 0));
const families = (() => { if (!teamsRaw.some((t) => t.family)) return null; const m = {}; for (const t of teamsRaw) m[t.family || 'other'] = (m[t.family || 'other'] || 0) + (t.count || 0); return Object.entries(m).map(([team, count]) => ({ team: team.replace(/^./, (x) => x.toUpperCase()), count })).sort((a, b) => b.count - a.count); })();
const teams = families || teamsRaw;
const kinds = [...(D.repositories?.by_kind || [])].sort((a, b) => (b.count || 0) - (a.count || 0));
const rhythms = [...(D.schedules?.by_rhythm || [])].sort((a, b) => (b.count || 0) - (a.count || 0));
const days = D.activity?.days || [], busiest = [...days].sort((a, b) => (b.commits || 0) - (a.commits || 0))[0];
const topAcc = [...accounts].sort((a, b) => (b.agents || 0) - (a.agents || 0))[0];

// ---- the film: one scene per beat, narration made from the data, sources from the data
// The player splits captions into sentences at every full stop, so a dot inside a name ("b.abp", "v0.3") would cut a
// sentence in two (the audience panel saw "abp's draft policies" with its "b." lost). Inside words it becomes U+2024.
const keepDots = (t) => String(t).replace(/(\w)\.(?=\w)/g, '$1\u2024');
const S = (id, seconds, title, narration, ids) => ({ id, kind: 'component', component: id, seconds, title, narration: keepDots(narration), sources: sourcesOf(ids) });
const allSrc = Object.keys(src);
// v0.2 order and wording: the payoff second (creative director, note 2), a shorter tour (note 3), and the story
// editor's round 1 claims notes (phase not "open", say-so for "active", "not written" for wakes, part-days, the read time).
const readHM = String(D.read_at || '').slice(11, 16), readDay = String(D.read_at || '').slice(0, 10);
const readNice = (() => { const x = new Date(String(D.read_at || '').replace(/Z?$/, 'Z')); return isNaN(x) ? 'n/a' : `${readHM} UTC, ${x.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}`; })();
const fullDays = days.filter((d) => d.date < readDay), partDay = days.find((d) => d.date === readDay);
const unknownAgents = (D.agents?.by_account || []).filter((a) => a.account === 'unknown').reduce((s2, a) => s2 + (a.count || 0), 0);
const withAgents = accounts.filter((a) => n(a.agents) > 0), noWake = withAgents.filter((a) => !(n(a.schedules) > 0)).map((a) => a.label || a.id);
const offN = rhythms.filter((r) => /off|not set/i.test(r.rhythm)).reduce((a, r) => a + (r.count || 0), 0);
// v0.4 (Dinis's note on v0.2, relayed by cl-1.maestro: "include these details in a way that i have the required context,
// in order to make an informed decisions"): what signing does, said once, then one card per ask (ed-asks, CARD seconds each)
const CARD = 18, signN = waiting.filter((w) => /sign/i.test(`${w.kind || ''} ${w.what || ''}`)).length;
const askSay = (w, i) => { const r = w.recommendation && w.recommendation.choice ? w.recommendation : null, bl = w.blocks && w.blocks.what;
  return `Ask ${i + 1}: ${(w.title || w.what || '').replace(/\.$/, '')}. ` + (r ? `${r.by || 'The team'} recommends: ${String(r.choice).replace(/\.$/, '')}${r.why ? `, because ${String(r.why).replace(/^because\s+/i, '').replace(/^([A-Z])(?=[a-z])/, (m) => m.toLowerCase()).replace(/\.+$/, '')}` : ''}.` : bl ? `Held until you answer: ${String(bl).replace(/\.$/, '').replace(/^([A-Z])(?=[a-z])/, (m) => m.toLowerCase())}.` : '') + (w.time_to_act ? ` It takes ${String(w.time_to_act).replace(/\s*\(.*\)$/, '')}.` : ''); };
const askScenes = [
  ...(signN ? [{ ...S('ed-sign', 8, 'What signing does', `Signing is your yes to one exact version. Only then may it say "Approved by Dinis Cruz", and only then may it be posted.`, []), sources: [{ title: 'Creative direction v0.2, sections 3 and 6', url: 'https://github.com/SovereignWebsite/Site__Agent__Creative-Director/blob/dev/site/factory/dinis-cruz/cl-1/creative-direction.md' }] }] : []),
  ...waiting.map((w, i) => ({ ...S('ed-asks', CARD, `Ask ${i + 1}`, askSay(w, i), w.src || []), id: `ed-asks-${i + 1}`, span: [i * CARD + 0.01, (i + 1) * CARD - 0.01] })),
];
const textScenes = [
  S('ed-cover', 8, 'What waits on you', `Read from public GitHub at ${readHM} UTC. The asks first, then the estate behind them.`, allSrc),
  S('ed-waiting', 16, 'What waits on you', waiting.length ? `${plural(waiting.length, 'ask')}, ${D.waiting_order ? String(D.waiting_order).replace(/\.$/, '') : 'in the order the sources give'}. Each one follows, with what you need to decide.` : 'Nothing waits on you today.', [...new Set(waiting.flatMap((w) => w.src || []))]),
  ...askScenes,
  S('ed-accounts', 9, 'The accounts', (() => { const k = accounts.filter((a) => n(a.agents) > 0).length; return `${waiting.length ? 'The asks end here; the rest is the estate behind them. ' : ''}${plural(accounts.length, 'account')}; ${fmt(k)} ${k === 1 ? 'has' : 'have'} agents listed.`; })() + (topAcc ? ` Of the agents the maestros list, ${topAcc.label || topAcc.id} has the most: ${fmt(topAcc.agents)}.` : ''), [...new Set(accounts.flatMap((a) => a.src || []))]),
  S('ed-cells', 9, 'The cells', `${plural(cells.length, 'cell')} as their own files list them, archived ones left out: ${list(byStatus(cells, cells.some((c) => c.phase) ? 'phase' : 'status').map(([s, k]) => `${fmt(k)} ${s}`))}.`, [...new Set(cells.flatMap((c) => c.src || []))]),
  S('ed-films', 9, 'The films', films.length ? `The cells' own files list ${plural(films.length, 'film')} in ${plural(filmVersions, 'version')}.` : 'No cell lists a film version yet.', [...new Set(cells.flatMap((c) => c.src || []))]),
  S('ed-agents', 9, 'The agents', `${plural(D.agents?.total, 'agent')} in ${families ? plural(families.length, 'family', 'families') : plural(teamsRaw.length, 'team')}` + (teams[0] ? `; the largest is ${teams[0].team.toLowerCase()}, with ${fmt(teams[0].count)}.` : '.') + (unknownAgents ? ` ${fmt(unknownAgents)} ${unknownAgents === 1 ? 'is' : 'are'} not tied to an account.` : ''), D.agents?.src),
  S('ed-sessions', 8, 'The sessions', `Agents name ${plural(D.sessions?.total, 'Claude session')} in their public areas, and ${fmt(D.sessions?.active)} say they are active: counted from what they write, never read from Claude.` + (() => { const u = Math.max((n(D.sessions?.total) || 0) - sum((D.sessions?.by_account || []).filter((a) => a.account !== 'unknown'), 'count'), 0); return u ? ` ${fmt(u)} of them ${u === 1 ? 'is' : 'are'} not tied to an account.` : ''; })(), D.sessions?.src),
  S('ed-schedules', 8, 'The schedules', (() => { const on = rhythms.filter((r) => !/off|not set/i.test(r.rhythm)); return `Agents write down ${plural(D.schedules?.total, 'schedule')}` + (on.length || offN ? `: ${list([...on.map((r) => `${fmt(r.count)} ${r.rhythm}`), ...(offN ? [`${fmt(offN)} off or not set`] : [])])}.` : '.') + (noWake.length ? ` Of the ${fmt(withAgents.length)} accounts with agents listed, ${fmt(noWake.length)} ${noWake.length === 1 ? 'writes' : 'write'} no schedule down.` : ''); })(), D.schedules?.src),
  S('ed-repos', 9, 'The repositories', `${plural(D.repositories?.total, 'repository', 'repositories')}.` + (kinds[0] ? ` The largest kind is ${kinds[0].kind}, with ${fmt(kinds[0].count)}.` : ''), D.repositories?.src),
  S('ed-activity', 10, 'The last days', days.length ? (partDay ? `${plural(sum(days, 'commits'), 'commit')} since ${day(days[0].date)}: ${fmt(sum(fullDays, 'commits'))} in ${plural(fullDays.length, 'full day')} and ${fmt(partDay.commits)} so far today` : `${plural(sum(fullDays, 'commits'), 'commit')} in ${plural(fullDays.length, 'day')}`) + `, on default branches of ${plural(D.activity?.repos_active ?? D.repositories?.total, 'repository', 'repositories')}. ${plural(sum(days, 'cells_started'), 'cell')} started in these days.` + (busiest ? ` The busiest day was ${day(busiest.date)}.` : '') : 'No activity was read for these days.', D.activity?.src),
  S('ed-end', 7, 'End card', `${plural(waiting.length, 'ask')} need you. The estate as its agents describe it at ${readHM} UTC. Read it all on the debrief page.`, []),
];
const said = (id) => textScenes.find((x) => x.id === id)?.narration || '';
// v0.10 on: the visual film (film/design-v0.10.md, from Dinis's note on v0.9, with the creative director's and art
// director's notes): the asks right after the cover, the top three in full, the other seven as a fast run, then the
// estate as one living map. Narration is written to be spoken (a voice comes next): short, one idea a scene.
const visual = (() => { const m = version.match(/^v(\d+)\.(\d+)$/); return +m[1] > 0 || +m[2] >= 10; })();
const FULL = 3, ACARD = 16, RUN = (() => { const m = version.match(/^v(\d+)\.(\d+)$/); return +m[1] > 0 || +m[2] >= 11 ? 4 : 6; })(), top = waiting.slice(0, FULL), rest = waiting.slice(FULL);
// v0.15 (Dinis on v0.14, relayed by cl-1.maestro): no dead air in a full ask and a caption on its second half. Each full
// ask is two scenes over the same drawing: the thing and its choices (the card's 0 to 11.9 s), then what it unblocks, why
// it is yours and what it holds (11.9 to 16 s), each with its own voice clip, so the picture turns when the voice does.
const SPLIT = (() => { const m = version.match(/^v(\d+)\.(\d+)$/); return +m[1] > 0 || +m[2] >= 15; })(), AB = 11.9;
const lc = (t) => String(t || '').replace(/^([A-Z])(?=[a-z])/, (m) => m.toLowerCase()).replace(/\.+$/, '');
const nice = (d) => (d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) : '');
const sayA = (w, i) => { const o = (w.options || []).map((x) => lc(x.choice)); return `Ask ${i + 1}: ${(w.title || w.what || '').replace(/\.$/, '')}. ` + (o.length === 1 ? `One choice: ${o[0]}.` : o.length ? `${fmt(o.length)} choices: ${o.slice(0, -1).join('; ')}; or ${o[o.length - 1]}.` : ''); };
const sayB = (w) => { const r = w.recommendation && w.recommendation.choice ? w.recommendation : null, bl = w.blocks && w.blocks.what, since = (w.blocks && w.blocks.since) || w.since;
  return [n(w.unblocks) ? `Answering it unblocks ${fmt(w.unblocks)}.` : '', w.why_dinis ? `Why you: ${lc(first(w.why_dinis))}.` : '', r ? `${r.by || 'The team'} recommends: ${lc(r.choice)}.` : '', bl ? `Held until you answer: ${lc(first(bl))}${since ? `, since ${nice(since)}` : ''}.` : ''].filter(Boolean).join(' '); };
const first = (t) => String(t || '').split(/(?<=[.;:])\s/)[0].replace(/[.;:]$/, '');
const sayFull = (w, i) => { const r = w.recommendation && w.recommendation.choice ? w.recommendation : null, k = (w.options || []).length, bl = w.blocks && w.blocks.what;
  return `Ask ${i + 1}: ${(w.title || w.what || '').replace(/\.$/, '')}. ${w.context && RUN !== 4 ? first(w.context) + '. ' : ''}${k ? `${k === 1 ? 'One choice' : `${fmt(k)} choices`}. ` : ''}` + (r ? `${r.by || 'The team'} recommends: ${String(r.choice).replace(/\.$/, '')}.` : '') + (bl ? `${r ? ' ' : ''}Held until you answer: ${String(bl).replace(/\.$/, '').replace(/^([A-Z])(?=[a-z])/, (m) => m.toLowerCase())}.` : ''); };
const sayRun = (w, i) => `${i === FULL && RUN === 4 ? `The next ${rest.length === 1 ? 'one is' : `${rest.length} are`} short; each has its detail on the debrief page. ` : ''}Ask ${i + 1}: ${(w.title || w.what || '').replace(/\.$/, '')}.` + (w.time_to_act ? ` It takes ${String(w.time_to_act).replace(/\s*\(.*\)$/, '').replace(/, v\d.*$/, '')}.` : '');
const visualScenes = [
  S('ed2-cover', 8, 'What waits on you', RUN === 4 ? `Here is what waits on you today, read from public GitHub at ${readHM}. Then, the estate behind it.` : `${plural(waiting.length, 'ask')} wait on you today, read from public GitHub at ${readHM}. Here they are, then the estate behind them.`, allSrc),
  S('ed2-asksmap', 8, 'Where the asks live', `Each light is an ask, placed where it lives in your estate. They are ordered by how much each answer unblocks, not by priority.`, [...new Set(waiting.flatMap((w) => w.src || []))]),
  ...(top.some((w) => /sign/i.test(`${w.kind || ''} ${w.what || ''}`)) || signN ? [{ ...S('ed2-sign', 6, 'What signing does', `${plural(signN, 'ask')} ${signN === 1 ? 'is' : 'are'} to watch and sign. Signing is your yes to one exact version; until then, nothing is posted.`, []), sources: [{ title: 'Creative direction v0.2, sections 3 and 6', url: 'https://github.com/SovereignWebsite/Site__Agent__Creative-Director/blob/dev/site/factory/dinis-cruz/cl-1/creative-direction.md' }] }] : []),
  ...top.flatMap((w, i) => SPLIT ? [
    { ...S('ed2-asks', AB, `Ask ${i + 1}`, sayA(w, i), w.src || []), id: `ed2-asks-${i + 1}`, span: [i * ACARD + 0.01, i * ACARD + AB] },
    { ...S('ed2-asks', ACARD - AB, `Ask ${i + 1}, what it holds`, sayB(w), w.src || []), id: `ed2-asks-${i + 1}b`, span: [i * ACARD + AB, (i + 1) * ACARD - 0.01] },
  ] : [{ ...S('ed2-asks', ACARD, `Ask ${i + 1}`, sayFull(w, i), w.src || []), id: `ed2-asks-${i + 1}`, span: [i * ACARD + 0.01, (i + 1) * ACARD - 0.01] }]),
  ...rest.map((w, j) => ({ ...S('ed2-asksrun', RUN, `Ask ${FULL + j + 1}`, sayRun(w, FULL + j), w.src || []), id: `ed2-asksrun-${FULL + j + 1}`, span: [j * RUN + 0.01, (j + 1) * RUN - 0.01] })),
  S('ed2-estate', 10, 'The estate', RUN === 4 ? `Behind them: ${plural(accounts.length, 'account')}, ${plural(D.agents?.total, 'agent')}, ${plural(D.sessions?.total, 'session')}, ${plural(cells.length, 'cell')}, ${plural(D.repositories?.total, 'repository', 'repositories')} and ${plural(D.schedules?.total, 'written schedule')}.` : `${rest.length ? 'Every ask has its detail on the debrief page. ' : ''}Behind them: ${plural(accounts.length, 'account')}, ${plural(D.agents?.total, 'agent')}, ${plural(cells.length, 'cell')} and ${plural(D.repositories?.total, 'repository', 'repositories')}. Agents name ${fmt(D.sessions?.total)} sessions; ${fmt(D.sessions?.active)} say they are active.`, [...new Set([...accounts.flatMap((a) => a.src || []), ...(D.agents?.src || []), ...(D.repositories?.src || []), ...(RUN === 4 ? D.schedules?.src || [] : [])])]),
  S('ed2-films', 6, 'The films', films.length ? `The cells list ${plural(films.length, 'film')} in ${plural(filmVersions, 'version')}.` : 'No cell lists a film yet.', [...new Set(cells.flatMap((c) => c.src || []))]),
  S('ed2-pulse', 6, 'The last days', days.length ? `${plural(sum(days, 'commits'), 'commit')} since ${new Date(days[0].date + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}` + (busiest ? `; the busiest day was ${new Date(busiest.date + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })}.` : '.') : 'No activity was read for these days.', D.activity?.src),
  ...(RUN === 4 ? [] : [S('ed2-clocks', 5, 'The schedules', `${plural(D.schedules?.total, 'schedule')} ${n(D.schedules?.total) === 1 ? 'is' : 'are'} written down${noWake.length ? `; ${fmt(noWake.length)} ${noWake.length === 1 ? 'account' : 'accounts'} with agents ${noWake.length === 1 ? 'writes' : 'write'} none` : ''}.`, D.schedules?.src)]),
  { ...S('ed2-end', 7, 'End card', `${plural(waiting.length, 'ask')} need you. The detail, with every link, is on the debrief page.`, []), ...(SPLIT ? { no_label: true } : {}) },
];
const scenes = visual ? visualScenes : textScenes;
// --voice <dir>: voice clips made for this version (clips.json of {id, audio, lead, tail, seconds}); each scene takes its
// clip, and its length becomes the clip's (lead + clip + tail), never shorter than 0.6 of the picture's own length.
const voiceDir = opt('--voice', null) ? resolve(root, opt('--voice')) : null, clipsOf = {};
if (voiceDir) for (const c of JSON.parse(readFileSync(join(voiceDir, 'clips.json'), 'utf8'))) clipsOf[c.id] = c;
for (const sc of scenes) { const c = clipsOf[sc.id]; if (!c) continue; sc.audio = c.audio; sc.lead = c.lead; sc.tail = c.tail; sc.seconds = Math.round(Math.max(c.seconds, sc.seconds * (SPLIT ? 0.3 : /^ed2-asks-/.test(sc.id) ? 0.95 : 0.6)) * 100) / 100; } // from v0.15 the voice sets the length (no dead air); before, the full asks kept about their designed 16 s // the full asks keep about their designed 16 s, so the footer is up long enough (audience panel, v0.12)
const voiced = scenes.some((x) => x.audio);
// voice and words must agree: every number in a voiced scene's caption must be spoken in its clip's script (clips.json "say")
if (voiceDir) { const nums = (t) => (String(t).replace(/\u2024/g, '.').match(/\d[\d,]*/g) || []).map((x) => x.replace(/,/g, '')).filter((x) => x.length > 1).sort().join(' ');
  const bad = scenes.filter((sc) => clipsOf[sc.id]?.say && nums(sc.narration) !== nums(clipsOf[sc.id].say.replace(/four thousand, nine hundred and eight/i, '4908').replace(/four thousand, eight hundred and eighteen/i, '4818').replace(/fourteen nineteen/i, '14:19').replace(/four fifty-one/i, '04:51')));
  if (bad.length) console.warn('voice and caption numbers differ in: ' + bad.map((x) => x.id).join(', ') + ' (re-voice these lines)'); }
const total = scenes.reduce((s, x) => s + x.seconds, 0);
const vdir = join(root, 'site/video', version), base = `/video/${version}/`;
const production = {
  id: 'estate-debrief', version, player: 2, title: 'Estate debrief', theme: 'navy', format: { w: 1280, h: 720 },
  label: voiced ? 'Voice made by AI · sources on the page' : 'Made by AI agents · no voice · sources on the page',
  ...(voiced ? { voice: { made_by_ai: true, provider: 'Mistral', model: 'voxtral-mini-tts-3', voice: 'voice_3150 (a stock preset)', speed: 1.1, made_by: 'cl-1.productions.sovereign-creation, from this cell\'s script', checked: 'machine transcript; a person listens once before approval' } } : {}), brand_logo: `${base}assets/brand/sws-wordmark-navy.svg`, brand_corner: true,
  captions_in_frame: true, studio_line: false, label_end_only: SPLIT, // v0.15: the label once, at the end (Dinis: 'we can include that at the end, in the credits')
  // v0.2: the pill wholly above the bottom fifth (creative director), the words band below it, scenes above both (kit F.bottom)
  safe_area: { scale: 1, top: 0, captions: 0.86, label: 0.68, landscape: { captions: 0.9, label: 0.7 } },
  from: { what: 'The brief, from Dinis Cruz\'s words of 30 Nov 2026', page: 'https://github.com/SovereignWebsite/Site__Agent__Maestro__Claude__1/blob/dev/site/factory/dinis-cruz/cl-1/studio/estate-debrief-brief.md' },
  data: { file: 'estate.json', read_at: D.read_at, schema: D.schema }, scenes,
};

// ---- page shell: the site's own head, styles and footer, with this page's title, words and address
const shell = readFileSync(join(root, 'tools/film/shell.html'), 'utf8');
function page({ path, title, description, body, head = '', scripts = '' }) {
  let h = shell.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*"/g, `$1${esc(description)}"`)
    .replace(/(<meta (?:property|name)="(?:og:title|twitter:title)" content=")[^"]*"/g, `$1${esc(title)}"`)
    .replace(/(<meta property="og:url" content=")[^"]*"/, `$1${SITE}${path}"`).replace(/(<link rel="canonical" href=")[^"]*"/, `$1${SITE}${path}"`)
    .replace('</style>', `</style>\n${head}`);
  h = h.replace(/<main id="main">[\s\S]*?<footer>/, `<main id="main">\n${body}\n<footer>`).replace('</body>', `${scripts}</body>`);
  const own = '<a href="/video/">The film</a>\n    <a href="/debrief/">The debrief</a>\n    ';
  return h.replace('<nav class="own" aria-label="This site">\n    ', `<nav class="own" aria-label="This site">\n    ${own}`);
}
const STYLE = `<style>
main{max-width:60rem}.wide{max-width:60rem}
.fb{margin:.6rem 0 0;border:1px solid var(--line);border-radius:10px;padding:.5rem .8rem}.fb summary{cursor:pointer;font-weight:600}.fb-form{display:grid;gap:.4rem;margin-top:.5rem}.fb-form textarea{width:100%;box-sizing:border-box;font:inherit;color:var(--fg);background:transparent;border:1px solid var(--line);border-radius:8px;padding:.5rem}.fb-form button{justify-self:start;font:inherit;padding:.35rem .9rem;border-radius:8px;border:1px solid var(--line);cursor:pointer}.fb-help,.fb-status{margin:0;color:var(--muted);font-size:.9rem}
.lede{font-size:1.1rem;color:var(--fg)}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:.8rem;margin:1.2rem 0;padding:0;list-style:none}
.stats li{border:1px solid var(--line);border-radius:10px;padding:.7rem .9rem;margin:0}.stats b{display:block;font-size:2rem;line-height:1.1;color:var(--fg)}.stats span{color:var(--muted);font-size:.9rem}
.chart{width:100%;height:auto;max-width:44rem;display:block;margin:.6rem 0 1rem}.chart text{fill:var(--fg);font:13px system-ui,sans-serif}.chart .dim{fill:var(--muted)}
.chart .bar{fill:var(--accent)}.chart .hi{fill:#b37800}.chart .alt{fill:#2f7f9a}
@media (prefers-color-scheme:dark){.chart .hi{fill:#ffc857}.chart .alt{fill:#5fd0c5}}
.tbl{overflow-x:auto}table{border-collapse:collapse;font-size:.92rem;margin:.6rem 0 1rem;width:100%}th,td{border:1px solid var(--line);padding:.35rem .55rem;text-align:left;vertical-align:top;color:var(--fg)}th{font-weight:700}td.num,th.num{text-align:right;font-variant-numeric:tabular-nums}
.src{font-size:.85rem;color:var(--muted)}.src a{overflow-wrap:anywhere}
ol.wait li{margin:.6rem 0;color:var(--fg)}ol.wait .who{display:block;font-size:.88rem;color:var(--muted)}
.versions li{color:var(--fg)}
.ask{border:1px solid var(--line);border-radius:10px;padding:.2rem 1rem .6rem;margin:1rem 0}.ask h3{margin:.6rem 0 .1rem;font-size:1.1rem}.ask .who{font-size:.9rem;margin:0 0 .4rem}
.ask dl{display:grid;grid-template-columns:8.5rem 1fr;gap:.25rem .8rem;margin:0}.ask dt{font-weight:700;color:var(--fg)}.ask dd{margin:0;color:var(--fg)}.ask dd ul{margin:0;padding-left:1.1rem}.nw{color:var(--muted);font-style:italic}
@media (max-width:40rem){.ask dl{grid-template-columns:1fr}.ask dd{margin-bottom:.4rem}}
/* v0.3, phone width: the nav keeps each link whole, the version bar clears the menu, wide tables scroll instead of breaking words */
.own{flex-wrap:wrap;gap:.3rem 1.1rem}.own a{white-space:nowrap}
.family-credit{top:var(--family-top,1.9rem)}
.tbl table{min-width:34rem}.tbl th a,.tbl td{overflow-wrap:normal;word-break:normal}
</style>`;

// ---- the film's version page and the live /video/ page
function playerBlock(v, title) {
  return `<section class="player" data-player data-src="/video/${v}/scenes.json" tabindex="0" aria-label="Player: ${esc(title)}">
<div class="stage"><canvas width="1280" height="720" role="img" aria-label="An animation of ${scenes.length} scenes. Everything it shows and says is in the transcript below."></canvas></div>
<p class="cap" data-role="caption" aria-hidden="true"></p>
<div class="bar" role="group" aria-label="Player controls">
<button type="button" class="primary" data-act="play" aria-pressed="false">Play</button>
<button type="button" data-act="prev">Previous scene</button>
<button type="button" data-act="next">Next scene</button>
<label class="vh" for="seek-${v.replace('.', '-')}">Position in the film</label><input id="seek-${v.replace('.', '-')}" type="range" min="0" max="${total}" step="0.1" value="0" data-role="seek">
<output data-role="time" for="seek-${v.replace('.', '-')}">0:00 / ${Math.floor(total / 60)}:${String(Math.round(total % 60)).padStart(2, '0')}</output>
<button type="button" data-act="format">Portrait 9:16</button>
<button type="button" data-act="full">Full screen</button>
</div>
<p data-role="status" role="status"></p>
<div data-role="tele" hidden><div data-role="script"></div></div>
<div data-role="out"></div>
</section>`;
}
const transcript = `<h2 id="transcript">Transcript and sources</h2>\n<ol class="transcript">\n${scenes.map((s) => `<li><strong>${esc(s.title)}</strong> (${s.seconds} s). ${esc(s.narration)}${s.sources.length ? `<span class="src">Sources: ${s.sources.slice(0, 6).map((x) => (x.url ? `<a href="${esc(x.url)}">${esc(x.title)}</a>` : esc(x.title))).join(', ')}${s.sources.length > 6 ? `, and ${s.sources.length - 6} more on the debrief page` : ''}</span>` : ''}</li>`).join('\n')}\n</ol>`;

const versionsFile = join(root, 'site/video/versions.json');
const versions = existsSync(versionsFile) ? JSON.parse(readFileSync(versionsFile, 'utf8')) : [];
if (existsSync(vdir) && !force) { console.error(`${version} exists: earlier versions are kept as they were. Use a new version, or --force to rebuild it.`); process.exit(1); }

mkdirSync(join(vdir, 'lab'), { recursive: true });
cpSync(join(root, 'tools/film/assets'), join(vdir, 'assets'), { recursive: true });
if (voiceDir) cpSync(join(voiceDir, 'audio'), join(vdir, 'audio'), { recursive: true });
for (const id of readdirSync(join(root, 'tools/film/lab'))) if (statSync(join(root, 'tools/film/lab', id)).isDirectory()) cpSync(join(root, 'tools/film/lab', id), join(vdir, 'lab', id), { recursive: true });
writeFileSync(join(vdir, 'estate.json'), raw);
writeFileSync(join(vdir, 'scenes.json'), JSON.stringify(production, null, 1) + '\n');
// captions as an SRT file (cl-1.distribution: captions in a separate file per cut), timed the way player2.js splits them
{ const ts = (x) => { const ms = Math.round(x * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`; };
  const cues = []; let t0 = 0;
  for (const sc of scenes) { const parts = (sc.narration || '').match(/[^.!?]+[.!?]+["”]?|[^.!?]+$/g) || []; const len = parts.reduce((a, x) => a + x.length, 0) || 1, span = Math.max(0.5, sc.seconds - (sc.tail ?? 0.5)); let t = t0;
    for (const x of parts) { const d = span * x.length / len; cues.push([t, t + d, x.trim().replace(/․/g, '.')]); t += d; } t0 += sc.seconds; }
  writeFileSync(join(vdir, 'captions.srt'), cues.map(([a, b2, x], i) => `${i + 1}\n${ts(a)} --> ${ts(b2)}\n${x}\n`).join('\n')); }
const vtitle = `Estate debrief, film ${version}`, vdesc = `Version ${version} of the estate debrief film: ${scenes.length} scenes, ${Math.round(total)} seconds, every figure read from the data of ${String(D.read_at || '').slice(0, 10)}.`;
const vbody = (live) => `<div class="mark">Estate debrief · the film</div>
<h1>${live ? 'The film' : `The film, ${version}`}</h1>
<p class="lede">${esc(scenes[0].narration)}</p>
<p>Version ${version}${live ? ' (the latest)' : ''}, data read ${esc(readNice)}. ${voiced ? 'It plays in your browser with an AI voice (press Play for sound) and the words on screen.' : 'It plays in your browser, silent with the words on screen; no voice yet.'} In review: not yet approved by Dinis Cruz.</p>
${playerBlock(version, vtitle)}
<p>The same story as a page, with every link: <a href="/debrief/">the debrief</a>. The data: <a href="/video/${version}/estate.json">estate.json for this version</a>.</p>
${live ? '<h2>Versions</h2>\n<ul class="versions">\n' + [{ version, date: new Date().toISOString().slice(0, 16).replace('T', ' '), note }, ...versions.filter((x) => x.version !== version)].map((x) => `<li><a href="/video/${x.version}/">${x.version}</a>, ${esc(x.date)} UTC${x.note ? `: ${esc(x.note)}` : ''}</li>`).join('\n') + '\n</ul>' : ''}
${transcript}`;
const scripts = `<script type="module" src="/video/${version}/assets/player2.js"></script>\n`, phead = `<link rel="stylesheet" href="/video/${version}/assets/player.css">\n${STYLE}`;
writeFileSync(join(vdir, 'index.html'), page({ path: `/video/${version}/`, title: vtitle, description: vdesc, body: vbody(false), head: phead, scripts }));
writeFileSync(join(root, 'site/video/index.html'), page({ path: '/video/', title: 'The film: Estate debrief', description: vdesc, body: vbody(true), head: phead, scripts }));
const nv = [{ version, date: new Date().toISOString().slice(0, 16).replace('T', ' '), note }, ...versions.filter((x) => x.version !== version)];
writeFileSync(versionsFile, JSON.stringify(nv, null, 1) + '\n');

// ---- the debrief page: inline SVG charts (no script), tables, sources, and what needs Dinis today
function hbars(rows, { w = 640, row = 26, label = 170 } = {}) {
  const max = Math.max(1, ...rows.map((r) => r.value || 0)), h = rows.length * row + 8;
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(rows.map((r) => `${r.label}: ${fmt(r.value)}`).join('; '))}">${rows.map((r, i) => { const bw = ((w - label - 60) * (r.value || 0)) / max, y = i * row + 4; return `<text x="0" y="${y + row * 0.62}">${esc(String(r.label).slice(0, 26))}</text><rect class="${i === 0 ? 'hi' : 'bar'}" x="${label}" y="${y + 4}" width="${bw.toFixed(1)}" height="${row - 9}" rx="3"/><text x="${(label + bw + 6).toFixed(1)}" y="${y + row * 0.62}">${fmt(r.value)}</text>`; }).join('')}</svg>`;
}
function columns(ds) {
  const w = 640, h = 220, pad = 30, max = Math.max(1, ...ds.map((d) => d.commits || 0)), cw = (w - pad) / Math.max(1, ds.length);
  return `<svg class="chart" viewBox="0 0 ${w} ${h + 40}" role="img" aria-label="Commits per day: ${esc(ds.map((d) => `${day(d.date)} ${fmt(d.commits)}`).join('; '))}">${ds.map((d, i) => { const bh = (h - 30) * (d.commits || 0) / max, x = pad + i * cw; return `<rect class="bar" x="${(x + cw * 0.15).toFixed(1)}" y="${(h - bh).toFixed(1)}" width="${(cw * 0.7).toFixed(1)}" height="${bh.toFixed(1)}" rx="3"/><text x="${(x + cw / 2).toFixed(1)}" y="${(h - bh - 6).toFixed(1)}" text-anchor="middle">${fmt(d.commits)}</text><text class="dim" x="${(x + cw / 2).toFixed(1)}" y="${h + 18}" text-anchor="middle">${esc(day(d.date).split(' ').slice(0, 2).join(' '))}</text>`; }).join('')}</svg>`;
}
// "Act here": a live page is linked; a file in another repository is named by its repository only (no path), since some of
// those files hold session URLs and trigger ids (cl-1.critic, 30 Nov)
const actHere = (u) => { if (!u) return null; const g = String(u).match(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/(blob|tree|raw)\//); return g ? `in ${esc(g[1])}, in its agent's own session` : link(u, String(u).replace(/^https:\/\//, '')); };
// Dinis, about 15:38 UTC 30 Nov (relayed by cl-1.maestro): "when referencing an agent, can you put the link to the actual
// session, since those sessions are only available to the correct logged in session". His one exception to the never-list:
// session links of the agents named in an ask, in waiting_on_dinis[].agents[].session_url and on this page only.
const SESS = /^https:\/\/claude\.ai\/code\/session_[A-Za-z0-9]+$/;
const agentsLine = (w) => { const a = (w.agents || []).filter((x) => x && x.agent); if (!a.length) return null;
  return a.map((x) => `${esc(x.agent)}: ${x.session_url && SESS.test(x.session_url) ? `<a class="sess" href="${esc(x.session_url)}">open its session</a> <span class="nw">(opens only when you are signed in to its account)</span>` : '<span class="nw">session not published</span>'}`).join('<br>'); };
// a feedback box per ask (Dinis's "even better", 30 Nov): sealed in the browser to cl-1.maestro's lane (site/assets/feedback.js)
const fbBox = (w, i) => { const ag = w.who || (w.blocks && (w.blocks.who || [])[0]) || ''; const acc = accounts.find((a) => a.id === String(ag).split('.')[0]);
  const ses = ((w.agents || []).find((x) => x.agent === ag) || {}).session_url; const sOk = ses && SESS.test(ses) ? ses : '';
  return `<details class="fb" data-ask-num="${i + 1}" data-ask-id="${esc(w.id || `ask-${i + 1}`)}" data-ask-title="${esc(w.title || w.what || '')}" data-account="${esc(acc ? acc.label || acc.id : '')}" data-agent="${esc(ag)}" data-session="${esc(sOk)}"><summary>Send feedback for ${esc(ag || 'this agent')}, via Dinis's maestro</summary><p class="fb-nojs">This needs JavaScript in your browser.</p></details>`; };
const srcLine = (ids) => { const s = sourcesOf(ids); return s.length ? `<p class="src">Source: ${s.map((x) => link(x.url, x.title)).join(', ')}</p>` : ''; };
const hasExc = existsSync(join(dirname(dataPath), 'excluded.md'));
const link = (u, t) => (u && /^https:\/\//.test(u) ? `<a href="${esc(u)}">${esc(t)}</a>` : esc(t));
const NWh = '<span class="nw">not written</span>';
const fld = (label, v) => `<dt>${label}</dt><dd>${v == null || String(v).trim() === '' ? NWh : v}</dd>`;
const askSections = `<p>${esc(D.waiting_order ? String(D.waiting_order).replace(/^./, (x) => x.toUpperCase()).replace(/\.?$/, '.') : 'In the order the sources give.')} Each ask has what you need to decide; a field the sources do not give says "not written".${signN ? ` Signing is your yes to one exact version: only then may it say "Approved by Dinis Cruz", and only then may it be posted (<a href="https://github.com/SovereignWebsite/Site__Agent__Creative-Director/blob/dev/site/factory/dinis-cruz/cl-1/creative-direction.md">creative direction v0.2</a>).` : ''}</p>\n` + waiting.map((w, i) => {
  const r = w.recommendation && w.recommendation.choice ? w.recommendation : null, b = w.blocks || {}, who = (b.who || []).filter(Boolean);
  const opts = (w.options || []).filter(Boolean);
  return `<section class="ask" aria-labelledby="ask-${i + 1}"><h3 id="ask-${i + 1}">${i + 1}. ${esc(w.title || w.what)}</h3>
<p class="who">${esc(w.kind || 'ask')}${w.from ? ` · from the ${esc(w.from)}` : ''}${w.who ? ` · asked by ${esc(w.who)}` : ''}</p>
<dl>${fld('The ask', esc(w.what))}${fld('What it is', w.context && esc(w.context))}${fld('Why you', w.why_dinis && esc(w.why_dinis))}
${fld('Options', opts.length ? `<ul>${opts.map((o) => `<li>${esc(o.choice)}${o.then ? `: ${/^our reading:/i.test(String(o.then)) ? '(our reading) ' : ''}then ${esc(String(o.then).replace(/^our reading:\s*/i, '').replace(/^then\s+/i, '').replace(/^([A-Z])(?=[a-z])/, (m) => m.toLowerCase()))}` : ''}${r && String(o.choice).toLowerCase().trim() === String(r.choice).toLowerCase().trim() ? ' <strong>(recommended)</strong>' : ''}</li>`).join('')}</ul>` : null)}
${fld('Advice', r ? `${esc(r.by || 'The team')} recommends: ${esc(r.choice)}${r.why ? `, because ${esc(String(r.why).replace(/^because\s+/i, ''))}` : ''}.` : 'No recommendation written.')}
${fld('Blocks', b.what ? `${esc(b.what)}${who.length ? ` (${esc(who.join(', '))})` : ''}` : null)}${fld('Waiting since', (b.since || w.since) && esc(day(b.since || w.since)))}${fld('Takes', w.time_to_act && esc(w.time_to_act))}
${fld('Agents', agentsLine(w))}${fld('Act here', actHere(w.act_link || w.link))}</dl>${fbBox(w, i)}</section>`; }).join('\n');
const debriefLede = `${plural(waiting.length, 'ask')} wait on you today` + (() => { const by = byStatus(waiting, 'from').filter(([k]) => k !== 'unknown'); return by.length ? `, from ${list(by.map(([k, v]) => `${k === 'maestro note' ? "the maestros' notes" : 'the ' + k} (${fmt(v)})`))}` : ''; })() + `. Behind them: ${plural(accounts.length, 'account')}, ${plural(cells.length, 'cell')}, ${plural(D.agents?.total, 'agent')} and ${plural(D.repositories?.total, 'repository', 'repositories')}.`;
const dbody = `<div class="mark">Estate debrief · the written debrief</div>
<h1>The estate at ${esc(readNice)}</h1>
<p class="lede">${esc(debriefLede)}</p>
<p>Read from public GitHub at ${esc(readNice)}, from ${plural((D.sources || []).length, 'source file')}. Every figure here comes from <a href="/data/estate.json">estate.json</a>, made by cl-1.data-analyst; ${hasExc ? 'what was left out on purpose, by kind, is in <a href="/data/excluded.md">excluded.md</a>.' : 'what was left out on purpose is listed by kind in the data.'} The film tells the same story: <a href="/video/">watch it</a>.</p>
<ul class="stats">
<li><b>${fmt(accounts.length)}</b><span>accounts</span></li><li><b>${fmt(cells.length)}</b><span>cells</span></li><li><b>${fmt(D.agents?.total)}</b><span>agents</span></li>
<li><b>${fmt(D.sessions?.total)}</b><span>sessions described</span></li><li><b>${fmt(D.schedules?.total)}</b><span>schedules</span></li><li><b>${fmt(D.repositories?.total)}</b><span>repositories</span></li>
</ul>
<h2 id="needs">What needs Dinis today</h2>
${waiting.length ? askSections : '<p>Nothing waits on you today.</p>'}
${srcLine([...new Set(waiting.flatMap((w) => w.src || []))])}
<h2 id="accounts">Each account and what it runs</h2>
<div class="tbl" tabindex="0" role="region" aria-label="Accounts, scrolls sideways"><table><thead><tr><th scope="col">Account</th><th scope="col">What it runs</th><th scope="col" class="num">Agents</th><th scope="col" class="num">Cells</th><th scope="col" class="num">Sessions</th><th scope="col" class="num">Schedules</th></tr></thead><tbody>
${accounts.map((a) => `<tr><th scope="row">${esc(a.label || a.id)}</th><td>${esc(a.role || '')}</td><td class="num">${fmt(a.agents)}</td><td class="num">${fmt(a.cells)}</td><td class="num">${fmt(a.sessions)}</td><td class="num">${n(a.schedules) > 0 ? fmt(a.schedules) : 'not written'}</td></tr>`).join('\n')}
</tbody></table></div>
${srcLine([...new Set(accounts.flatMap((a) => a.src || []))])}
<h2 id="cells">The cells and their films</h2>
<p>${esc(said('ed-cells'))} ${esc(said('ed-films'))} These counts are only as current as each cell's own files; a version a cell has made but not yet listed is not counted. The activity section's "film versions" is a different count: versions recorded per day in the window, across the Studio and the cells.</p>
<div class="tbl" tabindex="0" role="region" aria-label="Cells and films, scrolls sideways"><table><thead><tr><th scope="col">Cell</th><th scope="col">Status</th><th scope="col">Started</th><th scope="col">Films</th></tr></thead><tbody>
${cells.map((c) => `<tr><th scope="row">${link(c.address, c.title || c.name)}</th><td>${esc(c.phase || '')}${c.phase && c.status && c.status !== c.phase ? ` (${esc(c.status)})` : esc(c.phase ? '' : c.status || 'n/a')}</td><td>${esc(c.started || '')}</td><td>${films.filter((f) => f.cell === (c.title || c.name)).map((f) => `${esc(f.title)}: ${esc(f.version || '')}, ${plural(f.versions, 'version')} (${esc(f.status || 'n/a')})`).join('; ') || 'none yet'}</td></tr>`).join('\n')}
</tbody></table></div>
${srcLine([...new Set(cells.flatMap((c) => c.src || []))])}
<h2 id="agents">The agents by team</h2>
<p>${esc(said('ed-agents'))}</p>
${hbars(teams.map((t) => ({ label: t.team, value: t.count })))}
${families && teamsRaw.some((t) => t.team !== t.family) ? `<details><summary>All ${teamsRaw.length} teams</summary>${hbars(teamsRaw.map((t) => ({ label: t.team, value: t.count })), { label: 200 })}</details>` : ''}
${unknownAgents ? `<p class="src">${plural(unknownAgents, 'agent')} ${unknownAgents === 1 ? 'has' : 'have'} a public area that names no account, so ${unknownAgents === 1 ? 'it counts' : 'they count'} in the total but in no account's row.</p>` : ''}
${srcLine(D.agents?.src)}
<h2 id="sessions">Sessions and schedules</h2>
<p>${esc(said('ed-sessions'))}${D.sessions?.how_counted ? ` How counted: ${esc(D.sessions.how_counted)}` : ''}</p>
${srcLine(D.sessions?.src)}
<p>${esc(said('ed-schedules'))}${D.schedules?.how_counted ? ` How counted: ${esc(D.schedules.how_counted)}` : ''}</p>
${rhythms.length ? hbars(rhythms.map((r) => ({ label: r.rhythm, value: r.count }))) : ''}
${srcLine(D.schedules?.src)}
<h2 id="repositories">The repositories by kind</h2>
<p>${esc(said('ed-repos'))}</p>
${hbars(kinds.map((k) => ({ label: k.kind, value: k.count })))}
${srcLine(D.repositories?.src)}
<h2 id="activity">The last days</h2>
<p>${esc(said('ed-activity'))}${D.activity?.note ? ` How counted: ${esc(D.activity.note)}` : ''}</p>
${days.length ? columns(days) : ''}
${days.length ? `<div class="tbl" tabindex="0" role="region" aria-label="Activity per day, scrolls sideways"><table><thead><tr><th scope="col">Day</th><th scope="col" class="num">Commits</th><th scope="col" class="num">Cells started</th><th scope="col" class="num">Film versions</th></tr></thead><tbody>\n${days.map((d) => `<tr><th scope="row">${esc(day(d.date))}</th><td class="num">${fmt(d.commits)}</td><td class="num">${fmt(d.cells_started)}</td><td class="num">${fmt(d.film_versions)}</td></tr>`).join('\n')}\n</tbody></table></div>` : ''}
${(D.activity?.top_repos || []).length ? `<h3>Busiest repositories</h3>${hbars(D.activity.top_repos.slice(0, 8).map((r) => ({ label: String(r.repo).replace(/^SovereignWebsite\//, ''), value: r.commits })), { label: 260 })}` : ''}
${(D.activity?.top_agents || []).length ? `<h3>Busiest agents</h3>${hbars(D.activity.top_agents.slice(0, 8).map((r) => ({ label: r.agent, value: r.commits })), { label: 260 })}` : ''}
${srcLine(D.activity?.src)}
<h2 id="sources">Sources</h2>
<ol class="src">\n${(D.sources || []).map((s) => `<li>${link(srcUrl(s), `${s.repo || ''} ${s.path || ''}`.trim())}${s.commit ? ` at ${esc(String(s.commit).slice(0, 7))}` : ''}</li>`).join('\n')}\n</ol>
<p class="src">Built by cl-1.productions.estate-debrief from the data with tools/build-film.mjs, film ${version}. Made by AI agents of Sovereign Web Studio; not yet approved by Dinis Cruz.</p>`;
mkdirSync(join(root, 'site/debrief'), { recursive: true });
writeFileSync(join(root, 'site/debrief/index.html'), page({ path: '/debrief/', title: 'The debrief: Estate debrief', description: `The estate on ${String(D.read_at || '').slice(0, 10)}: ${scenes[0].narration}`, body: dbody, head: STYLE + `<meta name="site-version" content="${esc(version)}">\n<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; connect-src https://promptugal.news https://dev.send.sgraph.ai; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'none'">\n`, scripts: '<script src="/assets/feedback.js" defer></script>\n' }));
mkdirSync(join(root, 'site/data'), { recursive: true });
writeFileSync(join(root, 'site/data/estate.json'), raw);
const exc = join(dirname(dataPath), 'excluded.md'); if (existsSync(exc)) writeFileSync(join(root, 'site/data/excluded.md'), readFileSync(exc));

// ---- no links into other repositories' files (tools/unlink-sources.mjs)
for (const f of [join(vdir, 'estate.json'), join(vdir, 'scenes.json'), join(vdir, 'index.html'), join(root, 'site/video/index.html'), join(root, 'site/debrief/index.html'), join(root, 'site/data/estate.json')]) unlinkFile(f);
// ---- check every file this build wrote against the never-list too
const out = [join(vdir, 'scenes.json'), join(vdir, 'index.html'), join(root, 'site/video/index.html'), join(root, 'site/debrief/index.html')];
const late = out.flatMap((f) => scan(readFileSync(f, 'utf8'), f.slice(root.length + 1)));
if (late.length) { console.error('Never-list check failed on the output (remove the files before committing):\n ' + late.join('\n ')); process.exit(1); }
for (const c of curated) console.log('curated: ' + c);
console.log(`Built ${version}: ${scenes.length} scenes, ${Math.round(total)} s; /video/, /video/${version}/, /debrief/, /data/estate.json.`);
