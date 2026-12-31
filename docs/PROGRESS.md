# Progress

The single source of truth for who is doing what. Update it after every feature.

## Unfinished

- 22 Dec design and storage work is on the local `design/unslop` branch, not pushed. It needs one preview build and the phone checks in `docs/SWARM.md`.
- 20 Dec work is on the `integration` branch on GitHub, not yet on `main`: safety net, sync fixes, briefs, debrief undo and retry fix, EAS Update and the rest alert. It needs one preview build and the phone checks in `docs/PLAN.md`.
- Nothing has run on a phone or against a real Google account yet.
- EAS Update is set up but not done until a published test update reaches the installed APK (checklist in the README).
- Not yet tested by hand: day log entries across midnight and with custom times, the morning check-in, and food search, quantity and editing.
- Ring: built against Ultrahuman's documented response and never tried with a real token, so real units, date ranges and rate limits are unknown.
- On web the workout clock is cut to "1:…" at 1.5 times text size. Android should shrink it to fit; not yet seen on a phone.
- The Briefs reader stays off until a Briefs doc link or `EXPO_PUBLIC_BRIEFS_DOC_ID` is set. Without it, the Today card falls back to briefs in the journal.
- Undo on a waiting debrief clears it rather than putting the text back in the form.
- A debrief tried on an older build and still waiting when the new APK arrives could be written twice once.
- Coming back to the app after a rest alert fired gives one extra in-app buzz.
- A stale refresh can clear the loading spinner of a newer one (cosmetic).
- On Android 12 a rest alert can arrive late under battery saving, because exact alarms need Android 13 or newer.
- A stuck debrief from a build before 20 Dec is recognised only while its retry count is still stored; if it was pushed out it could be written twice.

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
| 17 | Safety net: Jest exits, personal-data scan, pre-push hook | `fix/safety` | merged to integration |
| 18 | Sync: one routine sync, workout sync and refresh at a time, results dropped after a sheet or account change | `fix/sync` | merged to integration |
| 19 | Briefs doc on the journal screen, debrief undo, App ref line for retries | `feat/briefs` | merged to integration |
| 20 | EAS Update with a fingerprint runtime and a preview channel | `feat/updates` | merged to integration, needs the update check |
| 21 | Rest timer notification in the background | `feat/rest-alert` | merged to integration, needs a build |
| 22 | Fixes from the independent review: routine saved during a pull, workout sent during a refresh, send retry, push scan, old debrief retries | `fix/sync-review`, `fix/scan-pushed`, `fix/debrief-legacy` | merged to integration |
| 23 | Morning briefs as cards: dated days with labelled sections, a Weather card, list cards and an Open full brief button | `integration` | done, needs the Briefs doc link on the phone |
| 24 | Today brief card reads today's brief from the Briefs doc, with its Weather card and a link to the full brief in Journal | `integration` | done, needs the Briefs doc link on the phone |
| 25 | Black and blue design from reference 6 with the anti-slop rules: black page, blue glow and card edges, soft blue accent and main button, quiet card labels, food and day log side by side | `feat/navy-design` | done, not merged |
| 26 | OLED look: page and cards pure black, brighter blue edges, accent and glow; the previous look is kept as `glow` and picked with `look` in `src/theme.ts` | `feat/navy-design` | merged into `design/unslop` |
| 27 | Unslop: research, STYLE.md rewrite, every screen restyled as rows and sections, one accent, haptics helper, 48 dp targets (record in `docs/SWARM.md`) | `design/unslop` | done, not pushed, needs the phone checks in `docs/SWARM.md` |
| 28 | Storage and size: tree shaking, arm64 only, R8, embedded fonts, cache caps, workout pruning, Storage row with Clear cache (`docs/storage.md`) | `design/unslop` | done, not pushed, APK size needs a build |
| 29 | Independent review (design, code, qa) and fixes | `design/unslop` | done |
| 30 | Vibration switch in Settings; Journal opens on today's brief before 18:00 and from the brief link on Today | `design/unslop` | done, not pushed |
| 31 | Phone-only workouts capped at the newest 60; Today ordered by time of day with setup prompts at the bottom; Day log: one time control, top four categories with More, category from the last matching entry, Back to today | `design/unslop` | done, not pushed |
| 32 | Ring says when no sleep is recorded; selected tab rounded on Android; smaller gaps on Today | `design/unslop` | done, needs a phone check |
| 33 | Weather graph: temperature, rain or snow, sky, wind and time in one strip, tap for 7, 15 or 46 hours, pick which place shows, city search as you type | `design/unslop` | done, needs a phone check |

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

- **Sync runs one at a time.** Routine sync, workout sync and refresh each run again when called while busy. A routine saved during a sync stays waiting until it lands. Results from a sync that started before a sheet or account change are dropped.
- **Debrief retries use an App ref line.** Each debrief written to the journal ends with an `App ref` line. A retry skips only when its own ref is already in the doc.
- **A link saved on the phone wins over the build setting**, so a wrong link can be fixed in Settings without a new build.
- **EAS Update uses the fingerprint runtime version**, so an old APK never gets JavaScript that needs newer native code. The app never reloads itself; updates apply on the next cold start.
- **The personal-data scan prevents accidental leaks only.** `EXPO_PUBLIC_` values are built into the APK; access depends on the files staying private.

## Open questions

None yet.
