# Progress

The single source of truth for who is doing what. Update it after every feature.

## Unfinished

- Nothing is in progress. Every feature is merged. Nothing has run on a phone or against a real Google account yet.
- Journal has no undo for a debrief that is still waiting to send.
- Not yet tested by hand: day log entries across midnight and with custom times, the morning check-in, and food search, quantity and editing.
- Ring: built against Ultrahuman's documented response and never tried with a real token, so real units, date ranges and rate limits are unknown.
- On web the workout clock is cut to "1:…" at 1.5 times text size. Android should shrink it to fit; not yet seen on a phone.
- A debrief that shares most of its lines with one being retried, and lands between attempts, is taken as the retried one and skipped.
- In `src/state.tsx`: `syncRoutines` has no lock, and `refresh` can use an old list of finished workouts.
- The rest timer cannot alert in the background.

## Status

| # | Feature | Track | State |
| --- | --- | --- | --- |
| 0 | Base: style, tabs, settings, outbox, Docs and Sheets helpers, demo backend | lead | done |
| 1 | Today and calendar | `feat/calendar` | done |
| 2 | Weather | `feat/weather` | done |
| 3 | Tasks | `feat/tasks` | done |
| 4 | Quick capture | `feat/tasks` | done |
| 5 | Day log | `feat/daylog`, `style/log` | done |
| 6 | Food | `feat/macros`, `style/food` | done |
| 7 | Debriefs | `feat/debrief`, `style/log` | done |
| 8 | Ring | `feat/ring` | done, untested with a real token |
| 9 | Design system from the references | `feat/design` | done |
| 10 | Independent review of features 1 to 4 | `fix/qa-merged` | done |
| 11 | Google scopes and setup checklist | `docs/google-access` | done |
| 12 | Gym logic and sheet sync review | `fix/gym` | done |
| 13 | Revoked Google access and account changes | `fix/access` | done |
| 16 | Hands-on test of saving food, day log and journal entries | `fix/flow-qa` | done |
| 15 | Check of every screen against the references: tab bar fade, wrapping chips, 320 wide, contrast | `fix/design-qa` | done |
| 14 | Leftover data bugs: retry counts everywhere, weather offline, removing refused ticks | `fix/followups` | done |

"Done" means built, reviewed, tested against the fake Google and merged. Nothing here has run on a phone or against a real Google account yet.

## Decisions

- **The meal form is always open** on the Food screen, under the search field.
- **Expo Router** with a custom floating tab bar. The app has ten screens, past the limit set in `AGENTS.md`.
- **Ticking a task** strikes the line through by default, because the Docs API cannot read or set a checkbox. Settings has a switch to delete the line instead.
- **Ticks wait six seconds** before they are sent, so Undo never has to touch the doc. The tick is on disk the whole time.
- **Retries count first.** Before the first write, the app stores how many identical lines or rows exist. A retry writes only if that number has not gone up.
- **One outbox** for every new write. Gym workouts keep their own queue, which already worked and has its own sheet format.
- **Gym sync fix.** If the connection dropped between writing `sessions` and `sets`, the retry skipped the sets. Both tabs are now checked on their own.
- **Style source.** `design/STYLE.md` comes from five reference images that stay on the owner's machine, out of git.
- **Android backup covers only app preferences.** The secure-storage plugin leaves the ring token out of backups, and the app's main local data, with unsent entries and the cache, stays out too. A restore can therefore never resend entries that were already sent. The Sheet and Docs remain the full record.
- **Ring data stays on the phone.** The API token goes in secure storage and nothing from the ring is written to Google.
- **EAS is the only way to build the APK.** The generated Android project signs release builds with the public React Native debug key, so the laptop build is out of the README.
- **GitHub checks** run on every push to `main`, every pull request and every Tuesday. They fail on a secret in the commits, a package with a serious hole that has a fix and a risky workflow file. They don't build the app or run its tests. A pull request can change its own checks, so read any change to `.github` before merging.

## Open questions

None yet.
