# InterviewSim Design System

Light, ultra-minimal "Silicon Valley" system: flat white surfaces, 1px borders, Inter, near-black actions, indigo accents. No shadows, glows, gradients or blur.

## Palette

| Role | Hex | Token(s) |
| --- | --- | --- |
| Canvas | `#FFFFFF` | `canvas` |
| Surface | `#FFFFFF` | `surface` |
| Subtle surface | `#FAFAFA` | `subtle` |
| Muted surface | `#F4F4F5` | inline utilities for track / skeleton fills (`ProgressBar`, `Skeleton`) |
| Border (1px) | `#E4E4E7` | `border`, `line` (legacy alias) |
| Primary text | `#09090B` | `ink-text`, `paper` (legacy alias) |
| Body copy | `#3F3F46` | `body` |
| Secondary / muted | `#71717A` | `muted` |
| Accent (indigo) | `#4F46E5` | `accent` — focus rings, active nav, links, chart line, selected state |
| Accent hover | `#4338CA` | `accent-hover` |
| Positive (emerald) | `#10B981` | `success` |
| Warning (amber) | `#F59E0B` | `warning` |
| Danger (red) | `#DC2626` | `danger` |

`frontend/src/index.css` keeps only two legacy aliases for existing markup: `line` → border and `paper` → primary text. Dead dark-era tokens (`ink`, `panel`, `panel-strong`, `amber`, `amber-hover`, `teal`, `glow`) were removed. New work should use the semantic names (`canvas`, `surface`, `subtle`, `border`, `accent`, `accent-hover`, `body`, `ink-text`).

## Typography

- Inter throughout (`--font-sans`), no webfont dependencies.
- Dense, crisp hierarchy: small muted uppercase labels above bold near-black numbers.
- Use `tabular-nums` for scores, percentages and counters.
- Headings are near-black (`text-paper` / `ink-text`); supporting copy is `text-body` or `text-muted`.

## Radius and elevation

- Cards: `rounded-xl`.
- Buttons, inputs, selects, nav items, icon buttons: `rounded-lg`.
- Chips and pills: `rounded-full`.
- Elevation is borders only. No `box-shadow`, glow layers, gradients, blur or backdrop-filter.

## Focus

- `focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas`
- Applies to buttons, links, nav items, inputs, selects and icon buttons, including session-ledger rows (`SessionRow` uses a white offset ring, not an inset ring).

## Components

- **Button**: `primary` = near-black `#09090B` background with white text, hover `#27272A`; `secondary` = white surface with 1px border, hover subtle background; `quiet` = transparent, muted text. Disabled states stay legible (subtle background, muted text, no opacity fade).
- **Card**: flat white, 1px `border-line`, `rounded-xl`, no shadow. There is no `glow` prop.
- **Chip / Pill**: soft tinted pills with 1px border. Tones: `neutral` (subtle bg, body text), `blue` (indigo tint), `teal` / `success` (emerald tint, darker `#047857` text), `warning` (amber tint, darker `#B45309` text), `danger` (red tint).
- **StatCard**: small muted label, icon in a subtle 8×8 rounded square, large near-black value; tone colours from the palette.
- **ProgressBar**: `#F4F4F5` track, near-black fill.
- **Donut**: `#E4E4E7` track, indigo (`blue`) or emerald (`teal`) arc, near-black value text.
- **LineChart**: indigo line, `#E4E4E7` grid, `#71717A` labels, white dots with indigo stroke, flat indigo area fill (`0.06` opacity), white tooltip with 1px border and no shadow.
- **RadarChart**: `#E4E4E7` rings/spokes, indigo polygon stroke with 12% fill, `#71717A` labels.
- **Waveform**: indigo bars on light.
- **Skeleton**: `#F4F4F5` blocks.
- **Field / selectClassName**: white inputs, 1px border, `rounded-lg`, indigo focus ring offset on white; helper text muted, errors `role="alert"` in danger red.
- **IconButton**: white surface, 1px border, muted icon, subtle hover, indigo focus ring with white offset.
- **LogoMark**: flat near-black concentric mark (outer ring + solid centre).
- **OfflineBanner**: light amber-tinted warning strip with body text.
- **SessionRow**: subtle hover, bordered subtle avatar/label pills for level tags, `ScoreChip` score pills. Responsive two-row stacked layout on mobile, single grid row from `md`; focus ring indigo with white offset.

## Shared chrome

- **MarketingHeader**: white bar with 1px bottom border; logo left; Home / Features / How It Works / Pricing anchors; right side Sign In text link and near-black rounded-lg "Get Started". Signed-in state shows Dashboard and the user name.
- **AppShell**: white sidebar with 1px right border, logo top, 5 icon+label nav items. Active item uses an indigo-tinted rounded pill (`bg-accent/10 text-accent`), no left accent bar. Bottom block shows initial avatar + name + Logout, or a Sign In link. White mobile top bar with bottom border and compact icon nav. All aria-labels and roles preserved.
- **Footers** (Home and AppShell): slim `bg-subtle` strip with muted small text; keeps the philosophy line "Text-mode practice interviews. Practice feedback, not a hiring decision."
- **LiveLayout**: white canvas, footer with 1px top border and muted disclaimer. Live interview header is white with 1px bottom border; subline shows `Type · Level (L3/L5/L7) · difficulty` on desktop.

## Scores and level tags

Display-only helpers; stored values are unchanged. Every displayed score is converted to a whole percentage via `toPercent(score0to10)`; no raw 0–10 decimals or `/10` labels are shown.

- `scoreStatus(percent)` in `frontend/src/lib/score.ts`:
  - `excellent` ≥ 90
  - `pass` 85–89
  - `review` 70–84
  - `needs-work` < 70
- `ScoreChip` (`percent: number | null`): emerald "92% Excellent" / "88% Pass", amber "79% Review", red "64% Needs work", neutral "—" when null. Used on dashboard, history, report and the live feedback card; the live card scores the question as the mean of its six dimension scores.
- `levelTag(level)` in `frontend/src/lib/format.ts`: `beginner` → `L3`, `intermediate` → `L5`, `advanced` → `L7`; unknown values pass through. Shown in setup (summary strip and experience options), dashboard/history rows, report details and the live header subline.
- Empty/error states use the same light tokens: danger-tinted alerts with `role="alert"`, muted empty-state copy, skeleton loaders, and white bordered auth prompts with indigo focus rings.

## Responsive

- Checked at 912px (demo viewport) and 375px.
- No horizontal page overflow; tables/ledger rows become stacked two-column rows on mobile; forms collapse to one column; tap targets are at least 44px (`min-h-11`, `h-11 w-11` icon buttons).

## Print

`@media print` rewrites tokens for light-on-white output: white background with no background image, near-black text, ink-saving colours (`#047857` success, `#B45309` warning, `#B91C1C` danger), no shadows/glows/backdrop filters, buttons and fixed app chrome hidden (`print:hidden` plus button suppression), and cards (`rounded-xl`/`rounded-2xl`) plus answer cards kept from breaking across pages.
