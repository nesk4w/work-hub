---
name: WorkHub Arosh Monochrome Wireframe
colors:
  background: '#eef0e8'
  on-background: '#1c1f1a'
  surface: '#eef0e8'
  surface-container-low: '#e5e8de'
  surface-container: '#e5e8de'
  on-surface: '#1c1f1a'
  on-surface-variant: '#595f55'
  outline: '#2d312a'
  outline-variant: '#b8bdb1'
  primary: '#1c1f1a'
  on-primary: '#eef0e8'
  secondary: '#595f55'
  on-secondary: '#eef0e8'
  dark-background: '#141612'
  dark-surface: '#141612'
  dark-surface-container: '#1c1f1a'
  dark-on-surface: '#ecefe7'
  dark-on-surface-variant: '#9aa093'
  dark-outline: '#d4d8cc'
  dark-outline-variant: '#3a3f36'
typography:
  brand-title:
    fontFamily: Space Grotesk
    fontSize: 32px
    fontWeight: '500'
    lineHeight: 32px
    letterSpacing: -0.025em
  capsule-clock:
    fontFamily: Space Mono
    fontSize: 34px
    fontWeight: '400'
    lineHeight: 34px
    letterSpacing: -0.04em
  metric-value:
    fontFamily: Space Mono
    fontSize: 22px
    fontWeight: '400'
    lineHeight: 25px
    letterSpacing: -0.02em
  ledger-row:
    fontFamily: Space Mono
    fontSize: 13.5px
    fontWeight: '400'
    lineHeight: 19px
    letterSpacing: 0.01em
  module-label:
    fontFamily: Space Mono
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 15px
    letterSpacing: 0.06em
  micro-label:
    fontFamily: Space Mono
    fontSize: 10px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.07em
rounded:
  sm: 4px
  DEFAULT: 6px
  md: 10px
  lg: 18px
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  margin-desktop: 28px
---

# Design System: WorkHub Monochrome Wireframe

## 1. Visual Theme & Atmosphere

WorkHub adopts a strict **industrial-minimalist wireframe** aesthetic inspired by technical instrumentation and Swiss monospace interfaces (Aeonik Fono reference). Instead of generic SaaS cards, shadows, or colorful badges, every element rests flat on a single continuous sheet separated solely by crisp **1px structural hairlines**.

In light mode, the canvas uses warm **Technical Paper** (`#eef0e8`) inked in deep **Carbon Olive** (`#1c1f1a`) overlaid with a subtle tactile **SVG `feTurbulence` paper grain** (`multiply`) and faint vignette. In dark mode, it inverts cleanly to matte **Carbon Black** (`#141612`) inked in crisp **Warm Chalk** (`#ecefe7`) with a delicate matte grain (`screen`). Zero drop shadows, zero gradients on components, and zero decorative color accents keep attention locked on scan speed, typographic hierarchy, and tactile controls.

## 2. Color Palette & Roles

### Primary Foundation
- **Technical Paper** (`#eef0e8`) — Light-mode canvas and surface ground.
- **Paper Elevated** (`#e5e8de`) — Subtle row hover tint in light mode.
- **Carbon Black** (`#141612`) — Dark-mode canvas and surface ground.
- **Carbon Elevated** (`#1c1f1a`) — Subtle row hover tint in dark mode.

### Wireframe Lines & Borders
- **Primary Hairline** (`#2d312a` light / `#d4d8cc` dark) — 1px outer borders for the capsule bar, rounded modules, modal, toggles, and horizontal ledger dividers.
- **Soft Hairline** (`#b8bdb1` light / `#3a3f36` dark) — Secondary internal dividers, empty schematic cells, and progress ring track.

### Typography & Ink Hierarchy
- **Primary Ink** (`#1c1f1a` light / `#ecefe7` dark) — Headings, clock, active tabs, bold favorite rows, and active toggle switches.
- **Muted Ink** (`#595f55` light / `#9aa093` dark) — Uppercase micro-labels, domains, indices, inactive filter tabs, and placeholders.
- **Subtle Ink** (`#82887d` light / `#666c60` dark) — Inactive inline toggle option (`CLARO` / `ESCURO`).

### Functional States
- **Active Favorite (`ON`)** — Solid Primary Ink pill toggle with knob on the right; bold row title and category label.
- **Inactive Favorite (`OFF`)** — Solid Primary Ink pill toggle with knob on the left; regular row weight.

## 3. Typography Rules

### Hierarchy & Weights
- **Geometric Display (`Space Grotesk`, `500`)** — Used exclusively for the `WorkHub` brand title (`32px`, `-0.025em` tracking).
- **Technical Monospace (`Space Mono`, `400/500/600`)** — Used across the entire interface with `font-variant-numeric: tabular-nums` so clocks, counts, indices, and ledger columns lock into clean vertical axes.

### Spacing Principles
- High contrast between delicate `400` weights for large numerals (`34px` clock, `22px` metrics) and crisp `600` uppercase micro-labels (`10px–11px`, `0.06em–0.07em` tracking).
- Favorite rows jump from `400` to `600` weight for instant visual scanning without introducing color.

## 4. Component Stylings

### Capsule Hero Bar
- Full-width stadium capsule (`border-radius: 9999px`, `1px solid` primary hairline, `10px 14px 10px 18px` padding).
- Left cluster: circular `28px` `(-)` theme toggle button, `34px` tabular monospace live clock, and circular `(+)` quick-add button.
- Center: inline borderless search input separated by a vertical soft hairline with `/` keyboard shortcut badge.
- Right: `60x60px` circular SVG progress ring displaying the percentage of favorited links (`ON`).

### Rounded Wireframe Modules
- Side-by-side 2-column grid of flat containers (`border-radius: 18px`, `1px solid` primary hairline, `16px 20px` padding).
- **Módulos**: Features a 6-column vertical schematic bar matrix (`SU`, `EM`, `PR`, `DE`, `ES`, `IA`) where each filled cell represents tool volume — clicking any column filters the ledger. Right side houses stacked tabular KPIs (`Total de Links`, `Favoritos`, and inline `CLARO / ESCURO` text switch).
- **Notas Rápidas**: Matching wireframe shell holding a monospace scratchpad textarea with `Copiar` / `Limpar` text actions and live `L / C` buffer counter.

### Hairline Ledger & Pill Toggles
- Preceded by `+ADD` action on the left and uppercase underline-active category tabs on the right.
- Horizontal rows separated solely by `1px solid` primary hairlines (`10px 4px` padding): index (`01`..`18`), title link, uppercase category, domain, bracketed `[tag]`, hover-revealed `EDIT / DEL` text actions, and the signature `62x26px` `ON`/`OFF` oval pill toggle.

## 5. Layout Principles

- Single centered sheet (`max-width: 1220px`, `20px 28px 36px` padding, `18px` vertical section rhythm).
- Flat surface hierarchy: no cards inside cards, no shadows, no colored pills.
- Responsive collapse: modules stack to 1 column under `980px`; secondary ledger columns (`domain`, `tag`) hide progressively below `980px` and `700px` while keeping title and `ON/OFF` toggle immediately accessible.

## 6. Design System Notes for Stitch Generation

### Language to Use
- "Industrial-minimalist monochrome wireframe dashboard inspired by Aeonik Fono"
- "Warm technical paper canvas (`#eef0e8`) with 1px carbon-olive hairlines (`#2d312a`), zero shadows"
- "Full-width capsule hero bar with monospace clock, circular +/- buttons, inline search, and circular progress ring"
- "Hairline-ruled horizontal ledger rows with bold favorite emphasis and oval ON/OFF pill switches"

### Color References
- Light: Technical Paper (`#eef0e8`), Carbon Ink (`#1c1f1a`), Muted Ink (`#595f55`), Hairline (`#2d312a`).
- Dark: Carbon Black (`#141612`), Warm Chalk (`#ecefe7`), Muted Chalk (`#9aa093`), Hairline (`#d4d8cc`).
