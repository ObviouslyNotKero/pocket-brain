# Design research

Round 1 of the unslop swarm, 20 Dec 2026. Seven agents wrote reports: slop tells, great apps, Android and Material 3, UX laws, a screen audit, a copy audit and a storage baseline. This file condenses the first six. The storage numbers are in [storage.md](storage.md). Round 2 turns this into `design/STYLE.md` and round 3 applies it to each screen.

## How the research was done

- Evidence: the before shots in `docs/design-before-after/before/` (390 wide at 2x, demo data, clock fixed at 09:30 Sun 20 Dec) and the code at the start of `design/unslop`. Paths below are relative to `src/`.
- The owner's reference video shows a dark planner dashboard with soft blue light. Its frames stay outside the repo because they belong to someone else.
- Mobbin: the connector needs a paid plan and the free plan gives no access, so no Mobbin screens were used. App visuals with no link next to them are marked "observed": they come from knowledge of the apps and are less certain.
- `design/refs` is not in this copy and the "Pocket brain style" folder was empty.
- Skills followed by hand: gstack `design-taste`, `design-consultation`, `design-review` and `plan-design-review`; pstack `unslop` and `deslop`; Expo `expo-overview`, `expo-design-system`, `expo-animation` and `expo-ui`. Steps that need gstack's own scripts, a browser it launches or a person to answer questions were skipped.
- Each link sits next to the claim it supports. Material pages need JavaScript, so they were read in a browser.

## The ten findings that matter most

1. **The direction is right and the execution is the cliché.** Black with soft blue light is the brief. Light on every surface is the generated look: a shine on every screen, a halo behind each gauge and a lit top edge on every card. Light should mark the one live thing on a screen.
2. **The app is a stack of cards.** Today has 9 identical cards in one column, Settings 10 and Tasks 5. gstack counts an app built from stacked cards as a hard rejection. Rows and sections should be the default.
3. **Every title has an icon tile.** 26 `Card` call sites draw a coloured rounded square before the title. It is the most recognisable slop tell. Icons should stay only where they carry meaning.
4. **Eight area hues make a rainbow.** Journal and recovery are two pinks. Food orange is nearly the danger red. Day log yellow is nearly the "waiting" yellow. Colour should mean one thing each.
5. **Hierarchy is flat.** Card titles are 16, body is 16 and section headings 17, out of eight sizes. Great apps make numbers at least four times their labels and use clear weight steps.
6. **Spacing is one value.** Every card has 16 inside and 12 below, so nothing groups. Three steps (8, 16, 32) fix it.
7. **Today leads with the wrong thing and repeats itself.** A weekly gym gauge takes a third of the first screen. There are two Weather cards. The week count shows three times across Today and Gym.
8. **The copy has filler and drift.** "Workouts you log here show up here", "Needed" and "Optional" placeholders, four wordings for one undo failure, "your phone" and "this phone" mixed, outdated Settings text. The glossary below gives one name per thing.
9. **Android basics are missing.** Native dialogs render light because `expo-system-ui` is not installed. Haptics use the old vibrator. Several targets are 44 dp. The tab bar has no labels. Predictive back is off.
10. **Icons are half the bundle.** Every lucide icon ships, which is 53% of the JS. Remote caches have no cap and pass the 2 MB per-value limit in about 15 months. See [storage.md](storage.md).

## Where the reports disagree and what the swarm decided

The decisions come from the lead, using the research and the owner's direction (`docs/SWARM.md`, "Decisions for rounds 2 and 3"). Behaviour stays the same; anything that changes behaviour is listed for the owner at the end of this file.

| Topic | What the reports said | Decision |
| --- | --- | --- |
| How much light | Slop: shine on Today only, or on the five tab roots. Great apps: one fixed light per screen, as `Shine` does now. Audit: keep glow rare. | One soft blue light per screen, from the top (`Shine`), plus at most the one live element. No lit borders and no coloured halos. |
| Surfaces | Android: a ladder of blue-tinted near-blacks (about `#0B0F1E` to `#1E2645`) that separates cards by tone. Great apps: nothing between `#01` and `#0A`; raised surfaces neutral, about `#111318` to `#16181F`. Slop: fewer containers. | Pure black page. No surface between `#010101` and `#0A0A0A`. Groups sit on black split by hairlines. At most one raised surface per screen (inputs, sheets). |
| Area colours | Audit and UX laws: keep hues on data marks only. Slop and great apps: remove them. | All seven area hues go. Charts show the latest or current point in blue and the rest grey. |
| State colours | Slop: red, amber, green. Great apps: red and one "done" colour. UX laws: blue, red, yellow, green. | Blue to act or select. Red for over, late or failed. Yellow for waiting to send. Green for done. |
| Weights | Great apps: 400, 600, 700 (drop 500, which blooms on black). Android: keep 500, 600, 700, maybe 800 for one hero number. | Manrope only, 400, 600 and 700. |
| Spacing | Great apps: 4 pt base (4 to 8, 12 to 16, 32). Slop: 8 to 12 inside, 32 or more between. Audit and UX laws: 8, 16, 32. | 8, 16 and 32. |
| Tab labels | Android: all or none, icon-only allowed as a deliberate exception. Audit: labels, or at least on the active tab. | A label under every tab. A label on the active tab only is not Material. |
| Week gauge on Today | Audit: remove it. UX laws: shrink it to three discs. Slop: the one gauge in the app belongs on Today. Great apps: one arc style in one colour. | Not settled beyond light: the week gauge may be the one lit live element. Round 3 sets its size within the six-group limit. Food and Ring gauges lose their coloured glow either way. |
| Debrief scales | Audit: one row of 10. UX laws: one row gives about 33 px a step, under 48 dp. | Touch targets stay at least 48 dp, so keep two rows of five and make them quieter. A tap-to-open row needs the owner's OK. |
| Haptics | Great apps: four meanings. Android: map them to Android constants. UX laws: a success haptic at endings. | One helper with four meanings: tick, success, reject and attention. New haptics at endings need the owner's OK. |
| Motion | Great apps: 150 to 250 ms, no bounce. Android: tokens of 100, 200 and 250 ms; Material's own fast spatial curve runs 350 ms. | Under 250 ms with standard easing. Respect reduced motion. |
| Selected state | UX laws: capsule fill with white text. Audit: navy capsule or accent outline. Android: needs 3:1. | The accent means act or selected. One selected style, at 3:1 against its container. |
| Form placeholders | Copy: "Needed" becomes "Required". Audit and UX laws: labels carry the name and unit and placeholders go. | Not settled. Recommended: drop the placeholders and mark the required field in its label. |
| Debrief prompt | UX laws: keep "Fill tonight's debrief". Copy: "Write tonight's debrief". | Copy comes from the copy audit: "Write tonight's debrief". |

## 1. Slop tells

Sources: the catalog behind gstack `design-taste` and `design-review` (`lib/design-catalog.ts` in gstack), [Impeccable](https://www.mintlify.com/pbakaus/impeccable/concepts/anti-patterns) ([site](https://impeccable.style)), [Hallmark](https://github.com/nutlope/hallmark) ([rules](https://docsearch.algolia.com/mcp/docs/repo/nutlope/hallmark), [skill mirror](https://raw.githubusercontent.com/webiscorp/designskill-open/main/skills/hallmark/SKILL.md)), [Refero](https://raw.githubusercontent.com/referodesign/refero_skill/f78b4eccf112d7a179b92afeafdd7e8684560ac2/references/anti-ai-slop.md), [Supercharge Design](https://supercharge.design/blog/60-signs-of-ai-slop-in-ui-design), [Anthropic on frontend skills](https://claude.com/blog/improving-frontend-design-through-skills), [Linear's 2026 refresh](https://linear.app/now/behind-the-latest-design-refresh) and NN/g. pstack `unslop` rules 7, 13, 18, 20, 23, 27 and 33 were used for copy.

The owner's direction beats any checklist. Impeccable advises against dark mode with glowing accents and against pure black. Refero defaults to light mode. The brief asks for both, so those lines are overruled.

### Keeping the glow without the cliché

gstack's catalog names three shapes the app uses now: glowing edges on dark surfaces, a radial halo behind the hero and a spotlight across the top of the page. `Shine` is the spotlight. The `Gauge` glow is the halo. The lit top border on every card is the glowing edge. The reference video shows the way out: only the card being dragged glows. The bright parts are the data while the panels stay dark.

1. Light marks one live thing per screen. A screen with nothing live gets no light. Linear's refresh puts it as not competing for attention you have not earned.
2. Light is only ever the accent blue. No orange glow on Food and no pink glow on Ring.
3. Light is a tint, not an object: no visible disc, ring or edge. `Shine` now puts 40% of `#AFC1FF` over black, which peaks near `#464D66` and reads as grey fog. A smaller, deeper blue at lower strength reads as light. Check it on the phone.
4. Containers don't glow. Drop the `highlight` top border. A lit edge means "this is on".
5. Light can be earned: the gauge glows when the week goal is met.
6. Everywhere else blue is a solid fill: filled bars, today's disc, the selected tab, the primary button.
7. No blur and no glass. Android blur is off by default and costs speed on older versions ([Expo BlurView](https://docs.expo.dev/versions/v58.0.0/sdk/blur-view/)).

Saturated colours vibrate on dark backgrounds, so lighter, less saturated tones read better ([Material dark theme codelab](https://codelabs.developers.google.com/codelabs/design-material-darktheme/)). Apple also warns against bright objects on black ([HIG Color](https://developer.apple.com/design/human-interface-guidelines/color.md)). NN/g's dark mode article was read as background and no rule rests on it alone ([NN/g](https://www.nngroup.com/articles/dark-mode/)). The reference planner was itself made with Claude and carries tells: tracked monospace capital labels, an icon tile on every label and an arrow on the main button. Take its black, its blue and its light on data. Leave its labels.

### The tells and where the app stands

| Tell | Why it reads as generated | Pocket brain now | Fix |
| --- | --- | --- | --- |
| Purple and blue gradients | Models fall back on safe defaults, purple on white first ([Anthropic](https://claude.com/blog/improving-frontend-design-through-skills)); indigo to violet ([Refero](https://raw.githubusercontent.com/referodesign/refero_skill/f78b4eccf112d7a179b92afeafdd7e8684560ac2/references/anti-ai-slop.md), [Supercharge](https://supercharge.design/blog/60-signs-of-ai-slop-in-ui-design)) | Partly: the calendar hue `#A98BFF` is violet (`theme.ts` `hues.calendar`); `Shine` is a one-hue wash | One solid accent, no violet |
| Glow on dark | Neon and glowing accents ([Impeccable](https://www.mintlify.com/pbakaus/impeccable/concepts/anti-patterns), [Supercharge](https://supercharge.design/blog/60-signs-of-ai-slop-in-ui-design)) | Present: `Shine` via `components/Screen.tsx:27`; halos in `components/Gauge.tsx:31-37` in blue, orange (`features/macros/Screen.tsx:27`) and pink (`features/ring/Screen.tsx:42`); lit edge `theme.ts` `ui.card.borderTopColor` | The rules above |
| Glass and blur | An old trend turned crutch ([Impeccable](https://www.mintlify.com/pbakaus/impeccable/concepts/anti-patterns)); works only sparingly and hurts legibility ([NN/g](https://www.nngroup.com/articles/glassmorphism/)) | Partly: no blur, but the "glass edge" on every card | Opaque black; a scrim under sheets |
| Rainbow colour coding | No dominant colour ([Refero](https://raw.githubusercontent.com/referodesign/refero_skill/f78b4eccf112d7a179b92afeafdd7e8684560ac2/references/anti-ai-slop.md)); too many colours ([NN/g](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)); one colour, one meaning ([Apple](https://developer.apple.com/design/human-interface-guidelines/color.md)); Linear dropped coloured team icons ([Linear](https://linear.app/now/behind-the-latest-design-refresh)) | Present: eight hues in `theme.ts` `hues` | One accent plus state colours |
| Identical rounded cards | Same radius, border and shadow everywhere ([Impeccable](https://www.mintlify.com/pbakaus/impeccable/concepts/anti-patterns), [Supercharge](https://supercharge.design/blog/60-signs-of-ai-slop-in-ui-design), [Kosta Canatselis](https://world.hey.com/kostac/spot-the-slop-a-ui-designer-s-guide-to-fixing-ai-defaults-4c448c9c)) | Present without shadows: radius 26 via `ui.card` in `components/Card.tsx`, `StatTile` and `MetricTile`; six identical ring tiles | Shape follows role |
| Too many cards | Not everything needs a container ([Impeccable](https://www.mintlify.com/pbakaus/impeccable/concepts/anti-patterns)); cards take more space and scan worse than lists ([NN/g](https://www.nngroup.com/articles/cards-component/)) | Present: Today (`screens/Today.tsx`), Settings, Tasks, the brief in `features/debrief/BriefCards.tsx` | Group by job; lists stay lists |
| Icon tiles | A rounded square above every heading ([Impeccable](https://impeccable.style)); too many Lucide icons ([Supercharge](https://supercharge.design/blog/60-signs-of-ai-slop-in-ui-design)); icons that say nothing are noise ([NN/g](https://www.nngroup.com/articles/icon-usability/)) | Present: `IconTile` in `components/Card.tsx`, `MetricTile`, `features/debrief/EntryCard.tsx`, meal rows, day log rows, Gym routine row | No tiles; a bare `dim` icon only where it tells things apart |
| Emoji as icons | ([Refero](https://raw.githubusercontent.com/referodesign/refero_skill/f78b4eccf112d7a179b92afeafdd7e8684560ac2/references/anti-ai-slop.md)) | Absent | Lucide, one stroke |
| Everything centred | ([Impeccable](https://www.mintlify.com/pbakaus/impeccable/concepts/anti-patterns), [Supercharge](https://supercharge.design/blog/60-signs-of-ai-slop-in-ui-design)) | Partly: Gym stat tiles, ring footer (`features/ring/Screen.tsx:101`), idle Workout, gauge captions | Left-align; centre only a hero number or a button label |
| Uniform spacing | ([Impeccable](https://www.mintlify.com/pbakaus/impeccable/concepts/anti-patterns)); space sets things apart and links a heading to its content ([NN/g](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)) | Present: `ui.card` 16 inside, 12 below | 8, 16, 32 |
| Generic fonts at one weight | Inter and system fonts ([Anthropic](https://claude.com/blog/improving-frontend-design-through-skills)); same weight throughout ([Refero](https://raw.githubusercontent.com/referodesign/refero_skill/f78b4eccf112d7a179b92afeafdd7e8684560ac2/references/anti-ai-slop.md)); about three sizes is enough ([NN/g](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)) | Partly: Manrope is fine, but `type.strong` 16/600 sits beside body 16/500 in a scale of eight sizes | Fewer sizes, bigger steps |
| Tracked capital eyebrows | A label above every heading ([Hallmark](https://github.com/nutlope/hallmark)); capitals read fine for a word or two, so the template is the problem ([NN/g](https://www.nngroup.com/articles/glanceable-fonts/)) | Partly: one kicker, "Next workout" (`screens/WorkoutCard.tsx:89`) | Fold it into the title row |
| Monospace text | Code font as a "technical" costume ([Impeccable](https://www.mintlify.com/pbakaus/impeccable/concepts/anti-patterns)) | Absent | Tabular figures in Manrope |
| Decorative sparklines | ([Impeccable](https://www.mintlify.com/pbakaus/impeccable/concepts/anti-patterns)); a line with no scale says nothing ([Tufte](https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/)) | Partly: 48 by 40 `Spark` (`components/Charts.tsx`) on six ring tiles; Progress tile above a chart of the same data | Put the range in words, or drop it |
| Hero metric template | ([Impeccable](https://www.mintlify.com/pbakaus/impeccable/concepts/anti-patterns)) | Partly: the same gauge leads Today (`screens/WeekHero.tsx`), Food and Ring in three hues | One gauge style; screens lead with their own content |
| Invented stats | Never invent a metric ([Hallmark](https://raw.githubusercontent.com/webiscorp/designskill-open/main/skills/hallmark/SKILL.md)) | Absent, but "+16%" has no period (`Delta` in `components/Tiles.tsx`) | Say what it compares |
| Filler copy | Text that restates its heading ([Impeccable](https://www.mintlify.com/pbakaus/impeccable/concepts/anti-patterns)); every word earns its place ([NN/g](https://www.nngroup.com/articles/3-cs-microcopy/)); combine label and value ([Refactoring UI](https://www.refactoringui.com/previews/labels-are-a-last-resort)); no toast for a result already on screen ([Hallmark](https://docsearch.algolia.com/mcp/docs/repo/nutlope/hallmark)) | Partly: see the copy audit | Say what to do or say nothing |
| Arrows and badges on buttons | ([Supercharge](https://supercharge.design/blog/60-signs-of-ai-slop-in-ui-design)) | No arrows, but a navy icon badge on every primary button (`components/Button.tsx` `badge`) | No badge |
| Middle-dot meta | ([Supercharge](https://supercharge.design/blog/60-signs-of-ai-slop-in-ui-design)) | Absent on screens; one in the version line (`lib/updates.ts:37-39`) | Commas |
| Icon-only tabs | Labels must always show ([NN/g](https://www.nngroup.com/articles/icon-usability/)) | Present: `components/TabBar.tsx` | A label under each icon |

### Never do

1. An icon tile in front of a title.
2. A colour per area.
3. Light as decoration, on a container or in an area hue.
4. A card per feature, or a section split into several cards.
5. The same container style for every role.
6. The same fact twice on one screen.
7. The same gap everywhere.
8. A chart with no values, or a change with no period.
9. An invented or padded number.
10. A line that restates its button or describes the obvious.
11. Tabs without visible labels.
12. Centred text blocks.
13. Kickers, tracked capitals or monospace for ordinary text.
14. Blur, glass, gradient fills, gradient text or violet.
15. Emoji, arrows or badges on action buttons, or middle dots in meta lines.

## 2. What great apps do

### App by app

- **Things 3.** Lists at rest; only the open to-do becomes a card ([features](https://culturedcode.com/things/features/), [MacStories review](https://www.macstories.net/reviews/things-3-beauty-and-delight-in-a-task-manager/)). Weight and white space carry the hierarchy (same review). Blue stays the only accent in Dark and Black modes ([MacStories on 3.8](https://www.macstories.net/reviews/things-38-brings-dark-modes-to-the-ios-task-manager/)). Black mode exists so the app merges with an OLED device ([Cultured Code](https://culturedcode.com/things/blog/2018/12/dark-mode-for-ios/)), the closest precedent for the owner's look. Haptics only on direct manipulation, such as dragging a to-do (same review).
- **Linear.** A theme comes from three inputs (base, accent, contrast) in LCH. Elevation comes from the same maths ([redesign](https://linear.app/now/how-we-redesigned-the-linear-ui)). Less accent in the chrome and warmer, calmer neutrals ([refresh](https://linear.app/now/behind-the-latest-design-refresh)). Dimmer chrome, fewer and smaller icons, no coloured icon backgrounds, fewer and softer borders (same post). One family in two optical sizes ([redesign](https://linear.app/now/how-we-redesigned-the-linear-ui)). On mobile, glass only on the tab bar and scroll edges, with a light that shifts as you scroll ([liquid glass](https://linear.app/blog/linear-liquid-glass)).
- **Hevy.** Cut scope to logging, analytics and social ([how we built it](https://www.hevyapp.com/how-we-built-hevy/)). Last session's values prefill each set ([track workouts](https://www.hevyapp.com/features/track-workouts/), [previous values](https://help.hevyapp.com/hc/en-us/articles/34105442929943)). Ticking a set starts the rest timer ([rest timer](https://www.hevyapp.com/features/workout-rest-timer/)). A live strip of duration, sets and volume; the reward comes once, at the end ([track workouts](https://www.hevyapp.com/features/track-workouts/)). Observed: a dense table on a dark list with hairlines and one blue.
- **Strava.** Streaks are weekly and a late upload repairs them ([streaks](https://support.strava.com/hc/en-us/articles/36553427481997-Streaks-on-Strava)). Progress compares periods and drills into a week ([progress chart](https://support.strava.com/hc/en-us/articles/28437860016141-Progress-Summary-Chart)). One brand orange ([guidelines summary](https://madegooddesigns.com/strava-brand-guidelines/), secondary). The record button owns its place; an icon that stays orange when inactive muddies the accent ([Pratt critique](https://ixd.prattsi.org/?p=33047), secondary). Observed: three big stats in a row, smaller ones below.
- **Apple Health, Fitness and the HIG.** Rings mean one daily goal and nothing else ([activity rings](https://developer.apple.com/design/human-interface-guidelines/activity-rings.md)). The Health summary reorders by time of day ([Newsroom](https://apple.com/newsroom/2026/12/the-redesigned-apple-health-app-is-now-available)); Fitness gives each section one line and a tap to drill in ([MacStories](https://www.macstories.net/stories/the-new-fitness-app-in-ios-14/)). A chart states its takeaway in words ([charts](https://developer.apple.com/design/human-interface-guidelines/charts.md)): the value in the title, recent data in heavier colour, about four grid lines and bars from zero ([WWDC22 effective chart](https://developer.apple.com/videos/play/wwdc2022/110340/)); a glance chart needs no grid ([WWDC22 chart experiences](https://developer.apple.com/videos/play/wwdc2022/110342/)). Dark mode uses a dim base and brighter raised surfaces, at least 4.5:1 and ideally 7:1 for small text ([dark mode](https://developer.apple.com/design/human-interface-guidelines/dark-mode.md)). Body 17, minimum 11, no thin weights, few typefaces ([typography](https://developer.apple.com/design/human-interface-guidelines/typography.md)). Colour the one primary control only ([color](https://developer.apple.com/design/human-interface-guidelines/color.md)).
- **Nothing.** Monochrome icons so no app shouts; widgets answer at a glance ([Inverse](https://inverse.com/tech/nothing-phone-2-software-bruno-viegas-interview)). Black, white and one red ([guidelines summary](https://madegooddesigns.com/nothing-brand-guidelines/), approximate hexes). Dots as data in widgets ([Android Authority](https://androidauthority.com/nothing-os-3-hands-on-3488739)). Light on the back of the phone carries alerts so the screen stays quiet ([Dezeen](https://www.dezeen.com/2024/02/20/nothing-tech-smartphone-design-adam-bates-interview/)). Borrow the dots, not the proprietary font.
- **Arc.** The frame around the page is softly lit and colour is atmosphere ([Inverse](https://www.inverse.com/input/design/the-browser-company-arc-design-interview)): light belongs to the room, not to each card. Chrome collapses away ([Blake Crosley](https://blakecrosley.com/guides/design/arc), secondary). Unpinned tabs expire after 12 hours (same interview).
- **Opal.** No guilt; scary stats backfire ([designing for wellbeing](https://opalapp.com/blog/designing-for-wellbeing)). One score over time ([framework](https://opalapp.com/blog/opals-screen-time-framework), [App Store story](https://apps.apple.com/us/story/id1638394648)). The flourish is saved for rare milestones ([milestone reveal](https://opalapp.com/blog/the-milestone-reveal-moment)). Observed: one soft glow behind one hero object per screen, the app closest to the owner's look.

### Principles for Pocket brain

- **Type.** Numbers three to five times their labels. Units on the same baseline at a third to a half of the number's size. Suggested scale: display number 56 to 60 at 700 with a 20 unit in `dim`; metric number 28 to 32; screen title 28; row title 17 at 600; body 16 at 400; meta 13 in `dim`; nothing under 12. Tabular figures on every changing number.
- **Dark mode.** Text off-white (about `#EDEFF6`) and `dim` near 64%; Material uses 87%, 60% and 38% ([codelab](https://codelabs.developers.google.com/codelabs/design-material-darktheme/index.html)). Pure black can smear when pixels switch on during a fast scroll ([LookUp](https://medium.com/lookup-design/designing-a-dark-theme-for-oled-iphones-e13cdfea7ffe), [MacStories](https://www.macstories.net/?p=59182)), hence the empty band from `#01` to `#0A`.
- **Density.** Today's daily answers should fit in about one and a half screens. Each section is a label plus one line or one number. Detail lives one tap away.
- **One primary thing per screen.** One display number or one accent button, never both. Gym: "Start Full body". Food: "215 left of 2,000 kcal". Day log: the form.
- **Data.** "N left of target" for every goal. One arc style for one kind of goal. Bars from zero, latest in blue, the rest grey. Dots or segments for small counts (workouts 2 of 3, a 1 to 10 rating). 30-day grids as filled cells on a faint fill, with no outline per cell. Weekly streaks with no guilt copy. Chart titles state the takeaway ("Mood 7 yesterday, up from 6").
- **Motion.** Only with purpose, brief and interruptible ([HIG motion](https://developer.apple.com/design/human-interface-guidelines/motion.md)). Springs with no bounce by default ([WWDC23 springs](https://developer.apple.com/videos/play/wwdc2023/10158/)). Short, ease-out, transform and opacity only ([Emil Kowalski](https://emilkowal.ski/ui/great-animations)). Frequent actions lose their charm ([Rauno Freiberg](https://rauno.me/craft/interaction-design)). No count-ups on open; a gauge moves only when its value changes.
- **Haptics.** Crisp or none; strength matches importance; overuse makes people turn them off ([Android haptics](https://developer.android.com/develop/ui/views/haptics/haptics-principles)). One pattern per meaning. Haptics stay optional ([HIG haptics](https://developer.apple.com/design/human-interface-guidelines/playing-haptics.md)). Tick for a set or task, success for a save, reject for a failed save, attention for the rest timer. Never on scroll, tab switches, typing or opening screens.
- **Empty states.** One sentence about what will show up, plus the one action. Setup prompts move off Today.
- **From the reference video, keep:** heavy numerals with small units, segmented 1 to 10 bars, dot progress and a chart with a one-line takeaway. **Leave:** tracked mono capitals, an icon tile per panel and lit edges on every panel.
- Keep the `oled` and `glow` looks switchable, as the owner asked.

## 3. Android and Material 3

The app targets API 36 (Android 16). It has no `expo-system-ui`, no `expo-navigation-bar` and no direct Reanimated. Three Manrope files (500, 600, 700, about 98 KB each) load at runtime through `useFonts` in `app/_layout.tsx`. Manrope has tabular figures.

| Topic | What the platform says | App now | Change |
| --- | --- | --- | --- |
| Edge-to-edge | Enforced from API 35 ([edge-to-edge](https://developer.android.com/develop/ui/views/layout/edge-to-edge)) and no opt-out at API 36 ([Android 16 changes](https://developer.android.com/about/versions/16/behavior-changes-16)). Keep the gesture bar clear, no targets in gesture insets ([system bars](https://developer.android.com/design/ui/mobile/guides/foundations/system-bars)). The window no longer resizes for the keyboard, so use padding ([Expo keyboard](https://docs.expo.dev/guides/keyboard-handling/)) | Correct in `components/Screen.tsx`, `TabBar.tsx` and `Sheet.tsx` | Keep. No swipe rows in the side back-gesture strips. Optional: `expo-navigation-bar` with `enforceContrast: false` for three-button users ([navigation bar](https://docs.expo.dev/versions/v58.0.0/sdk/navigation-bar/)) |
| Dark theme | `userInterfaceStyle` is ignored on Android without `expo-system-ui` ([colour themes](https://docs.expo.dev/develop/user-interface/color-themes/), [app config](https://docs.expo.dev/versions/v58.0.0/config/app/)); build time only ([system UI](https://docs.expo.dev/versions/v58.0.0/sdk/system-ui/)) | Native alerts render light (`lib/restAlert.ts`, `screens/Workout.tsx`, `screens/WorkoutCard.tsx`, `screens/Settings.tsx`, `owner.ts`), plus the switch ripple and selection handles | Install `expo-system-ui` and add it to `plugins` |
| Large text | Non-linear scaling to 200%; test at the maximum; no sp for padding ([Android 14](https://developer.android.com/about/versions/14/features)). Caps per node ([RN Text](https://reactnative.dev/docs/text)). Large text is 18 pt or 14 pt bold ([WCAG](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)) | Text capped at 1.2 to 1.3 in 18 places, including body text in the set table (`components/ExerciseCard.tsx`) | Cap only display numbers. Side-by-side layouts reflow to a column at font scale 1.3 or more, used as a threshold only |
| Targets and TalkBack | 48 dp, labels state purpose, 4.5:1 for small text ([Android accessibility](https://developer.android.com/guide/topics/ui/accessibility/apps)); states need 3:1 ([WCAG](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)); hide subtrees and announce changes ([RN accessibility](https://reactnative.dev/docs/accessibility)) | `IconButton`, ghost and danger buttons, `Segmented` and the set-type button are 44; `Chip` 36 plus 4 slop. Toast has no role. `Shine` uses the iOS-only `aria-hidden`. Tab capsule `#2E3A72` is 1.96:1 | A `touch: 48` token; `hitSlop` on `IconButton` and `Chip`; `minHeight: 48` on `Button` and `Segmented`; a role on `Toast.tsx`; `importantForAccessibility="no-hide-descendants"` on `Shine` and the tab fade |
| Surfaces | Tone separates surfaces, shadows sparingly, scrim at 32% ([elevation](https://m3.material.io/styles/elevation/applying-elevation)); surface roles ([colour roles](https://m3.material.io/styles/color/roles)). APCA is not a standard and the WCAG 3 draft leaves text contrast open ([WCAG 3](https://www.w3.org/TR/wcag-3.0/)), so WCAG 2.2 is the bar | Page and cards both `#000`; edge `#1E2850` at 1.47:1 with a `#5470CC` top; `raised` `#10152C`. Text passes (19.1, `dim` 9.5, `faint` 7.6) but `dim` and `faint` look the same. Scrim 70% | Per the decisions. Make `faint` clearly lower or drop it. Keep the heavy scrim: 32% is invisible on black |
| Haptics | Crisp or none; use the platform constants; avoid legacy vibrations ([principles](https://developer.android.com/develop/ui/views/haptics/haptics-principles), [constants](https://developer.android.com/reference/android/view/HapticFeedbackConstants)). In Expo, impact and notification are simulated with the vibrator on Android; `performAndroidHapticsAsync` uses real feedback and needs no permission ([expo-haptics](https://docs.expo.dev/versions/v58.0.0/sdk/haptics/)) | `impactAsync(Light)` in `features/macros/MealForm.tsx`, `features/daylog/Form.tsx`, `features/debrief/Screen.tsx`, `features/capture/Card.tsx`, `features/tasks/useTasks.ts`, `screens/Workout.tsx`. Rest end buzzes, then adds `notificationAsync` | One `lib/haptics.ts`: `Toggle_On` and `Toggle_Off` for ticks, `Confirm` for saves, `Reject` for failed checks, `Long_Press` for delete. Rest end keeps its long pattern and drops the extra call. Keep `VIBRATE`. Test the mapping |
| Motion | Material moved components to springs; curves stay for transitions ([tokens](https://m3.material.io/styles/motion/easing-and-duration/tokens-specs), [specs](https://m3.material.io/styles/motion/overview/specs)). Reduce motion is readable ([AccessibilityInfo](https://reactnative.dev/docs/accessibilityinfo)). Predictive back is on by default at API 36 ([Android 16](https://developer.android.com/about/versions/16/behavior-changes-16)) unless the Expo flag opts out ([app config](https://docs.expo.dev/versions/v58.0.0/config/app/)) | Press opacity 0.7 only; `Sheet` fades; `predictiveBackGestureEnabled: false`; nothing intercepts back | Turn predictive back on. Tokens: press 100, state 200, enter 250; easing `[0.2, 0, 0, 1]` and `[0.34, 0.8, 0.34, 1]`. `Animated` with the native driver and a reduced-motion hook; no Reanimated |
| Navigation bar | Icon plus a one or two word label on every item, 3:1 for icons, re-selecting scrolls to top, no swiping between tabs ([M3 navigation bar](https://m3.material.io/components/navigation-bar/guidelines)) | Icons only; no scroll to top | Labels on every tab; `useScrollToTop` in `Screen.tsx`; a 3:1 indicator |
| Fonts | The `expo-font` config plugin embeds fonts at build time, which beats `useFonts` ([expo-font](https://docs.expo.dev/versions/v58.0.0/sdk/font/)) | Runtime load; the splash waits | Embed one family with three weights; keep `useFonts` for web; keep weights inside `type`. A system font would change with the phone maker's skin and theme packs |
| Expressive ideas | Give the main content the most space and brightest surface; emphasis on key numbers only; break shape to draw the eye; one or two hero moments ([M3 Expressive](https://m3.material.io/blog/building-with-m3-expressive)) | All cards radius 26 | One hero block on Today; flatter list groups; hero moments for finishing a workout and closing the day's food. `@expo/ui` brings native Material parts but pulls in Compose: weigh it in round 4 ([Expo UI](https://docs.expo.dev/versions/v58.0.0/sdk/ui/)) |

Top changes, in order: `expo-system-ui`; the haptics helper; 48 dp targets; predictive back; tonal and hairline rules on black with 3:1 selected states; font scaling rules; embedded fonts; tab labels, scroll to top and the small TalkBack fixes.

## 4. UX laws

The owner's video lists 20 laws; Hick's law was added beside cognitive load. Definitions come from [Laws of UX](https://lawsofux.com/) and, for three laws it does not cover, NN/g.

| Law | Rule | Where the app breaks it | Fix |
| --- | --- | --- | --- |
| [Aesthetic-usability](https://lawsofux.com/aesthetic-usability-effect/) | Every screen reads right in grayscale and at 200% font | Today's prettiest element is the week gauge; in grayscale its 9 cards weigh the same | Check both before shipping |
| [Proximity](https://lawsofux.com/law-of-proximity/) | 8 inside a group, 16 between related groups, 32 between sections | Food's "kcal eaten" sits far from its number; the debrief scales run together; the food search floats outside its form | Spacing tokens; move the search into the form |
| [Von Restorff](https://lawsofux.com/von-restorff-effect/) | One filled accent per screen, the primary action | About 5 accent uses on Today; white selected chips outshine "Log meal"; over-target bars barely differ (`features/macros/Amount.tsx`) | Count accents in review; red plus the warning icon for over |
| [Zeigarnik](https://lawsofux.com/zeigarnik-effect/) | Started work shows on Today with a resume action; nothing nags about work never started | A saved debrief draft (`features/debrief/useDraft.ts`) never shows on Today | Owner's OK needed (list below) |
| [Tesler](https://lawsofux.com/teslers-law/) | If the app can know a value, it fills it | Labels repeat units with "Needed" and "Optional" (`features/macros/MealForm.tsx:58`) | Units as field suffixes; more in the owner list |
| [Prägnanz](https://lawsofux.com/law-of-pr%C3%A4gnanz/) | Simple shapes; segments only for countable things; one "editable" style | Food gauge in quarters, Ring in fifths; three dashed "editable" boxes | Continuous arcs; one `ui.editable` style (hairline plus pencil) |
| [Serial position](https://lawsofux.com/serial-position-effect/) | Most used on top; last slot is a real next step | Today ends with a second Weather card; kcal left sits mid-Food; the debrief ends on the stress source | Reorder (display only; the doc text keeps its order) |
| [Progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/) | Two levels at most; setup text only when not set up | Settings keeps every setup paragraph after linking; the workout tip shows every time (`screens/Workout.tsx:193`) | Drop text once linked; tip only before the first tick. Macro fields stay visible |
| [Common region](https://lawsofux.com/law-of-common-region/) | A card only for one tap target, a form that saves together or one Today module | Tasks in 5 cards; Settings in 10; Gym stat tiles; the brief in many cards | Lists with section labels |
| [Goal gradient](https://lawsofux.com/goal-gradient-effect/) | "N left of T" with a fill toward the target | The week count shows three times; the workout summary ignores the week | Week discs once per screen and on the summary |
| [Similarity](https://lawsofux.com/law-of-similarity/) | Same look, same job; one meaning per colour | Four selected styles; fields, chips and secondary buttons share `colors.raised` | One selected style; fields never look like buttons |
| [Recognition over recall](https://www.nngroup.com/articles/recognition-and-recall/) | Show what the owner would have to remember | Unlabelled tabs; Settings shows link IDs | Tab labels; more in the owner list |
| [Pareto](https://lawsofux.com/pareto-principle/) | Daily actions get the best spots | Two full setup cards on Today | One "Set up" row at the bottom |
| [Occam's razor](https://lawsofux.com/occams-razor/) | Remove before adding | Second Weather card, counts in headings, the background-load toast (`state.tsx:316`) | Cut them |
| [Parkinson](https://lawsofux.com/parkinsons-law/) | Common logs in two taps after typing; undo over confirm | The debrief needs a line of text to save (`features/debrief/logic.ts` `canSave`) | Fields start one line high |
| [Uniform connectedness](https://lawsofux.com/law-of-uniform-connectedness/) | A total and its parts share a region; a control sits by what it controls | Day log's pager sits between the form and the list it pages | One day pager in the header |
| [Active user](https://lawsofux.com/paradox-of-the-active-user/) | Help only when empty, not set up or failed | Permanent help lines in Workout, Settings and the debrief | Show them only when needed |
| [Cognitive load](https://lawsofux.com/cognitive-load/) | At most 6 groups and one primary action above the fold | Today 9 groups and about 21 targets; the debrief form has 39 controls | Today in 5 groups: capture, glance, agenda, next workout, debrief |
| [Default effect](https://www.nngroup.com/articles/the-power-of-defaults/) | Likely values preselected; mood scores and risky switches start empty or off | Good now: meal type, today's date, last weights, empty scales | Keep; one change in the owner list |
| [Peak-end](https://lawsofux.com/peak-end-rule/) | Endings lead with the result and feel final | The summary opens with three equal tiles; records come second in yellow | Records first in white, then the week, then one line of stats |
| [Hick](https://lawsofux.com/hicks-law/) | At most 5 options with one chosen | Day log category chips grow without limit | Four most used, then "More" |

## 5. Screen audit

Method: gstack `design-review` and `plan-design-review` applied by hand to the before shots, then the code read to name each fix.

- **Grades:** design C, AI slop D. Hierarchy D, typography C, spacing C, colour B-, states C, large text C+, copy C+. Motion could not be graded from stills.
- **Hard rejection:** an app UI made of stacked cards.
- **First impression of Today:** busy. The eye goes to the "2/3" gauge, the "Start workout" pill and the orange food bar, not to the day.
- **Trunk test:** partial on tab screens (no tab labels) and stack screens; fail on idle Workout.
- **What the reference does differently:** unequal panels sized by content, one label row per panel with meta on the right, the number as the panel with its control beside it, dot and segment progress, labelled navigation and about 8 panels in view where Today shows 2 or 3.

Scores out of 10: hierarchy, density, consistency, copy, data, craft.

| Screen | Scores | Leads right? | Main fixes |
| --- | --- | --- | --- |
| Today (`screens/Today.tsx`) | 3 4 5 6 5 5 | No: capture and a week gauge; tasks start near 940 pt | One weather slot (rename the brief's `WeatherCard` to `BriefWeather`); glance numbers first; calendar and tasks as one agenda; one "Set up" row instead of setup cards (`features/weather/Card.tsx`, `features/calendar/Card.tsx`, `features/ring/Card.tsx`); "Full body" with "3 exercises, 9 sets" as meta and no kicker or chips (`screens/WorkoutCard.tsx`); no background toasts |
| Gym (`screens/Gym.tsx`) | 7 5 6 5 7 6 | Yes | Stat tiles become one meta line; hide the routine list when there is one routine; "Routines" without a count; a visible "Progress and records" row instead of the unlabelled icon; 32 above and 8 below section titles (`components/Tiles.tsx` `Section`) |
| Food (`features/macros/Screen.tsx`) | 5 6 6 6 6 6 | Partly: kcal left sits below the form | Search field inside the always-open form (`MealForm.tsx`); "215 left of 2,000 kcal" with macro bars above it; one continuous arc with no orange glow; no icon tiles on meal rows (`MealRow.tsx`) |
| Day log (`features/daylog/Screen.tsx`) | 6 6 5 7 6 6 | Yes | One time control instead of the segment plus dashed box (`Form.tsx`); a small "+" chip; one bar colour; time in a left column; one `MonthGrid` shared with Gym |
| Journal (`features/debrief/Screen.tsx`) | 3 3 5 6 6 5 | No: a 1,300 pt empty form at 09:30 | Brief first before evening (owner's OK); quieter scales; fields start one line high; one brief card with dividers (`BriefCards.tsx`); 14 to 16 pt field labels (`components/Input.tsx`) |
| Settings (`screens/Settings.tsx`) | 4 3 6 4 5 5 | Partly | Grouped lists; status as text, never an ID fragment; one line under "Send workouts to this sheet"; setup text out of the list (`source.tsx` `linkInfo`); back chevron inline with the title (`components/Screen.tsx`); version left aligned |
| Tasks (`features/tasks/Screen.tsx`) | 7 6 6 7 7 7 | Yes | One sectioned list; one heading style; "Show 1 done" as a text row |
| Weather (`features/weather/Screen.tsx`) | 5 5 5 5 5 5 | Partly | No cards in the empty state; accent "Use my location"; search on submit |
| Ring (`features/ring/Screen.tsx`) | 7 6 6 7 6 5 | Yes | No icon tiles on `MetricTile`; one-line labels so values align; "8h 12m" as one value; no pink glow; footer left aligned |
| Progress (`screens/Progress.tsx`) | 5 4 5 5 7 5 | Partly | Exercise picker as chips or rows; the detail card as hero; no repeated facts |
| Workout, idle (`screens/Workout.tsx`) | 3 2 2 4 n/a 3 | No | Use `Screen` with a title, one line and a "Go to Gym" button; Finish stays the only accent when active |
| Tab bar (`components/TabBar.tsx`) | 7 7 7 4 n/a 7 | | Labels; the same edge as other floating surfaces |

### Problems across screens

| Job | Copies now | Merge into |
| --- | --- | --- |
| Number with unit and label | `Stat`, `StatTile`, `MetricTile`, `Amount` and eight inline copies | One `Metric` (hero, display, num) with a baseline unit |
| Row with a divider | Nine copies, from `MealRow` to `TaskRow` | `List`, `ListRow` and `Divider` |
| 30-day grid | Gym inline, daylog `Month` | `MonthGrid` |
| "You can change this" box | Three dashed boxes | `ui.editable` |
| Not set up prompt | `ConnectPrompt`, `RingPrompt`, calendar, weather `Locate` | One `SetupRow` |
| Inline error | `Problem` plus raw danger text in four places | `Problem` and `Waiting` |
| Day navigation | Food header, Day log mid-page, Journal segments | One `DayPager` in the header |
| Selection | White chip, white scale cell, navy segment, navy tab | One selected style |

- There are four heading treatments for two levels. `h2` 17, `strong` 16 and body 16 are too close.
- Screen headers differ between tab and stack screens. The date shows on Today, Food and Ring but not on Day log or Journal.
- Text links ("Full brief in Journal") are about 36 pt tall.
- One-off style values outside `theme.ts`: 76 raw spacing, type, radius or border values, 77 raw sizes, 25 raw icon sizes and 342 inline style objects. Worst: `components/ExerciseCard.tsx`, `components/Tiles.tsx`, `components/Picker.tsx`. Off-scale `6` appears 16 times. Icons use 10 sizes where three would do. 18 colour overrides on type styles need status text styles. No raw hex outside `theme.ts`.

### Ten fixes, ranked

1. Rebuild Today around the day.
2. Drop icon tiles; title rows get a `meta` slot.
3. De-card Settings, Tasks and the brief with `List` and `ListRow`.
4. One `Metric` component.
5. Journal by time of day (owner's OK).
6. Colour on meaning only; gauges without tinted segments or coloured glow.
7. Type steps with real contrast and `type.button`, `type.chip` and `type.input` tokens.
8. One header, one day pager, labelled tabs and a real idle Workout screen.
9. The Food form in one box.
10. Tokens for the one-offs, one selected style and no background-load toasts.

Quick wins: remove the second Weather card; stop toasting background loads; drop counts from headings; replace the two filler lines; use the ellipsis character.

## 6. Copy audit and glossary

About 550 user-facing strings were read (`src`, tests and demo data skipped). 88 rows were flagged. Two strings had a comma before "and" (`source.tsx:12`, `features/debrief/Screen.tsx:34`). One grammar bug: "1 sets" (`screens/Workout.tsx:137`). No string holds personal data; the "Linked" placeholder's ID fragment is dropped below.

### Glossary: one name per thing

| Thing | Use | Never |
| --- | --- | --- |
| Tabs | Today, Gym, Food, Day log, Journal | |
| Morning entry | Brief; entry title "Morning brief"; filter "Briefs" | Morning (alone), report |
| Doc it comes from | Briefs doc | Morning briefs doc |
| Evening entry | Debrief; form title "Evening debrief"; filter "Debriefs" | Journal entry, evening (alone) |
| Doc it goes into | Journal doc | a doc, journal (lower case) |
| Doc with tasks | Tasks doc | a doc, hub |
| Quick note | Capture (noun and verb) | thought, inbox item |
| Sheets | Gym log, Food sheet, Day log sheet | your Google Sheet |
| Saving a meal or activity | Log: "Log meal", "Log activity" | Log it, Add, Save |
| One day log row | Entry | item, row |
| Saved here, not yet in Google | Waiting to send; button "Send 3 workouts" | outbox, sync, queue, trial, pending |
| Where unsent data lives | this phone | your phone, device |
| Gym words | workout, routine, exercise, set, record, estimated one-rep max | PR, e1RM, session |
| The ring | Ring; brand name and "token" only in Settings | API token on Today |
| Weather list | Saved places | Weather places |
| Google permission | Allow access; "Tap Allow access" in errors | permission was not given |
| Loading | "Loading your day log", no dots or full stop | Loading..., Loading |
| Contractions | Couldn't, isn't, won't | Could not |
| Units | `12 kg`, `45 min`, `2,000 kcal`, `30 g`, `90s` | Kg, mixed "90 s" and "90s" |
| Missing number | – | No data |

### Cross-cutting fixes

- "this phone" everywhere except "phone settings" in `features/weather/Card.tsx:49`, which means the Android settings app. Affected: `state.tsx:186`, `features/macros/Screen.tsx:96`, `features/macros/MealForm.tsx:48`, `features/tasks/useTasks.ts:22`, `features/debrief/Screen.tsx:113`, `features/capture/Card.tsx:27` and `:29`, `features/daylog/Screen.tsx:142`, `screens/Summary.tsx:30`, `screens/Settings.tsx:149`.
- "Couldn't" in `features/tasks/useTasks.ts:22`, `features/capture/Card.tsx:29`, `features/daylog/Form.tsx:98`.
- One undo failure line: "Too late to undo. That {entry, debrief, change, meal} is already being sent." (`features/daylog/Screen.tsx:136`, `features/debrief/Screen.tsx:111`, `features/tasks/useTasks.ts:28`, `features/macros/logic.ts:130`).
- `components/Card.tsx:80` prefixes "Couldn't load: ". Pass the subject in: "Couldn't load your Briefs doc: Google is busy right now."
- Send errors are lower case because they follow "Waiting to send: ". Keep that.
- Plural fixes need a helper and a test: `screens/Workout.tsx:137`, `screens/Gym.tsx:143`, `screens/Settings.tsx:151`.
- Leave alone the labels that `features/debrief/logic.ts:200-206` writes into the Journal doc ("Done:", "Win:" and so on). Other tools parse them. The brief labels in `features/debrief/briefs.ts:5` also stay.

### Rewrites

| Where | Now | Rewrite |
| --- | --- | --- |
| `source.tsx:14` | "Morning briefs", old heading format | Title "Briefs doc". About: each day starts with a line like `=== 2026-12-20 ===` and has sections like `## Weather`; briefs show in Journal and on Today |
| `source.tsx:13`, `features/debrief/Screen.tsx:143` | Briefs and debriefs in one doc; "fill the evening debrief" | "Your debriefs and mood log. New debriefs go next to your latest dated entry, or under an Entries heading." and "save and read your debriefs" |
| `source.tsx:12` | Comma before "and" | "Needs a log tab for meals and a targets tab with key and value columns." |
| `source.tsx:10` | "A To-dos or Goals heading…" | "A doc with To-dos, Tasks, Reminders or Goals headings. Captures go under Quick capture." |
| `source.tsx:11` | "Entries become rows that match your header row…" | "Each entry adds a row under your column headers. A blank sheet gets headers." |
| `source.tsx:36`, `features/ring/Card.tsx:16-17` | "Add the link", "Add the token" open Settings | "Add your {file} link in Settings to {what}." and "Connect your ring in Settings to see sleep and recovery." with "Open Settings" |
| `screens/Settings.tsx:63` | "Linked (abc123...). Paste to change" | "Linked. Paste a new link to change it." |
| `screens/Settings.tsx:99` | "Read only. The app never changes your calendar." | "The app only reads your calendar." |
| `screens/Settings.tsx:149`, `screens/Gym.tsx:17` | "trial", "kept on phone", "in your sheet" | "Turn this on once you stop logging workouts in another app, or each workout lands in the sheet twice. Until then workouts stay on this phone." and "Kept on this phone only", "sent" |
| `screens/Settings.tsx:151`, `screens/Gym.tsx:143` | "Send now", "Send 3 waiting" | "Send 3 workouts" ("Send 1 workout") |
| `screens/Settings.tsx:158` | "Weather places" | "Saved places" |
| `lib/updates.ts:37-39` | "App code: update 1a2b3c4d · no channel" | "Update 1a2b3c4d, production channel" or "Built-in code, no update channel" |
| `features/ring/Settings.tsx:50`, `:60` | "Token saved. Paste to change", "Open ring data" | "Token saved. Paste a new one to change it.", "Open Ring" |
| `state.tsx:351` | "Google permission was not given…" | "You didn't allow Google access, so this stays off." |
| `lib/api.ts:18`, `google.ts:33` | Two wordings | "Google needs your permission. Tap Allow access." |
| `state.tsx:296`, `:300` | "your Google Sheet", "Allow Google Sheets access" | "Add your Gym log link in Settings to load your history", "Tap Allow access under Gym log in Settings to load your history" |
| `features/tasks/Card.tsx:28` | "Nothing to do. Enjoy it.", "No tasks loaded yet." | "No open tasks.", "Pull down to load your tasks." |
| `features/debrief/Card.tsx:28` | "Fill tonight's debrief" | "Write tonight's debrief" |
| `features/capture/Card.tsx:27`, `capture/send.ts:8`, `tasks/send.ts:11` | "Link a doc in Settings" | "Saved on this phone. Add your Tasks doc in Settings to send it." |
| `screens/Gym.tsx:121`, `:124` | "Empty workout", "Workouts you log here show up here." | "Start empty workout", "Finished workouts show up here." |
| `screens/Gym.tsx:88`, `:95` | "in 30 days", "goal 4 a week" | "last 30 days", "Goal: 4 a week" |
| `screens/Workout.tsx:137` | "1 sets aren't ticked…", "1 sets logged." | "1 set isn't ticked and won't be saved.", "1 set logged." |
| `screens/Workout.tsx:193` | Sets done plus a long tip | "3 of 9 sets done", then "Tap a set number to change its type. Hold it to delete." |
| `screens/Workout.tsx:153`, `:159` | "Update routine with today", "Everything in this workout will be deleted." | "Update routine with this workout", "This deletes every set in this workout." |
| `screens/Workout.tsx:221-222`, `components/ExerciseCard.tsx:42` | "-15 s", "+15 s", "Kg" | "-15s", "+15s", "kg" |
| `components/Picker.tsx:71`, `:88` | "Add it", "Last done 2026-12-17" | "Create exercise", "Last done Thu 17 Dec" |
| `screens/Progress.tsx:71`, `:50` | "Best estimated one-rep max per session, last 24 sessions", "Best estimate" | "Estimated one-rep max, last 24 workouts", "Best estimated max" |
| `state.tsx:186` | "It's saved on your phone and will try again." | "Workouts stay on this phone and send when they can." |
| `lib/restAlert.ts:34` | Long notification ask | "Allow notifications so the rest timer can buzz when the screen is off or the app is closed." |
| `features/macros/MealForm.tsx:84`, `:73` | "Log a meal", "Search or log a food" | "Meal", "Search foods or type a new one" |
| `features/macros/MealForm.tsx:113`, `:117` | "Less", "More" | "Half a serving less", "Half a serving more" |
| `features/macros/Screen.tsx:43`, `:140` | "Add a kcal target to your sheet…", "Nothing logged this day." | "Add a kcal row to the targets tab to see what's left.", "Nothing logged on this day." |
| `features/daylog/Form.tsx:178` | "Log it" | "Log activity" |
| `features/daylog/Screen.tsx:112` | "Connect your sheet" | "Connect your Day log sheet" |
| `features/daylog/logic.ts:213`, `:215` | "Say what you did first", "The end is later than now" | "Add what you did", "End time can't be in the future" |
| `features/debrief/Screen.tsx:31-34` | Long empty states | "No briefs yet. Add your Briefs doc in Settings." / "No debriefs yet. Save one above, or add a dated heading like "Thu 17 Dec" under Entries." / "Nothing here yet. Save a debrief above, or add a dated heading like "Thu 17 Dec" to your Journal doc." |
| `features/debrief/Screen.tsx:169-171`, `:159` | "Morning", "Evening", "Add another" | "Briefs", "Debriefs", "Add another debrief" |
| `features/debrief/BriefCards.tsx:102` | "Open full brief" (clashes with "Full brief in Journal") | "Open brief page" |
| `features/debrief/Form.tsx:95` | "Write at least one line to save, such as…" | "Write at least one line to save." |
| Loading lines | "Loading your calendar.", "Loading your journal...", "Loading" | "Loading your calendar", "Loading your journal", "Loading your day log", "Loading the forecast" |
| `features/tasks/Screen.tsx:46` | "The app reads bullets under…" | "No open tasks. Add bullets under a To-dos, Tasks, Reminders or Goals heading in your Tasks doc." |
| `features/weather/Screen.tsx:111`, `:119` | Two wordings for the 5-place limit | "You can save up to 5 places. Remove one to add another." |
| `features/weather/data.ts:11` | "weather service said 500" | "the weather service isn't working. Try again later" |
| `features/weather/Card.tsx:49` | Long location-off line | "Location is off. Turn it on in phone settings to see the weather here. Saved places still work." |
| `features/ring/logic.ts:144` | "Recovery above your week" | "Recovery higher than usual", "lower than usual", "about usual" |
| `screens/Summary.tsx:30` | "…no longer on your phone. Your sheet still has it…" | "This workout is no longer on this phone. If it was sent, your Gym log still has it." |

Keep as they are: "Waiting to send", "Keep going", "Finish", "Discard", "Back to today", "Saved places", "Mood, last 14 days", "Couldn't save: … Your text is still here.", the "left of … kcal" form and the Google and ring setup errors in `lib/api.ts` and `features/ring/logic.ts`, which name the fix.

## Behaviour changes that need the owner's OK

The restyle keeps behaviour the same. These came up in the research and wait for the owner:

1. Today shows a started debrief ("Debrief started, 2 of 5 written") with Resume (`features/debrief/logic.ts` `cardState`).
2. Journal shows the brief first before evening and the debrief as one row until then.
3. Settings link rows open an edit sheet with the paste field and the help text.
4. Settings shows linked file names instead of IDs (one Drive metadata read).
5. Debrief scales as rows that open when tapped and close to "Mood 7".
6. Save a debrief with only the three scores.
7. Before noon, open the debrief on Yesterday when yesterday has none.
8. An "Add from today" chip that puts ticked tasks and the workout into "Done".
9. Day log category picked from the last entry with the same text.
10. The last few foods as chips when the food search is empty (the form stays open).
11. Recent exercises first in the picker.
12. The weekly workout goal as a setting (fixed at 3 in `logic.ts` `weekGoal`).
13. A success haptic when a workout finishes or a debrief saves.
14. A Settings switch to turn haptics off.
15. One line after a debrief saves, from data already there ("Saved. Mood 7, up from 6 yesterday.").

## Needs the phone

- Dark system dialogs after `expo-system-ui`. Check that the phone's own per-app dark mode does not repaint the app.
- The strength of `Shine` and the blue on the OLED panel.
- Smearing of near-black surfaces next to pure black while flinging Today.
- Haptic feel. Turning off touch feedback in system settings must silence them.
- Predictive back: from a stack screen, from Today to home, with the meal keyboard open and from Workout.
- 200% font size on Today, Food and Workout.
- Three-button navigation: any grey scrim behind the tab fade.
