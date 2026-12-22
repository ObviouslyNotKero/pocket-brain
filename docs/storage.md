# Storage and size

How big the app is, what it keeps on the phone and how round 4 of the unslop swarm cuts both. Design research is in [design-research.md](design-research.md).

## Baseline (20 Dec)

### Method

- Measured on 20 Dec 2026 in a read-only copy of the start of `design/unslop`: Expo SDK 58.1.4, React Native 0.88.2, Continuous Native Generation with no `android/` folder. Builds wrote only to `/tmp`. No code changed.
- `npx --yes @expo/agent-cli@latest status --json` to confirm the SDK and setup.
- `npx --yes @expo/agent-cli@latest export -p android --source-maps` for the Hermes bundle (68 s, two runs gave the same bytes).
- `npx expo export -p android --no-bytecode --source-maps` for a per-package split of the plain JS, read from the source maps.
- `npx expo export:embed --platform android --dev false --minify true` for the JS an APK build would embed.
- `npx expo export -p web --source-maps` for comparison.
- On-device record sizes come from the app's own `finishWorkout`, `absorbWorkout`, `parseBriefs` and `absorb`, run in a scratch test with realistic content.
- No APK was built: the swarm runs no `eas build` and this machine has no Android toolchain.
- Skills: Expo `expo-overview` (every claim checked against the SDK 58 docs) and gstack `benchmark` (measure twice, name the limiter). gstack's own scripts and browser runs were skipped.

### JS bundle

| Measure | Size |
| --- | --- |
| Hermes bundle (`.hbc`) with source maps | 4,745,684 B (gzip 1,538,523 B) |
| Hermes bundle without source maps | 6,055,340 B |
| Plain JS, no bytecode | 4,432,769 B |
| JS an APK build embeds (minified) | 4,432,607 B |
| Modules | 3,707 |
| Web export, all JS | 3,912,318 B in 17 files |
| Web shared chunk | 2,633,874 B (gzip 322,968 B), 89.5% of it lucide |

Compare bundles only with source maps. Without them Hermes keeps debug info inside the bytecode, so the file grows by 1.3 MB. React Native's Gradle task passes a source map flag by default, so the 4.7 MB figure is the one that matches an APK.

Plain JS by package:

| Package | Bytes | Share | Modules |
| --- | --- | --- | --- |
| lucide-react-native | 2,345,503 | 52.9% | 2,214 |
| react-native | 688,772 | 15.5% | 461 |
| expo-router | 520,856 | 11.8% | 415 |
| App code (`src`) | 254,872 | 5.7% | about 90 |
| react-native-svg | 125,892 | 2.8% | 113 |
| expo | 97,181 | 2.2% | 46 |
| react-native-screens | 73,738 | 1.7% | 77 |
| expo-notifications | 44,028 | 1.0% | 57 |

The app imports 69 icons from 39 files, yet every lucide icon ships. Its barrel file alone is 761,532 B. Tree shaking is off: the [tree shaking guide](https://docs.expo.dev/guides/tree-shaking/) says it is on by default from SDK 54, but the installed CLI defaults it to off and the measured bundle shows it off.

### Assets and fonts

- 29 assets, 316,946 B.
- Three Manrope weights (500, 600 and 700): 98,080 B, 98,120 B and 97,996 B, about 294 KB together. They load at runtime and the splash waits for them.
- 26 small expo-router images, about 23 KB.
- No `<Image>` is rendered anywhere, so GIF and WebP decoding is not needed.

### Dependencies

No dependency is unused. `expo-constants` and `expo-linking` have no direct import but are peers of `expo-router`. `react-dom` and `react-native-web` serve the web demo only and are not in the APK. Native weight comes from `expo-notifications` (it pulls in Firebase messaging even with remote notifications off), `expo-updates` (kotlin-reflect) and `react-native-screens` (Material and AppCompat). R8 can shrink all three.

### Native config

| Setting | Now |
| --- | --- |
| `expo-build-properties` | Not installed |
| R8 minify and resource shrinking | Off |
| ABIs | All four; the preview profile builds a universal APK |
| Hermes | On; Hermes V1 is the SDK 58 default ([build properties](https://docs.expo.dev/versions/v58.0.0/sdk/build-properties/), [Hermes](https://docs.expo.dev/guides/using-hermes/)) |
| New Architecture | Always on from SDK 55 ([New Architecture](https://docs.expo.dev/guides/new-architecture/)) |
| JS bundle in the APK | Stored uncompressed (`enableBundleCompression` defaults to off) |
| OTA updates kept | Up to 2 (`maxUpdatesToKeep`), about 4.7 MB each today ([updates](https://docs.expo.dev/versions/v58.0.0/sdk/updates/)) |
| HTTP cache | OkHttp disk cache up to 10 MB, set by React Native in `OkHttpClientProvider.kt` |
| `runtimeVersion` | Fingerprint policy: any native change needs a new APK and cannot ship over the air |

### On-device data

Everything sits in AsyncStorage (one SQLite file on Android) except the ring token in SecureStore, the HTTP cache and downloaded updates. The app uses no file system, SQLite or image cache of its own.

| Key | Holds | Size | Pruned today |
| --- | --- | --- | --- |
| `pb.finished` | Finished workouts | about 3.4 KB each | Every unsynced one plus the newest 200 |
| `pb.active` | Workout in progress | about 4.9 KB | Removed on finish |
| `pb.brain` | Last sets, 24-point series and records per exercise | 14 to 60 KB | Series capped at 24 |
| `pb.outbox` | Unsent writes | 250 B to 1 KB an item | Removed once sent |
| `pb.tally` | Row counts that make resends safe | about 80 B each | Newest 20 |
| `pb.remote.briefs:<doc>` | Every parsed brief | about 4.4 KB a day (each line stored twice) | Never |
| `pb.remote.journal:<doc>` | Every parsed journal entry and mood | about 0.87 KB a debrief | Never |
| `pb.remote.dayLog.<sheet>` | Day log rows | 175 B a row | Newest 2,000 rows |
| `pb.remote.macros:<sheet>` | Food log, foods and targets | 191 B a meal | Newest 1,000 log rows |
| Other `pb.remote.*` | Tasks, one day's events, forecasts, 7 ring days | Small | Sweep keeps 5 keys per family |
| Settings, routines, flags, weather places, debrief draft | | A few KB | Bounded |
| `pb.*.broken`, `pb.outbox.unreadable.*` | Copies of values that failed to parse | Rare | Never |

Growth, assuming 4 workouts a week, 1 brief and 1 debrief a day, 10 day log rows and 5 meals a day:

| Key | 1 month | 6 months | 12 months |
| --- | --- | --- | --- |
| `pb.finished` | 58 KB | 354 KB | 680 KB (200 cap reached) |
| `pb.remote.briefs` | 132 KB | 800 KB | 1.6 MB, no cap |
| `pb.remote.journal` | 26 KB | 160 KB | 317 KB, no cap |
| `pb.remote.dayLog` | 52 KB | 315 KB | 350 KB (cap reached near 200 days) |
| `pb.remote.macros` | 49 KB | 192 KB | 211 KB (cap reached near 200 days) |
| `pb.brain` | 20 KB | 40 KB | 60 KB |
| Everything else | 75 KB | 75 KB | 75 KB |
| Total | about 0.4 MB | about 1.9 MB | about 3.3 MB |

### Limits and risks

- AsyncStorage on Android caps the whole database at 6 MB and one value at about 2 MB ([limits](https://react-native-async-storage.github.io/2.0/advanced/Limits)).
- The briefs cache passes 2 MB in about 15 months and then cannot be read back.
- The total nears 6 MB in about two years. After that every write fails, outbox saves included.
- Each cache refresh rewrites the whole value: a 1.6 MB briefs value on every refresh, the whole workout list on every finish.
- `getDoc` asks for the full Docs API JSON with no `fields` mask. OkHttp caches it too. Not measured.
- With "Send workouts to this sheet" off, workouts stay on the phone: about 58 KB a month. Since 22 Dec only the newest 60 stay (about 3 to 4 months, roughly 250 KB at most); older ones also leave Progress and records after the next history load unless the Gym log has them.
- SQLite is never vacuumed, so Android's figure may not drop after pruning even though growth stops.

### Safe to prune and never to delete

- **Safe:** synced workouts beyond what screens use (trends use the last 8, the Gym list the last 5); every `pb.remote.*` key, since all of it can be fetched again; keys for docs or sheets no longer linked; `pb.weather.seen`.
- **Never:** `pb.outbox` and `pb.outbox.unreadable.*`, unsynced workouts, `pb.active`, `pb.settings`, the routine keys, `pb.accounts`, `pb.googleHeld`, `pb.brain`, `pb.debrief.draft`, `pb.weather.places`, `pb.weather.here`, `pb.tally` (clearing it while an item is pending could append a row twice), the `*.broken` copies and the SecureStore token.

## Planned savings

| Change | Where | Saving | Status |
| --- | --- | --- | --- |
| Deep icon imports (`lucide-react-native/icons/<name>`) plus a lint rule against the bare path | 39 files, `eslint.config.js` | `.hbc` 4,745,684 B to 2,860,464 B (−40%); modules 3,707 to 1,579 | Measured in a scratch copy; `tsc` passes |
| Tree shaking flags as well | `eas.json` build env | `.hbc` 2,750,428 B (−42%); embedded APK JS 4,432,607 B to 2,085,010 B (−53%) | Measured; experimental flags, so deep imports come first |
| One ABI (`arm64-v8a`) | `expo-build-properties` `buildArchs` | About 30 to 40 MB off a 60 to 75 MB universal APK ([app size](https://docs.expo.dev/distribution/app-size/), [Android app size](https://github.com/expo/fyi/blob/main/android-app-size.md)) | Estimate; needs a build |
| R8 and resource shrinking | `enableMinifyInReleaseBuilds`, `enableShrinkResourcesInReleaseBuilds` | A few MB of dex ([reduce app size](https://developer.android.com/topic/performance/reduce-apk-size)) | Needs a build; test every screen for stripped classes |
| GIF and WebP off | `gifEnabled`, `webpEnabled` | Small | Needs a build |
| Latin subset of Manrope | Font files copied into the repo, `app/_layout.tsx` | About 294 KB to 96,432 B (−67%) | Measured |
| Embed fonts at build time | `expo-font` config plugin | Startup stops waiting on font loading | Needs the phone |
| Keep unsynced plus the newest 30 synced workouts | `storage.ts` `writeFinished` | 680 KB to about 100 KB at 12 months | Estimate |
| Trim remote caches before storing (briefs 60 days, journal 120 entries and 60 days of mood, day log 500 rows, food log 60 days), skip values over 512 KB, sweep stale keys | `lib/remote.ts` | AsyncStorage at 12 months: 3.3 MB to about 0.8 MB | Estimate |
| Store each brief line once | `features/debrief/briefs.ts` | About 40% of the briefs cache | Optional; check every consumer |
| `Cache-Control: no-store` on Google requests (not `cache: 'no-store'`, which adds a cache-busting query) | `lib/net.ts`, native only | Up to 10 MB of HTTP cache | Needs the phone |
| `fields` mask on `getDoc` | `lib/docs.ts` | Smaller Docs responses and faster refresh | Needs a real doc |
| Settings storage line and a safe Clear cache | `lib/usage.ts` (done in 4a), `features/storage` | Shows data and cache size; clears only `pb.remote.` keys | Round 4b, in progress |

Leave `enableBundleCompression` off: it would save about 1.6 MB after the icon fix, but it can slow startup. Every native change above needs a new APK because of the fingerprint runtime policy.

### Needs a real build or the phone

- APK size before and after: build the preview profile and note the artifact size, or run `npx expo prebuild -p android --clean` then `./gradlew assembleRelease` in `android/`. The swarm runs neither, so the owner measures this.
- What makes up the APK: Android Studio's Analyze APK, `apkanalyzer apk file-size app.apk` or `unzip -lv app.apk | sort -n | tail -20`.
- On the phone: Settings, Apps, Pocket brain, Storage gives app size, user data and cache. Note all three before and after.
- Cold start after the icon fix, which drops about 2,100 modules.
- HTTP cache size before and after the `no-store` header.
- R8: open every screen to catch classes stripped by mistake.

## After

| Measure | Baseline (20 Dec) | After | Change | How measured |
| --- | --- | --- | --- | --- |
| Hermes bytecode in an Android export (`.hbc`) | 4,745,684 B | 2,715,888 B | −2,029,796 B (−42.8%) | `expo export -p android --source-maps`, byte count, at the end of round 5 (2,736,988 B after round 4a) |
| Same, gzip −9 (what an update downloads) | 1,549,080 B | 1,148,287 B | −25.9% | gzip −9 of the `.hbc`, end of round 5 |
| JS bundle embedded in the APK | 4,432,702 B | 2,075,994 B | −2,356,708 B (−53.2%) | `expo export:embed`, stored uncompressed in the APK |
| Assets shipped with each update | 29 files, 316,946 B | 26 files, 22,750 B | −92.8% | `metadata.json` of the export; fonts now embedded at build time |
| Modules left in the bundle | 3,681 | 1,443 | −60.8% | source map; lucide icons 2,214 to 84 |
| Web demo JS | 3,910,219 B | 1,593,360 B | −59.3% | `expo export -p web` |
| Native code in the APK | 4 ABIs | arm64-v8a only | about 30 to 40 MB off (estimate) | needs a build |
| Dex and resources | no R8 | R8 and resource shrinking on | a few MB (estimate) | needs a build |
| On-phone data at 12 months | about 3.3 MB | about 1.2 MB | about −64% (estimate) | model in this file with the round 4a caps: one copy per cache, values over 512 KB skipped, briefs 60, journal 120 entries and 60 moods, newest 30 synced workouts |
| Growth after 12 months | about 2.9 MB a year, nears the 6 MB cap in about two years | flat: phone-only workouts capped at the newest 60, only unsent workouts can grow | stops the cap risk | same model |
| HTTP cache of Google responses | not measured | `Cache-Control: no-store` on native requests | up to 10 MB (estimate) | needs the phone |

The APK size itself and Android's app storage figures need a build and the phone; see "Needs a real build or the phone" above.
