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
- Agent worktrees: `/home/claude/swarm/<name>`, one branch each, `node_modules` hardlinked with `cp -al /home/claude/obviouslynotkero/pocket-brain/node_modules`.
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
| 1 | Research: slop tells, great apps, Android and Material 3, audit of the current app, copy audit, storage baseline | in progress |
| 2 | Design system: STYLE.md, tokens, shared components | not started |
| 3 | Restyle every screen, one agent per area | not started |
| 4 | Storage and speed: size, on-device data, Settings storage line, safe clear cache | not started |
| 5 | Independent review and fixes | not started |

## Plugins and where they are used

| Round | Skills |
| --- | --- |
| 1 | gstack `design-taste`, `design-consultation` and `design-review` (audit), pstack `unslop` and `deslop`, Expo `expo-design-system`, `expo-animation` and `expo-overview` |
| 2 | gstack `design-consultation` and `plan-design-review`, Expo `expo-design-system`, Matt Pocock `tdd`, pstack `typescript-best-practices`, Karpathy guidelines |
| 3 | gstack `design-review` and `design-taste`, Karpathy guidelines, pstack `no-comments` and `typescript-best-practices`, Expo `expo-animation` |
| 4 | Expo `expo-overview` with the SDK 58 docs, gstack `benchmark`, Matt Pocock `tdd`, pstack `principle-make-operations-idempotent` |
| 5 | gstack `review`, `design-review` and `qa`, pstack `blast-radius` and `thermo-nuclear-review` |

## Done

- Round 0: branch made, screenshot script added, before shots of 11 screens taken.

## Left

- Rounds 1 to 5.

## Log

- 20 Dec 23:30: round 0 done. Round 1 agents started.
