# Plan

Written 20 Dec 2026. Planning only: nothing here is started until the owner says "go".

## Where the app stands

Checked on `main` at `ce71ff7`, working tree clean.

| Check | Result |
| --- | --- |
| `npm test` | 333 of 333 pass in 19 suites. Jest then does not exit ("did not exit one second after the test run"), so something stays open |
| `npx tsc --noEmit` | passes |
| `npx expo lint` | passes, no warnings |
| `npx expo-doctor` | 20 of 20 checks pass |
| Personal data scan of tracked files | clean: no emails, sheet or doc IDs, client IDs or names. Only the default Android package carries the GitHub handle, which is public anyway |

**Works (tested against the fake Google):** gym logging, routines, PRs and sheet sync; Today, calendar, weather, tasks, quick capture, day log, food, debriefs and the ring screen. The two gym bugs from 18 Dec are fixed: "52,5" keeps its decimal and the workout saves when the app goes to the background.

**Broken or open in code:**

1. `syncRoutines` in `src/state.tsx` has no lock. Saving a routine while a refresh runs can push and pull at the same time. A routine saved during a push can be marked as sent when it was not.
2. `refresh` in `src/state.tsx` copies the list of finished workouts before it waits on the sheet. A workout finished during that wait is missing from the rebuilt history and its PRs vanish until the next refresh.
3. Jest leaves something open after the run, which makes CI and local runs hang.
4. The rest timer cannot alert in the background.
5. The journal has no undo for a debrief still waiting to send.
6. A debrief that shares most lines with one being retried can be skipped.

**Not yet tried on a phone or a real Google account:** everything. In particular food search, quantity and editing; a day log entry across midnight; a full workout; 1.5x text size (the workout clock is cut on web); the morning check-in; the ring with a real token. The EAS preview build from 18 Dec has not been confirmed installed.

## The ROADMAP features are already built

Every feature you listed (Today, weather, tasks, day log, food, quick capture, debriefs) is marked done in `docs/PROGRESS.md` and has code and tests. So the work ahead is not building them. It is checking each one on your phone with your real sheets and docs, then fixing what breaks. The order below keeps your order.

One real gap: **morning briefs are not in any doc**. Your briefs are published as pages. The debrief screen only reads the journal doc. The app can only show briefs if they also land as text somewhere it can read. See item 7.

## Before any feature work

### A. Safety net

- **What:** add `scripts/scan-personal.sh` that fails on emails, Google IDs, client IDs and a list of words kept in an untracked `.personal-words` file. Add a `pre-push` hook that runs it plus tests, tsc and lint. Fix the open Jest handle.
- **Files:** `scripts/scan-personal.sh`, `.githooks/pre-push`, `package.json` (a `scan` script and `prepare` to set `core.hooksPath`), `.gitignore`, `jest.setup.js` or the test that leaks.
- **Test:** a test file with a fake email must fail the scan; `npx jest --detectOpenHandles` must exit cleanly.
- **Risk:** low. A scan that is too strict blocks pushes, so the word list stays in your hands.

### B. Gym timing fixes (open items 1 and 2)

- **What:** give `syncRoutines` a single-flight lock that runs once more if a save came in during a push. It clears the dirty flag only if nothing changed during the push. Make `refresh` read `latest.current.finished` after the sheet answers, not before.
- **Files:** `src/state.tsx`, `src/__tests__/sync-test.tsx`.
- **Test:** two new tests with the fake Google: a routine saved mid-push still reaches the sheet. A workout finished mid-refresh keeps its PRs.
- **Risk:** medium. This is the core of gym sync; changes stay inside these two functions.

### C. Confirm the 18 Dec preview build

- **What:** check whether the EAS build finished and is on your phone. No new build without your yes.
- **Risk:** none.

### D. Links come from the build, not Settings

Decided 20 Dec: the app is for the owner only. The code stays public with nothing personal in it; there is no setup flow for other people.

- **What:** the four link IDs go in the EAS `preview` environment next to the sheet ID (`EXPO_PUBLIC_HUB_DOC_ID`, `EXPO_PUBLIC_JOURNAL_DOC_ID`, `EXPO_PUBLIC_DAY_LOG_SHEET_ID`, `EXPO_PUBLIC_MACRO_SHEET_ID`). `src/config.ts` already reads them, so the next build opens with every link filled in. No code change.
- **Check on the phone:** after the next build, every Settings link card shows as linked and each feature loads without pasting anything.
- **Docs only:** reword `docs/ROADMAP.md` ("Who it is for") and the README intro to say the app is personal and the code is public. Others may fork it with their own environment values.
- **Risk:** none for the repo. The IDs live in EAS and are readable from the APK; access still depends on the files staying private to the owner's Google account.
- **Dropped:** the Setup sheet, "Set up for me" and the `drive.file` folder.

## Features, in your order

Each item: you run the phone checks, I fix what fails with a test per fix, then one preview build per batch (with your yes).

### 1. Today

- **Check:** opens with no tap, each card shows alone when others have no data, pull to refresh, 1.5x text size, offline start.
- **Files likely touched:** `src/screens/Today.tsx`, each feature's `Card.tsx`, `src/components/`.
- **Risk:** layout at large text on a narrow screen.

### 2. Weather

- **Check:** "Use my location" permission flow, saved cities, offline cache, rain chance and high/low against a forecast site.
- **Files:** `src/features/weather/*`.
- **Risk:** low; Open-Meteo needs no key.

### 3. Tasks

- **Check:** reads your real to-do doc headings and date formats, tick plus 6-second undo, strike-through versus delete setting, a task ticked offline.
- **Files:** `src/features/tasks/*`, `src/lib/docs.ts`.
- **Risk:** your doc's real formatting (links, nested bullets) may not parse. The app must never rewrite text it did not create.

### 4. Day log

- **Check:** an entry started before midnight and stopped after, custom times, undo, double tap, entry made offline then sent. Rows must match your sheet's header.
- **Files:** `src/features/daylog/*`, `src/lib/table.ts`.
- **Risk:** time zone handling when the phone changes time zone while travelling.

### 5. Food

- **Check:** search your saved foods, change quantity, edit and delete a meal, what is left against targets in "215 left of 2,000 kcal" form, offline entry. The meal form stays always open.
- **Files:** `src/features/macros/*`.
- **Risk:** your foods tab columns may differ from what the parser expects.

### 6. Quick capture

- **Check:** a capture lands as a dated bullet under the Quick capture heading of your hub doc, offline capture sends later, no duplicate on retry.
- **Files:** `src/features/capture/*`.
- **Risk:** low.

### 7. Debriefs page with morning briefs

- **What:** today the page reads evening debriefs from the journal doc. Add a second linked source for morning briefs (a "Briefs" doc link in Settings, generic for any user) and show both by date on one page. Your morning-brief skill would also append a short text version to that doc each day. That skill change is in your Drive, not this repo.
- **Files:** `src/features/debrief/useJournal.ts`, `logic.ts`, `Screen.tsx`, a new reader for the briefs doc, `src/screens/Settings.tsx`, `src/config.ts` (`EXPO_PUBLIC_BRIEFS_DOC_ID`), tests in `src/features/debrief/__tests__/`, demo data in `src/demo/`.
- **Test:** parser tests on a generic sample brief; a demo check in the browser; then on your phone.
- **Risk:** medium. It needs a stable format for the brief text. Open item 6 (skipped retry) should be fixed first.

### Later

The rest timer alert in the background (needs a native notification module, so a new build), journal undo and the ring once you have a token.

## Plugins and skills

Work continues in this cloud session. The plugins are not installed here; their skill files are cloned from GitHub and followed by hand. gstack's `destructive_guard` stays off at the owner's choice (20 Dec); the ask-first rules below still apply.

| Step | Skills followed |
| --- | --- |
| Reviewing this plan | gstack `plan-eng-review`, Matt Pocock's `grill-me` |
| A. Safety net | gstack's careful patterns for the scan, Matt Pocock's `tdd` |
| B. Gym timing fixes | pstack `principle-make-operations-idempotent`, `principle-separate-before-serializing-shared-state`, `typescript-best-practices`; Matt Pocock's `tdd`, `diagnosing-bugs` |
| D and every change | Karpathy guidelines, pstack `no-comments`, gstack `review` and pstack `blast-radius` before each commit |
| C, 7, the rest timer and builds | Expo `expo-overview`, `expo-dev-client`, `eas-workflows`, `eas-update` |

## Rules while working

- Nothing personal in code or commits. The scan runs before every push.
- Ask before any `eas build`, any push to `main` and anything that deletes or rewrites history.
- The meal form stays always open.
- Small changes, one test per fix, tests, tsc and lint green before each commit.
- `docs/PROGRESS.md` updated after each item.

## Needed from you

- [ ] For D: add the four link IDs to the EAS `preview` environment (commands sent in chat)
- [ ] Confirm the 18 Dec EAS preview build finished and is installed on your phone
- [ ] Confirm the Google Auth Platform app is published, not in Testing, or sign-in breaks every 7 days
- [ ] Confirm all four scopes are on the Data Access page and you ticked every box at sign-in
- [ ] Phone checks for items 1 to 6, in order, with notes or screenshots of anything wrong
- [ ] Pick where morning briefs should land as text for item 7 (a new Briefs doc, or the journal doc)
- [ ] Your words for `.personal-words` (names, places, handles), kept off git
- [ ] An Ultrahuman API token, only when you want the ring checked
- [ ] For pushes from a cloud session: attach the repo with push access, or push from your laptop

## Engineering review (20 Dec)

Run by following gstack `plan-eng-review` by hand. gstack's scripts are not installed here, so its telemetry, learnings, review log and outside-voice steps were skipped. Scope: A, B, C, D and the plan as a whole. Under 8 files and no new services, so no scope cut was needed.

### Findings

1. [CRITICAL] (confidence 8/10) `src/state.tsx:198-211`: `sendRoutines` calls `syncRoutines` while an earlier push may still be running. Two pushes then run at once. If the older list lands last, the sheet keeps the older routines. The first push's `saveRoutinesDirty(false)` can clear the flag after the second save set it. The plan's single-flight lock fixes this only if the dirty flag carries a count, so a save during a push is never cleared by that push.
2. [CRITICAL] (confidence 9/10) `src/state.tsx:226` copies `finished` before `await pull(...)` at `:242`, then `putBrain(b)` at `:246` overwrites the brain that `finish()` updated at `:180`. A workout finished during a refresh loses its last-time hints and PRs until the next refresh. A second case the plan missed: `syncQuietly` can mark a workout as sent during the pull, after the sheet was read, so the `!x.synced` filter at `:243` drops it too. Fix: after the pull, absorb workouts that are unsent now or were unsent when the refresh began. `absorbWorkout` (`src/logic.ts:277-285`) already skips a repeat of the newest workout by its key.
3. [INFORMATIONAL] (confidence 7/10) Step A: setting the hook path in the `prepare` script also runs on EAS build servers during install. If `git config` fails there, the build fails. Guard it so it only runs when a `.git` folder exists.
4. [INFORMATIONAL] (confidence 6/10, verify) Step A: an ID pattern like `1[A-Za-z0-9_-]{40,}` may match checksums in `package-lock.json`. Exclude lock files from the scan.
5. [INFORMATIONAL] (confidence 9/10) Step D: links from the build only fill in when the saved link is empty (`src/storage.ts:103-106`), so they also work on the installed app. They do not ask for Docs access on their own (`src/screens/Settings.tsx:79` asks only when a link is pasted). After the next build, Settings will show the hub and journal cards as blocked until Docs access is allowed once.
6. [INFORMATIONAL] (confidence 9/10) Jest's open handle makes every test run hang until something kills it, which would also hang the pre-push hook. Fixing it must come before the hook in step A.

### What already exists

- Build-time links: `src/config.ts` and `src/storage.ts:101-106`. Step D needs no code.
- Retry-safe sends: `src/lib/queue.ts` and the "retries count first" rule. B reuses this idea and adds no new queue.
- Tests with a fake Google: `src/demo/` and `src/__tests__/sync-test.tsx`, where both B tests belong.

### Failure modes covered by this plan

| Path | Realistic failure | Handled by |
| --- | --- | --- |
| Save a routine during a sync | Older list overwrites newer in the sheet | Finding 1 fix plus test |
| Finish a workout during a refresh | Hints and PRs vanish | Finding 2 fix plus test |
| Push with personal data | Name or ID reaches public GitHub | Scan in the pre-push hook |
| EAS build | Install step fails on the hook setup | Finding 3 guard |

### Test plan for A and B

- `sync-test.tsx`: a routine saved while a push is held open still reaches the sheet. The dirty flag stays set until it does (protects finding 1; fails if the count is dropped).
- `sync-test.tsx`: a workout finished while `pull` is held open keeps its last-time sets and PRs (protects finding 2; fails if `refresh` reads the old list).
- `sync-test.tsx`: a workout marked sent during the pull is still in the rebuilt brain (finding 2, second case).
- Scan: a fixture line with a fake email or a word from `.personal-words` fails; `package-lock.json` is skipped.
- `npx jest` exits by itself with no open-handle warning.

### Not in scope

The outside-voice review from a second AI system, EAS Update (asked separately), CI on GitHub and the rest-timer alert.

### Decisions (20 Dec)

- Q1 yes: routine sync gets a lock plus a save counter.
- Q2 yes: refresh adds back workouts unsent now or unsent when it began.
- Q3 yes: the pre-push hook is set up during install, only when `.git` exists.
- Q4 decided: a new Briefs doc in the owner's Drive. Whatever makes the morning brief also saves a plain-text copy there each day. The app reads it through a new `EXPO_PUBLIC_BRIEFS_DOC_ID` build setting, next to the journal doc. The brief-side change lives in the owner's Drive, not this repo.
- Q5 yes: EAS Update goes into the next build.
- Q6 yes: one preview build after A, B and the build settings, then one phone-check session for items 1 to 6.
- Outside voice: the owner runs the review prompt with a different AI and brings back its findings.

### Outside review (20 Dec, second AI)

The reply's line numbers count lines in the review bundle, not the source files. Its summary also names a real-phone gym check finding whose text has not been seen yet. Each finding below was checked against the code at `ce71ff7`.

1. [CRITICAL] (confidence 9/10) Confirmed. `src/state.tsx:137` returns early when `syncing.current` is set. `waiting` is fixed at `:136`. A workout finished while another is sending (`finish` calls `syncQuietly` after 500 ms at `:184`) stays unsent until a refresh, a settings change or the "Send waiting" button. Added to B: workout sync gets the same lock as routines plus a "run again" flag. It keeps sending until nothing is waiting.
2. [CRITICAL] (confidence 9/10) Confirmed. Changing the sheet resets the brain (`:291-292`), but a refresh already in flight then calls `putBrain` with the old sheet's history (`:246`). If that history marks itself as loaded, the new sheet is never pulled (`:298`). `syncQuietly` checks the account between workouts (`:142`) but not the sheet or the send switch, so a workout can be marked sent after going to the old sheet. Switching accounts during a refresh has the same shape (`:265`). Added to B: each refresh and send records the account and sheet it started with and saves nothing if either changed.
3. [INFORMATIONAL] Accepted. EAS Update becomes its own step E: install `expo-updates`, set the update URL, pick a runtime version rule, set a channel for `preview`, then publish one test update and confirm the installed APK picks it up. It only counts as done after that last check.
4. [INFORMATIONAL] Accepted, wording only. `EXPO_PUBLIC_` values are built into the APK and anyone with the APK can read them. Doc and sheet IDs do not grant access on their own: all five files were checked on 20 Dec and are private to the owner. The scan stops accidental leaks; it is not a security control. No secrets or tokens ever go in `EXPO_PUBLIC_` values.

New tests for B: hold the first workout push open, finish a second workout and check both reach the sheet with no tap. Change the sheet during a held `pull` and during a held push. Check nothing from the old sheet lands in local state or is marked sent. Switch accounts during a held `pull` with the same check.
5. [MEDIUM] (confidence 9/10) Confirmed. A link already saved on the phone wins over the build setting (`src/storage.ts:103-106`), so an old saved link would survive the new build. Decided (Q7, 20 Dec): keep "saved wins", since a wrong link can be fixed in Settings. Add a phone check that each Settings card shows the right file. Add storage tests for a clean install and for an upgrade with saved links.
6. [HIGH] Accepted. The phone-check session after the next build starts with a gym acceptance test before items 1 to 6: sign in, start a routine, tick sets with a decimal comma, kill the app mid-workout and reopen it, finish, save the workout as a routine, pull to refresh history, check the PRs, then open the real Gym log to check `sessions`, `sets`, `prs` and `routines`. Then log a workout in flight mode, turn the connection back on and check it lands once.
