# Style

Taken from the five pins on the "App Aesthetics" board: a readiness dashboard, a lifting app, a dial calendar, a purple study dashboard and a yellow habit tracker. `src/theme.ts` is the code version of this file. Change both together.

## What the references share

- True black behind charcoal cards, with no borders or a very faint one
- One big number per card, with a small grey unit next to it
- White pill for the one main action on a screen
- Bright colour used only in small doses: an icon, a dot, a filled grid cell, a month chip
- Grids of small rounded cells for streaks and history
- A floating pill tab bar

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `bg` | `#000000` | Screen |
| `card` | `#141416` | Cards |
| `raised` | `#212125` | Inputs, chips, ghost buttons, empty grid cells |
| `line` | `#2C2C31` | Hairlines, dashed outlines |
| `text` | `#F5F5F7` | Main text |
| `dim` | `#A1A1AA` | Units, captions |
| `faint` | `#85858F` | Placeholders |
| `accent` | `#C8FF4D` | Today, now, done, links |
| `accentInk` | `#10130A` | Text on lime |
| `good` | `#5AD08A` | Improvement, saved |
| `warn` | `#F5C542` | Waiting, nudges, records |
| `danger` | `#FF6B5E` | Errors, over target, delete |

Each area has one hue, used for its icon and chart and nothing else.

| Area | Hue |
| --- | --- |
| Gym | `#5AA9FF` |
| Food | `#FF8A3D` |
| Tasks | `#C8FF4D` |
| Calendar | `#F27BC8` |
| Weather | `#54C7F3` |
| Day log | `#F5C542` |
| Journal | `#A78BFA` |

Colour never carries meaning alone. Pair it with a word, number or icon.

## Type

Manrope, loaded from `@expo-google-fonts/manrope`. Use the `type` styles in the theme and never set `fontWeight`, because Android picks the weight from the font file.

| Style | Size | Weight |
| --- | --- | --- |
| `display` | 44 | 800 |
| `h1` | 28 | 800 |
| `h2` | 18 | 700 |
| `body` | 16 | 500 |
| `strong` | 16 | 700 |
| `dim` | 13 | 500 |
| `label` | 12 | 600 |

Numbers that change or line up use tabular figures. Sentence case everywhere, no all-caps.

## Space and shape

- Spacing steps: 4, 8, 12, 16, 20, 24, 32
- Screen edge 16, card padding 16, gap between cards 12
- Radius: card 22, inner tile and input 14, grid cell 6, pill 999
- No shadows. Depth comes from the step between `bg`, `card` and `raised`

## Parts

- **Card**: `card` fill, radius 22. Title row is a hue icon, the title and an optional action on the right.
- **Primary button**: white pill, black text, 52 high. One per screen.
- **Ghost button**: `raised` pill, white text, 44 high.
- **Danger button**: `#33191A` pill, `danger` text.
- **Chip**: `raised` pill. Selected is white with black text.
- **Input**: `raised` fill, radius 14, 48 high, `faint` placeholder.
- **Stat**: number with a `dim` unit on the same baseline and a caption under it.
- **Heat grid**: 6 radius cells. Empty is `raised`, hit is the area hue, today has a dashed outline.
- **Tab bar**: floating `card` pill. The active tab is a `raised` capsule with icon and label. The others show the icon only.
- **Empty state**: one sentence on what goes here and one button that fixes it.
- **Sync state**: "Waiting to send" in `warn`, with a clock icon. Never hide unsent entries.

## Icons

Lucide from `lucide-react-native`, size 20 in cards and 22 in the tab bar, stroke 2. No emoji and no text glyphs as icons. Icon-only buttons need an `accessibilityLabel` and a 44 by 44 touch area.

## Motion

Press feedback is opacity 0.7. Sheets fade or slide with the system. Light haptic on tick, log and save. Nothing loops or bounces.
