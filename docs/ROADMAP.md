# Roadmap

## Problem

A second brain in Google Drive is easy to read on a laptop and slow to use on a phone. Checking the day takes five apps, and writing one line into a doc takes a minute. Small entries get skipped, so the brain goes stale.

## Who it is for

The owner, who keeps a second brain in Google Docs and Sheets and wants to see today and add to it in a few seconds. The app is built for one person. The code is public with nothing personal in it, so anyone can fork it and build it with their own settings.

## What good looks like

- Opening the app answers "what is today?" without a tap
- Any entry takes under 10 seconds and works with no signal
- Nothing entered is ever lost or written twice
- The docs and sheets stay readable and keep their layout

## Rules

- No server. The phone talks to Google and a keyless weather API.
- Nothing personal in the repo. Every source is a link in Settings or an `EXPO_PUBLIC_` variable. These values end up inside the APK, so they are not secrets; access depends on the files staying private to the owner's Google account.
- A Google permission is asked for only when a feature that needs it is turned on.
- Writes go through one outbox on the phone. Every send checks whether a retry already landed.
- The app never rewrites text it did not create, apart from ticking a task.

## Issues

Each is done when its logic has tests, typecheck and lint pass, and the screen follows `design/STYLE.md`.

0. **Base.** Style guide, theme, bottom tabs, settings, outbox, Docs and Sheets helpers, demo backend for the browser. Restyle the gym screens.
1. **Today.** Calendar for today across the user's visible calendars, tasks, weather, today's workout and quick capture on one page. Each card works alone when the others have no data.
2. **Weather.** Temperature now, high, low and rain chance where the user is, plus saved places. Works without location permission.
3. **Tasks.** Read goals and to-dos from a linked doc, sort by due date, tick off and write back. A setting picks strike through or delete the line. Undo before sending.
4. **Quick capture.** One box adds a dated bullet to the Quick capture section of the same doc.
5. **Day log.** Timestamped entries added as rows to a linked sheet, matched to its header row.
6. **Food.** Log a meal and show what is left of each target. Targets and known foods come from the linked sheet.
7. **Debriefs.** Read morning briefs and evening debriefs from a linked doc and add the evening debrief with a short form.
8. **Ring.** Sleep, recovery, HRV, resting heart rate, skin temperature and steps. On hold until the rest is done.

## Later

- **Today weather from the brief.** The Today brief card already shows the brief's Weather card in the morning (`WeatherCard` in `src/features/debrief/BriefCards.tsx`). Still open: whether it should replace the separate Weather card on Today.

## Not doing

Job tracker, one-tap logs, public API.
