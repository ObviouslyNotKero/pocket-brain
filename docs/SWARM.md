# Swarm: unslop Pocket brain, then cut its storage

Started 20 Dec 2026, 23:14 (owner's time). Cap: 2 days of Claude usage. If a usage limit gets close, update this file and stop cleanly.

## Brief

Unslop the app and make it look great, then cut its storage on the phone. Five rounds: research, design system, restyle every screen, storage and speed, independent review.

## Rules

- Branch `design/unslop`, made from local `integration` (978ce57), then merged with local `feat/navy-design` (the black and blue OLED look the owner asked for on 20 Dec), so the swarm starts from his latest direction.
- No push, nothing on `main`, no `eas build`. Ask the owner before deleting files outside this repo or rewriting history. No squashing or rebasing; plain commits and merges only.
- No code comments. Nothing personal in code, docs or commits; run `npm run scan` before every commit.
- Tests, tsc, lint and expo-doctor stay clean. Every logic change gets a test.
- The meal form stays always open. Behaviour stays the same in the restyle.
- gstack `destructive_guard` is off: the owner chose to leave it off on 20 Dec. It was not turned on again; the ask-first rules above stand in for it.

## Where things are

- Main working copy: `/home/claude/pocket-brain` (branch `design/unslop`). The `node_modules` there is a symlink; web exports must run in a worktree with real files.
- Agent worktrees: `/home/claude/swarm/<name>`, one branch each (`swarm/<name>`), made with `/home/claude/swarm/mkwt.sh <name>`; `node_modules` hardlinked from `/home/claude/swarm/size-config/node_modules`.
- Baseline worktree: `/home/claude/swarm/base` (detached at the start of `design/unslop`).
- Skills, cloned from GitHub and followed by hand: `/home/claude/plugins-src` (gstack, pstack, Matt Pocock, Karpathy, Expo).
- Reference frames from the owner's planner video: `/home/claude/ref` (outside the repo; never commit them). The Drive "Pocket brain style" folder is empty and `design/refs` is not in this copy.
- Screenshots: `python3 -I scripts/screenshots.py <dist> <out> --port <n>` after `npx expo export -p web --clear --output-dir <dist>`. The clock is fixed at 09:30 on Sun 20 Dec so shots compare.
- Before shots: `docs/design-before-after/before/`. After shots: `docs/design-before-after/after/`.
- Research notes from agents: `/home/claude/swarm/research/`, compiled into `docs/design-research.md`.

## Rounds

| Round | What | Status |
| --- | --- | --- |
| 0 | Branch, screenshot script, before shots, this file | done |
| 1 | Research: slop tells, great apps, Android and Material 3, audit of the current app, copy audit, storage baseline, UX laws | done |
| 2 | Design system: STYLE.md, tokens, shared components | done |
| 3 | Restyle every screen, one agent per area | done: all areas merged, after shots in docs/design-before-after/after/ |
| 4 | Storage and speed: size, on-device data, Settings storage line, safe clear cache | done: 4a (cache caps, pruning, no-store header, tree shaking, arm64 only, R8, dark system UI, predictive back, embedded fonts) and 4b (Storage row with Clear cache in Settings, After table in docs/storage.md) |
| 5 | Independent review and fixes | done: three reviewers (design, code, qa), four fix agents, follow-ups by the lead, final shots retaken |

## Plugins and where they are used

| Round | Skills |
| --- | --- |
| 1 | gstack `design-taste`, `design-consultation` and `design-review` (audit), pstack `unslop` and `deslop`, Expo `expo-design-system`, `expo-animation` and `expo-overview` |
| 2 | gstack `design-consultation` and `plan-design-review`, Expo `expo-design-system`, Matt Pocock `tdd`, pstack `typescript-best-practices`, Karpathy guidelines |
| 3 | gstack `design-review` and `design-taste`, Karpathy guidelines, pstack `no-comments` and `typescript-best-practices`, Expo `expo-animation` |
| 4 | Expo `expo-overview` with the SDK 58 docs, gstack `benchmark`, Matt Pocock `tdd`, pstack `principle-make-operations-idempotent` |
| 5 | gstack `review`, `design-review` and `qa`, pstack `blast-radius` and `thermo-nuclear-review` |

## Decisions for rounds 2 and 3

Made by the lead from the research and the owner's direction. Behaviour stays the same; anything that changes behaviour is listed for the owner instead.

- Pure black page for OLED. No surface between `#010101` and `#0A0A0A` (it smears on OLED). Groups sit on black, split by hairlines; at most one raised surface per screen (inputs, sheets).
- One accent blue, one meaning (act or selected). Colour only for meaning: red for over, late or failed; yellow for waiting to send; green for done. The seven area hues go; charts show the latest or current point in blue and the rest grey.
- Light: one soft blue light per screen, from the top (`Shine`), plus at most the one live element (for example the week gauge). No lit borders on every card, no coloured halos.
- No icon tiles on titles or rows. Icons only where they carry meaning (tab bar with labels, row actions).
- Manrope only, weights 400, 600 and 700. Numbers loud (at least 4 times the label size), labels quiet, units at half size, sentence case.
- Rows and sections by default. A card only for one tap target, a form that saves together or one Today module.
- Spacing rhythm 8, 16, 32. Touch targets at least 48 dp. Motion under 250 ms with standard easing; respect reduced motion. Haptics through one helper with four meanings.
- Copy from docs/design-research.md (copy audit and glossary).
- Today leads with the day (what is next). Week progress stays visible above the fold as a compact row of day discs with the count, and may be Today's one live element; the big gauge is no longer the hero.
- Meal form: drop the "Needed" and "Optional" placeholders; the calories label says it is required and validation explains the rest. The form stays always open.

## How to resume round 3 after a stop

1. `git -C /home/claude/pocket-brain log --oneline design/unslop..swarm/r3-<area>` for each area (today, gym, food, daylog, journal, settings, nav, more) shows what each agent committed.
2. Merge finished areas into `design/unslop` one at a time and run jest, tsc, lint, expo-doctor and the scan after each.
3. Start a fresh agent for any unfinished area with /home/claude/swarm/ROUND3.md and its own section of the ownership list; it continues on the same branch and worktree.

## Done

- Round 0: branch made, screenshot script added, before shots of 11 screens taken.
- Round 1: seven research reports in `/home/claude/swarm/research/` (slop.md, great-apps.md, android.md, audit.md, copy.md, storage.md, ux-laws.md), compiled into docs/design-research.md; storage baseline in docs/storage.md.
- docs/PLAN.md had the owner's calorie target as an example; replaced with a generic one (it stays in the pushed history of `integration`; cleaning that needs a history rewrite and the owner's OK).

## Left

- Nothing in the five rounds. The swarm stopped and waits for the owner.
- Phone checks, owner questions and next steps are in the final report (and below).
- Scratch folders /home/claude/rewrite.git, rewrite2.git and scratch/verify.git can be deleted. The older clone at /home/claude/obviouslynotkero/pocket-brain still holds the old history; never push from it.
- Next: Latin subset of Manrope (about −197 KB), a `fields` mask on `getDoc`, a Chip fill option so MealForm drops its local chip, a shared back button part, inline `fmtMins` and `sleepWords` into `duration`.

## Log

- 20 Dec 23:30: round 0 done. Round 1 agents started.
- 20 Dec 23:40: Mobbin connector added by the owner but MCP needs a paid plan (free plan gives no access); not used. The owner sent a video of 20 UX laws (Laws of UX); a seventh research agent maps them to the app.
- 20 Dec 23:55: slop, Android, audit and copy research done.
- 21 Dec 00:10: great apps, storage and UX laws research done. Hit the 5-hour usage limit; stopped.
- 21 Dec 03:52: resumed. Round 2, round 4a and the research compile started.
- 21 Dec 05:00: research doc, round 4a (data and size) and round 2 merged. Bundle 4.75 MB to 2.74 MB (Android Hermes, source maps on); 12-month storage about 3.3 MB to 1.2 MB. 457 tests pass. Worktree node_modules now hardlinked from /home/claude/swarm/size-config/node_modules (has the new packages).
- 21 Dec 05:05: round 3 started with 8 agents.
- 21 Dec 05:20: all 8 round 3 agents hit the 5-hour usage limit before committing anything; the machine also ran out of memory once. Nothing to keep from that attempt.
- 22 Dec 09:55: resumed. Round 3 restarted leaner (a 324-line extract of gstack design-review instead of the full file, targeted reads, jest with 2 workers), 6 agents first, then nav and more. Cap ends 22 Dec 23:14.
- 22 Dec 10:30: Day log, Food and Journal agents finished and committed. The other agents hit the weekly usage limit (resets 24 Dec 08:00).
- 22 Dec 12:50: resumed. Today and Gym had uncommitted work that type-checked clean; finished, checked and committed (8329bdb, dc52c4e). Nothing discarded. Today, Gym, Food, Day log and Journal merged into design/unslop with all checks passing after each (466 tests). Settings agent restarted.
- 22 Dec 13:20: Settings, shared fixes (HeatGrid current day, Problem subject, unused tile exports removed), Storage row, Tasks/Weather/Ring and Navigation merged. The Storage row is wired into Settings. Tiles.tsx removed. After shots committed. 497 tests pass. Round 5 started.
- 22 Dec 14:05: review done. Fixed at once: the owner's calorie figure as a STYLE.md unit example (now 2,000 kcal; it stays in unpushed local history of round 2), the middle dot in the app code line and "sync" in the routines error. Four fix agents started.
- 22 Dec 15:10: all four fix groups merged (a11y, cleanup, copy, screens) with all checks after each. Lead follow-ups: failed ticks name the task without its date, workout card duration, unused Spark and gauge shapes removed. A shared git stash swapped two agents' uncommitted changes once; both changes ended on the right branches and agents stopped using stash. Final: 507 tests, tsc, lint, expo-doctor 20/20, scan clean. Android bytecode 4,745,684 B to 2,715,888 B. After shots retaken. Swarm stopped.
- 22 Dec 14:25: owner answers. Done: vibration switch in Settings (rest alert still buzzes); Journal opens on today's brief before 18:00 and from Today's brief link; swarm worktrees deleted; calorie figure removed from all local history (backup bundle in /home/claude/backup). Waiting on the owner: force-push of the cleaned history to GitHub, workout cap, phone copy trim, Today order, Day log ideas.
- 22 Dec 15:10: owner answers. Done: phone-only workouts capped at the newest 60; phone copies of the day log and food log left as they are; Today ordered by time of day (src/screens/todayOrder.ts) with a "Set up" section at the bottom; all four Day log ideas. After shots retaken. 518 tests.
- 22 Dec 16:05: owner approved; cleaned history force-pushed to all 16 GitHub branches with leases (none had moved). A fresh clone from GitHub shows the figure in no commit. Backup of the old history: /home/claude/backup/pocket-brain-before-rewrite.bundle.
