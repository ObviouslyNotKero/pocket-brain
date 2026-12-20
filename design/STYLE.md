# Style

The look comes from six references. They belong to other people, so they stay on the owner's machine in `design/refs` and out of git. Reference 6 (20 Dec 2026) sets the current direction: black with shines of soft blue. Where it disagrees with references 1 to 5, reference 6 wins. `src/theme.ts` is the code version of this file. Change both together.

Hex codes marked "sampled" were read from the image pixels. JPEG compression moves them by a few steps. Codes marked "by eye" are estimates. Sizes are estimated from the phone width in each image.

## The references

### 1. Readiness dashboard

- **Palette**: screen `#030200`, card `#171717`, gauge off `#453F3F`, gauge on `#E93C1E`, gauge band `#621E13`, blue `#36B6FD`, violet `#7F58FD`, pink `#E558BE`, orange `#FF621F`, red pink `#FE4073`, chart grey `#353537` (sampled). Warning yellow `#FFD60A`, grey text `#8E8E93` (by eye).
- **Type**: rounded system sans. One very large semibold number with a small grey unit on the same baseline. White semibold card titles, one line of grey advice.
- **Spacing**: two-column tiles with about 12 between them, 14 inside.
- **Radius**: about 26 on cards, with smooth corners. About 8 on icon tiles.
- **Cards**: charcoal on black with a hairline edge. Title top left, small chart top right, number bottom left, icon bottom right.
- **Buttons**: none, apart from the tab bar.
- **Icons**: solid glyph in full colour on a square tile of the same colour at about 18%.
- **Charts**: a thick arc split into rounded segments with one bright marker, over a soft glow. Small grey line charts with hollow points and only the last point in colour.
- **Motion**: a still image, so it cannot be seen.

### 2. Lifting app

- **Palette**: screen `#000000`, card `#151517`, chip `#1C1B21`, filled cell `#D3D3D5`, bar `#434345`, selected tab `#484849`, button `#FFFFFF` (sampled). Growth green `#3DBE7F`, today ring `#2383F6`, grey text `#7C7C80` (by eye).
- **Type**: system sans, semibold. Workout name about 28, stat numbers about 22, small grey captions.
- **Spacing**: 12 to 18 between cards, 16 inside.
- **Radius**: about 24 on cards, 7 on grid cells, full pills for buttons and chips.
- **Cards**: one hero card for today's workout, then three equal stat tiles, a 30-day grid, then two half-width chart cards.
- **Buttons**: one full-width white pill with a black icon badge. A dashed outline marks the name you can change.
- **Icons**: small solid grey glyphs.
- **Charts**: 10 by 3 grid of wide cells, filled for done and outlined for not. A grey area chart that runs to the card edge. Grey bars with the number above and the day below.
- **Motion**: a still image, so it cannot be seen.

### 3. Dial calendar

- **Palette**: screen `#0A0A0A`, day disc `#212121`, lime `#AEF341`, heart `#FB487D`, future day `#1A1A1A` (sampled).
- **Type**: geometric sans, bold. The year is extra bold, month names are spaced capitals.
- **Spacing**: discs almost touch along each week spoke.
- **Radius**: everything is a circle or a pill.
- **Cards**: none. Weeks are thin outlined spokes around a centre.
- **Buttons**: none visible. Lime month pills carry black text.
- **Icons**: small ticks, hearts and dumbbells that overlap the edge of a day.
- **Charts**: days with something on them get a ring. Today has a white ring and a lime number. Future days fade.
- **Motion**: a still image. The curve suggests it turns, but that is a guess.

### 4. Purple study dashboard

- **Palette**: page `#3F3F4B`, card `#211F27`, cell `#9D79FD`, middle cell `#624E95`, low cell `#41365E`, button `#C19DFE`, selected row `#37363C`, icon disc `#CFC2E2` (sampled). Drop orange `#F2683C` (by eye).
- **Type**: wide grotesque, medium weight. Large number with a small coloured change and grey words after it.
- **Spacing**: 16 between cards, 12 inside, dense.
- **Radius**: about 16 on cards, 8 on cells, full pills for "View all".
- **Cards**: icon and title on the left, small pill action on the right, number at the bottom. Some carry a purple wash.
- **Buttons**: lavender bar, grey pills.
- **Icons**: thin line icons in a pale disc.
- **Charts**: heat grid in four levels with row and column labels.
- **Motion**: a still image, so it cannot be seen.

### 5. Yellow habit tracker

- **Palette**: card `#0E0E0E`, yellow `#EECF2F`, quiet yellow button `#221F0E`, stat tile `#343539`, search field `#34383B` (sampled). The photo has glare, so greys read lighter than they are. Empty cell `#2A2610` (by eye).
- **Type**: system sans, semibold. The title runs the date on in grey: "Today, 18 Nov".
- **Spacing**: 8 between inner tiles, 3 between cells.
- **Radius**: about 16 on cards, 10 on buttons and tiles, 4 on cells.
- **Cards**: icon, name and goal at the top, three stat tiles, the grid, then the actions.
- **Buttons**: yellow main button with a black tick badge, dark yellow second button, round grey icon buttons in the header.
- **Icons**: solid, grey when idle.
- **Charts**: week rows of square cells, one colour against its own dark tint.
- **Motion**: a still image, so it cannot be seen.

### 6. Navy planner dashboard (current direction)

- **Palette**: near-black navy page `#040A1B`, navy panels `#141835` to `#1B2246`, soft periwinkle `#9DAFEB` for filled bars and active parts, deeper glow blue `#6B80CD` for the main circle (sampled from a video of a screen, so blue room light moves them a little).
- **Type**: bold numbers with a small unit, small spaced capital labels with a tiny icon ("WATER", "SLEEP"), monospace for meta text such as "7 night avg 7.4h".
- **Spacing**: dense bento grid of small widgets, 12 to 16 between them.
- **Radius**: about 20 on panels, pills for buttons and chips.
- **Cards**: translucent navy panels with a lighter top edge, a label row with an icon tile on the left and a meta line on the right, then one big number or a short list.
- **Buttons**: soft blue pill for the main action, round +/- steppers next to a number.
- **Charts**: dot progress, short day bars, a radar and a heat grid, all in the soft blue on navy.
- **Motion**: cards drag in the week view; the main circle glows.

## Current direction (20 Dec 2026)

Reference 6 replaces the grey and lime of the first direction below. The owner's words set the base: black with shines of blue. Each other choice follows published guidance or an anti-slop checklist (supercharge.design "60+ signs of AI slop", Impeccable's anti-patterns, Anthropic's frontend-design skill):

- **Two looks, one switch.** `look` in `src/theme.ts` picks the palette. `oled` (current, 20 Dec) keeps the page and cards at exactly `#000000` so an OLED screen switches those pixels off; cards show only by their blue edges, with a brighter accent `#AFC1FF` and a stronger glow. `glow` is the previous look, with near-black cards `#080B14`, the sampled accent `#9DAFEB` and a softer glow. The table below lists the `oled` values; `glow` values are in `theme.ts`.
- **Black, lit by blue.** The page is black. Blue shows only as light: a soft glow at the top of each screen (`Shine`), the `highlight` top edge on cards and the glow in the week gauge. Nowhere else, so it stays special. The checklists warn that glow on dark is a default when used everywhere; here it is used in those three places only.
- **One soft blue accent.** `#AFC1FF` in the `oled` look, a brighter step from `#9DAFEB` sampled from reference 6, for the main button, today, done and links. Material desaturates the main colour in dark themes so text on it stays readable. Tasks take the accent hue. Area hues stay because they tell areas apart.
- **Text is not pure white.** `text` is a cool off-white, since pure white on pure black reads harsh.
- **Contrast.** Apple and WCAG ask for at least 4.5 to 1 for text; `theme-test.ts` checks every text colour on every surface.
- **Labels are quiet, data is loud.** A card title is a short sentence-case label in `dim`, so the number or list is what the eye lands on first (Nielsen Norman Group's visual hierarchy). No tracked capitals and no monospace for ordinary text: the checklists name both as tells.
- **Containers earn their place.** Cards group related things (Nielsen Norman Group's common region). No cards inside cards. Radius changes with role: card 26, tile 16, icon 10, cell 7.
- **Grids only with real content.** Food and the day log sit side by side on Today at equal height because both carry a number. Everything else stays full width.
- **No decoration that says nothing.** Charts, dots and badges show real data or state. No sparkle icons, no arrow on every button, no gradient text, no bounce.
- **Navigation stays at the bottom.** Reference 6 has tabs across the top, but Android and Material put three to five main destinations in a bottom bar that is easy to reach on a phone.
- **Glass edge, no blur.** Cards get a lighter top edge instead of a real blur, which is costly on Android and can hurt contrast.

The rest of this file is the first direction. Its spacing, shapes, parts and rules still apply unless a line above changes them.

## One direction

The references disagree on the main colour: white, lime, purple or yellow. The lifting app wins, because it is the closest to what this app does and its grey base lets the other four live on top. So screens are black, grey and white. Colour comes in through the readiness dashboard's icon tiles, one hue per area. Lime from the dial is the only accent. Purple and yellow become the hues of the calendar and the day log.

| Rule | From |
| --- | --- |
| Black screen, charcoal cards, hairline edge, no shadows | 1, 2 |
| One soft blue pill per screen, with a navy icon badge | 6 |
| Today is a white ring with a lime number, done is a lime tick on the edge | 3 |
| Area colour only in icons, icon tiles and the last or chosen point of a chart | 1 |
| Gym stays grey and white | 2 |
| Big number, small grey unit on the same baseline | 1, 2, 4 |
| Arc gauge with a glow, at most one per screen | 1 |
| Title runs on in grey: "Today, Fri 18 Dec" | 5 |
| Search or capture field sits right under the title | 5 |
| A dashed outline means you can change it | 2 |
| Floating tab bar, icons only, grey capsule behind the active one | 1, 2 |

Left out on purpose: the yellow and purple buttons, the purple card wash, spaced capitals, striped cells and glass blur.

## Colour

| Token | Value | Use | From |
| --- | --- | --- | --- |
| `bg` | `#000000` | Screen | 6 |
| `card` | `#000000` | Cards, pure black for OLED | 6 |
| `edge` | `#1E2850` | Card hairline | 6 |
| `highlight` | `#5470CC` | Top edge of a card, where the blue light catches | 6 |
| `raised` | `#10152C` | Inputs, chips, inner tiles, day discs, gauge off | 6 |
| `capsule` | `#2E3A72` | Selected tab or segment | 6 |
| `line` | `#1A2244` | Dividers | 6 |
| `bar` | `#34407A` | Chart bars, lines and empty cell outlines | 6 |
| `mono` | `#CCD6F7` | Filled cells, chart highlight | 6 |
| `text` | `#F2F4FA` | Main text, a cool off-white | 6 |
| `dim` | `#A6AECB` | Units, captions, labels | 6, lightened for contrast |
| `faint` | `#929BBB` | Placeholders | 6, lightened for contrast |
| `accent` | `#AFC1FF` | Main button, today, now, done, links | 6 |
| `accentInk` | `#0A0F24` | Text on a hue or on the main button | 6 |
| `accentDim` | `#121A40` | Row that is done | 6 |
| `good` | `#45C486` | Growth, saved | 2 |
| `warn` | `#FFD60A` | Waiting, nudges, records | 1 |
| `danger` | `#FF6A4D` | Errors, over target, delete | 1, lightened for contrast |
| `dangerDim` | `#34160F` | Danger button | 1 |

| Area | Hue | From |
| --- | --- | --- |
| Gym | `#CCD6F7` | 6 |
| Food | `#FF7A3D` | 1, the energy flame, lightened |
| Tasks | the accent | 6 |
| Calendar | `#A98BFF` | 4, the agenda, lightened |
| Weather | `#36B6FD` | 1 |
| Day log | `#EECF2F` | 5 |
| Journal | `#E96FC8` | 1, the mind tile, lightened |
| Sleep and recovery | `#FE5C86` | 1, the heart tile, lightened |

Text keeps a contrast of 4.5 to 1 or better on `bg`, `card` and `raised`. `src/__tests__/theme-test.ts` checks it. Colour never carries meaning alone. Pair it with a word, number or icon.

## Type

Manrope, loaded from `@expo-google-fonts/manrope`. It sits between the geometric sans of 3 and the system sans of 1 and 2. Use the `type` styles in the theme and never set `fontWeight`, because Android picks the weight from the font file.

| Style | Size | Weight | Use |
| --- | --- | --- | --- |
| `hero` | 64 | 700 | The number in a gauge |
| `display` | 44 | 700 | The one big number on a card |
| `h1` | 28 | 700 | Screen title, workout name |
| `num` | 24 | 700 | Numbers in tiles |
| `h2` | 17 | 600 | Card and section titles |
| `body` | 16 | 500 | Text |
| `strong` | 16 | 600 | Row titles |
| `dim` | 14 | 500 | Units, captions |
| `label` | 12 | 600 | Chart labels, chips |

Numbers that change or line up use tabular figures. Sentence case everywhere, no all-caps.

## Space and shape

- Spacing steps: 4, 8, 12, 16, 20, 24, 32
- Screen edge 16, card padding 16, gap between cards 12
- Radius: card 26, inner tile and input 16, icon tile 10, grid cell 7, pill 999

## Parts

The number is the reference a part comes from.

- **Card** (6): `card` fill, `edge` hairline with a `highlight` top edge. The label row is a small icon tile, a short `dim` label and an optional action.
- **Shine** (6): `Shine`, a soft blue glow at the top of every screen, fixed while the page scrolls.
- **Icon tile** (1): `IconTile`, the icon in its hue on the same hue at 18%.
- **Metric tile** (1): `MetricTile`, title, small line chart, number, icon tile. Two per row.
- **Stat tile** (2): `StatTile`, grey icon, number, caption, centred. Three per row.
- **Primary button** (6): soft blue `accent` pill, 52 high, icon in a navy badge. One per screen.
- **Ghost button** (4): `raised` pill, white text, 44 high.
- **Danger button**: `dangerDim` pill, `danger` text.
- **Chip** (2, 4): `raised` pill you can tap. Selected is white with black text. A long label wraps inside it.
- **Fact** (2): small `raised` pill with an icon, not tappable.
- **Tag** (3): small solid pill in a hue with dark text, for "now" or "in progress".
- **Segmented** (2): two or three choices in a `raised` pill with a `capsule` behind the chosen one.
- **Input** (5): `raised` fill, radius 16, 48 high.
- **Gauge** (1): arc in segments, a bright marker at the value, glow behind.
- **Heat grid** (2, 5): 10 wide cells per row. Filled for done, outlined for not, lime ring for today.
- **Day disc** (3): number in a circle.
- **Bars, Area, Spark** (1, 2): grey, with at most one point or bar in a hue. Give Bars a `max` when the scale is fixed, such as 10 for mood.
- **Progress bar**: 8 high pill in a hue on `raised`.
- **Tab bar** (1, 2): floating `card` pill. The page fades to `bg` behind it, and the last item scrolls clear of the fade. Every icon has an `accessibilityLabel`.
- **Empty state**: one sentence on what goes here and one button that fixes it.
- **Status bar**: pages scroll under a `bg` strip, so text never runs behind the clock.
- **Sync state**: "Waiting to send" in `warn` with a clock icon. Never hide unsent entries.

## Icons

Lucide from `lucide-react-native`, stroke 2 to 2.5. No emoji and no text glyphs as icons. Icon-only buttons are round, `raised`, and need an `accessibilityLabel` and a 44 by 44 touch area.

## Motion

The references are stills, so motion is our own choice and stays quiet. Press feedback is opacity 0.7. Sheets fade or slide with the system. Light haptic on tick, log and save. Nothing loops or bounces.
