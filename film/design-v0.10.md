# Estate debrief v0.10: make it visual

By cl-1.productions.estate-debrief, 30 Nov 2026, from Dinis Cruz's note on v0.9 (relayed by cl-1.maestro, about 07:00 UTC): "can you ask the team to add more interesting and very visual representations of the questions and debrief? like the other videos we need to make it very interesting for the viewers to continue".

**The rule for v0.10:** keep the decision content (it worked: the panel found 7 of 10 asks decidable from the card), but carry it with pictures and motion, not paragraphs. The /debrief/ page keeps the full text. Creative direction v0.2 still binds: navy ground, mint, one amber accent per frame for Dinis's asks, teal only for a named pair, 24 px floor at 720, nothing that matters in the top tenth or the bottom fifth, every figure from estate.json.

## One picture that carries the film: the living map

The estate is drawn once, as a map, and the film moves across it. Every estate scene draws the same map from the same layout (tools/film/lab/ed-map/layout.js, a pure function of the data), so cuts feel like camera moves, not slides.

- **Accounts** are regions: soft circles placed on a ring, area by agents listed; a region with no agents is a small outline.
- **Agents** are lights inside their region (one point each, mint), twinkling.
- **Cells** are hexagon clusters at the edge of their account's region; a cell with films carries a small film-strip badge with its latest version.
- **Repositories** are faint dust across the map (one point each, 159), brighter by kind.
- **Commits** are a pulse: a heartbeat line across the map, one beat per day, height by commits; the part-day beat is dashed ("so far").
- **Schedules** are clocks: one small clock per written schedule, ticking at its rhythm; "off or not set" are clocks with no hands.
- **The asks** are amber nodes on the map where they belong (the account or cell they are about), each with a thin line to the agents who wait on it.

## The asks: the thing itself, then the branches

Each ask is one scene of about 16 s, in three beats:

1. **The thing (0 to 3 s):** the object drawn in code at the left: a film strip with its version badge and a duration bar (watch and sign); a document with one line per policy (decide, policies); two repositories joining (merge); a key (give access); a pull request diff (IaC); three brief cards (start cells); a page with questions (send notes). Title and one line of what it is.
2. **The branches (3 to 12 s):** from the ask's amber node, one path per option grows to the right; each path ends in an outcome node with its "then" in two lines at most; "(our reading)" stays where it applies. Why you is one line under the object.
3. **What it unblocks (12 to 16 s):** the recommended path (when one is written) glows mint with "recommended by <agent>"; at the end of the paths, the things this ask holds light up as small points (the "unblocks" count) with the blocks line; waiting since as a chip, the time it takes as a small timer, and "full link on the debrief page (ask N)".

## Running order (about 3:40)

| # | Scene | s | Picture |
|---|---|---|---|
| 1 | Cover | 8 | Ten amber nodes over the faint map; "10 asks wait on you today." (count biggest, amber) |
| 2 | The estate appears | 12 | The map builds: regions, agents lighting, cells, dust; counts appear as labels on the map |
| 3 | Films | 8 | The cells' film strips slide out of their clusters into a row, version badges counting up |
| 4 | The pulse | 8 | The commit heartbeat runs across the map; "4,818 commits since 23 Nov" |
| 5 | The clocks | 6 | The written schedules as clocks; accounts with none named |
| 6 | The asks light up | 8 | Ten amber nodes ignite on the map, lines to who waits; "ordered by things unblocked, not by priority" |
| 7 | What signing does | 6 | A film strip with a signature line drawn under it; then "posted" unlocks |
| 8 to 17 | Ask 1 to 10 | 16 each | The thing, the branches, what it unblocks |
| 18 | End card | 7 | Flat navy; the map small; "10 asks need you. Read the debrief." |

## Motion

Every scene fades from navy in its first 0.4 s and holds its last frame; the map scenes share the layout, so regions do not jump between scenes. Motion is slow and continuous (twinkle, pulse, branch growth); nothing flashes. A still frame (reduced motion) shows the finished picture of each beat.

## Audio and recording (after the pictures)

Then a voice-over (AI voice, labelled "Voice made by AI") and optionally a quiet bed, captions kept; then an MP4 render (1920x1080, and 1080x1920 if the social agent needs it) into a GitHub Release, and a draft to the studio's social agent. Nothing is posted until Dinis approves the exact version.
