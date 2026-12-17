# Progress

The single source of truth for who is doing what. Update it after every feature.

## Unfinished

Features 5 to 7 are built and in review, not merged yet. The design pass from the references is in progress. Feature 8 (ring) is being researched; its build waits until the others are merged.

## Status

| # | Feature | Track | State |
| --- | --- | --- | --- |
| 0 | Base: style, tabs, settings, outbox, Docs and Sheets helpers, demo backend | lead | done |
| 1 | Today and calendar | `feat/calendar` | done |
| 2 | Weather | `feat/weather` | done |
| 3 | Tasks | `feat/tasks` | done |
| 4 | Quick capture | `feat/tasks` | done |
| 5 | Day log | `feat/daylog` | in review |
| 6 | Food | `feat/macros` | in review |
| 7 | Debriefs | `feat/debrief` | in review |
| 8 | Ring | `docs/ring-research` | research in progress |
| 9 | Design system from the references | `feat/design` | in progress |
| 10 | Independent review of features 1 to 4 | `fix/qa-merged` | in progress |
| 11 | Google scopes and setup checklist | `docs/google-access` | in progress |

"Done" means built, reviewed, tested against the fake Google and merged. Nothing here has run on a phone or against a real Google account yet.

## Decisions

- **Expo Router** with a custom floating tab bar. The app has ten screens, past the limit set in `AGENTS.md`.
- **Ticking a task** strikes the line through by default, because the Docs API cannot read or set a checkbox. Settings has a switch to delete the line instead.
- **Ticks wait six seconds** before they are sent, so Undo never has to touch the doc. The tick is on disk the whole time.
- **A tick carries how many identical open lines it saw**, so a retry after a lost reply cannot take a second copy.
- **One outbox** for every new write. Gym workouts keep their own queue, which already worked and has its own sheet format.
- **Gym sync fix.** If the connection dropped between writing `sessions` and `sets`, the retry skipped the sets. Both tabs are now checked on their own.
- **Style source.** `design/refs` was not in the repo, so `design/STYLE.md` comes from the Pinterest board.

## Open questions

None yet.
