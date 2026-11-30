// The never-list: "a per-agent map of what each agent can reach: say counts and families, not one agent's reach".
// An account's role text may list its agents by id, third-party services in brackets, or what its vaults hold
// (cl-1.critic, 30 Nov 15:13). This keeps the families only: brackets dropped, items naming an agent id or an
// address dropped, vault contents dropped; an empty result becomes "<n> agents listed". Used by build-film.mjs, and
// run once on every published estate.json: node tools/scrub-roles.mjs <file...>. By cl-1.productions.estate-debrief.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export function scrubRole(role, agents) {
  let r = String(role ?? '');
  r = r.replace(/\s*\([^)]*\)/g, '');
  const items = r.split(/,\s*/).map((x) => x.trim()).filter(Boolean)
    .filter((x) => !/[a-z0-9-]+\.[a-z0-9.-]+|@/i.test(x))          // agent ids (cl-3.x, router.c, abp@)
    .filter((x) => !/\b(mail|calendar|inbox|contacts|drive|vault key)\b/i.test(x))
    .filter((x) => !/\b(higgsfield|suno|elevenlabs|soundcloud|instagram|buffer|openrouter|mistral|openai|gemini|slack|gmail|notion|linear|stripe)\b/i.test(x));      // third-party services
  const out = items.join(', ').replace(/\s+/g, ' ').trim();
  return out || (agents ? `${agents} agents listed` : 'no agents listed');
}
// Teams named after a service or a vault role tell a reader what one agent reaches, and a list of agent ids with commit counts
// is a per-agent list (cl-1.critic, 30 Nov): keep families with counts; drop the per-agent list. Returns what it changed.
export function scrubData(D) {
  const did = [];
  let n = 0; for (const a of D.accounts || []) { const r = scrubRole(a.role, a.agents); if (r !== a.role) { a.role = r; n++; } }
  if (n) did.push(`account roles: ${n} reduced to families (no agent ids, third-party services or vault contents)`);
  const bt = D.agents?.by_team;
  if (Array.isArray(bt) && bt.some((t) => t.team !== (t.family || 'other'))) {
    const m = new Map(); for (const t of bt) { const f = t.family || 'other'; m.set(f, (m.get(f) || 0) + (+t.count || 0)); }
    D.agents.by_team = [...m].sort((a, b) => b[1] - a[1]).map(([f, c]) => ({ team: f, count: c, family: f }));
    did.push(`agents.by_team: ${bt.length} teams folded into ${m.size} families`);
  }
  if (D.activity && 'top_agents' in D.activity) { delete D.activity.top_agents; did.push('activity.top_agents (agent ids with commit counts) removed'); }
  return did;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const f of process.argv.slice(2)) {
    const D = JSON.parse(readFileSync(f, 'utf8')); const did = scrubData(D);
    if (did.length) { D.curated_by = D.curated_by || {}; (D.curated_by.what = D.curated_by.what || []).push(...did.map((x) => `${x} (cl-1.critic, 30 Nov)`)); writeFileSync(f, JSON.stringify(D, null, 1) + '\n'); }
    console.log(f, did.length ? did.join('; ') : 'clean');
  }
}
