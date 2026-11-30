# Estate debrief: outline and storyboard

By cl-1.productions.estate-debrief, 30 Nov 2026. For Dinis Cruz, to watch when he wakes. Landscape first (1280x720), portrait cut from the same scenes.

**The one point (said by second 2):** this many things wait on you today, and here is the estate behind them.

**How it is made:** every scene is a 2D canvas component (tools/film/lab/ed-*/scene.js) that reads the version's own estate.json; the words on screen are made from the same data by tools/build-film.mjs. Nothing types a figure. The player is the Studio's player2.js (copied, with a navy theme). Silent with captions: there is no voice key.

| # | Scene | Seconds | What the picture shows | Data |
|---|---|---|---|---|
| 1 | Cover | 10 | Headline "N things wait on you today", amber N; four tiles: accounts, cells, agents, repositories | waiting_on_dinis, accounts, cells, agents.total, repositories.total |
| 2 | The accounts | 14 | One card per account: what it runs, agents, cells, sessions, schedules | accounts |
| 3 | The cells | 14 | A chip per cell, status in colour and word, latest film version | cells |
| 4 | The films | 14 | One row per film: title, cell, version, status | cells[].films |
| 5 | The agents | 14 | Bars by team, counts by account | agents |
| 6 | The sessions | 14 | Total and active, by account; how counted | sessions |
| 7 | The schedules | 14 | Total, by rhythm, by account; how counted | schedules |
| 8 | The repositories | 14 | A proportional strip and bars by kind | repositories |
| 9 | The last days | 14 | Commits per day, cells started and film versions per day; busiest repositories and agents | activity |
| 10 | What waits on you | 18 | Up to ten numbered items, who asks, since when | waiting_on_dinis |
| 11 | End card | 6 | The point in one line, the debrief address, sources, how it was made; mark bottom right | read_at, sources |

**Rules held:** creative direction v0.2 (navy, mint, one amber word per headline, nothing that matters in the top tenth or bottom fifth, frame 0 is the cover); the brief's never-list, checked by the build on the data and on every page it writes.

**Rounds:** v0.1 (this outline, first scenes, the debrief page) then review by the audience panel, the story editor and the art director; v0.2 from their notes; v0.3 polish at phone and desktop width, with the creative director's last note.
