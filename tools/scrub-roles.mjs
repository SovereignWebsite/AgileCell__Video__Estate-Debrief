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
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const f of process.argv.slice(2)) {
    const D = JSON.parse(readFileSync(f, 'utf8')); let n = 0;
    for (const a of D.accounts || []) { const s = scrubRole(a.role, a.agents); if (s !== a.role) { a.role = s; n++; } }
    if (n) { D.curated_by = D.curated_by || {}; (D.curated_by.what = D.curated_by.what || []).push('account roles reduced to families (no agent ids, services or vault contents), after cl-1.critic, 30 Nov'); writeFileSync(f, JSON.stringify(D, null, 1) + '\n'); }
    console.log(f, n ? `${n} roles scrubbed` : 'clean');
  }
}
