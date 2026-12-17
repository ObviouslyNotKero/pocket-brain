# Pocket brain

An Android gym logger that keeps your training history in your own Google Sheet. There is no server: the app talks straight to Google Sheets with your Google account.

## What it does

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

Paste the link to any Google Sheet in Settings on the home screen. The app adds the `sessions`, `sets`, `prs` and `routines` tabs with headers if they are missing.

Finished workouts go to `sessions`, `sets` and `prs` with `source` set to `app` and the workout id (`app-...`) in the workout id column. History loads from the same sheet when you sign in or pull down on the home screen.

The switch "Send workouts to your sheet" starts off. Leave it off while you still log in another app, or the same workout lands in the sheet twice. Workouts logged while it is off stay on the phone as trials.

## Routines tab

Routines live in the `routines` tab, one row per exercise, so you can change them in the sheet without a new build. Pull down on the home screen to load changes. If you save a workout as a routine in the app, the app writes all routines back to the tab. Until the tab has rows, the app shows a starter full body routine.

Columns: `routine`, `exercise`, `kind` (`weight`, `time` or `carry`), `sets`, `rep_min`, `rep_max`, `rest_s`, `superset` (rows in one routine with the same number are a superset), `step_kg` and `note`. Exercises appear in row order.

`sets` lists each set, split by commas:
- `50x8` is 50 kg for 8 reps, `50` is 50 kg with reps open, `x10` is 10 reps with no weight and `-` is an empty set
- `300s` is a timed set and `24x40m` is a carry of 24 kg for 40 m
- Start a set with `W` for warm-up, `F` for failure or `D` for a drop set, as in `W20x8`

Format the tab as plain text so Sheets doesn't turn `50` into a number or `x10` into something else.

## Settings that are yours

None of these live in the code. Set them as EAS environment variables for the `preview` environment, or in `.env.local` for builds on your laptop.

- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`: the web client ID from your Google Cloud project (required for sign-in)
- `EXPO_PUBLIC_SHEET_ID`: your sheet's ID, so a fresh install starts with it (optional, you can paste the link in the app instead)
- `ANDROID_PACKAGE`: your own Android package name, such as `com.yourname.pocketbrain` (optional, it must match your Android OAuth client)

```sh
npx eas-cli@latest env:set --name EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID --value YOUR_WEB_CLIENT_ID --environment preview --visibility plaintext
```

## Google setup

1. Make a Google Cloud project and turn on the Google Sheets API.
2. Set up the OAuth consent screen (Google Auth Platform) as External and add yourself as a test user.
3. Make an OAuth client of type Web application and put its client ID in `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.
4. Build once (below), then make an OAuth client of type Android with your package name and the SHA-1 of the signing key.
5. While the consent screen is in Testing, Google signs you out every 7 days. To stop that, add a public home page and privacy policy on the Branding page and publish the app on the Audience page.

If you change signing keys, add the new SHA-1 as another Android client or sign-in fails with DEVELOPER_ERROR.

## Build the APK with EAS (no Android SDK needed)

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

## Build on your laptop instead

Needs JDK 17 and the Android SDK. Put your settings in `.env.local` first.

```sh
npm install
npx expo prebuild -p android
cd android && ./gradlew assembleRelease
```

The APK lands in `android/app/build/outputs/apk/release/`. This build is signed with the debug key, so use its SHA-1 for the Android client:

```sh
keytool -list -v -keystore android/app/debug.keystore -alias androiddebugkey -storepass android -keypass android
```

## Code

- `App.tsx` switches screens
- `src/screens/` holds Home, Workout, Summary and Progress
- `src/state.tsx` holds app state, finishing, syncing and history loading
- `src/sheets.ts` reads and writes the sheet and adds missing tabs
- `src/routineSheet.ts` turns routines into rows of the `routines` tab and back
- `src/logic.ts` holds set hints, PRs, volume, nudges and the week count
- `src/data/routines.ts` holds the starter routine
- `src/config.ts` reads your settings from the environment

Checks: `npx tsc --noEmit`.
