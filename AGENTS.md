This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation

- The app is small, so `App.tsx` switches between screens with plain state (`home`, `workout`, `progress`, `summary`) and handles the Android back button. Move to Expo Router if it grows past a handful of screens.
- Screens live in `src/screens/`, shared pieces in `src/components/`, app state in `src/state.tsx`.

## Project rules

- No code comments of any kind.
- The user's Google Sheet is the source of truth. The app writes to its `sessions`, `sets` and `prs` tabs with `source` set to `app` and the workout id (`app-<uuid>`) in the workout id column. Other tools may read the sheet, so keep the column order in `src/sheets.ts` stable.
- Volume counts non-warm-up sets only. e1RM is Epley, weight x (1 + reps / 30), only for 1 to 12 reps, 1 decimal place.
- Routines sync with the `routines` tab of the sheet. The format is in the README and `src/routineSheet.ts`. Local edits push first, then the sheet wins on refresh.
- Workouts save on the phone first and sync when there is a connection, so a set is never lost.
- Nothing personal goes in the code. Google client IDs, the sheet ID and the Android package name come from environment variables or the app's settings.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
