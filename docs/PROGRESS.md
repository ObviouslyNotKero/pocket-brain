# Progress

The single source of truth for who is doing what. Update it after every feature.

## Unfinished

Features 1 to 7 are in progress. Feature 8 (ring) is on hold until the others are done.

## Status

| # | Feature | Track | State |
| --- | --- | --- | --- |
| 0 | Base: style, tabs, settings, outbox, Docs and Sheets helpers, demo backend | lead | done |
| 1 | Today and calendar | lead | in progress |
| 2 | Weather | `feat/weather` | in progress |
| 3 | Tasks | `feat/tasks` | in progress |
| 4 | Quick capture | `feat/tasks` | in progress |
| 5 | Day log | `feat/daylog` | in progress |
| 6 | Food | `feat/macros` | in progress |
| 7 | Debriefs | `feat/debrief` | in progress |
| 8 | Ring | none | on hold |

## Decisions

- **Expo Router** with a custom floating tab bar. The app has ten screens, past the limit set in `AGENTS.md`.
- **Ticking a task** strikes the line through by default, because the Docs API cannot read or set a checkbox. Settings has a switch to delete the line instead.
- **One outbox** for every new write. Gym workouts keep their own queue, which already worked and has its own sheet format.
- **Gym sync fix.** If the connection dropped between writing `sessions` and `sets`, the retry skipped the sets. Both tabs are now checked on their own.
- **Style source.** `design/refs` was not in the repo, so `design/STYLE.md` comes from the Pinterest board.

## Open questions

None yet.
