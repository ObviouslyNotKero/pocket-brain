# Progress

The single source of truth for who is doing what. Update it after every feature.

## Unfinished

Features 5 to 7 are in progress on their own branches. Feature 8 (ring) is on hold until the others are done.

## Status

| # | Feature | Track | State |
| --- | --- | --- | --- |
| 0 | Base: style, tabs, settings, outbox, Docs and Sheets helpers, demo backend | lead | done |
| 1 | Today and calendar | `feat/calendar` | done |
| 2 | Weather | `feat/weather` | done |
| 3 | Tasks | `feat/tasks` | done |
| 4 | Quick capture | `feat/tasks` | done |
| 5 | Day log | `feat/daylog` | in progress |
| 6 | Food | `feat/macros` | in progress |
| 7 | Debriefs | `feat/debrief` | in progress |
| 8 | Ring | none | on hold |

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
