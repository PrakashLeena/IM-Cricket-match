---
name: "IM MATCH 2026 Broadcast"
description: "Classic, high-clarity sports broadcast design system for the IM MATCH 2026 Cricket Tournament & Live Scorecard web application, combining deep royal navy, tournament gold, and turf green with Google Live Scorecard readability."
---

## Overview

**IM MATCH 2026 Broadcast** pairs the authoritative, high-contrast clarity of Google's Live Cricket Scorecard with the energetic collegiate sports identity of the University of Kelaniya's Industrial Management Science Students' Association (IMSSA) annual cricket tournament at SAIBE Ground.

The interface is light-first (`#F8FAFC` / `#FFFFFF` scorecard surfaces) for effortless outdoor and mobile readability during live matches, anchored by deep royal navy (`#0B2C6B` to `#1749A2`) headers and `#081E4A` footers, energetic golden yellow (`#F5C518` / `#FACC15`) for active tabs and key tournament dates, and fresh turf/tennis-ball green (`#15803D` / `#84CC16`) for live status pulses and boundary highlights.

## Colors

The palette preserves the exact **IM MATCH 2026** poster colors as top-level brand tokens alongside accessible light-mode surface, container, and `on-*` pairs derived from the brand tonal spread.

- **Primary Brand Blue:** Deep Royal Blue (`#0B2C6B`) and Sky-Royal Accent (`#1749A2`) for navigation headers, primary actions, and team identity.
- **Highlight Gold:** Tournament Gold (`#F5C518`) and Bright Gold (`#FACC15`) for active navigation/tab indicators, match dates, and leaderboard crowns.
- **Turf & Tennis-Ball Green:** Turf Green (`#15803D`) and Tennis-Ball Lime (`#84CC16`) for live match pulse indicators, `4s`/`6s` boundary badges, and positive run-rate signals.
- **Surfaces:** Crisp off-white (`#F8FAFC`) canvas with pure white (`#FFFFFF`) elevated scorecard cards and `#081E4A` deep navy footer.

```yaml
colors:
  royal-blue: "#0B2C6B"
  on-royal-blue: "#FFFFFF"
  sky-blue: "#1749A2"
  on-sky-blue: "#FFFFFF"
  tournament-gold: "#F5C518"
  on-tournament-gold: "#1A1B20"
  bright-gold: "#FACC15"
  on-bright-gold: "#1A1B20"
  turf-green: "#15803D"
  on-turf-green: "#FFFFFF"
  tennis-ball: "#84CC16"
  on-tennis-ball: "#102000"
  navy-footer: "#081E4A"
  on-navy-footer: "#FFFFFF"
  primary-tint: "#EEF0FF"
  primary-border: "#DAE2FF"
  gold-tint: "#FFEFCD"
  turf-tint: "#C5FFCA"
  turf-text: "#005323"
  danger: "#BA1A1A"
  on-danger: "#FFFFFF"
  danger-tint: "#FFDAD6"
  light:
    primary: "#0B2C6B"
    on-primary: "#FFFFFF"
    secondary: "#1749A2"
    on-secondary: "#FFFFFF"
    surface: "#F8FAFC"
    surface-card: "#FFFFFF"
    surface-subtle: "#F1F0F6"
    on-surface: "#1A1B20"
    on-surface-muted: "#5E5E63"
    outline: "#E3E2E8"
    outline-strong: "#C7C6CC"
```

## Typography

A dual-family sports broadcast pairing: **Barlow Condensed** delivers bold, authoritative tournament headlines, team names, and large scoreboard totals, while **Inter** (with `tabular-nums` on all numeric cells) guarantees crisp, aligned scannability across batting/bowling scorecards, run rates, overs, and standings tables. **JetBrains Mono** is available for OTP codes and ball-by-ball over notation.

```yaml
typography:
  display-lg:
    fontFamily: "Barlow Condensed"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Barlow Condensed"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  score-hero:
    fontFamily: "Barlow Condensed"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  score-hero-mobile:
    fontFamily: "Barlow Condensed"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Barlow Condensed"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Barlow Condensed"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: 0.25px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop screens use a centered `max-w-6xl` (`1152px`) container inside a `1280px` viewport with `24px` horizontal page padding, collapsing smoothly to single-column stacks on mobile (`390px`) with horizontal table scroll where needed. An `8px` base grid (`4px` half-step for compact scorecard cells) keeps tables dense yet breathable.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Cards use crisp `1px` `light-outline` (`#E3E2E8`) borders on `#FFFFFF` `light-surface-card` backgrounds with subtle ambient shadow (`shadow-sm`) rather than heavy drop shadows. Table rows separate with clean hairline dividers (`border-light-outline`) and subtle `#F8FAFC` / `#F1F0F6` alternating header bands, matching Google's Live Scorecard clarity.

## Shapes

Clean, structured sports broadcast geometry: `8px` default radius for inputs and buttons, `12px` for scorecard cards and fixture panels, `9999px` (`rounded-full`) strictly for the circular IM MATCH 2026 navbar emblem, live status pills, and player/ball badges.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Fast, purposeful broadcast transitions: tab switches, scoring console taps, and button hover states respond in `120ms`, while the circular IM MATCH 2026 preloader ring pulses smoothly and fades out cleanly. Live match indicators use a restrained pulse solely on active live status dots.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Crisp, authoritative, and welcoming — collegiate tournament energy with zero clutter.
- **Numbers:** Always use `tabular-nums` for runs, balls, overs (`16.2`), strike rates (`146.15`), economy rates (`7.25`), and NRR (`+1.420`).
- **Navigation & Footer Rules:**
  - Top navbar displays **only** the circular IM MATCH 2026 Cricket Logo (`rounded-full`) + `IM MATCH 2026` title and the 5 core links (`Live Score`, `Team Clashes`, `Leaderboard`, `Team Registration`, `Admin Panel`).
  - Footer displays the 4 official partner logos directly on `#081E4A` (`bg-navy-footer`) with transparent backgrounds — never inside white boxes or rectangular cards.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
