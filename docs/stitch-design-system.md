---
name: "IRON PULSE — Industrial Performance System"
description: "High-contrast dark-mode industrial design system pairing deep obsidian charcoal, metallic steel surfaces, crimson red accents, and sharp geometric typography for IRON PULSE."
---

## Overview

IRON PULSE embodies raw industrial strength, disciplined engineering, and modern athletic performance. The interface rejects generic e-commerce softness in favor of deep charcoal and obsidian surfaces, brushed metallic grey containers, crisp white typography, and surgical crimson-red accents drawn from the brand's campaign identity.

Designed for both **Customer** (product discovery and PDF/WhatsApp order requests without online payment) and **Admin** (catalog, category, order status, and WhatsApp configuration management) interfaces, the system prioritizes clarity, high contrast, sharp structural grids, and tactile mechanical precision.

## Colors

The palette is strictly dark-first, anchored by deep obsidian charcoal backgrounds (`#0B0C0E`) and stepped metallic grey surfaces (`#121417` to `#2C313A`). **Crimson Red** (`#DC2626`) serves as the high-energy primary action and brand accent, paired with **Metallic Steel** (`#9CA3AF`) for secondary metadata and structural borders. Semantic status colors (`success`, `warning`, `error`, `info`) are reserved strictly for order statuses, form validation, and system feedback.

```yaml
colors:
  primary: "#DC2626"
  on-primary: "#FFFFFF"
  primary-hover: "#B91C1C"
  primary-container: "#450A0A"
  on-primary-container: "#FECACA"
  secondary: "#2C313A"
  on-secondary: "#F3F4F6"
  accent: "#EF4444"
  on-accent: "#1C1C1C"
  background: "#0B0C0E"
  on-background: "#F3F4F6"
  surface: "#121417"
  surface-dim: "#0B0C0E"
  surface-container-lowest: "#0E1013"
  surface-container-low: "#16191E"
  surface-container: "#1D2128"
  surface-container-high: "#252A32"
  surface-container-highest: "#2F3540"
  on-surface: "#F3F4F6"
  on-surface-variant: "#A1A8B3"
  outline: "#3E4552"
  outline-variant: "#262B34"
  success: "#16A34A"
  on-success: "#272727"
  success-container: "#052E16"
  on-success-container: "#86EFAC"
  warning: "#D97706"
  on-warning: "#2A2A2A"
  warning-container: "#451A03"
  on-warning-container: "#FDE68A"
  error: "#DC2626"
  on-error: "#FFFFFF"
  error-container: "#450A0A"
  on-error-container: "#FCA5A5"
  info: "#2563EB"
  on-info: "#FFFFFF"
  info-container: "#172554"
  on-info-container: "#93C5FD"
```

## Typography

IRON PULSE pairs **Alatsi** for bold, industrial geometric headlines with **Instrument Sans** for crisp, legible UI and body copy, and **Spline Sans Mono** for order references (`IP-2026-XXXX`), SKUs, prices, and tabular metrics.

Icons: Lucide

```yaml
typography:
  display-lg:
    fontFamily: "Alatsi"
    fontSize: 56px
    fontWeight: 400
    lineHeight: 62px
    letterSpacing: 0.5px
  display-lg-mobile:
    fontFamily: "Alatsi"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 38px
    letterSpacing: 0.25px
  display-md:
    fontFamily: "Alatsi"
    fontSize: 40px
    fontWeight: 400
    lineHeight: 46px
    letterSpacing: 0.25px
  display-md-mobile:
    fontFamily: "Alatsi"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: 0px
  headline-lg:
    fontFamily: "Alatsi"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 38px
    letterSpacing: 0.25px
  headline-md:
    fontFamily: "Alatsi"
    fontSize: 24px
    fontWeight: 400
    lineHeight: 30px
    letterSpacing: 0.15px
  headline-sm:
    fontFamily: "Alatsi"
    fontSize: 20px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0.15px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.4px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.5px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.6px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

Desktop layouts use a 12-column max-width container (`1280px`) with `24px` page margins and `24px` grid gutters. The Admin Dashboard uses a fixed `260px` left sidebar (`min-h-screen`) paired with a fluid main workspace. Mobile layouts collapse multi-column grids to 1–2 columns with `16px` horizontal padding. All spacing adheres to a strict `4px` / `8px` industrial grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **tonal surface stepping** and **crisp 1px metallic hairline borders** (`outline-variant` `#262B34` and `outline` `#3E4552`) rather than heavy drop shadows. Elevated surfaces (cards, modals, dropdowns, sticky headers) step up one container tier (`surface-container` → `surface-container-high`) with a subtle `1px` border. No glassmorphism or neon glow blobs are used.

## Shapes

Sharp, machined corner radii reinforce the industrial aesthetic. Interactive controls, cards, and inputs use tight `2px`–`6px` radii rather than pill shapes or soft `16px+` curves. Status badges use `2px` (`sm`) with uppercase mono or semibold labels.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 4px
  md: 6px
  lg: 8px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, mechanical, and restrained. Button presses, card hover lifts, and border highlights respond in `120ms`. Drawers, modals, and toast notifications enter in `220ms` with a tight deceleration curve and exit in `150ms`. Only `transform`, `opacity`, and `color`/`border-color` are animated, respecting `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.4, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Direct, disciplined, confident, and practical. No fluff or generic hype.
- **Capitalisation:** Display headlines and primary CTAs use uppercase tracking (`EXPLORE PRODUCTS`, `DOWNLOAD PDF RECEIPT`); UI labels, table headers, and body copy use sentence case.
- **Terminology:** Always refer to customer submissions as **Order Requests** (never "Checkout", "Payment", or "Paid Order"). Every order request starts with a **PENDING** status until confirmed by an IRON PULSE representative via WhatsApp.
- **Numbers & Currency:** Format prices with `tabular-nums` in USD (`$48.00`), dates as `Dec 16, 2026`, and order references in monospace (`IP-2026-0842`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
