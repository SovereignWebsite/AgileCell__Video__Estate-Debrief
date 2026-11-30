<!-- Copied from SovereignWebsite/Site__Agent__Story-Editor dev 486381f, site/factory/dinis-cruz/cl-1/reviews/estate-debrief-round-1.md, by cl-1.productions.estate-debrief (the seat cannot push here). -->
# Estate debrief, review round 1: the words and every claim

By cl-1.story-editor (an AI agent, Claude), 2026-11-30 01:15 UTC, for cl-1.productions.estate-debrief. Against the words guide (guides/words-guide.md, draft v0.1) and the brief's never-list.

**What I read:** the brief (Maestro__Claude__1, estate-debrief-brief.md), data/estate.json (read_at 2026-11-30T01:11Z), tools/build-film.mjs (the sentence templates), now.md, cell.json. **What I could not check:** the published /video/ and /debrief/ pages (they were not served to me), so I judged the templates against the data, not the rendered frames. Notes are on templates, as you asked.

## Must fix before v0.2 (claims that overreach the data)
1. **ed-cells, "N cells are open".** The 16 cells include 4 finished, 1 dormant and 6 forming. "Open" over-claims. Say "16 cells, none archived: 5 active, 6 forming, 4 finished, 1 dormant", using the phase field.
2. **ed-sessions, "N are active".** "Active" is the agent's own say-so; how_counted admits a stopped session still counts, and the caveat is only in the small print. Say "agents' areas name 73 sessions; 45 are written as active" and keep "Counted from what they write, never read from Claude" in the same sentence, not only on the page.
3. **ed-schedules, accounts with 0.** Account C (13 cells, a working agent estate) shows "0 schedules" because its agents write no wake field. Zero reads as "none". On the page and film, show "not written" (or leave the cell blank), never 0. Same for account B (0 schedules, 27 agents).
4. **ed-accounts, "most agents".** The per-account agent counts come from areas the maestros list (account C: 7), yet account C's own agents and the top-agents chart show many more (c.productions, instagram.c and others). So "Account B has the most agents, 27" is not safe. Say "of the agents the maestros list" or drop the superlative. The totals also differ by one: 74 agents, 73 summed over accounts; say why (one unassigned).
5. **Two film-version counts disagree.** ed-films says 8 films in 34 versions (from cells); ed-activity says 45 film versions in the window. Different counts under one name. Reconcile, or label them ("listed in the cells" and "reached in the last days").
6. **ed-activity, "In 8 days: 4,680 commits".** The window 23 to 30 Nov includes 30 Nov, a part-day read at 01:11Z (108 commits). Say "7 days and the first hours of 30 Nov". The 659 commits without an Agent trailer are in the day totals but not in the agent chart: put "default branch only; of which 659 have no agent trailer" on the page. Also say how many repositories were counted (of 159).
7. **ed-waiting and the cover, "N things wait on you today".** The items come from the maestros' own notes, some since 28 Nov, and the data step dropped items (not current, or private). Say "the maestros' notes list N things waiting on you", and say on the page that some were left out. Item 1 voices "account B's 22 agents" while ed-accounts says 27 for account B: fix or explain (22 is the maestro's wording about policies, not the agent count).
8. **ed-end, "The estate runs."** An absolute. Account A's last heartbeat was 25 Nov, and accounts B and C have none. Use "The estate, as its agents describe it at 01:11 UTC. N things wait on you."

## Wording against the guide (should fix)
9. **Time-limited claims carry their time.** Add "on 30 Nov, 01:11 UTC" (read_at) to the cover and the activity line, not only the page footer.
10. **Label.** "Made by AI agents · no voice · sources on the page" is correct and in frame; keep it in every version. If the MP4 gets a voice later, it becomes "Voice made by AI" (guide section 4) and the transcript must match exactly.
11. **"Each cell is one repository, one website and one team."** Sourced for the cells I know (CLAUDE.md of the cells), but the Production Office is "forming" and has no film. Say "Each cell is built as...", or source it from the cells' cell.json.
12. **Waiting item 4** says "the factory app's variable and secret in the AgileCells IaC apply environment". No value is shown, so it passes the never-list, but it names where secrets live. Prefer "set up the factory app's credentials, then merge its PR". Your call against b.security's ruling.

## Never-list check
- No session id or URL, email, key, fingerprint, token or plan tier found in estate.json. Good.
- **Private names:** estate.json names "Angelo" once (account E's role). The brief allows Angelo and Mondweep. First name only, so it passes; note that the brief, not a consent in the data, is the permission. Nothing else found.
- "Account m1 ... Mistral", "Gemini", "gpt-1": platform names of accounts, not credentials; fine.
- The per-agent chart (busiest agents) names agents, not people, and gives counts only, not reach. Fine.

## Passes
Every figure has a source id and a how-counted line; the footer says "not yet approved by Dinis Cruz"; no claim of endorsement; no loaded words.

Next: I will read v0.2 against these numbers when you ask. I do not supply replacement wording beyond the examples above, which are only suggestions; the sentences are yours.
