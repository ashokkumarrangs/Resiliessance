# UI_SPEC.md — Resiliessance redesign

**Version** 1.0 · 7 Dec 2026
**Applies to** the existing Next.js 16 / React 19 / Tailwind v4 / shadcn codebase described in `IMPLEMENTATION_MAP.md`.

> **V2 build.** This package builds V2 at `/v2`, alongside the current app (V1), which stays untouched. `V2_RULES.md` is the master instruction set and overrides anything in this folder that conflicts with it. V2 shares V1's data and logic but none of its UI; the only element taken from V1's design is the logo, `public/logo.svg`.
>
> For V2: every route in this spec is served under `/v2` (`/` → `/v2`, `/finance` → `/v2/finance`); components are new files in `components/v2/*`; tokens live in a stylesheet scoped to the V2 root; the theme key is `resiliessance_v2_ui_theme`. Nothing in `app/globals.css`, `app/layout.tsx` (except the V1 guard), `components/ui/*` or any other V1 file is changed.
**Companion files** `V2_RULES.md` (master rules), `design-tokens.css` (adapt into the V2 stylesheet scoped to the V2 root; never paste into `app/globals.css`), `prototype-desktop.html`, `prototype-mobile.html`, `PRODUCT_BRIEF.md`, `IMPLEMENTATION_MAP.md`.

## How to read this spec

- **Behaviour comes from `PRODUCT_BRIEF.md`; appearance comes from this file.** Where they disagree on what a feature *does*, the brief wins. Where they disagree on how it *looks or is arranged*, this file wins.
- **The two prototype HTML files are the visual reference.** Open them in a browser. Every screen, state and overlay described here exists in them and can be clicked through. The yellow-dashed "Prototype" panel is a review tool: it switches screens into Empty, Loading or Error, resets the sample data, and jumps to any screen. Do not build it into the product.
- **Values are exact.** Pixel values are CSS pixels at 1×. Colours are referenced by token (`--rs-*` / Tailwind `bg-surface` etc.) and must never be hard-coded in components. If a value you need is not here, take it from the prototype CSS (search the file for the class name) rather than inventing one.
- **Copy is exact.** Button labels, empty-state text, error messages and headings shown in `"quotes"` are final. Use sentence case everywhere.
- Section numbering: 1 Visual direction · 2 Design tokens · 3 Component library · 4 Information architecture · 5 Screen specs · 6 Feature coverage · 7 Interactions and animations · Appendices A–D.

---

## 1. Visual direction

**Name:** Steel blue (light) / Midnight slate (dark), soft raised-card style.

**Intent.** A calm, trustworthy personal operating system that you open many times a day. Information density is high, so the visual layer stays quiet: one cool tinted canvas, white cards that float on soft shadows instead of outlines, one deep steel-blue accent used only for what is selected, primary, or interactive, and a disciplined set of status colours that carry meaning (habit scores, money in and out, alerts).

**Principles**

1. **Elevation, not outlines.** Cards, chips, secondary buttons, the raised segment of a segmented control and the active tab are white surfaces with `--rs-shadow-1`. Hairline borders appear only inside cards (row dividers, table rules) and on inputs.
2. **One accent, used sparingly.** `--rs-brand` marks the active navigation item (filled pill), primary buttons, focus rings, links, selected chips and chart series 1. There is at most one filled brand button per view region (page header or card or sheet footer).
3. **Status colours mean status.** Success, Tolerance, Failure, Critical, Joker and Not entered come from the habit scoring model and are reused for money and alerts (success = money in / healthy; danger = money out of budget / overdue / destructive). Never use them decoratively.
4. **Numbers are the hero.** All amounts, counts, scores, dates in headers and timers use Space Grotesk 600 with tabular figures. Indian digit grouping always (`₹48,26,410`), real minus sign `−` for negatives.
5. **Same product, two postures.** Desktop (≥ 1024 px) is a sidebar workstation with wide analytical layouts and keyboard shortcuts. iPhone (390 px reference) is a one-handed app with a bottom tab bar, a central Capture button, sub-navigation chips and bottom sheets. Both read from the same components and tokens.
6. **Light and dark are equals.** Every component is specified for both. Dark mode is not an inversion: surfaces are slate blues (`#0F141C` canvas, `#182030` cards), the accent lightens to `#7E9BD1`, and text on the accent becomes near-black `#0B0F16`.

**Typography**

| Role | Font | Notes |
|---|---|---|
| Interface text | Inter (variable, 400/500/600) | `font-feature-settings: "tnum" 1, "cv11" 1` on body |
| Display, headings h1–h2, all numbers, timers | Space Grotesk (500/600/700) | tabular figures; letter-spacing per type scale |

Load both with `next/font/google` in `app/v2/layout.tsx` (V1 keeps `DM_Sans`), exposing CSS variables `--font-inter` and `--font-space-grotesk`, which `design-tokens.css` consumes.

**Brand mark.** Keep the existing `public/logo.svg` (brief §7). It is the only element V2 takes from the current design; use it unchanged, also as V2's page icon. Render it at 28 × 28 inside the sidebar brand row and the mobile Today header. The square "R" monogram in the prototypes is only a placeholder for that logo.

---

## 2. Design tokens

All tokens live in `design-tokens.css`. Use Tailwind utilities generated from them (`bg-surface`, `text-ink-2`, `text-subtle`, `bg-brand`, `shadow-card`, `rounded-card`, `font-display`, …) or `var(--rs-*)` in CSS. shadcn variables (`--background`, `--primary`, `--muted`, …) are aliased to these tokens inside the V2 root only, so V2 components can use them; V1's `components/ui/*` are not used by V2.

### 2.1 Colour — surfaces and text

| Token (Tailwind name) | Light | Dark | Use |
|---|---|---|---|
| `--rs-canvas` (`canvas`) | `#ECF1F8` | `#0F141C` | Page background, sticky top bar (92% + 10px blur) |
| `--rs-sunk` (`sunk`) | `#E3E9F2` | `#0B0F16` | Recessed wells, skeleton base |
| `--rs-track` (`track`) | `#DEE6F1` | `#1E2736` | Segmented/tab tracks, progress tracks, search fields, ghost hover |
| `--rs-surface` (`surface`) | `#FFFFFF` | `#182030` | Cards, sidebar, inputs, modals, sheets, raised segment |
| `--rs-surface-2` (`surface-2`) | `#F6F9FC` | `#1C2638` | Tiles, flat cards, row hover, table hover |
| `--rs-line` (`line`) | `#DCE3EE` | `#243045` | Row dividers, table rules, card header rules, sidebar border |
| `--rs-line-strong` (`line-strong`) | `#C3CEDD` | `#33415A` | Checkbox borders, switch off, dashed empty-state border |
| `--rs-ink` (`ink`) | `#131C2B` | `#E8EDF5` | Primary text, headings, numbers |
| `--rs-ink-2` (`ink-2`) | `#3A4D6B` | `#C4CEDD` | Secondary text, field labels, nav labels |
| `--rs-subtle` (`subtle`) | `#58687F` | `#8E9BB0` | Captions, meta, placeholders, inactive tabs, axis labels |

### 2.2 Colour — accent

| Token | Light | Dark | Use |
|---|---|---|---|
| `--rs-brand` (`brand`) | `#2C64B5` | `#7E9BD1` | Primary/accent fill, active nav pill, selected chip, checkbox/switch on, chart 1, progress fill |
| `--rs-brand-hover` | `#24559C` | `#97B0DE` | Hover of brand fills |
| `--rs-brand-ink` | `#2558A3` | `#A6BCE6` | Accent text: links, selected segment label, active sub-nav, active mobile tab |
| `--rs-brand-soft` | `#E2EBF8` | `#1D2A42` | Accent tints: info banner, selected list row, `pill-acc`, lead icon `acc` |
| `--rs-on-brand` | `#FFFFFF` | `#0B0F16` | Text and icons on brand fill |

### 2.3 Colour — status

Each status has a foreground (text/icon), a soft background (pill/banner), and Tolerance also has a stronger fill for bars and dots.

| Status | FG light / dark | Soft light / dark | Meaning |
|---|---|---|---|
| Success `--rs-success` | `#1E7A4C` / `#4CC38A` | `#E0F1E7` / `#122A22` | Habit Success (+3), money in, healthy, positive delta, completed |
| Tolerance `--rs-tolerance` | `#8F5D00` / `#E8B04A` | `#FBEFD6` / `#2D2412` | Habit Tolerance (+1), warnings, "due soon". Fill `--rs-tolerance-fill` `#E0A21B` / `#E8B04A` |
| Failure `--rs-failure` | `#B23C0D` / `#F08A4B` | `#FCE7DC` / `#33200F` | Habit Failure (−1) |
| Critical `--rs-critical` | `#A3122A` / `#F2687E` | `#F8DEE2` / `#3A1520` | Habit Critical (−3), component ≥ 100% wear |
| Joker `--rs-joker` | `#6A3FC8` / `#A98BFF` | `#EDE6FB` / `#251D40` | Joker streak freeze; Joker days in heat maps |
| Not entered `--rs-unlogged` | `#58687F` / `#8E9BB0` | `#E6ECF4` / `#1E2736` | Habit Not entered, neutral pills |
| Danger `--rs-danger` | `#B42318` / `#F26D5E` | `#FBE4E1` / `#3A1815` | Errors, overdue, destructive actions, money out over budget, alert badge |

All text/background pairs above meet WCAG AA (≥ 4.5:1) at 12 px semibold in both modes.

### 2.4 Colour — charts

Categorical series in this order: `--rs-chart-1` brand `#2C64B5`/`#7E9BD1`, `--rs-chart-2` teal `#0F8484`/`#3CC6C6`, `--rs-chart-3` amber `#C98408`/`#E8B04A`, `--rs-chart-4` rose `#C0436B`/`#F07FA2`, `--rs-chart-5` slate `#58687F`/`#8E9BB0`.
Fixed pairings: Income = chart-2, Expense = chart-4, Input tokens = chart-1, Output tokens = chart-3, Created = chart-3, Completed = chart-1. Intensity heat maps blend `--rs-brand` into `--rs-track` at 25 / 50 / 75 / 100 % (levels 1–4); Joker days use `--rs-joker`.

### 2.5 Typography scale

| Style | Font | Size / line | Weight | Tracking | Use |
|---|---|---|---|---|---|
| `display` | Space Grotesk | 40 / 44 | 600 | −0.02em | Sign-in headline, rest-timer digits on mobile |
| `h1` | Space Grotesk | 28 / 34 (mobile 26 / 32) | 600 | −0.015em | Page title, Today greeting |
| `h2` | Space Grotesk | 20 / 26 (mobile 19 / 25) | 600 | −0.01em | Card titles of major sections, modal titles |
| `h3` | Inter | 16 / 22 | 600 | 0 | Card titles, list group titles, mobile sub-screen title (17 / 22) |
| `body-lg` | Inter | 16 / 24 | 400 | 0 | Capture input, review card body |
| `body` | Inter | 14 / 20 | 400 | 0 | Default text |
| `sm` | Inter | 13 / 18 | 400 | 0 | Table cells on mobile, meta lines, banners |
| `xs` | Inter | 12 / 16 | 400 | 0 | Secondary meta, hints, axis labels |
| `cap` | Inter | 12 / 16 | 600 | 0.04em, UPPERCASE, `subtle` | Section labels, KPI labels, table headers |
| `num-xl` | Space Grotesk | 32 / 36 (mobile 26 / 32; in tiles 24 / 30) | 600 | −0.02em | Hero KPIs (net worth, budget %) |
| `num-lg` | Space Grotesk | 24 / 28 | 600 | −0.01em | KPI tiles |
| `num-md` | Space Grotesk | 18 / 24 | 600 | 0 | Inline totals |
| `num` | Space Grotesk | inherit | 600 | 0 | Any amount in a row or table |

Weights: 400 body, 500 field labels / nav items / chips, 600 headings / buttons / numbers, 700 only for the alert badge count.

### 2.6 Spacing, layout and radius

- **Spacing scale (px):** 2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 40, 64. Default gaps: 8 inline, 12 between tiles, 16 between cards, 24 between page sections.
- **Desktop page:** content max-width 1280 px, centred; padding 28 top, 40 sides, 64 bottom; vertical gap 24 between page sections.
- **Mobile page:** padding 4 top, 16 sides, 124 bottom (clears the tab bar); gap 16.
- **Grids:** `auto` = `repeat(auto-fit, minmax(min(280px,100%),1fr))` gap 16; `auto-sm` = `repeat(auto-fit, minmax(min(180px,100%),1fr))` gap 12; two-column analytics = `repeat(auto-fit, minmax(min(440px,100%),1fr))` gap 16. On mobile, KPI tile grids are always 2 columns; when there are 3 or 5 tiles the first spans both columns.
- **Radius:** pill 6 · segment item 7 · small button / sidebar item 8 · button / input 10 · tile / banner / toast / track 12 · small card / popover 14 · card / empty state 16 · Capture button 18 · modal 20 · sheet top 24 · full (chips, switches, bars, badges, avatars) 999.

### 2.7 Elevation and z-index

| Token | Value (light) | Use |
|---|---|---|
| `--rs-shadow-1` (`shadow-card`) | `0 1px 2px rgba(30,50,90,.05), 0 2px 8px rgba(30,50,90,.06)` | Cards, chips, secondary buttons, raised segment/tab, KPI tiles in cards |
| `--rs-shadow-2` (`shadow-lift`) | `0 2px 6px rgba(30,50,90,.06), 0 10px 24px rgba(30,50,90,.08)` | Hover lift on clickable cards and tree nodes |
| `--rs-shadow-3` (`shadow-overlay`) | `0 4px 12px rgba(30,50,90,.10), 0 24px 56px rgba(30,50,90,.20)` | Modals, drawers, sheets, popovers, toasts |
| `--rs-shadow-brand` | `0 4px 12px` brand @ 28 % | Primary button, active sidebar pill (30 %), selected day in habit strip |
| `--rs-shadow-fab` | `0 8px 20px` brand @ 38 % | Mobile Capture button |
| `--rs-ring` | `0 0 0 3px rgba(44,100,181,.30)` (dark `rgba(126,155,209,.40)`) | All `:focus-visible` |

Dark-mode shadows use black (`.35/.25`, `.35/.30`, `.45/.60`); dark cards add a `1px rgba(255,255,255,.04)` border so edges stay visible.

**z-index scale:** sticky top bar / mobile app bar 30 · sidebar 20 · popover 50 · mobile tab bar 45 · drawer/modal stack 60 + n · agent panel 80 (110 on mobile) · palette 120 · toasts 150 · test push banner 200.

### 2.8 Motion tokens

`--rs-ease: cubic-bezier(.2,.8,.2,1)` · fast 120 ms (hover, press) · base 180 ms (modal pop, toast) · drawer 220 ms · sheet 260 ms · progress fills `width .3s ease` · switch knob `left .15s`. All animation stops under `prefers-reduced-motion: reduce`.

### 2.9 Formatting rules (all screens)

- **Currency:** `₹` prefix, Indian grouping via `Intl.NumberFormat('en-IN')` (`₹1,31,212`). No decimals unless the value is fractional per-unit (cost/km `₹6.42`, AI cost). Negatives `−₹18,640` (U+2212), positive deltas `+₹1,31,212` in Success colour. Compact form for large KPI subtitles: `₹6.4L`, `₹1.2Cr`.
- **Dates:** `5 Dec` within the current year, `5 Dec 2025` otherwise; weekday headers `Mon 7 Dec`; relative words `Today`, `Yesterday`, `Tomorrow`, `in 5d`, `3d ago`, `Overdue 2d`. Times `3:05 pm` (12-hour, lowercase am/pm).
- **Durations:** `HH:MM` for habit inputs, `1h 20m` in summaries, timers `MM:SS` (stopwatch `MM:SS.cs`).
- **Percentages:** whole numbers except correlation `r` (2 decimals) and mileage (1 decimal).

---

## 3. Component library

Build these as new React components under `components/v2/ui/*` (primitives) and `components/v2/rs/*` (product components). Do not modify or import V1's `components/ui/*`. Every component below lists its anatomy, exact values, variants and states. "Hover" applies to pointer devices only; "Pressed" = `:active`; "Focus" = `:focus-visible` with `--rs-ring` unless stated.

### 3.1 Icons

- Library: `lucide-react` (already installed). Stroke width **1.75**, `strokeLinecap/Join="round"`, colour `currentColor`.
- Sizes: `s` 16 (inside buttons, pills, rows, sidebar), default 20 (top bar, row leads), `l` 24 (mobile tab bar, empty states), `xl` 28 (Capture sheet mic).
- Icon names are mapped in Appendix B. Icon-only buttons always carry an `aria-label`.

### 3.2 Buttons

| Variant | Background | Text | Border | Shadow | Hover |
|---|---|---|---|---|---|
| `primary` | `brand` | `on-brand` | none | `--rs-shadow-brand` | bg `brand-hover` |
| `secondary` | `surface` | `ink` | none | `--rs-shadow-1` | bg `surface-2` |
| `ghost` | transparent | `ink-2` | none | none | bg `track` |
| `danger` | `danger` | `#FFFFFF` | none | none | `filter: brightness(.92)` |
| `danger-soft` | `danger-soft` | `danger` | none | none | `brightness(.97)` |
| `joker` (secondary + text `joker`) | `surface` | `joker` | none | `--rs-shadow-1` | bg `surface-2` |

| Size | Height | Padding x | Font | Radius | Icon gap |
|---|---|---|---|---|---|
| `sm` | 32 | 12 | 13 / 600 | 8 | 6 |
| `md` (default) | 40 | 16 | 14 / 600 | 10 | 8 |
| `lg` | 48 | 20 | 15 / 600 | 12 | 8 |
| `xl` | 56 | 24 | 16 / 600 | 14 | 8 |
| `icon` | square of the size's height | 0 | — | as size | — |
| `block` | width 100 % | | | | |

States: **Pressed** `transform: scale(.98)` (80 ms). **Focus** `--rs-ring`. **Disabled** opacity .42, `pointer-events: none`, keep the reason in a `title`/tooltip (e.g. "No Jokers left this month"). **Loading** label becomes transparent; a 16 px spinner (2 px border in the label colour, right side transparent, `spin .7s linear infinite`) is centred; width does not change. **Selected** (choice buttons in guided flows) border 1 px `brand` + `--rs-ring`.
Inline with a keyboard hint: append a `Kbd` (3.12) with 8 px gap, e.g. "Capture `C`".

### 3.3 Form controls

**Field wrapper** — vertical stack, gap 6. Label `lbl` 13 / 18, weight 500, `ink-2`; required fields append ` *` in `danger`. Hint below: `xs`, `subtle`. Error below: `xs`, `danger`, leading 16 px alert icon, gap 4; the control gets the error border. Errors appear on submit and clear as soon as that field changes.

**Text input** — height 44, radius 10, bg `surface`, border 1 px `line`, padding 0 12, font 15, text `ink`, placeholder `subtle`. Focus (`:focus-within`): border `brand` + `--rs-ring`. Error: border `danger` (focus keeps the red border with ring). Disabled: bg `sunk`, text `subtle`. Variants: `lg` height 56, Space Grotesk 22 / 600 (amount entry in Capture and transaction drawer); compact 36 (filters, table cells, simulator inputs, font 14); `textarea` min-height 88, padding 10 12, line-height 22, vertical resize.
**Money input** — text input with a leading `₹` prefix (`subtle`, weight 500, gap 8), `inputmode="decimal"`, right-aligned in tables. Accepts digits with commas; stores a number.
**Select** — same box as text input; native `<select>` with a 5 px chevron drawn in `subtle` 13 px from the right; padding-right 32.
**Searchable select / combobox** — text input plus suggestion list (popover, 3.9) filtered as you type; used for category → subcategory → particular → vendor cascades, accounts, people, activities. Enter selects the highlighted suggestion; free text allowed unless the field says "choose from list".
**Date / time** — native `type="date"` / `type="time"` inside the text input box. Date pickers that must not allow the future set `max = today`.
**Switch** — 40 × 24, radius full, off bg `line-strong`, on bg `brand`; knob 18 px white, 3 px inset, `--rs-shadow-1`, slides `left 3 → 19` in 150 ms. Label sits left of the switch in rows ("Paid by me", "Full tank", "Remember on this device").
**Checkbox** — 22 × 22, radius 7, border 1.5 px `line-strong`, bg `surface`; checked bg `brand` with a 14 px white check (dark: `#0B0F16` check); round variant (task completion) radius 50 %. Pressed scale .88.
**Chip** (filter / toggle / tag) — height 32, padding 0 12, radius full, bg `surface`, no border, `--rs-shadow-1`, 13 / 500 `ink-2`, gap 6 for icon or count. Hover: text `ink`. Selected: bg `brand`, text `on-brand`. Small chip `sm`: height 26, padding 0 10, font 12. Chips may contain a `Count` (3.12).
**Segmented control** — track bg `track`, radius 12, padding 3, gap 2, no border. Items height 30, padding 0 12, radius 7, 13 / 500 `subtle`; hover `ink`. Selected item: bg `surface`, `--rs-shadow-1`, text `brand-ink`, weight 600. `full` variant stretches items equally (mobile forms, Capture tabs). Used for 2–5 mutually exclusive options that change content in place (Expense / Income / Transfer, Day / Week, 30 d / 60 d / 90 d).
**Tabs** — same visual language as the segmented control but larger, for switching between sub-views of a screen: track bg `track`, radius 12, padding 4, gap 4, `align-self: flex-start`, max-width 100 % with horizontal scroll (scrollbar hidden). Items height 34, padding 0 14, radius 9, 14 / 500 `subtle`, optional 16 px icon and `Count`. Selected: bg `surface`, `--rs-shadow-1`, `brand-ink`, 600. **When the tabs map to routes (see §4.3, served under `/v2`), each tab is a `<Link>` and the selected state comes from the URL.**
**Stepper (number)** — `−` / value / `+` ghost-button group used in the workout set rows (weight ±2.5, reps ±1) and water quick buttons.

### 3.4 Cards and containers

| Component | Values |
|---|---|
| `Card` | bg `surface`, radius 16, padding 20, **no border** (dark: `1px rgba(255,255,255,.04)`), `--rs-shadow-1`, `min-width: 0` |
| `Card sm` | radius 14, padding 16 |
| `Card flat` | bg `surface-2`, border 1 px `line`, no shadow — for nested panels inside cards and the Capture input box |
| `CardHeader` | flex row, space-between, gap 12, margin-bottom 14; left = `h3` title (optionally `cap` overline), right = ghost `sm` action ("Open", "View all 10") or chips |
| `Tile` | bg `surface-2`, radius 12, padding 12 14, no border; holds a KPI or a mini summary inside a card |
| `KpiTile` | `cap` label · `num-lg` value · optional `xs subtle` sub-line or delta pill; gap 6; mobile value 24 / 30 |
| `StatCell` | a clickable KPI cell in a horizontal strip (Money overview Liquidity / Assets / Receivables / Liabilities): padding 20, right divider 1 px `line`, hover bg `surface-2`, expanded state bg `brand-soft` with chevron up |
| Clickable card | add `cursor:pointer`; hover `--rs-shadow-2` and `translateY(-1px)` (120 ms) |
| `Sunk` | bg `sunk`, radius 12 — recessed area for previews |

Mobile: card padding 16, radius 16; `Card sm` padding 14.

### 3.5 Lists and tables

**Row** — flex, gap 12, min-height 52, padding 10 0, bottom border 1 px `line` (none on last). `tight` variant min-height 44, padding 8 0. Clickable rows (`RowButton`) span full width, hover bg `surface-2`. Mobile: rows wrap so trailing actions drop below the title (except navigation rows, which stay on one line with a trailing chevron).
**Lead** (leading icon well) — 36 × 36, radius 10, bg `canvas`, icon `ink-2` 20 px; `acc` variant bg `brand-soft`, icon `brand-ink`; `sm` 28 × 28 radius 8. Emoji leads use font-size 16.
**Avatar** — 36 px circle, initials 13 / 600; six colour pairs (bg/fg): `#E0F1E7/#1E7A4C`, `#E2EBF8/#2558A3`, `#FBEFD6/#8F5D00`, `#F8DEE2/#A3122A`, `#EDE6FB/#6A3FC8`, `#E6ECF4/#3A4D6B`, assigned by a stable hash of the name (or `avatar_color` when set).
**Table** — width 100 %, collapse. Header cells: `cap` style, padding 10 12, bottom rule `line`, no wrap. Body cells: 14 px (mobile 13), padding 12, bottom rule `line`, vertical middle. Numeric columns right-aligned with `num`. Row hover bg `surface-2` when the row opens something. Wrap tables in a horizontal scroller (`overflow-x:auto`) — never shrink columns below content.
**Sortable header** — header text is a button; active sort shows `ArrowUp`/`ArrowDown` 14 px; click toggles direction.
**Bulk selection** — first column 40 px checkbox; when ≥ 1 row is selected, a bar replaces the table header: bg `brand`, text `on-brand`, padding 12 16, "**3 selected** · ₹4,297" left, actions right ("Log payments", "Clear").
**Tree row** (tasks, inventory locations) — indent 24 px per level with a 1 px `line` guide; disclosure chevron 16 px.

### 3.6 Status and data display

**Pill** — height 22, padding 0 8, radius 6, 12 / 600, gap 4, optional 14 px icon. Variants: `neutral` (unlogged-soft / unlogged), `ok` (success), `tol` (tolerance), `fail` (failure), `crit` (critical), `joker`, `warn` (= tolerance colours), `err` (danger), `acc` (brand-soft / brand-ink). Status pills for habits read "Success +3", "Tolerance +1", "Failure −1", "Critical −3", "Joker", "Not entered". Mobile: pills truncate with ellipsis at the container edge.
**Dot** — 8 px circle in `currentColor` (unsaved-change marker uses `brand`; day-strip score dot uses success ≥ 70 %, tolerance-fill ≥ 40 %, failure < 40 %).
**Count** — min-width 20, height 20, padding 0 6, radius full, bg `canvas`, 12 / 600 `ink-2`; inside an active nav pill: bg `on-brand` @ 22 %, text `on-brand`; next to a selected tab/chip: bg `brand`, text `on-brand`.
**Alert badge** — absolute top −2 right −2 on the bell; min 18 × 18, radius 9, bg `danger`, text white 11 / 700.
**Progress bar** — height 6 (`lg` 10, `xl` 14), radius full, track `track`, fill `brand` (variants `ok` success, `tol` tolerance-fill, `bad` danger, `ink`). Fill animates width .3 s. **Pace marker**: 2 px × (bar + 6 px) vertical line in `ink`, radius 2, positioned at the percentage of the period elapsed (budget: % of month gone; savings: % of time to target date).
**Ring** — conic progress, 64 px (sm 40, lg 120), track `track`, fill `brand` or a status colour; inner disc `surface` (ring thickness 6 / 5 / 8); centre content in Space Grotesk.
**Bar chart** (`BarsChart`) — vertical bars, radius 4 4 2 2, gap 4–14 depending on count, fill `chart-1` or a per-value colour function; x labels `xs subtle` (every nth when dense); tooltip on hover with the formatted value. Implement with Recharts `BarChart` (no grid lines, no y-axis, `XAxis` tickLine off).
**Line chart** — 2 px stroke, round joins, optional dashed goal line (`ink-2`, dash 4 4), optional second series; area fill none. Recharts `LineChart`, `dot={false}`.
**Horizontal bar** (`HBar`) — label row (left text, right formatted value) above a `bar lg`; used for category breakdowns and rankings.
**Heat map** — 7-row column grid of 12 × 12 cells, gap 3, radius 3; levels 0–4 per §2.4, Joker cells `joker`; legend "Less ▫▫▫▫ More (+ Joker)"; scrolls horizontally. Each cell has a title tooltip "5 Dec: 62%".
**Calendar cell** — square, radius 6, 12 / 600 centred; status-coloured soft bg with status fg text; future days dashed `line` border; off-days dashed `line-strong` border with `subtle` text.
**Legend** — inline items gap 14, 12 px `subtle`, each with a 10 × 10 radius-3 swatch.
**Scatter** — 280 px tall (mobile 220) plotting area with left and bottom 1 px `line-strong` axes; points 10 px circles `chart-1` at 70 % opacity; least-squares trend line 2 px `brand` at 55 %; min/max axis labels `xs subtle`.
**Delta pill** — `ok` / `err` pill with `ArrowUp` / `ArrowDown` 14 px and "+12%" / "−8%" or "+5 pts" (for percentage-point changes). Spending deltas invert (lower = `ok`).

### 3.7 Feedback

**Banner** — flex, gap 12, padding 12 14, radius 12, 13 / 18; leading 16 px icon; variants `info` (brand-soft / brand-ink), `ok`, `warn` (tolerance), `err` (danger). Optional trailing ghost action ("Fix").
**Toast** — bg `ink`, text `canvas`, radius 12, padding 12 14, `--rs-shadow-3`, 14 px, gap 12; optional action button (ghost `sm`, text colour inherits) — "Undo" is the standard action. Error toasts bg `danger`, text white. Stack bottom-centre, 24 px from the bottom (mobile: 96 px, above the tab bar), width `min(560px, 100vw − 32px)` (mobile: device width − 24), gap 8. Auto-dismiss 5 s (9 s when it carries Undo). Implement with `sonner` (`position="bottom-center"`, custom `className`s).
**Skeleton** — bg linear-gradient `sunk → track → sunk`, 200 % width, radius 8, `shimmer 1.4s ease-in-out infinite`. Each screen's loading state draws skeletons in the exact shape of its content (header line 28 × 40 %, KPI tiles, two card blocks of 220 px), never a spinner page.
**Empty state** — border 1.5 px dashed `line-strong`, radius 16, padding 28 20, centred column, gap 10; 24 px icon in a `lead acc`; `h3` headline; `sm subtle` body ending with a period; one primary `sm` button with the screen's main action. Copy per screen in §5.
**Error state** — same frame as empty with a `danger` alert icon, headline "Couldn’t load this page", body "Check your connection and try again. Nothing you logged was lost.", primary button "Try again" (re-runs the loader; shows Loading for at least 700 ms).
**Inline save feedback** — after a successful form submit: toast "Saved" (or the specific past-tense message listed in §5), the new item appears at the top of its list with a 1.2 s `brand-soft` background highlight fading to transparent.

### 3.8 Overlays

| Overlay | Desktop | Mobile |
|---|---|---|
| **Scrim** | fixed, `--rs-scrim` `rgba(10,10,11,.42)`, fade-in 150 ms; click closes the top overlay | same, inside the app frame |
| **Modal** | max-width 440 (forms 480–560, weekly review 760, backup 760), bg `surface`, radius 20, padding 24, gap 16, `--rs-shadow-3`, no border; positioned 72 px from top, centred, scrolls with the page; enter `pop` 180 ms | becomes a **bottom sheet** |
| **Confirm dialog** | modal max-width 440: `h2` title, `sm ink-2` body, footer right-aligned: ghost "Cancel" + `danger` (destructive) or `primary` confirm. Enter = confirm, Esc = cancel | centred alert, max-width 320, padding 20, radius 18, buttons stack full-width when they don't fit |
| **Drawer** | right side, full height, width 480 (transaction 520), bg `surface`, padding 24, gap 16, left border `line`, `--rs-shadow-3`, slide-in 220 ms from +40 px; sticky footer with actions | bottom sheet, tall |
| **Bottom sheet** | — | bg `surface`, top radius 24, padding 4 18 34, max-height = frame − 56 px, scrolls internally (scrollbar hidden); grabber 36 × 5 radius full `line-strong` centred with 4 px margins — tapping it closes; enter `sheet-up` 260 ms **only on first open** (re-renders must not replay it). `tall` sheets (forms, Capture, weekly review, backup, template editor) have min-height = max-height |
| **Popover** | absolute, 42 px below trigger, bg `surface`, radius 14, `--rs-shadow-3`, max-height 440 scroll, padding 4 12; closes on outside click / Esc | alerts open as a bottom sheet instead |
| **Command palette** | modal width `min(680px, 100%)`, padding 0, max-height `100vh − 140`, top 72 | full-screen inside the frame, top padding 52 |
| **Agent panel** | right drawer `min(540px, 100vw)`, z 80 | full screen with top padding 47 (status bar) |

All overlays: focus moves to the first field (or the primary action) on open and returns to the trigger on close; Esc closes the top-most; body scroll is locked while open; `aria-modal="true"`, labelled by the title.

### 3.9 Navigation components

**Sidebar (desktop)** — sticky, full viewport height, scrolls on its own; width 248 (min 220); bg `surface`, right border 1 px `line`; padding 16 12; vertical gap 4; **children never shrink** (`flex-shrink: 0`) so item heights stay fixed when the list is longer than the window.
- *Brand row*: logo 28 × 28 + "Resiliessance" (Space Grotesk 16 / 600) + "Arun’s workspace" (`xs subtle`) — workspace label uses the signed-in user's first name. Padding 6 8 14.
- *Search field*: height 36, radius 10, bg `track`, no border, 16 px search icon, "Search" `subtle` 13, trailing `Kbd` "⌘K"; opens the palette.
- *Group header*: `cap` style, padding 14 10 6, full-width button with chevron (down = open, right = collapsed); collapse state persisted per group.
- *Item*: height 34, padding 0 10, radius 8, gap 10, 16 px icon, 14 / 500 `ink-2`, optional trailing `Count`. Hover bg `canvas`. **Active**: bg `brand`, text `on-brand`, `--rs-shadow-brand` (30 %), no border.
- *Sub-items* (only under the active item): indent 30, gap 2; height 30, padding 0 10, radius 7, 13 px `subtle`; active bg `brand-soft`, text `brand-ink`, 600.
- *Footer*: divider (12 px margins), then "Ask the Agent `⌘J`", "Settings", "AI usage" as items.
**Top bar (desktop)** — sticky, z 30, bg `canvas` at 92 % with 10 px backdrop blur, bottom border `line`, padding 16 40, gap 12. Left: breadcrumb (`subtle` parent › `h3`-weight current title) or the page title. Right, in order: page actions (§5 per screen), global search field (height 40, bg `track`, radius 12, "Search everything", `Kbd ⌘K`), "Agent" secondary button, theme icon button (moon in light, sun in dark), bell icon button with alert badge, primary "Capture `C`" button.
**Mobile app bar** — two forms:
- *Root screens (Today, Money, Routines, Spaces)*: large header, padding 4 20 8: top row `cap` date ("SAT 5 DEC") left, icon buttons right (Search, Agent, Alerts with badge, Theme); below it `h1` title 28 / 34 (Today: "Good afternoon, Arun"; others: screen name). Today shows the logo + "Resiliessance" in the top row instead of the date.
- *Sub-screens*: sticky compact bar, z 30, padding 6 8 6 6, bg `canvas` 92 % + 14 px blur, bottom border `line`: back icon button, column (`xs subtle` section crumb, `h3` 17 / 22 title, both truncating), then Search, Agent, Alerts icon buttons.
**Sub-navigation chips (mobile)** — horizontal scroll row under the app bar, padding 4 16 8, `chip sm`; the selected chip scrolls into view (centred) on screen change. Rows per section are listed in §4.2.
**Page actions row (mobile)** — the desktop top-bar page actions render as a horizontally scrolling row under the chips (padding 2 16 10, no wrap).
**Tab bar (mobile)** — absolute bottom, height 84 (padding 8 8 26 for the home indicator), bg `surface` 92 % + 16 px blur, top border `line`, 5 equal columns: Today (House), Money (Wallet), **Capture**, Routines (CircleCheck), Spaces (LayoutGrid). Tab: column, gap 3, icon 24, label 11 / 13 600 `subtle`; active `brand-ink`; pressed scale .94. Routines shows an 8 px `brand` dot at top-right of its icon when tasks are due today. **Capture button**: 56 × 56, radius 18, bg `brand`, `on-brand` 24 px plus icon, `--rs-shadow-fab`, raised 14 px above the bar.

### 3.10 Keyboard and small parts

**Kbd** — min-width 22, height 22, padding 0 6, radius 6, bg `surface`, border 1 px `line`, 12 / 600 `ink-2`. Show "⌘" on macOS and "Ctrl" elsewhere.
**Link** — `brand-ink`, no underline; underline on hover.
**Divider** — 1 px `line`, margin 0 (12 when separating footer groups).

### 3.11 Product components

| Component | Anatomy and values | States / behaviour |
|---|---|---|
| **HabitRow** | `Row`: emoji `Lead sm` · title column (name `sm` 600 + `Event` pill if event habit + `brand` unsaved dot; meta `xs subtle` "Number · ≥ 10,000 steps · tol ≥ 7,000 · 🔥 3d") · status pill · Joker button (`joker`, `sm`, 16 px Shield icon, "Joker" / "Joker · 0 left" disabled) or "Reclaim" ghost · value control | Control by input type: number/duration/time → input 116 × 40, font 15, right-aligned (`HH:MM` placeholder for duration); text → 200 wide left-aligned; boolean → switch; event → "2 logs" `xs subtle` + ghost "Event log ›". Status pill recalculates live on every keystroke from the draft value. Joker shown only when the date is Today or Yesterday, the habit has `joker_days_limit > 0`, status is Failure or Not entered. |
| **DayStrip** | Card sm padding 10; 14-column grid gap 4; each day a button: weekday 2-letter (`xs subtle`), date (`b`), score dot | Selected day bg `brand`, text `on-brand`, brand shadow, radius 10. Switching day with unsaved changes asks "Discard unsaved changes?" |
| **ScoringLegend** | `cap` "Scoring" + pills: Success +3, Tolerance +1, Failure −1, Critical −3, Joker, Not entered | — |
| **ConsistencyCard** | ring 64 (pct) · "Consistency · today" `b` · "9 of 30 points · 4/10 done · 10 scheduled" `xs subtle` · "Jokers usable for today and yesterday only" · date input 170 wide | Mobile: date input wraps to its own full-width line |
| **StickySaveBar** | card, sticky bottom 16 (mobile 96), `--rs-shadow-2`, row: status text ("All changes saved" / "3 unsaved changes") · secondary joker-batch button "Joker on 3 unlogged" · primary "Save changes" | Save disabled when nothing changed; on save toast "Saved 3 habits" |
| **FlexQuotaRow** | name + `3× / week` pill + progress bar (count/target) + "2 of 3 this week" + quick "+1 today" ghost | Success when count ≥ target, Tolerance when > 0, else Not entered |
| **HabitBuilderStepper** | 4 numbered steps (Basics · Schedule & display · Scoring · Preview) as a horizontal list; current step `brand` filled circle 24 px, done steps check, future `line-strong` outline; right column "Live preview" card with a sample HabitRow and a "Try a value" input that shows the status it would get | Next button validates the step; Back keeps values |
| **TaskRow** | round checkbox 22 · title (`sm`/14) with meta line (due chip: "Today" `acc`, "Overdue · 5 Dec" `err`, "13 Dec" neutral; recurrence "Every 2 days" with Repeat icon; "0 of 1 subtasks") · toggles: "Today", "Week" chips `sm` (selected = brand) · High-priority flag icon button (Flag, filled `danger` when on) · more menu (Edit, Add subtask, Move up, Move down, Delete) | Completing opens **TaskCompletion** (3.12). Completed rows: title `subtle` with strike-through, "Done 11 Nov, 3:00 pm". Subtasks indent 24 per level. Inline notes expand under the row (textarea, autosave on blur, "Saved" xs). |
| **TransactionRow / table row** | When (date `sm`, time `xs subtle`) · Particular (+ vendor/place `xs subtle`) · Category › Sub · Account · Amount `num` right (Expense `−₹450` `ink`, Income `+₹1,20,000` `success`, Transfer `₹5,000` with ArrowLeftRight) · link pills "Fuel log", "Pet log", "AI" | Click opens the transaction drawer in edit mode |
| **AccountCard** | Card sm, clickable: name `b`, type `xs subtle`, balance `num-md` (negative in `danger`), tags as `sm` chips | Selected: 2 px `brand` ring; opens detail panel |
| **VaultSecretRow** | label `xs subtle` · value: masked `•••• •••• •••• 4421` (Space Grotesk, letter-spacing .08em) · Eye / EyeOff icon button · Copy icon button | Locked: values masked, actions open **Master PIN**. Revealed: plain text. After copy: the copy button turns into a countdown pill "Clears in 30s" counting down each second, then "Clipboard cleared" toast. Banner above the list: "Copying puts the value on your clipboard and clears it after 30 seconds if unchanged." |
| **RecurringRow** | checkbox · name + type pill · frequency · next due (overdue: `err` pill "5 Dec · 2d overdue") · account · category · amount · actions: "Log payment" secondary `sm`, more (Edit, Pause/Resume, Delete [paused only]) | Paused rows `subtle` text with "Paused" pill |
| **BudgetCategoryRow** | expandable: category · planned · actual · remaining (`danger` when negative) · used % with bar + pace marker; chevron reveals subcategory rows indented 24 | "Unbudgeted" pill when planned 0 and actual > 0 |
| **GoalCard** | Card: name `h3`, category pill, status pill, target `num-md`, progress bar with pace marker, "₹3,10,000 of ₹5,00,000 · 62%", pace line "Save ₹15,834 / month to reach it by Jun 2027" or "Goal achieved!" / "Target month reached!" (`ok`) · actions Pause/Resume, Edit, Delete, Mark completed (when allocated ≥ target) | Selecting a goal opens its envelope table |
| **EnvelopeTable** | columns Savings account · Balance · Held by other goals · Available here · Allocated to this goal (money input max = available) · footer "Save allocations" | Over-allocation warning banner `warn` when total allocations exceed pool |
| **SetRow** (workout logger) | set no. · previous "60 × 8" `xs subtle` · weight stepper (±2.5) · reps stepper (±1) · volume `xs` · complete checkbox | Completed: locked inputs, bg `success-soft`, starts rest timer. New PR weight: `PR` pill `ok` + Flame icon |
| **RestTimerBar** | sticky card under the top bar: "Rest" `cap` · countdown `num-lg` `MM:SS` · bar (remaining) · "+30s", "Pause/Resume", "Skip" ghost `sm` | Beep at 3-2-1 and 0 (Web Audio), `navigator.vibrate(200)` at 0; turns `ok` at 0 then hides after 1.5 s |
| **StopwatchDisplay** | `display` 40 px digits `MM:SS.cs`, buttons Start/Stop (primary), Lap (secondary, disabled when stopped), Reset (ghost); lap table: Lap · Split · Total with "Fastest" `ok` and "Slowest" `err` pills | Updates every 100 ms |
| **SequencePlayer** | ring lg 120 showing phase progress, phase label `h2`, remaining `num-xl`, "Next: Rest 0:30" `xs subtle`, controls −10s, Pause/Resume, Skip, +30s; toggles Sound, Vibration; saved sequences list with Play | Phase change beeps and vibrates; finishing shows "Sequence complete" toast |
| **WaterStepper** | `num-xl` "1,750 ml" of goal, bar, buttons −500 −250 +250 +500 | floors at 0 |
| **SupplementToggle** | chip per preset (Multivitamin, Omega-3, Creatine Monohydrate, Vitamin D3, Magnesium Glycinate) with Check icon when taken | toggling logs/removes the supplement entry for today |
| **MealSection** | Card sm: meal name `h3` + kcal total, food rows (name, qty × serving, kcal, P/C/F `xs subtle`, delete icon), "Add" ghost `sm` | — |
| **VehicleHeader** | vehicle chip switcher (`Creta · TN 09 BX 4421`) + "Add vehicle"; KPI strip: Odometer, Lifetime km/L, Cost / km, Insurance (pill: `err` Expired / `warn` < 30 d / date), Next service (`err` overdue / `warn` < 14 d) | — |
| **ComponentHealthCard** | name `b`, category pill, brand/model `xs subtle`, health bar `xl` (≥ 80 % wear `warn`, ≥ 100 % `err`, else `ok`) with "Health 34%" and predicted expiry "~14 Feb 2027", actions "Replace" secondary, "Remove" ghost | Status pill Critical / Warning / Healthy |
| **PetCard** | avatar/emoji lead, name `h3`, breed · age ("2 years, 3 months" / "7 months" / "Unknown age"), last activity, last grooming, wellness due list with pills (`err` overdue, `warn` ≤ 30 d) | — |
| **LocationTree** | left panel tree of locations (icon by type, name, item count), selected node `brand-soft` | delete blocked with toast "Move or delete its sub-locations first" when children exist |
| **ContactCard** | avatar, name `b`, job · company `xs subtle`, tags `#gym` chips sm, birthday pill when ≤ 30 d, actions Call (Phone), WhatsApp (MessageCircle) | `tel:` / `https://wa.me/` links |
| **HeritageNode** | card sm 160 wide: name `b`, Tamil kinship term relative to the focused person `pill acc`, years `xs subtle`, deceased † marker; focused node 2 px `brand` ring | hover lift; click = focus; generation rows labelled `cap` "−1 · Parents" etc.; "+2 hidden lineage" chip jumps focus |
| **KinshipTable** | columns Code · Term · Tamil · English meaning · Side · Relative · Speaker · Gen · Age · Active; audit tiles (Records, Missing fields, Duplicate codes, Duplicate term + meaning); side filter chips | rows with problems show pills "Missing Tamil", "Rule 1" and a "Fix" action |
| **BrainCard (vault list item)** | icon/2-char badge 36 lead, title `b`, type · #tag `xs subtle`, memory pill (New neutral, Fading warn, Stable acc, Anchored ok) | selected bg `brand-soft` |
| **BlockEditor** | stacked blocks (paragraph, header, list, table, quote, link) each with optional sub-heading, a block-type select, move up/down, delete; "Add block" menu; min 1 block | — |
| **ReviewCard** | card max-width 640 centred: type pill, memory pill, title `h2`; hidden body until "Reveal" (Space); then body + rating buttons Hard / Medium / Easy (each shows next interval, e.g. "Hard · 3d") | keyboard 1/2/3 rate |
| **TimelineItem** | time `xs subtle` 56 wide · coloured dot by domain · title `sm` 600 · meta `xs subtle` · amount right | grouped by hour; filter chips All / Money / Body & habits / Tasks & manual |
| **MomentumRing** | ring lg 120 with score `num-lg`, beside 5 component bars: Habits x/30, Tasks x/25, Workouts x/20, Budget x/15, Skills x/10 | — |
| **QuotaCard** | "Flash · today" `h3`, `num-xl` used "of 1,500", bar lg (`bad` at limit), "resets at midnight" | at limit: `xs danger` "Quota reached — requests return 429 until midnight" |

### 3.12 Shared dialogs (used across modules)

- **TaskCompletion** — modal 440: title "Mark complete", task title `sm ink-2` below it; choice list (radio rows, each showing the resulting time on the right): "Now · 3:05 pm", "15 min ago", "1 hour ago", "Custom date & time" (reveals Date + Time inputs, max now). When the task recurs: `xs subtle` "Next one will be created for 9 Dec". Buttons ghost "Cancel" / primary "Mark complete". Result toast "Completed · next due 9 Dec" (or "Completed") with Undo. Unchecking a completed task reopens it immediately (toast "Reopened").
- **Master PIN** — modal 400 (mobile sheet): Lock lead `acc`, title "Enter Master PIN", body "Unlocks card and banking secrets. Kept only for this browser session, never saved to the server." 4–8 dot indicators (12 px circles, filled `brand`), 3 × 4 pin pad of 72 px circles (mobile 68), bg `surface-2`, border `line`, Space Grotesk 26 / 500, keys 1–9, Delete, 0, and a hidden-text input for hardware keyboards; primary "Unlock". Too short: "Minimum 4 characters". Wrong PIN: dots + pad `shake` 350 ms and error "Incorrect Master PIN. Secrets stay encrypted on this device."
- **App passcode** — modal 400: Lock lead `acc`, title "App passcode", body "AI parsing, batch saving and undo need your passcode.", Passcode (password input), switch "Remember on this device", ghost "Cancel" / primary "Unlock". Wrong or 401: error "Wrong passcode. Try again." Shown before AI parse, batch commit and batch undo when a passcode is configured and none is remembered.
- **Confirm (destructive)** — copy pattern: title "Delete {thing}?", body states consequence ("This also deletes its 12 action items." / "This can’t be undone."), confirm label = verb ("Delete", "Delete permanently", "Discard", "Clear").

---

## 4. Information architecture

### 4.1 Navigation model

**Desktop (≥ 1024 px): sidebar + top bar.** The sidebar holds every destination, grouped by life area. Sub-items appear under the active item only. The top bar carries the breadcrumb, the current screen's actions, and the global tools (search, agent, theme, alerts, capture).

```
Resiliessance  ·  Arun’s workspace
[ Search            ⌘K ]
Today
Timeline
MONEY ▾        Overview · Accounts & Vault · Recurring · Budget (Monitor, Planner) · Savings · Capital
ROUTINES ▾     Habits (Daily log, Library, Event log, New habit) · Tasks [count] · Work [count] · Skills
BODY ▾         Workouts (Templates & history, Logger, Timers) · Nutrition (Day log, Library & biometrics)
LIFE ▾         Vehicles · Pets · Inventory · People (Directory, Heritage tree, Kinship master) · Second Brain [count] (Vault, Review queue)
INSIGHTS ▾     Reports · Summaries · Correlations
───────────────
Ask the Agent ⌘J
Settings
AI usage
```
Counts: Tasks = pending personal tasks flagged Today (top-level); Work = open action items; Second Brain = notes due for review.

**Tablet (640–1023 px):** same as desktop but the sidebar collapses to a 72 px icon rail (icons only, tooltips with labels, active item = 40 × 40 brand square radius 10); hovering or pressing `[` expands it as an overlay.

**iPhone (< 640 px): tab bar + Spaces.** Five tabs: **Today**, **Money**, **Capture** (centre button, opens the Capture sheet), **Routines** (lands on the Habits daily log), **Spaces** (launcher for every other area). Within Money and Routines, sibling screens are reached through sub-navigation chips; deeper screens push with a back button. Search, Agent and Alerts are icon buttons in every app bar.

**Global overlays (all sizes):** Command palette (⌘/Ctrl K, search icon), Data Agent (⌘/Ctrl J), Capture (C, Capture button, mobile tab), Alerts (bell), Weekly Life Review (from Today, Summaries, Reports).

### 4.2 Mobile tab ownership and sub-navigation chips

| Tab | Owns these screens | Chip row shown on those screens |
|---|---|---|
| Today | Today | — |
| Money | Money overview, Accounts & Vault, Recurring, Budget, Budget planner, Savings, Capital | Overview · Accounts · Recurring · Budget · Planner · Savings · Capital |
| Routines | Habit daily log, Habit library, Event log, New/Edit habit, Tasks, Work, Skills | Daily log · Library · Events · New habit · Tasks · Work · Skills |
| Spaces | Spaces launcher and everything else | Workouts screens: Templates & history · Logger · Timers. Nutrition: Day log · Library & biometrics. Second Brain: Vault · Review queue. Insights: Reports · Summaries · Correlations. Settings: Settings · AI usage. People uses its own in-page tabs (no chip row). |

Back button behaviour: returns to the previous screen within the same tab; if the history is empty, returns to the tab's root. Tapping the active tab returns to its root and clears that tab's history.

### 4.3 Screen → route map

V1's existing URLs keep working unchanged (they still serve V1). In V2, every URL below is served under `/v2` with the same path after it (`/finance/accounts` → `/v2/finance/accounts`). Screens that merge several pages expose those pages as **route-driven tabs**: the tab is a `<Link>` to the matching `/v2` route, and the active tab comes from the pathname. Thin redirect pages listed in `IMPLEMENTATION_MAP.md` §7.1 may be re-pointed as noted.

| # | Screen (prototype `#hash`) | Canonical URL(s) | Existing page file(s) | Tabs / sections |
|---|---|---|---|---|
| S0 | Sign in / Create account | `/sign-in` **(new)** | — (needs Supabase Auth, see map §6.4) | Seg: Sign in · Create account |
| S1 | Today `#today` | `/` | `app/page.tsx` | — |
| S2 | Activity timeline `#timeline` | `/activity-timeline/timeline` (default), `/activity-timeline/day`, `/activity-timeline/add-activity` | `app/activity-timeline/*` | One screen: Day at a glance · Timeline · Log an activity. `/day` scrolls to Day at a glance; `/add-activity` focuses the Activity field |
| S3 | Money overview `#money` | `/finance` (re-point the redirect), `/finance/net-worth` | new `app/finance/page.tsx`, `app/finance/net-worth/page.tsx` | `/finance/net-worth` opens with the Liquidity breakdown expanded |
| S3a | Transaction drawer | `/finance/transactions/expense\|income\|transfer` (+ `/finance/transactions`, `/finance/daily-entry` → expense) | `TransactionsForm.tsx` | Opens the drawer (sheet on mobile) over Money overview with the type preset |
| S4 | Accounts & Vault `#accounts` | `/finance/accounts`, `/finance/liquidity` | both pages render this screen | Filter seg: All · Savings-tagged · Cards |
| S5 | Recurring payments `#recurring` | `/finance/subscriptions` | `app/finance/subscriptions/page.tsx` | — |
| S6 | Budget `#budget` / Planner `#budgetplan` | `/finance/current-budget`, `/finance/budget-plan` | both pages | Tabs: Monitor · Planner |
| S7 | Savings `#savings` | `/finance/savings` | `app/finance/savings/page.tsx` | — |
| S8 | Capital `#capital` | `/finance/capital/assets\|liabilities\|receivables`; `/finance/view-assets\|view-liability\|view-receivable` → matching tab; `/finance/add-asset`, `/update-asset`, `/add-liability`, `/add-receivable` keep redirecting to the tab with the record form preset | `app/finance/capital/*`, `view-*` | Tabs: Assets · Liabilities · Receivables (with counts) |
| S9 | Habits · Daily log `#habitlog` | `/habits/daily-log` (`/habits` redirects here) | `app/habits/daily-log/page.tsx` | — |
| S10 | Habit library `#habits` | `/habits/manage` (Active), `/habits/manage/inactive?tab=paused\|archived\|trash`, `/habits/manage/groups` | `app/habits/manage/*`, `GroupManager.tsx` | Tabs: Active · Paused · Archived · Trash; `/groups` opens group-edit mode |
| S11 | Event log `#eventlog` | `/habits/event-log` | `app/habits/event-log/page.tsx` | — |
| S12 | New / Edit habit `#habitnew` | `/habits/add`, `/habits/manage/[id]` | `app/habits/add`, `manage/[id]` | Stepper: Basics · Schedule & display · Scoring · Preview |
| — | Habit overview (legacy) | `/habits/view` → redirect to `/reports/habits` | `app/habits/view/page.tsx` | content lives in Reports › Habits |
| S13 | Tasks `#tasks` | `/tasks/inbox\|today\|week\|workspace` (`/tasks` → `/tasks/today`) | `app/tasks/*` | Tabs: Inbox · Today · This week · Workspace (with counts) |
| S14 | Work · SquareShift `#work` | `/squareshift/notes\|today\|[id]` (`/squareshift` → `/squareshift/today`) | `app/squareshift/*` | Section list: Notes · Today · each project |
| S15 | Skills `#skills` | `/skills/focus`, `/skills/plan`, `/skills/archive` | `app/skills/*` | One screen, sections Focus · Log a session · Up next · Archive; `/plan` and `/archive` scroll to their section |
| S16 | Workouts `#workouts` | `/workout/templates` (Templates, Schedule), `/workout/history/day\|week` (History) | `app/workout/templates`, `history/*` | Tabs: Templates · Schedule · History · Timers |
| S17 | Workout logger `#logger` | `/workout/logger?template={id}&date=` (`/workout` → logger, **forward query params**) | `app/workout/logger/page.tsx` | — |
| S18 | Timers `#timers` | `/workout/stopwatch`, `/workout/timer` | both pages | Seg: Stopwatch · Sequence timer |
| S19 | Nutrition day `#nutrition` | `/nutrition/logs` (`/nutrition` → logs) | `app/nutrition/logs/page.tsx` | — |
| S20 | Nutrition library & biometrics `#nutlib` | `/nutrition/library/foods`, `/nutrition/library/combos`, `/nutrition/biometrics`, `/nutrition/targets` **(new thin page)** | existing pages | Tabs: Foods · Combos · Biometrics · Daily targets |
| S21 | Vehicles `#vehicles` | `/vehicles/fuel\|service\|mileage\|components\|master` | `app/vehicles/*` | Tabs: Fuel · Service · Mileage · Components · Details |
| S22 | Pets `#pets` | `/pets/pets/[id]`, `/pets/add` (`/pets`, `/pets/pets` redirect to first pet or add) | `app/pets/*` | Pet switcher chips; `/pets/add` opens the Add pet form |
| S23 | Inventory `#inventory` | `/inventory?view=browse\|lending\|warranties\|maintenance\|wishlist` | `app/inventory/page.tsx` | Tabs: Browse · Lending · Warranties · Maintenance · Wishlist |
| S24 | People `#people` | `/people/directory`, `/people/birthdays` | both pages | In-page tabs: Directory · Heritage tree · Kinship master; `/birthdays` leads with the Birthdays panel |
| S25 | Family heritage `#heritage` | `/people/heritage` | `app/people/heritage/page.tsx` | View seg: Bloodline · Generations |
| S26 | Tamil kinship master `#kinship` | `/people/relationships` | `app/people/relationships/page.tsx` | Side filter chips |
| S27 | Second Brain `#brain` | `/second-brain/cards` (Vault), `/second-brain/inbox` | `app/second-brain/*` | Tabs: Inbox · Vault · Review |
| S28 | Review queue `#review` | `/second-brain/review` | `app/second-brain/review/page.tsx` | — |
| S29 | Reports `#reports` | `/reports/all\|finance\|habits\|workout\|vehicles\|pets\|skills\|tasks\|nutrition` | `UnifiedReportEngine.tsx`, `app/reports/nutrition` | Tabs: All · Finance · Habits · Workouts · Vehicles · Pets · Skills · Tasks · Nutrition; range seg 3M · 6M · 1Y · All |
| S30 | Summaries `#summaries` | `/reports/summary/weekly\|monthly\|yearly` | `app/reports/summary/*` | Seg: Weekly · Monthly · Yearly |
| S31 | Correlations `#correlations` | `/reports/correlations` | `app/reports/correlations/page.tsx` | — |
| S32 | Settings `#prefs` | `/settings` | `app/settings/page.tsx` | Anchor nav: Appearance · Account · AI · Notifications · Data & backup · Vault |
| S33 | AI usage & cost `#ai` | `/tokens-usage` | `app/tokens-usage/page.tsx` | Range seg: Today · 7 d · 30 d · All |
| S34 | Spaces (mobile only) `#spaces` | `/spaces` **(new)**; on desktop redirects to `/` | new | — |
| S35 | Quick-add hub | `/quick-add/daily\|weekly\|monthly` | `app/quick-add/*` | Renders the Capture quick-launch grid as a page with the cadence selected (desktop); on mobile opens the Capture sheet with that cadence |
| O1 | Command palette | overlay | `SearchPanel.tsx` | — |
| O2 | Capture (Type · Speak · Ask) | overlay | `QuickAddPanel.tsx`, `VoicePanel.tsx`, `AiReviewModal.tsx`, `PasscodeModal.tsx` | — |
| O3 | Data Agent | overlay | `DataAgentChat.tsx` | — |
| O4 | Alerts | popover (desktop) / sheet (mobile) | from `ActionCenterPanel` logic | — |
| O5 | Weekly Life Review | modal | `WeeklyLifeReviewModal.tsx` | — |
| O6 | Master PIN · App passcode · Task completion · Confirm | modals | `MasterPinModal.tsx`, `PasscodeModal.tsx`, `TaskCompletionModal.tsx`, `dialog-provider.tsx` | — |

### 4.4 Page anatomy (every screen)

Desktop: top bar (breadcrumb + actions) → optional route tabs → content. Mobile: app bar → chip row (if any) → page actions row (if any) → content. Each screen implements four view states with identical frames: **Normal**, **Loading** (skeleton in content shape), **Empty** (copy in §5), **Error** (§3.7). Lists inside a screen also have their own empty line (`sm subtle`, e.g. "No transactions for this filter.").

---

## 5. Screen specs

Conventions in this section: **Top-bar actions** are the page actions shown in the desktop top bar (and in the mobile page-actions row). Grids refer to §2.6. "Cols" lists table columns left → right. Every screen has Loading / Empty / Error states; only Empty copy is listed per screen (Loading and Error follow §3.7). All amounts follow §2.9.

### 5.0 App shell

- **Desktop:** `Sidebar` (§3.9) + main column (`Top bar` + page). Pull-to-refresh is mobile only.
- **Mobile:** status-bar safe area (`env(safe-area-inset-top)`) → app bar → scroll container → tab bar (fixed). Pull-to-refresh on the scroll container (existing `PullToRefresh` logic) with a 24 px spinner in `brand` under the app bar.
- **Theme:** V2's own theme, storage key `resiliessance_v2_ui_theme`, values `light` | `dark` | `system`, `dark` class on the V2 root (not `<html>`), with its own pre-hydration script in `app/v2/layout.tsx`. V1's theme key and script are not touched. Keyboard `D` toggles light ↔ dark (ignored while typing in a field).
- **Toaster** bottom-centre (§3.7). **Alerts** count comes from the same threshold engine as Today's "Needs attention".

### S0 — Sign in / Create account (new)

Purpose: unauthenticated entry (brief §2). Requires adding Supabase Auth (map §6.4); build the UI now and wire it to auth when available.

- **Desktop:** two equal columns, full viewport height.
  - *Left (form)*: bg `canvas`, content centred, max-width 620, vertical gap 24. Logo 28 + `h1` "Welcome back" (Create account: "Create your workspace"), `sm subtle` "Your life, in one place. Only you can see this workspace." Segmented `full`: "Sign in · Create account". Fields: (Create only) "Your name" *, "Email" *, "Password" * (hint "At least 8 characters" on Create). Row: switch "Stay signed in" left, link "Forgot password?" right (Sign in only). Primary `lg block` "Sign in" / "Create account". Below: `xs subtle` "Your data is isolated to your account and backed up only when you export."
  - *Right (brand panel)*: bg `ink` (light `#131C2B`; dark `#0B0F16`), text `canvas`, padding 72 × clamp(32px, 5vw, 80px), vertical gap 28, centred. `cap` "Resiliessance · v3.0", `display` "Money, habits, body and family — connected.", then four feature lines (20 px icon in a 36 px lead tinted `on-brand` @ 12 %, `body-lg`): Wallet "Log a fuel fill-up and the expense, balance and mileage update together." · CircleCheck "Habits with tolerance bands, Joker streak-freezes and flexible quotas." · Zap "Say “spent 450 on lunch, 30 min guitar, walked Bruno” and review the batch." · Lock "Card PINs and net-banking passwords encrypted on this device only."
- **Validation:** "Enter a valid email"; "Password must be at least 8 characters". Auth failure banner `err` above the button: "That email and password don’t match. Try again or reset your password." Loading: button loading state. Forgot password sends the reset email and shows toast "Reset link sent to {email}".
- **Mobile:** brand panel hidden; form full width, padding 28 22 40, gap 22.
- Success → `/v2`. Remove the prototype's "Demo account" hint in production.

### S1 — Today (`/`)

Purpose: morning briefing and action centre (brief §4.1).

**Desktop layout, top to bottom (gap 24):**
1. **Header row:** left column `cap` "MONDAY, 7 DECEMBER · V3.0" (weekday, date, app version), `h1` "{Good morning|afternoon|evening}, {first name}". Right: secondary "Weekly Life Review" (Star icon) and a ghost icon button chevron to collapse/expand the briefing (persists `resiliessance_morning_briefing_expanded`).
2. **Briefing strip** (card, padding 0, 4 equal cells divided by 1 px `line`; mobile 2 × 2): 
   - *Budget pace:* `cap` "Budget pace", `num-xl` "19%" + `sm subtle` "spent · 23% of month gone", pace pill (`acc` "Moderately pacing" / `ok` "Frugal & under pace" / `err` "Burn over pace"), `xs subtle` "₹13,257 of ₹68,700 planned".
   - *Net worth:* `num-xl` "₹48,26,410", `xs success` "↑ ₹1,26,743 since 1 Dec", `xs subtle` breakdown "Liquidity ₹6.4L + Assets ₹43.1L + Receivables ₹85,000 − Liabilities ₹2.1L".
   - *Habits today:* ring 64 with "5/11", group lines "Core 4/5 · Health 1/3 · Mind 0/3" (`sm`, counts bold).
   - *Nutrition:* `num-xl` "1,264" `sm subtle` "/ 2,000 kcal", four macro rows (Protein, Carbs, Fat, Fiber): label 12 · bar 6 (chart-1, chart-2, chart-3, chart-4) · "60/130 g" right.
   Collapsed state hides cells 3–4 and the breakdown lines.
3. **Needs attention** card (hidden when there are zero alerts): header `h3` "Needs attention" + count, right `xs subtle` "Computed live from thresholds". Grid of alert items (3 columns desktop, 1 mobile): pill (`err` "Expired" / "Overdue 3d", `warn` "11 days" / "High priority" / "Lent out", `err` "Over budget") · text `sm` (bold subject + rest) · trailing ghost `sm` action ("Plan", "Renew", "Open", "Review", "Log"). Alert sources and thresholds exactly as brief §4.1.
4. **Two-column grid** (`minmax(min(420px,100%),1fr)`):
   - *Today’s agenda* card: header + segmented "All 9 · Personal 4 · Work 5". List of up to 7 TaskRows (title, meta "Personal · Overdue 2d" / "Work · Q4 Migration · Overdue 1d" in `danger` when overdue, pills Overdue / High) + footer ghost "View all 10 ›" (→ `/tasks/today`).
   - *Review due* card: header "Review due" + count, right ghost "Start session" (→ review queue). Inline ReviewCard (pill type, "Reviewed 3× · Fading", title `h3`, ghost "Reveal" with Eye icon, rating buttons "Hard · +1d", "Good · +3d", "Easy · +7d"). Empty: "All caught up — nothing due today."
   - *Work projects* card (below Review due): rows Lead (Briefcase) · project name · open count; ordered by open count; header action "Open".
5. **Three-column grid** (`minmax(min(300px,100%),1fr)`): 
   - *Training · 7 days*: right meta "48 sets · 18,720 kg"; bar chart of daily volume for the last 7 days ending today (labels Tue…Mon), bars `chart-1`; days without training show a 3 px `track` stub. Tooltip "Wed · 12 sets · 6,240 kg".
   - *Focus skill*: header action "Log session"; ring lg 120 "4 of 20", skill name `h2`, "🔥 2-day streak", `xs subtle` "December target · 20 sessions".
   - *Pets*: header action "Open"; per pet: avatar + name + "Dog · Indie · 3 years 4 months"; rows Last activity, Last grooming, wellness items with due pills.
6. **Fleet** card: header action "Open vehicles"; table Cols: Vehicle (Car lead + name `b` + reg `xs subtle`) · Odometer · Lifetime (km/L) · Cost / km · Insurance (pill) · Next service (pill).

**Mobile:** header uses the Today root app bar; then Weekly Life Review button + collapse; briefing as stacked cards (Budget pace, Net worth, Habits today, Nutrition); Needs attention (single column); Agenda; Review; Work projects; Training; Focus skill; Pets; Fleet as cards (one card per vehicle with the five KPIs as rows).
**Empty:** "A quiet day" · "Nothing logged yet. Capture an expense, a habit or a task to fill your briefing." · "Capture". Domains with no records hide their card (pets, fleet, review).
**Interactions:** checking an agenda item opens TaskCompletion; rating a review card updates `next_review_date` and slides in the next due card (or the "All caught up" line); each card title links to its module.

### S2 — Activity timeline (`/activity-timeline/*`)

Purpose: everything that happened on a day, plus manual activity logging (brief §4.15).

- **Top bar actions:** date navigator: ghost icon ‹ · date button "Mon 7 Dec" (opens date input) · ghost icon › (disabled on today) · ghost "Today".
- **Day at a glance** (card): 7 KPI cells in an `auto-sm` grid — Tasks done, Habits done, Workout sets, Spent (`−₹2,140`), Earned (`+₹0`, success), Net, Skills ("1 session · 45 min").
- **Two-column layout** (timeline flex 2 / form flex 1, wraps under 900 px):
  - *Timeline* card: filter chips "All · Money · Body & habits · Tasks & manual"; vertical list of TimelineItems sorted by time, domain dot colours: money chart-4, habits success, workouts chart-1, skills chart-3, vehicles chart-5, tasks brand, manual joker. Manual items show mood emoji pill, location, people chips.
  - *Log an activity* card (form): Activity * (combobox from past activities), Date * (max today), Time, Duration ("1h 30m"), Location, People (tag input, Enter adds chip), Occasion, Mood (chips: Excited, Great, Good, Okay, Low, Frustrated, Tired, Loved), Notes; live preview line above the button; primary "Add to timeline". Toast "Added to timeline". **All captured fields must be persisted** (fixes map §6.5 #5).
- **Mobile:** Day at a glance as 2-column tiles; timeline; form in a card below (and reachable via Capture quick launch).
- **Empty:** "Nothing logged yet" · "Everything you log — money, habits, workouts, tasks — shows up here by time." · "Log an activity".

### S3 — Money overview (`/finance`, `/finance/net-worth`)

Purpose: one view of net worth, monthly position and cashflow (brief §4.3).

- **Top bar actions:** secondary "Expense" (ArrowUpRight), "Income" (ArrowDownLeft), "Transfer" (ArrowLeftRight) — each opens S3a with that type.
- **Net worth card** (padding 0): top area padding 24: `cap` "Net worth · live", `num-xl` 40 px-sized variant "₹48,26,410" (Space Grotesk 40 / 44), `sm success` "↑ ₹1,31,212 since 1 Dec"; right: 12-month bar chart (back-calculated history, Jan…Dec labels every 3rd). Bottom: 4 StatCells — Liquidity "₹6,42,880 · 8 accounts", Assets "₹43,08,000 · 4 holdings", Receivables "+₹85,000 · 3 people owe you" (success), Liabilities "−₹2,09,470 · 2 lenders" (danger). Clicking a cell expands its line items below the strip (rows: name + tag pill, amount right, total row bold). One expanded at a time.
- **Three cards** (`auto`):
  - *December budget*: header action "Open" → Budget; `num-xl` spent "₹8,788" + `sm subtle` "of ₹68,700"; bar with pace marker; pace pill; top 3 categories with mini bars.
  - *Recurring*: "Open" → Recurring; `cap` Monthly forecast `num-lg`, Active count; next up row (name, due pill `err` "Overdue 2d" when overdue, amount).
  - *Savings pool*: "Open" → Savings; `num-xl` pool + "2 accounts tagged savings"; allocated vs unallocated bar.
- **Transactions card:** header `h3` "Transactions" + segmented "All · Expense · Income · Transfer"; table Cols: When · Particular (+ vendor/place) · Category (› sub) · Account · Vendor · Place · Amount; link pills "Fuel log" / "Pet log" / "AI"; 25 rows then secondary "Show more". Row click → S3a edit mode.
- **Mobile:** net worth card stacks (chart under the number, StatCells 2 × 2); cards full width; transactions as rows (particular + category `xs`, amount right, date group headers "Today", "Yesterday", "5 Dec").
- **Empty:** "No money data yet" · "Add an account, then log your first expense or income." · "New account".

### S3a — Transaction drawer (Expense · Income · Transfer)

Desktop right drawer 520; mobile tall sheet. Title "New transaction" / "Edit transaction".

- Segmented `full`: Expense · Income · Transfer (Type *).
- **Amount *** — `lg` money input, autofocus.
- **From account *** (Expense, Transfer) / **To account *** (Income) — select showing "HDFC Savings · ₹2,84,120". Transfer adds **To account *** (must differ: "Choose a different account").
- **Date *** (max today, default today) · **Time *** (default now) — two columns.
- **Category *** → **Subcategory** → **Particular** → **Vendor** → **Place**: comboboxes with cascading suggestions from history (Expense/Income). Transfer hides these and shows `xs subtle` "Category is set to Transfer · To: {account}".
- **Tags** (chip input), **Notes** (textarea).
- **Contextual vehicle block** (appears with a 180 ms height reveal when category is Vehicle/Vehicles or subcategory Fuel/Service): card flat with `cap` "Fuel log", Vehicle *, Odometer (km) * (hint "Last reading 43,629 km"), Litres *, Station, switch "Full tank" (default on); live preview tiles "Trip 15.2 km/L" and "Full-tank 14.8 km/L". Error "Odometer can’t be lower than the last reading (43,629 km)".
- **Contextual pet block** (category Pet/Pets): Pet *, Care category * (segmented Grooming · Activities · Wellness · Training · Supplies), Log type * (combobox of presets + custom), Next due date *, Pet notes.
- **Prefill:** opens with the last transaction of the same type (category chain, account), amount empty.
- **Footer (sticky):** ghost "Cancel", (edit mode) `danger-soft` "Delete", primary "Save". On save: balances update, linked log created, drawer closes, toast "Expense saved · HDFC Savings −₹450" with Undo. If any step fails: banner `err` "Couldn’t save. Nothing was changed." (atomic rollback).

### S4 — Accounts & Vault (`/finance/accounts`, `/finance/liquidity`)

- **Top bar actions:** primary "New account".
- **KPI row** (3 tiles): Accounts "8" · Total liquid balance "₹6,42,880" · Average balance "₹80,360".
- **Two columns** (list 400 / detail flex):
  - *Account list* card: segmented filter "All · Savings-tagged · Cards"; RowButtons: Lead (KeyRound for accounts with secrets, Wallet otherwise) · name `b` · `xs subtle` "Savings · ••4412 · savings · 6 secrets" · balance right (negative `danger`). Selected row bg `brand-soft`.
  - *Detail* card: header name `h2` + `sm subtle` "Credit Card · balance −₹18,640"; actions `danger-soft` "Delete", secondary "Log expense", primary "Edit". Tiles: Account no. (masked "XXXX XXXX 7721"), Tags, Notes (`sm` body text, not display size). **Credential vault** card flat: Lock lead, `b` "Credential vault", `xs subtle` "AES-256 on this device · Master PIN kept for this browser session only", primary `sm` "Unlock" (→ Master PIN) / secondary "Lock". Grid 2 columns of VaultSecretRows: Card number, Card PIN, CVV, Net-banking user, Net-banking password, Net-banking txn password, Mobile-banking password, mPIN, Mobile txn PIN; unset fields show "Not set" `subtle`. Info banner (copy timer text). *Recent activity* list (last 6 transactions for this account).
- **Account form** (drawer/sheet): Account name * (unique: "An account with this name already exists"), Type (select: Savings, Current, Credit Card, Cash, Wallet), Balance (money), Account no., Tags (chip input; hint "Tag “savings” to include this account in the Savings pool"), Notes, collapsible "Vault secrets" section with the 9 secret fields (password inputs with eye). Saving with any secret filled requires Master PIN first; secrets are encrypted client-side before save.
- **Mobile:** list first; tapping an account pushes its detail.
- **Empty:** "No accounts yet" · "Add a bank account, card, wallet or cash to start tracking balances." · "New account".

### S5 — Recurring payments (`/finance/subscriptions`)

- **Top bar actions:** primary "New recurring".
- **KPI tiles:** Monthly forecast ("₹40,771", normalised), Active ("8"), Next up ("Home loan EMI · 5 Dec" with overdue pill).
- **Table card:** Cols: ☐ · Name (+ type pill Subscription/Loan/Payment) · Frequency · Next due (pill when overdue) · Account · Category · Amount · actions ("Log payment" secondary `sm`, more menu: Edit, Pause/Resume, Delete — Delete only when paused). Sorted: active first, then by next due. Bulk bar: "Log payments".
- **Side card "New recurring"** (or drawer from the action): Type (segmented Subscription · Loan · Payment), Name *, Amount *, Frequency * (weekly, bi-weekly, monthly, bi-monthly, quarterly, yearly), Next due *, Pay from *, Category (default Subscriptions), Subcategory, Vendor, Notes; primary "Create".
- **Explainer card** "What logging a payment does": 4 numbered lines (creates an expense, logs a timeline entry, deducts the account, moves the due date) + banner "If any step fails, everything is rolled back and nothing changes."
- **Result:** toast "Logged · Netflix ₹649 · next due 7 Jan" with Undo; bulk "Logged 3 payments · ₹4,297".
- **Empty:** "No recurring payments" · "Add subscriptions, EMIs and bills to forecast your month and log them in one tap." · "New recurring".

### S6 — Budget (`/finance/current-budget`) and Planner (`/finance/budget-plan`)

**Monitor tab**
- Month navigator in the top bar (‹ "December 2026" ›).
- **KPI tiles:** Planned · Spent · Remaining (danger when negative) · Consumed (%, with pace pill "Moderately pacing · 23% of month").
- **Table card:** Cols: Category · Planned · Actual · Remaining · Used (bar 120 px + %, pace marker). Rows expand to subcategories. Income categories (Income, Salary, Business, Investments, Other Income, Bonus, Dividend, Interest) are excluded. "Unbudgeted" pill when planned 0 and actual > 0.

**Planner tab**
- **Top bar actions:** secondary "Copy reference plan", primary "Save {Month} plan".
- **Controls card:** Reference plan (month select), Reference actuals (month select), Target month (select, up to 11 months ahead).
- **Summary:** `cap` "{Month} spending plan" with total and income vs. expense split.
- **Two tables** "Income" and "Expenses": Cols: Category › Subcategory · Ref plan · {Mon} · Ref actuals · {Mon} · {Target} plan (money input, compact) · Share (% of total). Category header rows show sums; "Add subcategory" ghost per category. Unsaved changes show the dot and the save button becomes enabled. Toast "January plan saved". (Wires the save correctly — fixes map §6.5 #2.)

**Empty (Planner):** "No plan for this month" · "Start from last month’s plan or add categories one by one." · "Start planning".

### S7 — Savings (`/finance/savings`)

- **Top bar actions:** primary "New goal".
- **Pool strip** (3 tiles): Savings pool · Allocated · Unallocated (danger + banner `warn` "Allocations exceed your savings pool by ₹12,000." when negative).
- **Goals grid** (`auto`): GoalCards (3.11). Click selects.
- **Envelope card** for the selected goal: header "Envelopes · {goal}"; EnvelopeTable; primary "Save allocations". Setting an envelope to 0 removes it.
- **Goal form** (drawer/sheet): Name *, Target amount *, Target date, Category (General, Emergency Fund, Travel, Tech Upgrade, Vehicle, Investment, Lifestyle, Property), Notes.
- **Empty:** "No savings goals" · "Create a goal, then fill its envelope from accounts tagged “savings”." · "New goal".

### S8 — Capital (`/finance/capital/*`)

Route tabs: **Assets** · **Liabilities** · **Receivables** (with counts).

- **Assets tab:** KPI tiles Total invested · Current value · Overall gain (pill %). Portfolio table Cols: Asset · Category › Sub · Bought · Cost · Value · Gain (pill) · actions ("Revalue", "Sell"; sold rows show "Sold" pill). **Record** card: segmented "Add · Revalue · Sell" + fields — Add: Asset name *, Category, Subcategory, Asset type, Place, Purchase price *, Purchase date (max today), Paid from *, Notes; Revalue: Asset *, Current value *, Notes; Sell: Asset *, Sale amount *, Credit to *, Notes. Banner `info`: "Add deducts the price from the account. Sell sets value to ₹0 and credits the account. Revalue changes no balance." Primary "Save".
- **Liabilities tab:** KPI tiles Borrowed · Remaining · Interest paid. Per-party table (Party, Borrowed, Repaid, Remaining with bar, Interest paid). Record card "Record borrowing or repayment": Party * (combobox), Type (segmented Borrow · Repay), Category (segmented Principal · Interest — Interest only with Repay), Amount *, Account *, Date (max today), Time, Notes; primary "Record".
- **Receivables tab:** KPI tiles Lent · Outstanding · Interest received; same layout with Type "Lend · Collect", Interest only with Collect; card title "Record lending or collection".
- **Mobile:** record form moves below the table.
- **Empty:** "No assets or loans yet" · "Record property, investments, money you borrowed or money you lent." · "Record an asset".

### S9 — Habits · Daily log (`/habits/daily-log`)

Purpose: log today's (or another day's) habits, see live scoring, protect streaks with Jokers (brief §4.4).

- **Top bar actions:** secondary "Manage" (→ library), primary "New habit".
- **DayStrip** (14 days ending today) — §3.11.
- **Row of two cards:** ConsistencyCard (flex 2) · ScoringLegend card (flex 1).
- **Scheduled habits by group:** for each group with habits scheduled on the selected date, a `cap` group label ("CORE") with "3 of 4" right, then a card of HabitRows (§3.11). Event habits show the read-only roll-up ("2 logs" + "Event log ›"). Joker-protected rows show the Joker pill and "Reclaim".
- **Flexible quotas** (`cap`) card: FlexQuotaRows for flexible weekly (Mon–Sun) and monthly quotas, with period progress.
- **Off-day habits** collapsible (closed by default): `cap` "Not scheduled today · 3", rows in `subtle`, can still be logged.
- **StickySaveBar** at the bottom of the content (sticky 16 px; mobile 96 px above the tab bar): "All changes saved" / "{n} unsaved changes"; secondary joker button "Joker on {n} unlogged" (batch, shown only when allowed); primary "Save changes". Clearing a value and saving deletes that day's entry.
- **Rules:** live status recompute on every keystroke; Joker only for Today/Yesterday, within the monthly limit, on Failure / Not entered; consistency % per brief.
- **Mobile:** DayStrip scrolls to keep today visible; consistency card wraps the date input under the ring; habit rows wrap the control under the title when narrow.
- **Empty:** "No habits yet" · "Create your first habit with its schedule and scoring rules." · "New habit".

### S10 — Habit library (`/habits/manage`, `/inactive`, `/groups`)

- **Top bar actions:** primary "New habit".
- **Route tabs:** Active (13) · Paused (1) · Archived (1) · Trash (1).
- **Group sections:** header row: `h3` group name, ghost `sm` "Rename", move-up/down icon buttons (reorder groups); then a card of rows: emoji lead · name `b` · `xs subtle` "{frequency} · {condition summary}" · pills ("Jokers 3/mo", "3× / week") · reorder up/down · actions by tab — Active: "Pause", "Archive", more (Edit, Move to Trash); Paused: "Resume", "Archive"; Archived: "Restore"; Trash: "Restore", `danger-soft` "Delete permanently" (confirm "Delete {habit} permanently?" · "Its history is deleted too. This can’t be undone."). Row click → edit (S12).
- **Group header button** "Group" (top of the list) adds a group: inline input, validation "A group with this name exists". Rename cascades to all habits in the group (toast "Renamed to {name} · 5 habits updated").
- **Empty:** "Your habit library is empty" · "Build a habit with its schedule, target and scoring bands." · "New habit".

### S11 — Event log (`/habits/event-log`)

- **Habit chips** (event habits only): "☕ Coffee" etc.; date selector in the top bar (same as Timeline).
- **Two columns:** *Entries* card (rows: time `num`, value + unit, note, delete icon; newest first) · *Add entry* card: Time * (default now), Value · {unit}, Note; primary "Add entry".
- **Day roll-up** card: `cap` "Day roll-up", count, sum (or HH:MM total), resulting status pill (e.g. "Success +3"). Adding/deleting re-syncs the day's habit data; toast "Entry added · roll-up updated" / "Entry deleted · roll-up updated".
- **Empty:** "No events logged" · "Event habits count things that happen during the day, like coffees or screen breaks." · "New event habit".

### S12 — New / Edit habit (`/habits/add`, `/habits/manage/[id]`)

Two-column layout: stepper form (flex 2) + **Live preview** card (flex 1, sticky top 90). Mobile: preview card follows the form.

- **Step 1 · Basics:** Name * (unique: "A habit with this name already exists"; renaming in edit cascades history), Emoji (single grapheme input, default 🥳), Colour (6 swatches 28 px: chart-1…chart-5 + joker; selected 2 px ring), Group * (select + "New group"), Unit, Input type (chips: Number · Duration · Time · Yes/no · Text; **locked in edit mode** with `xs subtle` "Input type can’t change after creation"). Buttons: ghost "Cancel", primary "Next: Schedule & display".
- **Step 2 · Schedule & display:** Frequency (segmented: Daily · Weekly · Custom interval · Event; locked in edit), then by type — Weekly: "Specific days" (7 day chips Su–Sa) or "Flexible · per week" (target 1–7, default 3); Custom: "Flexible · per month" (1–31, default 4) or interval (count ≥ 1, unit days/weeks/months, anchor date); Event: no schedule. Display order inputs within the group.
- **Step 3 · Scoring conditions:** Condition type (select: Between · Above / below · Exactly n · At least n · At most n; event habits use the "… logs" count variants), Direction (segmented "More is better · Less is better" for above/below), Target, **Success min / max**, switch **"Use tolerance band (+1)"** revealing Tolerance min / max, switch **"Use critical band (−3)"** revealing Critical min / max, switch "Unlogged counts as success" (hidden for event habits), streak rules: Grace days, Soft grace days, Escalation days, Tolerance cap days, Jokers / month. Errors: "Success min must be ≤ success max", "Between needs both success min and max", "Set at least one success threshold".
- **Step 4 · Review & save:** summary list of every setting with "Edit" links per step; primary "Create habit" / "Save habit". Toast "Habit created" → returns to the daily log with the new habit highlighted.
- **Live preview:** a HabitRow rendered with current settings + "Try a value" input showing which status that value earns.
- **Empty (no step started):** "Start a new habit" · "Name it, pick a schedule, then set the target and bands." · "Start building".

### S13 — Tasks (`/tasks/*`)

- **Route tabs:** Inbox (3) · Today (4) · This week (7) · Workspace (7). Right of the tabs: switch "Show completed".
- **Add row** (top of the list card): input "Add a task… (Enter to add)", optional due date chip, Enter adds to the current tab's list (Today tab → `is_today`, Week → `is_week`, Inbox → `is_inbox`).
- **List card:** TaskRows (§3.11) as a tree (Workspace shows the full tree; other tabs show flat filtered lists with parent context `xs subtle`). Completed items appear at the bottom when "Show completed" is on (fixes map §6.5 #3).
- **Edit** (drawer/sheet, opens from row click or "Edit"): Title *, Due date, Recurrence (segmented None · Daily · Weekly · Monthly · Custom; Weekly shows day chips; Custom shows "Every [n] [days/weeks/months]" + anchor), switches Today / This week / High priority, Notes; footer `danger-soft` "Delete" (confirm "Delete “{task}” and its {n} subtasks?"), primary "Save".
- **Deadline promotion** runs on load (badge counts reflect it).
- **Empty:** "No tasks" · "Capture what’s on your mind. Due dates promote tasks to Today and This week automatically." · "Add a task".

### S14 — Work · SquareShift (`/squareshift/*`)

- **Two columns:** *Sections* card 260 wide (RowButtons: Notes (count), Today (count), divider, each project (count), "New project" ghost) · *Section content* card.
- **Content:** header `h2` section name; project sections add ghost "Rename" and `danger-soft` "Delete project" (confirm "Delete {project}?" · "This also deletes its {n} action items."). Add row "Add an action item…"; rows like TaskRow without subtasks or Week toggle (Today toggle, priority flag, due/recurrence meta, reorder, more menu). Completed items: switch "Show completed", rows "Done 11 Nov, 3:00 pm".
- **Banner** (project sections) `info`: "Deleting a project deletes all its action items. You’ll be asked to confirm."
- **Mobile:** sections become chips under the app bar; content below.
- **Empty:** "No work projects" · "Create a project, then add action items with owners and due dates." · "New project".

### S15 — Skills (`/skills/*`)

- **Top bar actions:** primary "New skill".
- **Focus card** (hero): pill "Focus · December 2026", `h1` skill name, description `sm subtle`, ring lg "{sessions} of {target}" , `xs` "{n}-day streak", target segmented "8 · 12 · 16 · 20 · 24 · 30" (sessions per month), linked-habit select ("Credit a habit when you practise: Violin practice"), recent sessions list (`cap` "Recent": date, minutes, mood pill, notes).
- **Log a session** card: Date * (default today), Time * (default now), Duration (preset chips 15 · 30 · 45 · 60 · 90 + "Custom minutes"), "How did it go?" segmented Great · Good · Okay · Hard, Notes; primary "Log session". Toast "Session logged · 45 min" (+ " · Violin practice credited" when linked).
- **Up next** card: queued skills with reorder up/down, ghost "Focus" (promote: confirm "Make {skill} your focus? {current} moves to the archive."), more (Edit, Delete).
- **Archive** card: rows with lifetime sessions, hours, best streak, recency pill ("Still active" `ok` ≤ 7 d, "Occasional" `warn` ≤ 30 d, "Inactive" neutral), actions "Log", "Re-focus".
- **Empty:** "No skills yet" · "Add a skill to your queue and promote one to focus for the month." · "New skill".

### S16 — Workouts (`/workout/templates`, `/workout/history/*`)

- **Top bar actions:** primary "Start workout" (→ logger, empty).
- **Tabs:** Templates · Schedule · History · Timers (Timers links to S18).
- **Templates:** `auto` grid of cards: `h3` name ("Push A"), description `sm subtle`, exercise list (`sm`: name · "3 × 8 @ 60 kg"), footer: primary `sm` "Start" (→ `/workout/logger?template={id}`), secondary "Schedule" (date picker popover), ghost "Edit". "New template" card (dashed) opens the template editor (tall sheet / modal 640): Name *, Description, exercises (name, notes, sets with target weight/reps; "Set", "Exercise" add buttons; min 1 exercise), Cancel / "Save template"; delete with confirm.
- **Schedule:** card "Scheduled workouts": rows date · template · status pill ("Planned" acc / "Completed" ok) · "Start"; secondary "Schedule".
- **History:** segmented "Day · Week" + date navigator. Day: KPI tiles Volume · Sets · Duration; per exercise card with sets table (Set · Weight · Reps · Est. 1RM) and PR flags. Week (Mon–Sun): KPI tiles Volume · Workout days · Sets; bar chart of daily volume; expandable day rows with set details.
- **Empty (History):** "No workouts this week." line; screen empty (no templates): "No templates yet" · "Save a routine once and start it in one tap." · "New template".

### S17 — Workout logger (`/workout/logger`)

- **Top bar actions:** ghost "Timers", ghost "Templates & history".
- **Session header card:** Date (max today), Routine * (combobox), Load template (select), Duration (min) (default 30); scheduled pill "Scheduled · Push A" when a planned workout exists for the date. KPI tiles: Sets · Volume · New PRs · Rest default (stepper ±15 s, default 60 s).
- **RestTimerBar** (sticky, appears after completing a set).
- **Exercise cards:** header: exercise name (combobox), `xs subtle` "Last time: 3 × 8 @ 57.5 kg · PR 62.5 kg", remove icon. SetRows (§3.11); footer ghost "Add set", ghost "Remove last set". Below all: secondary "Exercise" (add).
- **Footer (sticky):** ghost "Discard" (confirm), primary "Finish & save workout". Saving replaces logs for the same date + routine and marks the linked scheduled workout completed. Toast "Workout saved · 18 sets · 6,240 kg".
- **Empty:** "No routine loaded" · "Pick a template or start an empty workout to log sets." · "Start empty workout".

### S18 — Timers (`/workout/stopwatch`, `/workout/timer`)

- Segmented "Stopwatch · Sequence timer" (route-driven).
- **Stopwatch:** StopwatchDisplay (§3.11) centred in a card; `xs subtle` "Splits update every 10 ms"; laps table.
- **Sequence timer:** two columns — SequencePlayer card · "Saved sequences" card (rows: name, phase count, total time, "Play", more: Edit, Delete) + secondary "New sequence" (modal: Name *, Phases * textarea "one per line as “Label, seconds”", validation "Each line needs a label and seconds > 0"). Switches "Sound", "Vibrate".
- **Empty (no saved sequences):** "No interval sequences" · "Build a sequence of work and rest phases, or use the stopwatch." · "New sequence".

### S19 — Nutrition day (`/nutrition/logs`)

- **Top bar actions:** ghost "Library & biometrics", secondary "Targets".
- **Date navigator** (top bar left of actions).
- **Today card:** calories ring lg (consumed / target) + `num-xl` "1,264 / 2,000 kcal"; macro rows Protein · Carbs · Fat · Fiber with bars and "60/130 g".
- **Water card:** WaterStepper. **Supplements card:** SupplementToggle chips.
- **Meal sections** (Breakfast, Lunch, Dinner, Snack, Supplement): MealSection cards with "Add".
- **Add food** (modal 560 / sheet): segmented "From library · Manual macros · Meal combo · Supplement". Library: Food * (searchable), Quantity (servings) * (min 0.1), live macro preview tiles. Manual: Food name *, Serving size, Serving unit, Quantity, Calories, Protein g, Carbs g, Fat g, Fiber g. Combo: combo select + "Auto total" preview + "Log combo". Supplement: Supplement *, Calories (if any). Cancel / primary "Add". Toast "Added to lunch · 412 kcal".
- **Empty:** "Nothing logged today" · "Log a meal from your food library, a combo, manual macros or a supplement." · "Add breakfast".

### S20 — Nutrition library & biometrics (`/nutrition/library/*`, `/nutrition/biometrics`, `/nutrition/targets`)

- **Top bar actions:** ghost "Today’s log".
- **Tabs:** Foods (18) · Combos (2) · Biometrics (3) · Daily targets.
- **Foods:** search input + secondary "Custom food"; table Cols: Food · Serving · kcal · Protein · Carbs · Fat · Fiber · delete (presets show "Preset" pill, no delete).
- **Combos:** cards per combo: name `h3`, items list, totals row; "Edit"; "New combo" (modal: Name *, items with food + quantity > 0, "Add item", min 1; Cancel / "Save combo").
- **Biometrics:** metric segmented ("Weight · Body fat · Waist" + "New metric"), range segmented "30 d · 90 d · 1 y"; KPI tiles per metric (`cap` "Weight · kg", latest value, delta to target); trend line chart with dashed target; "Log reading" form (Date *, {Metric} ({unit}) *, Notes); "Target" form (Target ({unit}) *); History list; `danger-soft` "Delete metric" (confirm "Delete {metric}?" · "Its readings and target are deleted too."). Chart empty line "Log at least two readings to see a trend."
- **Daily targets:** form Calories *, Protein g *, Carbs g *, Fat g *, Fiber g *, Water ml *; primary "Save targets"; toast "Targets saved".
- **Empty:** "Food library is empty" · "Add foods with serving size and macros, then group them into combos." · "Open library".

### S21 — Vehicles (`/vehicles/*`)

- **Top bar actions:** primary "Log fuel", secondary "Service", secondary "Odometer".
- **VehicleHeader** (§3.11): vehicle chips ("Creta · TN 09 BX 4421", "Activa 6G · TN 10 AQ 9902", ghost "Add vehicle") + KPI strip Odometer · Lifetime · Cost / km · Insurance · Next service.
- **Route tabs:** Fuel (17) · Service (1) · Mileage · Components (6) · Details.
- **Fuel:** "Fuel efficiency" line chart (km/L per fill-up); table Cols: Date · Odometer · Litres · Tank ("Full" / "Partial" pill) · Trip (km/L) · Amount · Expense ("Linked" pill) · delete.
- **Service:** "Service history" table Cols: Date · Odometer · Centre · Details · Next · Amount · delete; secondary "Log service".
- **Mileage:** "Distance per day · 30 days" bar chart; "Odometer snapshots" list; secondary "Snapshot".
- **Components:** grid of ComponentHealthCards + secondary "Component" (form: Name *, Category (Fluids, Brakes, Filters, Electrical, Tires, Belts, Other), Brand / model, Installed date *, Installed odometer *, Limit odometer, Limit months, Cost ₹, Notes; 10 preset chips: Engine oil, Oil filter, Air filter, Cabin filter, Brake pads, Spark plugs, Tires, Battery, Brake fluid, Coolant). "Replace" modal: Replaced date *, Replaced odometer * (≥ installed: "Must be at least the installed reading"), Cost ₹, Reason (segmented Scheduled · Wear/Failure · Upgrade), new brand/model, Notes; result toast "Replaced · service log created". "Replacement history" table below (Component · Installed · Replaced · Distance · Months · Cost · Reason pill).
- **Details:** form Vehicle name *, Registration number * (uppercased), Type (segmented Car · Bike · Scooter), Fuel (Petrol · Diesel · EV), Initial odometer, Insurance expiry, Next service date, Purchase price ₹, Purchase date; `danger-soft` "Delete vehicle" (confirm "Delete {vehicle}?" · "Its fuel logs are deleted too."), primary "Save vehicle".
- **Fuel modal** (S3a vehicle block as a standalone modal "Log fuel"): Vehicle *, Date *, Time, Odometer (km) *, Litres *, Amount *, Station, switch "Full tank", switch "Paid by me" → From account; live tiles Trip · Full-tank; Cancel / "Save fuel log". **Service modal** "Log service": Vehicle *, Date *, Time, Odometer (km) *, Amount *, Service centre, Next service date, Details, Notes, "Paid by me" → From account; "Save service". **Odometer modal** "Odometer snapshot": Date *, Time, Odometer (km) *, Notes.
- **Empty:** "No vehicles" · "Add a car, bike or scooter to track fuel, service and parts." · "Add vehicle".

### S22 — Pets (`/pets/*`)

- **Top bar actions:** primary "Add pet".
- **Pet chips** (Bruno · Milo) to switch the profile.
- **Two columns:** left — PetCard with ghost "Edit", `danger-soft` "Delete" (confirm), **Wellness due** card (rows: type, due pill), **Recent** card (category filter chips All · Grooming · Activities · Wellness · Training; rows: date, type, category pill, cost, linked-expense pill, delete). Right — **Log care** card: Category (segmented Grooming · Activities · Wellness · Training), Log type * (combobox: presets per category + custom), Date * (max today), Time, Next due date (Wellness only), Cost ₹, switch "Paid by me" (when cost > 0) → From account, Notes; primary "Save log". Toast "Logged · Bath & nail trim" (+ " · ₹600 from HDFC Savings").
- **Add / edit pet** (modal): Name *, Species / breed, Date of birth (max today).
- **Empty:** "No pets yet" · "Add a pet to track grooming, wellness and care costs." · "Add pet".

### S23 — Inventory (`/inventory?view=`)

- **Top bar actions:** primary "Add item".
- **Tabs:** Browse · Lending (2) · Warranties (1) · Maintenance (1) · Wishlist (4).
- **Browse:** two columns — **LocationTree** card 280 (`cap` "Locations", tree, "Add location", switch "Include nested items") · location content card: header `h2` "Desk" + path `xs subtle` "Chennai › Home › Study › Desk", ghost `danger-soft` "Delete “Desk”" (blocked when it has sub-locations); search input; table Cols: Item · Qty · Condition pill · Status pill ("Active", "Lent · Karthik · due 3 Dec" warn/err when overdue, "Borrowed") · Where · actions.
- **Item form** (drawer): Name *, Location, Quantity, Category, Tags, Notes, Origin (segmented Bought · Gifted · Borrowed) + From person, Acquired date/time, Purchase price ₹, Condition (New · Good · Fair · Poor), collapsible Warranty (Provider, Serial number with Copy, Model number, Duration months, Expiry date, switch Alerts, Alert days "30, 7"), lending actions (Lend: To person, Lent date, Return due), Retire (reason select).
- **Lending:** two cards "Lent out" (rows with "Received") and "Borrowed from others" (rows with "Return").
- **Warranties:** three groups "Critical · 1–30 days", "Active · > 30 days", "Expired" (rows: item, provider · expiry, "9d left" / "40d ago" pill).
- **Maintenance:** groups "Overdue", "Due in next 7 days", "Stable"; rows: task, item, frequency, next due pill, "Done" (modal: Performed at, Cost ₹, Notes → advances dates); secondary "Schedule".
- **Wishlist:** cards: name, estimated price, priority pill (High err · Medium warn · Low neutral), buy link, linked goal; "Got it" (modal: Location, Condition, Price paid, Acquired date, switch "Mark linked goal completed") ; secondary "Add wish".
- **Empty:** "Nothing catalogued" · "Add locations like rooms and drawers, then the things you own." · "Add item".

### S24 — People · Directory and birthdays (`/people/directory`, `/people/birthdays`)

- **In-page tabs** (links): Directory · Heritage tree · Kinship master.
- **Top bar actions:** primary "Add contact".
- **Two columns:** **Directory** (flex 2): search input (name, phone, job, notes, tags, category); category chips "All 10 · Personal 5 · SquareShift 3 · Family 2"; tag chips by frequency "#gym 2 …"; ContactCards grid `auto`. **Birthdays** card (flex 1): segmented "All year · 30 d · 60 d"; spotlight `cap` "Next up" (avatar, name, "turns 34 · in 6 days", primary `sm` "Wish on WhatsApp"); list rows (name, date, days pill). Merges contacts and family members without duplicates.
- **Contact form** (drawer): Name *, Phone, Email, Date of birth, Category (combobox, default Personal), Job title, Tags (lowercased chips), Notes, Avatar colour.
- **Mobile:** Birthdays card first on `/people/birthdays`, otherwise after the directory.
- **Empty:** "No contacts" · "Add the people in your life — birthdays, phone numbers and notes." · "Add contact".

### S25 — Family heritage (`/people/heritage`)

- **Toolbar card:** focus pill "Focus: Arun" with a combobox to pick anyone, segmented "Bloodline · Generations", chip "+2 hidden lineage" (jumps focus), ghost "Reset to self".
- **Tree canvas** (card, pan/zoom on desktop with wheel + drag, pinch on mobile): generation rows with `cap` labels ("−2 · Grandparents", "−1 · Parents", "0 · Self & siblings", "+1 · Children"); HeritageNodes connected by 1.5 px `line-strong` connectors (spouse links dashed). Kinship terms recalculate relative to the focused person.
- **Detail panel** (right card 320; mobile bottom sheet on node tap): name `h2`, term pill, dates, linked contact; `cap` "Add relative" buttons Parent · Spouse · Sibling · Child (form: Name *, Gender, Date of birth, Deceased + date of death, "Link a contact" combobox); "Edit".
- **Banner** `info`: "Links are kept both ways: a new parent links shared siblings and marries the other parent, a spouse updates both people, a sibling copies parents."
- **Empty:** "No family tree yet" · "Start with yourself, then add parents, siblings, spouse and children." · "Start the tree".

### S26 — Tamil kinship master (`/people/relationships`)

- **Top bar actions:** ghost "Export JSON" (copies / downloads JSON), ghost "Reset to defaults" (confirm "Reset to the 61 default terms?" · "Your edits are replaced."), primary "New term".
- **Audit tiles:** Records · Missing fields · Duplicate codes · Duplicate term + meaning.
- **Rule 1 banner** `err` when violated: "Rule 1: “Machan” may only mean Sister’s Husband. {CODE} maps it to {meaning}." + ghost "Fix".
- **Filter chips:** All · Father’s side · Mother’s side · Siblings · In-laws · Grandparents & descendants · General · "Needs attention {n}".
- **KinshipTable** (§3.11). Row click edits.
- **Term form** (modal 560): Code * (uppercase, unique), Relationship term *, Tamil script, English meaning *, Category, Side, Relative gender, Speaker gender, Generation offset, Relative age order, switch Active, Notes; "Save term". Saving a Machan record that isn't Sister's Husband shows the Rule 1 error inline and blocks save.
- **Empty:** "No kinship terms" · "Add a relationship code with its English, Tamil and transliterated forms." · "New term".

### S27 — Second Brain (`/second-brain/cards`, `/second-brain/inbox`)

- **Top bar actions:** ghost "Serendipity" (Shuffle), secondary "Review {n}", primary "New entry".
- **Tabs:** Inbox (3) · Vault (10) · Review (4) (→ S28).
- **Inbox:** `cap` "Quick capture" textarea ("Capture a thought… Enter to save, Shift+Enter for a new line"); list of fleeting notes (text, age, "Promote" secondary `sm`, discard icon with confirm "Discard this note?"). Promote opens the editor prefilled (type, title from first 60 characters, tags, source).
- **Vault:** three columns — **list** 320 (search input, tag chips "#habits #systems …", BrainCard rows, 14-day creation sparkline at the top) · **editor/reader** (flex): icon badge, title `h2`, type select, memory pill, source, tags, BlockEditor in edit mode / rendered Markdown in read mode, ghost "Edit", ghost "Link note" (combobox), `danger-soft` delete · **Linked notes** card ("Linked notes · 3": rows with unlink icon). Mobile: list → push detail.
- **Serendipity:** opens a random entry in a modal with inline rating (Hard · Medium · Easy).
- **Entry editor validation:** Title * for structured types; at least 1 block ("Add at least one block").
- **Empty (Vault):** "Your vault is empty" · "Promote ideas from the inbox or write a new entry." · "New entry".

### S28 — Review queue (`/second-brain/review`)

- Progress `cap` "3 of 4" + bar; ReviewCard centred (max-width 640); keyboard: Space reveal, 1 Hard, 2 Medium, 3 Easy; ghost "Exit". Each rating shows the next interval ("Hard · 3d", "Medium · 7d", "Easy · 14d") computed per brief (Hard ×0.5 min 1, Medium ×1, Easy ×2 max 60).
- Hint under the card `xs subtle`: "Try to recall it first, then reveal. Press Space to reveal."
- **Empty:** "All caught up" · "No notes are due for review today." · "Open Second Brain".

### S29 — Reports (`/reports/*`)

- **Top bar actions:** range segmented "3M · 6M · 1Y · All" (applies to every chart on the tab).
- **Route tabs:** All · Finance · Habits · Workouts · Vehicles · Pets · Skills · Tasks · Nutrition.
- **All:** grid (`minmax(min(260px,100%),1fr)`) of 8 clickable summary cards (icon + domain, chevron, `num-xl` headline KPI, `xs subtle` sub-line) — Finance "₹48,26,410 · Net worth · budget 19% used", Habits "71% · 7-day consistency", Workouts "52,340 kg · 30-day volume", Vehicles "15.6 km/L · Creta lifetime", Pets "₹2,400 · 30-day care spend", Skills "12 h · 30-day practice", Tasks "14 · done in 7 days", Nutrition "1,850 kcal · 7-day avg"; plus "Momentum this week" card (MomentumRing + "Open review").
- **Finance:** two-column cards — Net worth history (bars), Savings rate pulse (paired Income/Expense bars per month + avg savings rate), Where the money went (month chips; HBar per category with "₹24,500 · 40%", click drills into subcategories), Expense trend (5 filter selects: Category, Subcategory, Place, Vendor, Particular + "Clear"; bars + total/avg). KPI tiles: Budget variance, Committed vs discretionary (bar + %), Emergency runway ("4.2 months"), Assets vs cost (%). Assets value vs cost (bar with cost tick), Liabilities breakdown (HBars + interest paid). **Debt payoff simulator** table: Debt · Remaining · Payment (money input) · Frequency (segmented Monthly · Quarterly) · Paid off ("14 months · Feb 2028" or `err` "Not within 60 months"); tile "All debts cleared by {Mon YYYY}".
- **Habits:** multi-habit matrix for a month (month chips; rows = habits, columns = days; cells by status colour; off-days dashed; future dashed `line`), Daily consistency heat map (52 weeks, Joker cells), Weekly consistency trend (line), Group completion (HBars), Top habits (HBars success), Habit gravity (HBars danger, "highest failure rates"), Streak records (rows + "Never miss twice" KPI), Habit lift (rows "A → B" + "+18 pts" pill; caption "P(B | A) − P(B)"), Individual calendar (habit select + month calendar of status cells).
- **Workouts:** Weekly volume (bars), Workout days heat map, Est. 1RM progression (exercise select + line), Muscle recovery (rows with "Recovering < 2 d" warn / "Optimal 2–4 d" ok / "Restored ≥ 4 d" acc + Push/Pull/Legs/Core stacked bar), Routine distribution, Intensity & frequency, **Strength & volume matrix** table (Exercise · PR · PR Δ 60 d · Avg wt · Most-used wt · Est. 1RM · Sets · Volume) with "Plateau" pills.
- **Vehicles:** vehicle chips; KPI tiles Lifetime km/L · Total cost of ownership · Cost / km · Real cost / km ("incl. 10% yearly depreciation"); Fuel efficiency trend, Monthly spend, Distance heat map, Milestone forecaster (next 5,000 / 10,000 km dates, next service, avg daily distance), Service spend by type.
- **Pets:** pet chips; KPI tiles Lifetime cost · Days since grooming (`danger` "Overdue (> 30 d)") · Days since medical (> 90 d) · Training · incidents; Monthly spend, Itemised by category, Upcoming wellness, Top activities.
- **Skills:** KPI tiles Total practice · Sessions · Avg session · Skills practised; Practice distribution (HBars hours), Cumulative mastery (line), Monthly target achievement (bars, ≥ 100 % success), Consistency heat map; table Skill · Status · Sessions · Hours · Avg min · Per week (90 d) · Best streak.
- **Tasks:** KPI tiles Done · all time · Pending · Done this week · Velocity; Completion velocity (bars), Inflow vs outflow (two lines), Done vs pending (stacked bar), Backlog aging (< 7 d, 7–30 d, > 30 d), Execution heat map. (Load task data on this tab — fixes map §6.5 #1.)
- **Nutrition:** segmented "7 d · 15 d · 30 d" + metric select; KPI tiles Avg calories · Avg protein · Avg {metric} · Net shift; Calories vs {metric} (bars, over-target bars chart-4, metric line with dashed goal), Daily protein (bars success when ≥ target), Biometric audit list.
- **Empty:** "Not enough data for reports" · "Log a few days of spending, habits or workouts and charts appear here." · "Capture something".

### S30 — Summaries (`/reports/summary/*`)

- **Top bar actions:** secondary "Weekly Life Review".
- Segmented "Weekly · Monthly · Yearly" (route-driven) + period navigator (‹ "1 Dec – 7 Dec" / "December 2026" / "2026" ›, next disabled on the current period) + `sm subtle` "vs {previous period}".
- **KPI tiles** with DeltaPills — Weekly: Spend, Habit %, Workout days, Workout volume, Tasks done. Monthly: Spend, Income, Net savings, Habit %, Workout days, Tasks done. Yearly: Spend, Workout volume, Workout days, Habit %, Tasks done, Net savings.
- Weekly adds the Momentum card (MomentumRing + "Open full review"); Yearly adds three charts (Spend vs income by month, Workout volume by month, Habit % by month).
- **Top {n} spend categories** card (max 8): per category two bars (current `brand`, previous `line-strong`) with "₹12,400 vs ₹9,800".
- **Empty:** "Nothing to summarise yet" · "Summaries compare this period with the last once you’ve logged some data." · "Capture something".

### S31 — Correlations (`/reports/correlations`)

- **Top bar actions:** primary "Scan 15 pairs for top 3" (Zap). While scanning: card with skeleton line "Scanning up to 15 habit pairs with the Pro model…". Result card "Top 3 discoveries": numbered rows (pair, strength label, n days, `r` pill), click loads the pair; ghost "Dismiss".
- **Controls:** segmented "30 d · 60 d · 90 d", segmented "All days · Weekdays · Weekends", select "By day…" (Sunday…Saturday), segmented "Curated · Custom X / Y".
- **Three columns:** **Pairs** card 320 (Curated: list of every active habit × Workout volume / Daily spend / Tasks completed, plus Spend × Workout and Spend × Tasks, each with `r` pill coloured ≥ 0.3 ok, ≤ −0.3 err; Custom: X and Y selects) · **Pair** card (title "{X} × {Y}", "60 days · n = 41 paired days", `num-xl` "r = 0.85" (Pearson) + strength pill (|r| < 0.1 "No meaningful link", < 0.3 "Weak", < 0.5 "Moderate", else "Strong" + positive/negative), scatter with trend line, "7-day rolling averages (scaled)" two-line chart) · **AI insight** card ("Pro" pill; idle text "Get a plain-language read of this pair: what it means, the sweet spot, any time lag and a 7-day plan."; primary "Analyse this pair"; loading skeleton; result sections "What it means", "Sweet spot", "Time lag", "7-day prescription" (numbered list), ghost "Regenerate").
- **Not enough data** (n < 4 or zero variance): banner neutral "Not enough data: r needs at least 4 paired days with some variation in both series. Try a longer window or a different day filter." and the AI button disabled.
- AI calls count against the Pro quota and appear in AI usage.
- **Empty:** "Not enough data" · "Correlations need at least a few weeks of paired daily data." · "Log today’s habits".

### S32 — Settings (`/settings`)

Two columns: anchor nav 200 (sticky; mobile becomes a horizontal chip row) + sections (cards, gap 16):
- **Appearance:** 3 selectable tiles (preview swatch 72 px tall + label): "Light · Steel blue", "Dark · Midnight slate", "System"; selected tile `brand` border + ring. Hint "Press `D` anywhere to switch between light and dark".
- **Account:** Name *, Email *; primary "Save"; secondary "Sign out" (confirm "Sign out?" · "You’ll return to the sign-in screen."). `xs subtle` "Your workspace is private to this account."
- **AI:** two selectable tiles "Fast · Flash" (1,500 requests / day) and "Deep reasoning · Pro" (50 / day) each with usage bar "88 used today · 1,412 left"; App passcode row (status text, "Set"/"Change", switch "Remember", `danger-soft` "Clear" with confirm "Clear the passcode?"); ghost "Token & cost analytics ›" (→ S33). Change form: Current passcode, New passcode (≥ 4), Confirm.
- **Notifications:** status pills ("Push supported", "Permission: granted", "This device subscribed"); Device name + "Subscribe this device" / "Unsubscribe"; test form (Test title *, Test body *, "Send test"); collapsible "Deployment · generate VAPID keys (ECDSA P-256)" with "Generate keypair" and copyable public/private keys.
- **Data & backup:** row "Export full backup" + `xs subtle` "28 tables · JSON · resiliessance-backup-2026-12-07.json · last backup 23 Nov (14 d ago)"; primary "Export" (downloads; secrets stay encrypted); `warn` banner when last backup > 7 days: "Last backup was 14 days ago."
- **Vault:** "Master PIN session" row: "Unlocked in this browser" / "Locked" · "the PIN is never sent to the server or saved permanently."; "Lock now" / "Unlock".

### S33 — AI usage & cost (`/tokens-usage`)

- **Top bar actions:** segmented "Today · 7 d · 30 d · All".
- **QuotaCards:** "Flash · today" (of 1,500) and "Pro · today" (of 50).
- **KPI tiles:** Total tokens · Input / output · Prompt context (% input) · Simulated paid cost (₹ at the selected model) · Avg latency.
- **Two columns:** "Tokens per day" stacked bars (input chart-1, output chart-3) · "Cost simulator" (rows per benchmark model: name, "$0.30/$2.50 per M" `xs subtle`, ₹ cost; secondary "Sync prices" with loading "Syncing…"; `xs subtle` "USD list prices shown in ₹ at ₹84/$ for the selected range.").
- **Request log** card: search "Filter by route or model", segmented "Newest · Largest · Slowest"; table When · Route · Model pill · Input · Output · Latency · Sim. cost.
- **Empty:** "No AI requests yet" · "Parse a capture or ask the Agent and usage appears here." · "Open Capture".

### S34 — Spaces (mobile, `/spaces`)

- Root app bar "Spaces". Page actions row: secondary "Edit pins" / "Done".
- Search field button "Search 35 places and all records" (opens palette).
- **Pinned** (`cap`): 4-column grid of up to 8 pins (56 px `lead acc` radius 16 with 24 px icon + label `xs` 600). Default pins: Workout logger, Nutrition, Vehicles, Activity timeline. Edit mode: pins show a 20 px `danger` "×" badge; tapping list rows toggles pin (max 8).
- "Ask the Data Agent" card row.
- Groups (`cap` + card of navigation rows with lead icon, label, trailing live meta and chevron): **Body** (Workouts "Templates · History", Workout logger, Timers "Stopwatch · Sequence", Nutrition "1,036 kcal today", Library & biometrics "Weight 74.1 kg"), **Life** (Vehicles with alert pill, Pets "Bruno · Milo", Inventory "42 items", People "10 contacts", Heritage tree, Kinship master, Second Brain with due count, Review queue "4 due", Activity timeline), **Routines** (Tasks "4 today", Work "15 open", Skills "Focus: Carnatic violin"), **Insights & system** (Reports, Summaries, Correlations, Settings, AI usage & cost "88 Flash today").
- Footer: secondary `lg block` "Weekly Life Review · Momentum 62".

### S35 — Quick-add hub (`/quick-add/daily|weekly|monthly`)

- Desktop: page titled "Quick add" with the cadence segmented "Daily 12 · Weekly 6 · Monthly 7" (route-driven) and the Capture quick-launch grid rendered as large tiles (`auto-sm` grid, tile padding 20, 24 px icon, `sm` 600 label, `xs subtle` one-line description, e.g. "Expense · log money out"). A Capture input card sits above the grid ("Type it instead…" opens O2 prefilled).
- Mobile: opening these URLs opens the Capture sheet (O2) with that cadence selected over Today.
- Tiles navigate or open the same targets as O2's quick launch.

### O1 — Command palette (⌘/Ctrl K)

- Input row (height 56, 20 px Search icon, "Search places and records…", `Kbd` Esc), results below (max-height scroll), footer `xs subtle` "↑↓ to move · Enter to open · Records search from 2 characters".
- **Empty query:** groups "Jump to" (frequent destinations) and "Actions" ("Log expense", "New transfer", "Start workout", "Weekly Life Review", "Ask the Agent", "Toggle theme", "Export backup").
- **Typing:** destinations match instantly (45 areas, fuzzy); from 2 characters, records search runs (300 ms debounce) across 10 domains, max 5 each, grouped with `cap` headers (Expenses, Tasks, Work items, Habits, Notes, Workouts, Vehicles, Pets, Inventory, Skills). Row (`pal-row`): 36 lead icon, title, `xs subtle` context, trailing domain pill; highlighted row bg `brand-soft`. Searching state: skeleton rows under "Records". No results: "No matches for “{q}”." + secondary "Ask the Agent instead".
- Enter opens the result (navigates and highlights the record); ↑/↓ move; Esc closes.

### O2 — Capture (C, Capture button, mobile centre tab)

Desktop modal 680 (top 72); mobile tall sheet. Title "Capture".
- **Tabs (segmented full):** Type · Speak · Ask.
- **Type:** flat card with `brand` border + ring containing the textarea (body-lg 16, min 72, placeholder "e.g. Spent 450 on lunch via ICICI, 30 mins violin practice, walked Bruno with Ramesh"); below it a row: segmented "Guided · AI multi-event", ghost "Try example", primary `sm` "Parse" / "Parse with AI". Hint line: AI mode "AI sees names only, never balances, amounts on record or notes · 1,412 of 1,500 Flash requests left today"; Guided "Parsed on this device — asks step by step for anything missing". Empty submit: toast "Type something to capture".
- **Guided flow:** "You typed" tile; intent pill + `xs subtle` "Parsed on device · 92% confident" + ghost "Change"; checklist of filled fields (check leads) and pending questions (numbered); current question `h3` with progress "Step 2 of 3" + bar; answers as `lg block` secondary choice buttons (accounts, categories, vehicles, pets…) or an input + "Next". When complete: banner `ok` "Everything needed is filled in." + primary `lg block` "Save {expense}". Unsupported intents switch to AI with toast "Guided mode didn’t recognise that — switched to AI multi-event". Footer `xs subtle` "Guided mode supports expense · income · transfer · habit · task · workout · meal · note · fuel · pet. Anything else goes to AI."
- **AI parse:** App passcode gate if needed → parsing state (Zap lead, "Parsing with Flash…", "Only names are shared with the AI — never balances, amounts on record, notes or vault secrets.", 2 skeleton cards) → **Review batch:** "You typed" tile (or Mic "Voice · en-IN"); `h3` "{n} events found" + `xs subtle` "Edit anything before committing"; one card per event: kind pill (icon + "Expense", "Skill session", "Pet log", …), `xs subtle` confidence + source clause, remove icon; summary line `b` ("₹450 · Food › Lunch · ICICI Salary"); inline editable fields for that kind; missing fields error line "Missing: Which account paid". Unknown events dashed with "Not understood — remove it, or rephrase and parse again." **New entity** cards (dashed): "New person proposed" / "New skill proposed", avatar + name, "Not in your directory", buttons "Reject" / "Create" (pill "Will create" / "Rejected"). **One question** banner `info` with choice chips. Footer: secondary "Back", ghost "Discard", primary `lg` "Commit {n} entries" (requires every entity decided: error "Approve or reject each new entity first."). Commit → passcode gate → save all; on any failure everything rolls back with banner "Commit failed and was rolled back: {reason}". Success toast "{n} entries saved · ICICI Salary −₹450" with Undo (9 s).
- **429:** banner `err` "429 · Daily AI limit reached (50 Pro / 1,500 Flash). Switch to Guided mode or try tomorrow."
- **Speak:** flat card centred: idle mic lead 64 + "Tap Start and speak naturally."; listening: red pulsing dot + "Listening · en-IN", 14-bar wave animation, live transcript `body-lg`; buttons Start / Stop (`danger`) / "Record again"; after stopping: primary "Parse with AI", ghost "Edit as text". Unsupported browser: neutral banner "Voice isn’t supported in this browser. Type instead."
- **Ask:** textarea "Ask about your data, e.g. Where did my food spend go last month?", suggestion chips, primary "Ask the Agent" (closes Capture, opens O3 with the question).
- **Quick launch** (all tabs, bottom): `cap` "Quick launch" + segmented "Daily 12 · Weekly 6 · Monthly 7"; grid of tiles (6 columns desktop, 4 mobile; tile = 20 px icon + `xs` 600 label, bg `surface-2`, radius 12, padding 10): **Daily** Expense, Income, Transfer, Habits, Task, Workout, Meal, Water +250, Fuel, Pet log, Practice, Note · **Weekly** Weekly review, Review notes, Service log, Odometer, Maintenance, Plan workouts · **Monthly** Budget plan, Pay recurring, Revalue asset, Savings, Biometrics, Skill focus, Backup.
- **Last batch row:** Undo lead, "Last AI batch · 3 entries", time + truncated input, secondary "Undo" (passcode gate) → toast "Batch reverted · 3 records removed, balances restored".
- Footer `xs subtle` "Model: Flash · change in Settings".

### O3 — Data Agent (⌘/Ctrl J)

- Header: chat lead `acc`, `b` "Data Agent", `xs subtle` "Read-only · can’t see vault credentials", ghost "Clear" (confirm "Clear the conversation?" · "History is stored on this device and can’t be recovered."), close.
- Body: empty state `h2` "Ask about your data" + "I only read — I never change records, and I can’t see vault credentials."; messages: user bubble (bg `brand`, text `on-brand`, radius 14 14 4 14, max-width 80 %, right); agent answer (prose 15 / 23 with inline tables/cards), collapsible "Ran 2 read-only queries" tile listing tool calls (`code` + "→ 31 rows"), meta `xs subtle` "1,240 tokens · 2.4 s · Flash". Loading: "Running read-only queries…" + skeleton lines. `cap` "Try asking" chips: "Where did my food spend go last month?", "Which subscriptions renew this month?", "My heaviest training week this year", "Pets cost per month", "Overdue tasks by project", "What is my net worth?".
- Footer: auto-growing textarea "Ask about your data… (Enter to send)" + primary icon send; `xs subtle` "History is stored on this device. Clearing asks for confirmation." Persist history in `resiliessance_agent_chat_history`.

### O4 — Alerts

Desktop popover from the bell (width 380): header "Alerts" + count; rows (pill · text · chevron) → navigate; empty "All clear." Mobile: bottom sheet with the same content.

### O5 — Weekly Life Review

Modal 760 (mobile tall sheet): `cap` "Executive weekly review", `h2` "Week of 7 Dec – 13 Dec" with ‹ › week navigation; MomentumRing with 5 component bars (Habits 30, Tasks 25, Workouts 20, Budget 15, Skills 10); KPI tiles Spend · Habit % · Workout days · Tasks done with deltas vs last week; highlights list; "Markdown preview" (`code` block, max-height 220 scroll); primary "Copy Markdown" (toast "Markdown copied"); `xs subtle` "Calculated from live data · weeks run Monday to Sunday".

### O6 — Shared dialogs

TaskCompletion, Master PIN, App passcode and Confirm as specified in §3.12.

---

## 6. Feature coverage

Every capability in `PRODUCT_BRIEF.md` mapped to where it lives in this design. "S"/"O" codes refer to §5; component names to §3.

### 6.1 Roles, platform, journeys

| Brief item | Where |
|---|---|
| §2 Unauthenticated visitor: sign in / sign up / recovery | S0 (Sign in, Create account, Forgot password) |
| §2 Account owner, standard session | App shell; all screens; sign out in S32 |
| §2 AI-authorized (passcode for parse / commit / undo) | App passcode dialog (§3.12) from O2 parse, commit, undo; passcode management in S32 |
| §2 Vault-unlocked (Master PIN, session only) | Master PIN dialog (§3.12); S4 vault; Lock/Unlock in S32 |
| §2 Shared / household roles (unknown) | Not designed; S32 Account shows "Your workspace is private to this account." |
| §3 PWA, iPhone + desktop | §3.9 shells; mobile tab bar; safe areas; pull-to-refresh (§5.0) |
| §5 J1 Morning check-in | S1 briefing → Needs attention → agenda completion (TaskCompletion) → Review due → Weekly Life Review (O5) |
| §5 J2 Natural-language multi-module logging | O2 Speak/Type → AI parse → review batch → commit → toast with Undo / last batch row |
| §5 J3 Fuel fill-up with finance sync | Fuel modal (S21) or S3a vehicle block; Paid by me; live trip/full-tank tiles; odometer validation |
| §5 J4 Habits with flexible quotas and Joker | S9 HabitRows, FlexQuotaRows, Joker / batch Joker, StickySaveBar |
| §5 J5 Correlation discovery | S31 window → pair → r + scatter → AI insight / scan |
| §5 J6 Heritage tree | S25 focus → terms recalculated → add relative (contact link) |

### 6.2 Capabilities (brief §4)

| § | Capability | Screen · component |
|---|---|---|
| 4.1 | Greeting, date, version | S1 header |
| 4.1 | Budget pacing with pace labels + net worth formula | S1 briefing cells 1–2 |
| 4.1 | Habit summary by group, scheduled-today rule | S1 Habits today cell |
| 4.1 | Nutrition snapshot vs targets | S1 Nutrition cell |
| 4.1 | Agenda filter All / Personal / Work, priority, due, capped list | S1 Today’s agenda |
| 4.1 | Work projects ordered by open count | S1 Work projects |
| 4.1 | 7-day workout volume | S1 Training · 7 days |
| 4.1 | Focus skill sessions vs target + streak | S1 Focus skill |
| 4.1 | Vehicle fleet summary | S1 Fleet table |
| 4.1 | Pet wellness summary (age, last activity/grooming, due) | S1 Pets |
| 4.1 | Knowledge due count + inline rating (+1 / +3 / +7 d) | S1 Review due |
| 4.1 | System alerts (all 7 sources, thresholds, hidden when zero) | S1 Needs attention; O4 Alerts; bell badge |
| 4.1 | Toggle briefing expanded (persisted) | S1 header chevron |
| 4.1 | Complete with time (now / 15m / 1h / custom) | TaskCompletion |
| 4.1 | Weekly Life Review, Momentum 0–100, Markdown export | O5 |
| 4.1 | Loading / empty states | §3.7; S1 empty copy; per-card hide rules |
| 4.2A | Global search: 45 destinations + 10 record domains, ≥ 2 chars, grouped, states | O1 |
| 4.2B | Guided deterministic quick add (step-by-step questions) | O2 Guided flow |
| 4.2B | AI multi-event batch across 12 modules, new entities, clarifying question, edit before commit | O2 Review batch |
| 4.2B | Batch log + one-click undo in reverse with balance restore | O2 Undo toast + last batch row |
| 4.2B | Voice capture (continuous, device locale) + unsupported state | O2 Speak |
| 4.2B | Passcode gate (401) and daily quota (429) | App passcode dialog; O2 429 banner |
| 4.2C | Conversational agent, read-only tool traces, tokens, latency, starters, clear with confirm | O3 |
| 4.2D | Quick-launch hub Daily 12 / Weekly 6 / Monthly 7 | O2 Quick launch; S35 |
| 4.3.1 | Account CRUD, counts, total, average | S4 |
| 4.3.1 | Encrypted secrets, Master PIN on save/reveal/copy, 30 s clipboard wipe, all states | S4 VaultSecretRow; Master PIN |
| 4.3.2 | Expense / Income / Transfer fields and validation | S3a |
| 4.3.2 | History prefill + cascading suggestions | S3a comboboxes |
| 4.3.2 | Balance sync incl. transfer to_account | S3a save; toast |
| 4.3.2 | Vehicle fuel trigger + validation + mileage | S3a vehicle block |
| 4.3.2 | Pet care trigger | S3a pet block |
| 4.3.2 | Atomic rollback | S3a error banner |
| 4.3.3 | Recurring fields, forecast, next due, overdue | S5 |
| 4.3.3 | Create / edit / pause / resume / delete (paused) | S5 row menu |
| 4.3.3 | Single and bulk log payment with rollback | S5 actions + bulk bar |
| 4.3.4 | Current month monitor (total, category, subcategory, unbudgeted, income excluded) | S6 Monitor |
| 4.3.4 | Planner (reference plan / actuals / target month ≤ 11 ahead, shares) | S6 Planner |
| 4.3.5 | Goals CRUD, categories, status, pace calculator | S7 GoalCards, goal form |
| 4.3.5 | Savings pool from tagged accounts, allocation caps, over-allocation warning | S7 pool strip, EnvelopeTable |
| 4.3.6 | Assets add / revalue / sell / portfolio | S8 Assets |
| 4.3.6 | Liabilities borrow / repay / interest, portfolio | S8 Liabilities |
| 4.3.6 | Receivables lend / collect / interest | S8 Receivables |
| 4.3.6 | Net worth with four expandable breakdowns | S3 net worth card |
| 4.4 | Habit config fields (name unique + rename cascade, emoji, colour, group, orders) | S12 Step 1–2, S10 |
| 4.4 | Frequencies and frequency types (fixed, specific days, flexible weekly/monthly, interval) | S12 Step 2 |
| 4.4 | Input types (locked after creation) | S12 Step 1 |
| 4.4 | Condition types incl. _count, thresholds, direction, tolerance/critical bands | S12 Step 3 (band switches) |
| 4.4 | unlogged_is_success, grace / soft grace / escalation / tol cap / Joker limit | S12 Step 3 |
| 4.4 | Daily log with date selector, scheduled vs off-day, batch save, delete cleared | S9 |
| 4.4 | Event habits read-only roll-up on daily log | S9 HabitRow (event) |
| 4.4 | Flexible quota progress | S9 FlexQuotaRow |
| 4.4 | Joker apply / batch / reclaim with restrictions | S9 Joker button, StickySaveBar, Reclaim |
| 4.4 | Event log multi-entry + roll-up sync | S11 |
| 4.4 | Scoring engine 6 statuses + consistency % | Status pills, ConsistencyCard |
| 4.4 | 4-step create/edit with validation + preview | S12 |
| 4.4 | Pause / archive / trash / resume / restore / delete permanently | S10 tabs and row actions |
| 4.4 | Group reorder, rename (cascade), habit reorder | S10 |
| 4.5 | Inbox / Today / Week / Workspace | S13 route tabs |
| 4.5 | Deadline promotion on load | S13 rules |
| 4.5 | Add, subtask, toggle Today/Week, priority, inline notes, reorder, edit, recursive delete | S13 TaskRow + edit drawer |
| 4.5 | Completion time + recurrence cloning + subtasks clone, uncheck reopens | TaskCompletion; S13 |
| 4.6 | Projects CRUD, delete cascades, counts per section | S14 sections |
| 4.6 | Today sync from due date | S14 rules |
| 4.6 | Items in Notes / Today / project, reorder, toggles, edit, show/hide completed, delete | S14 |
| 4.6 | Completion time + recurrence | TaskCompletion |
| 4.7 | Logger: date reload, template load, previous performance, PR, live volume | S17 |
| 4.7 | Set completion + rest timer (+30s, pause, skip, audio, vibration) | SetRow, RestTimerBar |
| 4.7 | Save replaces (date, routine) + completes schedule | S17 footer |
| 4.7 | Templates CRUD, start, schedule | S16 Templates / Schedule |
| 4.7 | History day (1RM, PRs) and week | S16 History |
| 4.7 | Stopwatch laps fastest/slowest; sequence player (−10s, +30s, pause, skip, sound, vibration, saved) | S18 |
| 4.8 | Targets (cal, P, C, F, fiber, water) | S20 Daily targets; S19 |
| 4.8 | Log food: library, manual, combo, supplement | S19 Add food |
| 4.8 | Preset supplement toggles | S19 SupplementToggle |
| 4.8 | Water −500 / −250 / +250 / +500 floored at 0 | S19 WaterStepper |
| 4.8 | Food library + combos management | S20 Foods / Combos |
| 4.8 | Biometric metrics CRUD (cascade delete), readings, targets, delta | S20 Biometrics |
| 4.9 | One focus skill, promote/archive rule | S15 Up next, Archive |
| 4.9 | Queue reorder | S15 Up next |
| 4.9 | Session log (presets, mood), habit synergy | S15 Log a session + linked habit |
| 4.9 | Archive stats + recency status + re-promote | S15 Archive |
| 4.10 | Inbox capture, discard, promote | S27 Inbox |
| 4.10 | Vault search, tag filter, 14-day activity, memory strength, multi-block editor, links, delete, serendipity | S27 Vault |
| 4.10 | Review queue reveal + Hard / Medium / Easy intervals | S28, ReviewCard |
| 4.11 | Vehicle CRUD (reg uppercase, types, fuel types), delete cleans fuel logs | S21 Details |
| 4.11 | Fuel / service / mileage logs, Paid by me expense link | S21 modals and tabs |
| 4.11 | Component health engine + statuses + predicted expiry | ComponentHealthCard |
| 4.11 | Replacement workflow (presets, history, service log, baseline reset) | S21 Components + Replace modal |
| 4.12 | Pet profiles, age calc, logs by category, presets + custom types, next due | S22 |
| 4.12 | Paid by me → expense link | S22 Log care |
| 4.12 | Recent logs, upcoming due, delete profile/logs | S22 |
| 4.13 | Nested locations, descendants view, search, move, delete-blocking | S23 Browse |
| 4.13 | Item fields incl. origin, condition, status, retire | S23 item drawer |
| 4.13 | Lending and borrowing transitions | S23 Lending |
| 4.13 | Warranty fields + Critical / Active / Expired | S23 Warranties, item drawer |
| 4.13 | Maintenance schedules (Overdue / 7 days / Stable), mark done advances | S23 Maintenance |
| 4.13 | Wishlist promote to inventory + complete linked goal | S23 Wishlist |
| 4.14 | Contacts search, filters, Call, WhatsApp, birthday countdown | S24 Directory |
| 4.14 | Heritage tree: self node, focus recalculates Tamil terms, bloodline + generations, hidden lineage | S25 |
| 4.14 | Bidirectional auto-linking, prefill from contacts | S25 Add relative |
| 4.14 | Kinship master: 61 seeds, filters, audit, JSON export, reset, Rule 1 | S26 |
| 4.14 | Upcoming birthdays merged, dedupe, ranges, WhatsApp | S24 Birthdays |
| 4.15 | Chronological day timeline across modules | S2 Timeline |
| 4.15 | Day at a glance counts | S2 Day at a glance |
| 4.15 | Manual activity with all fields + preview | S2 Log an activity |
| 4.16 | Finance analytics (all 10) | S29 Finance |
| 4.16 | Habits analytics (all) | S29 Habits |
| 4.16 | Workouts analytics (all) | S29 Workouts |
| 4.16 | Vehicles analytics (all) | S29 Vehicles |
| 4.16 | Pets analytics (all) | S29 Pets |
| 4.16 | Skills analytics (all) | S29 Skills |
| 4.16 | Tasks analytics (all) | S29 Tasks |
| 4.16 | Nutrition & biometrics analytics | S29 Nutrition |
| 4.16 | Weekly / monthly / yearly summaries | S30 |
| 4.16 | Correlations: Pearson r (n ≥ 4, non-zero variance), windows, day-of-week, curated/custom, rolling averages | S31 |
| 4.16 | AI insights single pair + 15-pair scan | S31 |
| 4.17 | Appearance light / dark / system + `D` | S32 Appearance, §7.1 |
| 4.17 | AI mode Flash / Pro with quotas, passcode set/change/clear | S32 AI |
| 4.17 | Token and cost analytics, ranges, simulator, sync pricing, audit log | S33 |
| 4.17 | Full JSON backup + last backup | S32 Data & backup |
| 4.17 | Web Push support/permission, subscribe/unsubscribe, test, VAPID keygen | S32 Notifications |

### 6.3 Non-negotiables (brief §6) — UI obligations

| # | UI obligation |
|---|---|
| 1 | Target once auth exists: no screen renders domain data before auth; S0 is the only public route. For this V2 build, S0 is UI only with an auth adapter stub; add no gating (V2_RULES rule 22). |
| 2 | Every amount uses `₹` and Indian grouping (§2.9) — including vehicle component costs (replace `$` labels) and AI costs in S33. |
| 3 | Money-moving actions show the account impact in their success toast and offer Undo where the brief allows; failures show "Nothing was changed." |
| 4 | Master PIN never written to storage beyond `sessionStorage`; copy countdown visible; secrets masked by default. |
| 5 | Capture copy states the privacy boundary ("AI sees names only…"); passcode prompt before parse/commit/undo. |
| 6 | All input types, conditions, 6 statuses, Joker rules visible in S9/S12. |
| 7 | TaskCompletion shows the next occurrence date; lists refresh with the new occurrence. |
| 8 | Odometer and component validation messages as specified; location delete blocked with a message. |
| 9 | Kinship Rule 1 enforced in the form and surfaced in the audit banner. |
| 10 | Export reachable from Settings, Capture (Monthly → Backup) and the palette. |

---

## 7. Interactions and animations

### 7.1 Global keyboard shortcuts (desktop; ignored while typing in a field, except Esc and ⌘/Ctrl combos)

| Key | Action |
|---|---|
| ⌘/Ctrl K | Open command palette (toggle) |
| ⌘/Ctrl J | Open / close Data Agent |
| C | Open Capture (Type tab) |
| D | Toggle light ↔ dark (from System, switches to the opposite of the current effective theme) |
| Esc | Close the top-most overlay (palette → agent → modal/drawer stack) |
| ↑ ↓ Enter | Move / open in palette and comboboxes |
| Enter | Submit single-field inputs (add task, add entry, agent message, guided answer); in confirm dialogs, confirm |
| Space | Reveal on the review queue; 1 / 2 / 3 rate Hard / Medium / Easy |
| [ | Expand / collapse the tablet icon rail |

### 7.2 Motion catalogue

| Element | Trigger | Animation |
|---|---|---|
| Button | press | `scale(.98)` 80 ms |
| Checkbox | press | `scale(.88)` 120 ms |
| Switch knob | toggle | `left` 150 ms |
| Hover colour changes | hover | background / border 120 ms |
| Clickable card | hover | `translateY(-1px)` + shadow-2, 120 ms |
| Scrim | open | opacity 0 → 1, 150 ms ease-out |
| Modal, popover, toast, confirm | open | `pop`: scale .97 + translateY 6 px → none, opacity 0 → 1, 180 ms `--rs-ease` |
| Drawer, Agent panel (desktop) | open | `slide-in`: translateX 40 px → 0, opacity 0 → 1, 220 ms |
| Bottom sheet, Agent (mobile) | first open only | `sheet-up`: translateY 40 px, opacity .4 → 1, 260 ms |
| Contextual form blocks (vehicle, pet, tolerance/critical bands) | reveal | height auto + opacity, 180 ms |
| Progress bars, ring | value change | width / conic 300 ms ease |
| Chart bars | data change | height 300 ms ease |
| Skeleton | loading | `shimmer` 1.4 s infinite |
| New list item | after create | bg `brand-soft` → transparent over 1.2 s |
| Wrong PIN / passcode | error | `shake` 350 ms on the pad / field |
| Voice listening | active | red dot `pulse-dot` 1 s; 14 wave bars `wave` .9 s staggered 60 ms |
| Mobile tab / capture button | press | `scale(.94)` |
| Rest timer reaching 0 | end | bar turns success, beep + vibrate, hides after 1.5 s |

Never animate on re-render (state updates must not replay entrance animations). Everything is disabled under `prefers-reduced-motion: reduce`.

### 7.3 Feedback, optimistic updates and Undo

- Writes update the UI immediately (optimistic) and roll back with an error toast if the request fails ("Couldn’t save. Nothing was changed.").
- **Undo** (toast action, 9 s) is offered for: AI batch commit, task completion, recurring payment log, habit Joker apply, Capture guided save, transaction save (deletes it and restores balances), habit trash/archive, entry delete in Event log. Destructive deletes that can't be undone use a confirm dialog instead.
- Success toasts are specific and past tense: "Expense saved · HDFC Savings −₹450", "Habit created", "Logged 3 payments · ₹4,297", "Workout saved · 18 sets · 6,240 kg".
- Inline validation on submit; errors clear on change; the first invalid field receives focus and scrolls into view.

### 7.4 Timers, audio and haptics

- Rest timer, stopwatch and sequence player run from a single `requestAnimationFrame`/100 ms ticker and keep correct time when the tab is backgrounded (compute from `Date.now()` deltas).
- Audio: Web Audio short beeps (880 Hz, 120 ms) at 3-2-1 and a 660 Hz 300 ms tone at zero / phase change. Vibration `navigator.vibrate(200)` where supported. Both have toggles (sequence player) and respect the device mute.
- Secure clipboard countdown ticks each second in the copy control and ends with toast "Clipboard cleared".

### 7.5 Navigation behaviour

- Route changes scroll the content to top; switching tabs within a screen keeps the scroll position of the tab bar and resets the content scroll.
- Desktop sidebar group collapse state and the Today briefing state persist (`localStorage`).
- Leaving a screen with unsaved edits (habit daily log, budget planner, block editor) asks "Discard unsaved changes?" (Discard / Keep editing).
- Mobile: swipe-down on a sheet's grabber area closes it; the hardware/browser back closes the top overlay before navigating.

### 7.6 Accessibility

- All interactive elements reachable by keyboard in visual order; visible `--rs-ring` focus on every focusable element.
- Icon-only buttons have `aria-label`s; status is never colour-only (pills carry text; heat-map cells have titles; charts have text summaries in their card footer).
- Touch targets ≥ 40 × 40 on mobile (icon buttons in app bars are 40 × 40).
- Modals trap focus and restore it on close; toasts are announced via `aria-live="polite"` (errors `assertive`).

---

## Appendix A — Voice and copy rules

Sentence case everywhere; no terminal punctuation on labels, buttons and headings; helper text, empty-state bodies and errors end with a period. Buttons are verb-first and 1–3 words ("Log payment", "Save changes"). Errors say what happened and what to do ("Odometer can’t be lower than the last reading (43,629 km)."). Use "your", never "my". No "successfully", "please", or exclamation marks except the brief's own labels ("Goal achieved!"). Use curly quotes and apostrophes (’ “ ”) and the real minus sign (−).

## Appendix B — Icon map (prototype name → `lucide-react`)

| Prototype | Lucide | Prototype | Lucide | Prototype | Lucide |
|---|---|---|---|---|---|
| home | `House` | wallet | `Wallet` | plus | `Plus` |
| routines | `CircleCheck` | grid | `LayoutGrid` | search | `Search` |
| mic | `Mic` | chat | `MessageSquare` | sliders | `SlidersHorizontal` |
| bell | `Bell` | sun / moon | `Sun` / `Moon` | chev-l/r/u/d | `ChevronLeft/Right/Up/Down` |
| x | `X` | more | `Ellipsis` | alert | `TriangleAlert` |
| arrow-up / down | `ArrowUp` / `ArrowDown` | bolt | `Zap` | book | `BookOpen` |
| box | `Package` | briefcase | `Briefcase` | calendar | `Calendar` |
| car | `Car` | chart | `ChartColumn` | check | `Check` |
| clock | `Clock` | cmd | `Command` | copy | `Copy` |
| download | `Download` | drop | `Droplet` | dumbbell | `Dumbbell` |
| eye / eye-off | `Eye` / `EyeOff` | filter | `ListFilter` | flag | `Flag` |
| flame | `Flame` | fuel | `Fuel` | gift | `Gift` |
| grip | `GripVertical` | heart | `Heart` | in (income) | `ArrowDownLeft` |
| out (expense) | `ArrowUpRight` | swap (transfer) | `ArrowLeftRight` | inbox | `Inbox` |
| info | `Info` | key | `KeyRound` | leaf | `Leaf` |
| link | `Link` | lock / unlock | `Lock` / `LockOpen` | logout | `LogOut` |
| message (WhatsApp) | `MessageCircle` | pause / play / skip | `Pause` / `Play` / `SkipForward` | paw | `PawPrint` |
| pencil | `Pencil` | phone | `Phone` | pin | `MapPin` |
| pulse | `Activity` | repeat | `Repeat` | shield (savings, Joker) | `Shield` |
| shuffle | `Shuffle` | skill | `GraduationCap` | star | `Star` |
| target | `Target` | timer | `Timer` | trash | `Trash2` |
| tree | `Network` | undo | `Undo2` | users | `Users` |
| wand | `WandSparkles` | wrench | `Wrench` | | |

## Appendix C — Implementation notes for this codebase

- **Keep all logic.** Import everything in `IMPLEMENTATION_MAP.md` §7.2 unchanged. For files in §7.3, copy the data/mutation logic into new V2 files (`hooks/v2/*`, `lib/v2/*`) with identical behaviour; do not edit the originals. Do not change API contracts (§4 of the map), Supabase tables, or the storage keys in map §6.2.
- **Theme:** leave `app/globals.css` and its `ocean` / OLED `dark` themes untouched. Adapt `design-tokens.css` into a V2 stylesheet scoped to the V2 root, with its own key `resiliessance_v2_ui_theme`.
- **Fonts:** load `Inter` + `Space_Grotesk` in the V2 layout only (V1 keeps `DM_Sans`) via `next/font/google` with `variable: '--font-inter'` / `'--font-space-grotesk'`.
- **Charts:** Recharts with token colours via `var(--rs-chart-n)`; hide grid lines; axis ticks 12 px `subtle`; tooltips are `surface` cards with `--rs-shadow-2`, radius 10, padding 8 10.
- **Toasts:** a separate V2 `sonner` Toaster with `position="bottom-center"` and the toast styles in §3.7. V1's Toaster stays as it is and is not rendered on `/v2`.
- **Quirks to fix in V2's code only** (map §6.5; V1 is not changed): add `'TASKS'` to the report loaders; wire the Budget plan save; render completed tasks when "Show completed" is on and fix workspace `is_inbox`; use one nutrition table (`diet_logs`) for Capture; persist all manual activity fields; forward `?template=` from `/workout` to the logger; replace `$` with `₹` in vehicle components.

## Appendix D — Decisions not shown in the prototypes

1. Real logo (`public/logo.svg`) replaces the "R" monogram.
2. Tablet (640–1023 px) uses a 72 px icon rail; not prototyped — derive from the sidebar tokens.
3. The Prototype panel, "Demo PIN/passcode" hints, "Max out / Reset" quota controls, and the simulated voice transcript are prototype-only.
4. Within `/v2`: `/v2/finance` is the Money overview; `/v2/tasks` lands on Today; `/v2/squareshift` lands on Today; `/v2/habits/view` redirects to `/v2/reports/habits`; new routes `/v2/sign-in`, `/v2/spaces`, `/v2/nutrition/targets`. V1's routes are unchanged.
5. The contrast-tuned values in this spec (`--rs-subtle` `#58687F`, `--rs-failure` `#B23C0D`) are final and already applied to the prototypes in this package.
