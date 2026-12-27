# Style

The single source of truth for how Pocket brain looks, moves and reads. `src/theme.ts` is the code version of this file: change both together. Screens use the shared parts in `src/components` instead of one-off styles. If a value is missing, add it here and to the theme first.

## Direction

A black OLED phone lit by one soft blue light.

- **The use scene decides dark.** One person, one phone with an OLED screen, glanced at many times a day, often in a dim room or at the gym. The page is pure black so those pixels switch off.
- **One light source per screen.** A soft blue glow falls from just off-centre at the top (`Shine`). It is light, not a colour: it never fills a box and never outlines one. At most one more thing on a screen may glow and only while it is live (a running workout, a goal reached).
- **Light marks the data, not the containers.** The owner's reference is a dark planner dashboard where panels stay dark and only the filled bars, dots and the main number catch the blue. We take that idea, its black and its soft blue. We leave its tracked capital labels, its icon tile on every panel and its lit panel edges.
- **Quiet chrome, loud numbers.** One family, three weights. A number is at least four times the size of its label on the screen's main figure. Labels are short, sentence case and dim.
- **Rows before boxes.** Content sits on black in sections and lists split by hairlines. A box appears only when it has a job.
- **Colour means something or it is not there.** Blue is for act and selected. Red, yellow and green are for state. Areas are told apart by their names and place, never by a hue.

Two looks share one switch: `look` in `src/theme.ts`. `oled` is the default. `glow` keeps the earlier, navier tint and softer accent in case the owner prefers it. Both keep the page at `#000000`.

## Colour

| Token | `oled` | `glow` | Use |
| --- | --- | --- | --- |
| `bg` | `#000000` | `#000000` | The page. Cards sit on it too. |
| `text` | `#EDEFF5` | same | Main text and numbers. Off-white, never `#FFF`. |
| `dim` | `#A3A8B5` | same | Labels, units, secondary text, idle icons |
| `faint` | `#81869A` | same | Placeholders and meta that nobody has to read |
| `hairline` | `#25282F` | `#1E2647` | Dividers, card edges, empty cells, progress tracks |
| `raised` | `#16181E` | `#141A31` | Things you type into or tap (inputs, chips, ghost buttons) and things that float (sheet, toast) |
| `chart` | `#3A3F4B` | `#343E6E` | Bars and points that are not the current one |
| `track` | `#646A7A` | `#5D6690` | The track of a switch that is off, with a `text` thumb |
| `accent` | `#AFC1FF` | `#9DAFEB` | Act: the primary button, links, the current bar or point |
| `accentInk` | `#0A0F24` | same | Text and icons on `accent` |
| `selected` | `#5163B2` | same | The selected tab, segment or chip, with `text` on top |
| `light` | `#4766FF` | `#3F5BE0` | Light only: `Shine` and a live glow. Never text or a fill. |
| `danger` | `#FF5F57` | same | Over target, late, failed, delete |
| `warn` | `#FFD60A` | same | Waiting to send |
| `good` | `#45C486` | same | Done, saved, growth |
| `scrim` | `#000000B3` | same | Behind a sheet |

- **Weather data colours** (`weather` in `src/theme.ts`) are the one exception to the single accent. The accent rule is for things people act on; these colours are a reading, like a chart axis. They live only inside the weather graph and its current reading, never on a button, link or other card. Temperature runs violet (-15), ice blue (0), pale (10), amber (20), orange (28), coral (35) and stops short of `danger`. There is no green, so blue to orange stays readable with red-green colour blindness. Every reading also has a number, a word or a position. The bar also has its own typeface, Google Sans Flex (`weather.fonts`, a Latin subset in `assets/fonts`), used nowhere else.
- Contrast (WCAG 2.2, checked in `src/__tests__/theme-test.ts` for both looks): every text colour is at least 4.5 to 1 on `bg` and `raised`. `text` on `selected` is 4.8 to 1. `selected` is at least 3 to 1 against `bg` and `raised`, so a selected state shows without its label. `track` is at least 3 to 1 on `bg` and the `text` thumb at least 3 to 1 on `track`, so a switch that is off still shows. `dim` (8.8 to 1 on black) and `faint` (5.8 to 1) stay clearly apart.
- No surface between `#010101` and `#0A0A0A`: near-black greys smear next to off pixels when the page scrolls.

## Type

Manrope from `@expo-google-fonts/manrope`, weights 400, 600 and 700 only. Take every text style from `type` in the theme and never set `fontWeight` or a raw `fontSize`: Android picks the weight from the font file.

| Token | Size and line | Weight | Use |
| --- | --- | --- | --- |
| `display` | 56 / 60 | 700 | The one number a screen is about. Tabular figures. |
| `unit` | 28 / 34 | 600, `dim` | The unit after a `display` number |
| `title` | 28 / 34 | 700 | Screen title |
| `metric` | 28 / 32 | 700 | The number in a `Metric`. Tabular figures. |
| `heading` | 20 / 26 | 600 | Section heading |
| `strong` | 16 / 22 | 600 | Row title, inline number |
| `body` | 16 / 24 | 400 | Text |
| `button` | 16 / 20 | 600 | Button label |
| `caption` | 14 / 20 | 400, `dim` | Secondary text, units after small numbers, meta |
| `label` | 14 / 18 | 600, `dim` | Card title, input label, chip and segment text |
| `small` | 12 / 16 | 600, `dim` | Chart axis and tab labels. Nothing is smaller. |
| `link` | 14 / 20 | 600, `accent` | Inline link |

- Sentence case everywhere. No capitals for emphasis, no letter spacing on labels, no monospace.
- Numbers that change or line up use tabular figures (`Metric` does this).
- Text scales with the phone's font size. Cap only `display` numbers at 1.2 and tab bar labels at 1.3 (`maxFontSizeMultiplier`), so five labels stay whole in one row. Body, labels and buttons grow freely. Side-by-side numbers wrap to a column at large sizes instead of shrinking.

## Space, shape and touch

- Spacing `space`: `xs` 4, `s` 8, `m` 16, `l` 24, `xl` 32, `xxl` 48. Nothing else.
- Rhythm: 8 inside a group and between a label and what it names, 16 between rows and related groups, 32 between sections. More space above a heading than below it.
- Screen edge and card padding are 16.
- Radius by role, `radius`: `cell` 4 (heat cells, bars), `field` 12 (inputs, toast, inner tiles), `card` 20 (a card), `sheet` 28 (top corners of a sheet), `pill` 999 (buttons, chips, segmented controls, tab bar).
- Lines, `stroke`: `hair` 1 for dividers and card edges, `focus` 2 for today's ring and a selected tile.
- `touch` is 48: every tap target is at least 48 by 48 dp. Keep a smaller visual and add `hitSlop` to reach 48, as `IconButton`, `Chip` and `Segmented` do.

## Elevation and light

Shadows vanish on black and blur is slow on Android, so depth comes from three things only.

1. **Level 0, `bg`.** Everything sits here by default.
2. **A hairline.** One 1 dp `hairline` edge marks a card or splits rows. Never a coloured or brighter top edge.
3. **Level 1, `raised`.** Controls you type into or tap and things that float above the page (sheet, toast, the rest panel). Never a container for content. Nothing is raised twice: a button on a floating panel sits on `bg`.

Light: `Shine` is in every `Screen`. Nothing else glows. No shadows, no blur, no glass, no gradients except the tab bar fade.

## Motion

- **First ask whether it should move.** Tab switches, scrolling, typing and toggles never animate. Press feedback is an instant 0.7 opacity.
- **Durations**, `motion.duration`: `press` 100, `state` 200, `enter` 250. Nothing longer. Screen changes use the native stack default. Sheets fade. The exercise picker slides up, or fades with reduced motion.
- **Easing**, `motion.easing`: `out` (Material emphasized decelerate) for things that enter or leave, `move` (Material standard) for things that move on screen. Never ease-in. No bounce.
- **Only opacity and transform**, with the native driver. Do not add an animation library in this round: Reanimated is a size decision for round 4.
- **Reduced motion**: `useReducedMotion()` from `src/lib/motion.ts`. When it is on, drop movement and scale, keep opacity changes at the `state` duration and set values without sweeping.
- A number does not count up when a screen opens.

## Haptics

One helper, `haptic(kind)` from `src/lib/haptics.ts`, with four meanings. On Android it uses the native `performAndroidHapticsAsync` constants, which follow the phone's touch feedback setting and need no vibrator; elsewhere it uses the plain expo-haptics calls. Settings has "Vibrate on taps and saves" (on by default): off silences `tick`, `success` and `reject`; `attention` (rest over) always buzzes.

| Kind | When | Android |
| --- | --- | --- |
| `tick` | A set or task ticked | `TOGGLE_ON` |
| `success` | A meal, entry, debrief or capture saved to the outbox | `CONFIRM` |
| `reject` | A save blocked by a missing field, an action that failed | `REJECT` |
| `attention` | The rest timer is over | the long vibration pattern |

One per user action, at the same moment as the visual and never the only feedback. Never on scroll, tab switches, typing, opening a screen or pull to refresh.

## Parts

Import these from `src/components`. Change a part here before working around it in a screen.

- **Screen**: every screen. Title, optional `aside` (the date) and one `action`. Holds `Shine` and the safe areas.
- **Section** (`List.tsx`): a `heading` with an optional `action`, 32 above and 8 below, then its content.
- **List, ListRow, Divider** (`List.tsx`): rows of one kind. A row is at least 48 high: `label`, optional `detail` under it, a trailing `value` or `accessory`, an optional bare `leading` icon. `onPress` adds a chevron (`chevron={false}` for rows that act in place). `List` puts a hairline between rows.
- **Card**: a hairline box on black. Use it only for one tap target, a form that saves together or one Today module. Title row: quiet `title` left, `meta` or `action` right. `onOpen` adds a chevron and makes the row 48 high. `icon` and `hue` are ignored.
- **Metric**: a number with its `unit`, a `label` above and an optional `compare` below. Sizes `display`, `metric` and `inline`. `tone` is `danger`, `warn` or `good` when the number carries state. `Amount` wraps it on Food; use `Metric` directly when you touch a screen.
- **Button**: `primary` (the one accent fill on a screen), `ghost` (`raised`) and `danger` (`raised` with `danger` text). 48 high, pill. An icon is optional and sits inline; most buttons need none.
- **IconButton**: 44 visual, 48 touch. Always has a label for TalkBack.
- **Chip** and **Segmented**: 48 touch. Selected is a `selected` fill with `text`. Segmented holds two or three choices. A row of four chips, like the meal types, grows to fill one row instead of wrapping one chip alone.
- **Set tick** (`ExerciseCard`): a round check, never a field. A `faint` hairline ring until done, a `good` fill with `accentInk` when done. 32 visual, 48 touch.
- **EmptyState**: one sentence and at most one action. Mark the action `primary` when it is the only thing the screen asks for, as Weather's "Use my location".
- **Charts**: `Bars` with the current bar in `accent`, the rest in `chart` and values on top. `HeatGrid` with filled cells in `accent`, empty ones in `hairline` and today ringed in `text`. Mark one cell `current` and only it stays `accent`, with the other filled cells in `chart`. `ProgressBar` filling in `accent` or `danger` on a `hairline` track. A trend line (Ring) is `dim` with the latest point in `accent` and its period in words: "Lines show the last 7 days".
- **Input**: label above in `label`, `raised` fill, 48 high. **Sheet**: `raised`, rows 48 high. **Toast**: `raised`, one line, tap to dismiss.
- **Waiting** and **Problem**: one status line with an icon, in `warn` and `danger`. Give `Problem` a `subject` from the glossary so it reads "Couldn't load your Briefs doc: Google is busy right now."

## Rules

### One thing per screen

Each screen has one display number or one primary button, never both competing.

- Today: capture and the week stay on top; the rest follows the time of day (`src/screens/todayOrder.ts`): from 04:00 the brief, calendar, tasks and ring lead; from 12:00 calendar, tasks, workout and food; from 18:00 the debrief prompt, food and day log. Setup prompts (Calendar, Weather) sit together in a "Set up" section at the bottom.
- Gym: "Start" on the next routine is the one primary button. The stats become one line.
- Food: kcal left is the one number. The always-open meal form keeps its place.
- Day log: the log form. The day pager and date sit in the header, as on Food, and the time logged is `metric` size. Journal: the latest entry, with the debrief form below it.
- Settings: a grouped list of connections, each a row with its state.

### Cards, sections and lists

- Group by job, not by feature. A screen is a few sections; a section is a heading and rows.
- One kind of item is a list, never a stack of cards. Settings is a grouped list; tasks, meals and entries are rows.
- No card inside a card. Never split one section across several cards.
- A card's title is quiet. The content under it is the loud part.

### Numbers and units

- The unit follows the number on the same baseline at about half its size: "215 left of 2,000 kcal".
- Goals read "N left of T unit" with a bar or dots that fill toward the target.
- A change says what it compares: "+16% over 24 workouts", never "+16%" alone.
- A missing number is "–", not "No data".
- Units: `12 kg`, `45 min`, `2,000 kcal`, `30 g`, `90s`.
- A set is "55 kg × 8", from `setWords` in `src/logic.ts`.
- A duration is "45 min" under an hour and "2h 45m" or "2h" from an hour, from `duration` in `src/words.ts`.
- A time of day is 24-hour: "18:30".

### Charts

- A chart answers a question and its title says the answer: "Mood 7 yesterday, up from 6".
- The current or latest point is `accent`; the rest is grey. Bars start at zero.
- Dots or segments for small counts (workouts 2 of 3, a 1 to 10 score). A ring only for one weekly or daily goal.
- No sparkline without its values in words beside it.

### Empty, loading and error states

- Empty: one sentence on what will show here and the one action that fills it. Setup prompts live in Settings or shrink to one row in Today's "Set up" section.
- Loading: "Loading your day log", no dots, no spinner over the whole screen.
- Error: what went wrong and what is safe. "Couldn't save: Google is busy. Your text is still here."
- Toast only for what the screen does not already show: an error, an undo, a change made in the background. Never for a load that worked.

### Icons

- Lucide, stroke 2 to 2.25, sizes 16, 20 and 24 only.
- An icon only where it helps find or tell apart something at a glance: the tab bar (with labels), a meal type, a weather condition, a row action. Bare, in `dim`, never on a tile.
- No emoji, no text glyphs as icons, no arrow on an action.

### Buttons and selection

- One `primary` button per screen, for the main thing the screen is for. Everything else is `ghost`, a row or a link.
- A button says what happens and keeps that name through the flow: "Log meal", "Start Full body".
- One selected style everywhere: `selected` fill, `text` on top, plus the state for TalkBack.

### Forms

- Labels sit above fields and stay visible. A placeholder shows an example or the unit, never "Needed" or "Optional".
- The app fills what it can know; the owner corrects it. Likely values start selected; scores and outward or destructive switches start empty or off.
- A 1 to 10 scale is two rows of five, each step 48 high.
- The meal form on Food is always open.

### Access

- Every tap target is 48 by 48 dp. Every icon-only control has a label. Selected, checked and disabled states are set for TalkBack.
- Decorative layers (`Shine`, the tab bar fade) are hidden from TalkBack.
- Colour never carries meaning alone: pair it with a word, a number or an icon.
- Check each screen at 200% font size and in grayscale before it ships.

### Copy

Plain English, short sentences, sentence case, active voice, contractions. No comma before "and". No filler, no line that restates its button, no "Welcome", "Let's" or "Overview".

| Thing | Say | Never |
| --- | --- | --- |
| Tabs | Today, Gym, Food, Day log, Journal | |
| Morning entry and its doc | Brief, "Morning brief", Briefs doc | Morning, report |
| Evening entry and its doc | Debrief, "Evening debrief", Journal doc | Journal entry |
| Tasks and quick notes | Tasks doc, capture | hub, inbox item |
| Saving a meal or activity | Log: "Log meal", "Log activity" | Log it, Add, Save |
| One day log row | Entry | item, row |
| Saved here, not yet in Google | Waiting to send, "Send 3 meals" | outbox, sync, queue, trial, pending |
| Where unsent data lives | this phone | your phone, device |
| Gym words | workout, routine, exercise, set, record, estimated one-rep max | PR, e1RM, session |
| Ultrahuman | Ring on Today; "Ultrahuman ring" and "token" only in Settings | API token on Today |
| Google permission | Allow access | scopes, permission was not given |

## UX laws

1. One filled accent element per screen and it is the primary action. (Von Restorff)
2. Each colour has one meaning app-wide. (Similarity)
3. Same look, same job: one selected style and fields never look like buttons. (Similarity)
4. A card only for one tap target, a form that saves together or one Today module. (Common region)
5. 8 inside a group, 16 between related groups, 32 between sections. (Proximity)
6. A total and its parts share one region and a control sits next to what it controls. (Uniform connectedness)
7. If the app can know a value, it fills it. (Tesler's law)
8. Likely values start selected; scores and risky switches start empty or off. (Default effect)
9. At most six top-level groups and one primary action above the fold. (Cognitive load)
10. One decision shows at most five options, one already chosen; the rest go behind search or a sheet. (Hick's law)
11. Two levels of disclosure at most and the trigger says what it reveals. (Progressive disclosure)
12. Help and setup text shows only when something is empty, not set up or failed. (Paradox of the active user)
13. Goals read "N left of T unit" and fill toward the target. (Goal-gradient)
14. Anything started and not finished shows on Today with a resume action. (Zeigarnik)
15. Endings lead with the result and feel final; errors say what is safe. (Peak-end)
16. The top slot holds the most used number or action and the last slot a real next step. (Serial position)
17. Daily actions get the best spots; one-off setup never takes a full card on a daily screen. (Pareto)
18. Common logs finish in two taps after typing; reversible actions get undo instead of a confirm. (Parkinson's law)
19. Show what the owner would otherwise remember: labelled tabs, last time's numbers, recent picks. (Recognition over recall)
20. Remove before adding and check every screen in grayscale and at 200% font. (Occam's razor, Prägnanz, aesthetic-usability)

## Never do

1. An icon tile in front of a title or row.
2. A colour per area. Blue acts or selects; red, yellow and green show state.
3. Light as decoration: no glowing edges, no halo behind a number, no glow in any colour but `light`.
4. A card per feature, a card inside a card or a section split across cards.
5. The same box, radius and padding for every container.
6. The same information twice on one screen, or a title echoed by its button.
7. The same gap between everything.
8. A chart without values or a change without its period.
9. An invented or padded number.
10. A line that restates the button or describes the obvious.
11. Tabs with icons and no labels.
12. Centred text blocks. Centre only a single hero number or a button label.
13. A kicker or tracked capital label above a heading, or monospace for ordinary text.
14. Blur, glass, shadows, gradient fills, gradient text or violet.
15. Emoji, arrows on actions, an icon badge on every button or middle dots in meta lines.

## Safe choices and risks

- Safe: a bottom tab bar with labels, grouped lists, one accent, Manrope with tabular figures. The owner should never have to learn a new pattern.
- Risk 1: true black with a single blue light instead of grey surfaces. It gives the look the owner asked for and switches pixels off. Depth has to come from hairlines and type. Near-black can smear.
- Risk 2: numbers four times their label. Glanceable from arm's length at the gym; fewer things fit on a screen, so each screen has to choose.
- Risk 3: no area colours. Red, yellow and green keep their meaning; areas rely on names and place.

## Sources

- Round 1 research in `docs/design-research.md`: slop tells, great apps, Android and Material 3, the screen audit, the copy audit and glossary, UX laws.
- Material 3: elevation https://m3.material.io/styles/elevation/applying-elevation, navigation bar https://m3.material.io/components/navigation-bar/guidelines, motion tokens https://m3.material.io/styles/motion/easing-and-duration/tokens-specs
- Android: haptics principles https://developer.android.com/develop/ui/views/haptics/haptics-principles, accessibility https://developer.android.com/guide/topics/ui/accessibility/apps, edge to edge https://developer.android.com/develop/ui/views/layout/edge-to-edge
- Expo SDK 58: haptics https://docs.expo.dev/versions/v58.0.0/sdk/haptics/, fonts https://docs.expo.dev/versions/v58.0.0/sdk/font/
- WCAG 2.2: contrast https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html, non-text contrast https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- Apple HIG: motion https://developer.apple.com/design/human-interface-guidelines/motion.md, haptics https://developer.apple.com/design/human-interface-guidelines/playing-haptics.md
- Nielsen Norman Group: visual hierarchy https://www.nngroup.com/articles/visual-hierarchy-ux-definition/, cards https://www.nngroup.com/articles/cards-component/, icon usability https://www.nngroup.com/articles/icon-usability/
- Laws of UX https://lawsofux.com
- Cultured Code, dark mode for iOS https://culturedcode.com/things/blog/2018/12/dark-mode-for-ios/; Linear, behind the latest design refresh https://linear.app/now/behind-the-latest-design-refresh
- Impeccable anti-patterns https://impeccable.style; Supercharge Design, 60 signs of AI slop https://supercharge.design/blog/60-signs-of-ai-slop-in-ui-design; Refactoring UI, labels are a last resort https://www.refactoringui.com/previews/labels-are-a-last-resort; Edward Tufte, sparklines https://www.edwardtufte.com/notebook/sparkline-theory-and-practice-edward-tufte/
- gstack `design-consultation`, `plan-design-review` and its design catalog; Expo `expo-design-system` and `expo-animation`.
