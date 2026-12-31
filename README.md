# Pocket brain

An Android app for a second brain that lives in your own Google Docs and Sheets. There is no server: the app talks straight to Google with your account.

## What it does

### Today

One page with your calendar, tasks, weather, workout, food and a quick capture box. Each part shows up once you link its source in Settings.

### Weather

The weather where you are and in up to 8 saved cities, from [Open-Meteo](https://open-meteo.com), which is free and needs no key. The app sends it your location rounded to about 1 km, and only after you tap "Use my location".

### Ring

Your sleep, recovery, HRV, resting heart rate, skin temperature and steps from an Ultrahuman ring, for the last 7 days. The phone asks Ultrahuman directly.

1. Sign in at [vision.ultrahuman.com/developer-docs](https://vision.ultrahuman.com/developer-docs) with the email of your ring account
2. Read the API terms and create a personal API token
3. Paste it under "Ultrahuman ring" in Settings and tap "Save token"

The token is encrypted on your phone and only goes to Ultrahuman. Never put it in the code, an `.env` file or your sheet. "Remove token" deletes it and the saved ring data from the phone. If the token leaks, delete it in the portal too.

### Tasks

Link a Google Doc in Settings. The app reads the bullets under any heading with To-dos, Tasks, Reminders or Goals in it.

- Start a bullet with a date to give it a due date: `Fri 18 Dec: Post the parcel`, `Fri 18 Dec, 6 PM: Call the dentist` or `By Sun 3 Jan 2027: Finish the test`
- `No date: Tidy the photos` and bullets with no date go at the end
- Goals can start with a label such as `This month:`
- Ticking a task strikes it through in the doc, or deletes the line if you choose that in Settings. You have 6 seconds to undo

### Quick capture

The box on Today adds a dated bullet to the Quick capture section of the same doc. It works offline and sends when you are back online. If the doc has no such heading, the app adds one at the end.

### Gym

- Routines with warm-ups, supersets, rep ranges and notes
- Each set shows what you did last time and empty boxes fill in from last time when you tick the set
- Rest timer after each ticked set (skipped inside a superset until its last exercise), with vibration when it ends
- Tap a set number to mark it as a warm-up, failure or drop set; hold it to delete the set
- Add, replace, reorder or remove exercises, change rest time and save the workout back as a routine
- PRs on finish (heaviest weight and best estimated one-rep max) and a chart per exercise
- A nudge when you hit the top of the rep range on every set last time
- Week dots for a 3-a-week goal
- Everything saves on the phone first, so weak gym signal never loses a set

## Your sheet

Paste the link to any Google Sheet in Settings. The app adds the `sessions`, `sets`, `prs` and `routines` tabs with headers if they are missing.

Finished workouts go to `sessions`, `sets` and `prs` with `source` set to `app` and the workout id (`app-...`) in the workout id column. History loads from the same sheet when you sign in or pull down on the Gym tab.

The switch "Send workouts to your sheet" starts off. Leave it off while you still log in another app, or the same workout lands in the sheet twice. Workouts logged while it is off stay on the phone as trials.

## Routines tab

Routines live in the `routines` tab, one row per exercise, so you can change them in the sheet without a new build. Pull down on the Gym tab to load changes. If you save a workout as a routine in the app, the app writes that routine back to the tab. It keeps your sheet's version of the others, and rows it can't read stay as they are. Until the tab has rows, the app shows a starter full body routine.

Columns: `routine`, `exercise`, `kind` (`weight`, `time` or `carry`), `sets`, `rep_min`, `rep_max`, `rest_s`, `superset` (rows in one routine with the same number are a superset), `step_kg` and `note`. Exercises appear in row order.

`sets` lists each set, split by commas:
- `50x8` is 50 kg for 8 reps, `50` is 50 kg with reps open, `x10` is 10 reps with no weight and `-` is an empty set
- `300s` is a timed set and `24x40m` is a carry of 24 kg for 40 m
- Start a set with `W` for warm-up, `F` for failure or `D` for a drop set, as in `W20x8`

Format the tab as plain text so Sheets doesn't turn `50` into a number or `x10` into something else.

## Settings that are yours

None of these live in the code. Set them as EAS environment variables for the `preview` environment, or in `.env.local` to run the app on your laptop.

- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`: the web client ID from your Google Cloud project (required for sign-in)
- `EXPO_PUBLIC_SHEET_ID`: your sheet's ID, so a fresh install starts with it (optional, you can paste the link in the app instead)
- `EXPO_PUBLIC_HUB_DOC_ID`, `EXPO_PUBLIC_JOURNAL_DOC_ID`, `EXPO_PUBLIC_DAY_LOG_SHEET_ID` and `EXPO_PUBLIC_MACRO_SHEET_ID`: the same for the other links in Settings (optional)
- `ANDROID_PACKAGE`: your own Android package name, such as `com.yourname.pocketbrain` (optional, it must match your Android OAuth client)

```sh
npx eas-cli@latest env:set --name EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID --value YOUR_WEB_CLIENT_ID --environment preview --visibility plaintext
```

## Google setup

Follow the checklist in [docs/google-setup.md](docs/google-setup.md). It covers the project, the permissions, the two OAuth clients, how to stay signed in and what to do when sign-in fails.

## Build the APK with EAS (no Android SDK needed)

In your own copy of this repo, first delete `projectId` from `app.json` and run `npx eas-cli@latest init`, so the project belongs to your Expo account.

```sh
npm install
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

The first build makes a signing key for you. Get its SHA-1 with:

```sh
npx eas-cli@latest credentials -p android
```

When the build finishes, open its link on your phone, download the APK and allow installs from your browser when Android asks.

## Check the APK before you install it

Only install an APK that EAS signed with your own key. A build made with `./gradlew assembleRelease` is signed with the debug key that ships with every React Native app, so anyone could make an update your phone accepts.

With the Android SDK on your computer you can check it. `VERSION` is the folder name you see in `build-tools`:

```sh
"$ANDROID_HOME"/build-tools/VERSION/apksigner verify --print-certs app.apk
```

The SHA-256 line must not start with `fac61745`. That is the debug key.

If the app on your phone came from a laptop build, Android refuses the EAS one. Send all waiting entries first, because uninstalling deletes them. Then uninstall the old app and install the new one.

## Code

- `src/app/` holds the routes
- `src/screens/` holds Today, Gym, Workout, Summary, Progress and Settings
- `src/features/` holds one folder per feature
- `src/lib/` holds the Google client, the offline outbox, the Docs and Sheets helpers and the cache
- `src/demo/` holds a fake Google for tests and the browser
- `src/state.tsx` holds app state, finishing, syncing and history loading
- `src/sheets.ts` reads and writes the sheet and adds missing tabs
- `src/routineSheet.ts` turns routines into rows of the `routines` tab and back
- `src/logic.ts` holds set hints, PRs, volume, nudges and the week count
- `src/data/routines.ts` holds the starter routine
- `src/config.ts` reads your settings from the environment

Checks: `npm test`, `npx tsc --noEmit` and `npx expo lint`. To try the app in a browser with demo data, run `npx expo start --web`.
