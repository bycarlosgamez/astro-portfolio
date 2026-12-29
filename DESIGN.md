---
name: Carlos Gamez — Portfolio
description: A design engineer's night workshop — precise, mechanical, near-monochrome on deep slate.
colors:
  void: "hsl(229 85% 5%)"
  bench-white: "hsl(0 0% 100%)"
  graphite: "hsl(215 23% 65%)"
  teal-signal: "hsl(174 100% 37%)"
  ring-steel: "#d1d5db"
  glass: "hsl(0 0% 100% / 0.05)"
  hairline: "hsl(0 0% 100% / 0.1)"
  stamped-index: "hsl(0 0% 100% / 0.55)"
  underline-rest: "hsl(0 0% 100% / 0.35)"
  idle-text: "hsl(0 0% 100% / 0.55)"
  hover-text: "hsl(0 0% 100% / 0.8)"
typography:
  display:
    fontFamily: "'IBM Plex Mono', monospace"
    fontSize: "min(clamp(5rem, 8vw + 1rem, 9.375rem), 25vw)"
    fontWeight: 400
    lineHeight: 1.1
  headline:
    fontFamily: "'IBM Plex Mono', monospace"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1.1
  title:
    fontFamily: "'IBM Plex Sans Condensed', sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0.1em"
  body:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  nav:
    fontFamily: "'IBM Plex Sans Condensed', sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    letterSpacing: "0.05em"
  label:
    fontFamily: "'IBM Plex Mono', monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    letterSpacing: "-0.025em"
rounded:
  item: "0.35em"
  image: "6px"
  panel: "8px"
  glass-edge: "1em"
  orb: "50%"
spacing:
  flow-small: "0.5rem"
  panel: "0.75rem"
  flow: "1rem"
  card: "1.25rem"
  section: "2rem"
  page-bottom: "3rem"
components:
  button-orb:
    backgroundColor: "{colors.bench-white}"
    textColor: "{colors.void}"
    typography: "{typography.headline}"
    rounded: "{rounded.orb}"
    padding: "0 2em"
  nav-link:
    textColor: "{colors.bench-white}"
    typography: "{typography.nav}"
    padding: "2rem 0"
  nav-link-mobile-idle:
    textColor: "{colors.idle-text}"
    typography: "{typography.nav}"
  sidebar-item:
    textColor: "{colors.idle-text}"
    typography: "{typography.nav}"
    padding: "0.65rem 1rem"
  sidebar-item-current:
    backgroundColor: "hsl(0 0% 100% / 0.06)"
    textColor: "{colors.bench-white}"
    rounded: "{rounded.item}"
  glass-panel:
    backgroundColor: "{colors.glass}"
    rounded: "{rounded.glass-edge}"
  experiment-card:
    backgroundColor: "hsl(229 85% 5% / 0.35)"
    rounded: "{rounded.panel}"
    padding: "{spacing.card}"
  text-link:
    textColor: "{colors.bench-white}"
    typography: "{typography.label}"
    padding: "0 0 0.15rem"
---

# Design System: Carlos Gamez — Portfolio

> **Changing look: working drawings.** Home uses a new look, and the other pages will follow. Where the two differ, a page whose body has the `drawing` class follows this note, and every other page follows the rest of this document. Tokens are in `src/styles/drawing.css`.
>
> - A drawing must explain something true, faster than its text. Sizes are real.
> - Solid means chosen. Hatching means off the scale, or replaced. Dashes are helper lines.
> - Slate blues throughout. `--accent` (teal) is the only bright colour, kept for special cases: measurements, and confirming that something worked.
> - Square corners for raw values, rounded ones for components.
> - Plex Sans for reading and titles. Plex Mono only for token names, sizes and the wordmark.
> - Light by default, with a dark theme. No rings, glass, section numbers or uppercase labels.
> - Things change when the visitor does something, and at once. Nothing moves by itself.

## Overview

**Creative North Star: "The Night Workshop"**

A maker's bench after dark. The room is deep slate, nearly black, and everything on the bench is lit in white at measured intensities: full white for what's in hand, just over half-white for stamped index numbers, a tenth-white for the hairlines that mark out the work surface. Behind it all, dashed rings turn slowly like gears in a machine that has been running for hours: 80 to 350 seconds per revolution, never fast enough to demand attention.

The mood is **precise** and **mechanical**. Type behaves like stamped spec plates and part labels: condensed uppercase with wide tracking for section titles and navigation, monospace for readouts, metadata and the C∆RLOS wordmark. Every section carries a two-digit index (`00`, `01`, `02`, `03`), as if catalogued. Controls are instrument-panel quiet: state is expressed by raising or lowering white opacity and drawing or clearing an underline, not by color or motion flourishes.

Color is almost entirely withheld. The one hue in the system, a teal, exists as a signal at the edge of perception (a 1px rule under the header at 25% opacity). The work on the bench provides whatever color a page needs.

**Key Characteristics:**
- Deep slate void with white rendered in opacity tiers, not gray hexes
- IBM Plex trio: Mono for readouts and the wordmark, Sans Condensed for stamped titles and nav, Sans for reading
- Two-digit section indices (`01 Experiments`) in 55% white
- Slow, continuous mechanical rotation of dashed ring graphics on the home page
- Flat surfaces; frosted glass only for floating chrome
- Teal as a near-invisible signal, never a fill

## Colors

A near-monochrome system: one void, one white dimmed through fixed opacity tiers, one cool gray for secondary text, and a single hue held in reserve.

### Primary
- **Bench White** (`bench-white`): the working light. Primary text, active nav items, the orb CTA fill, and the base for every opacity tier below.

### Tertiary
- **Teal Signal** (`teal-signal`): appears only as the 1px header rule at 25% opacity on desktop. It's the system's pilot light.

### Neutral
- **Void** (`void`): page background and text on the white orb button. Also used at 35% under experiment preview panels and cards, and at 95% as the no-blur fallback for glass panels.
- **Graphite** (`graphite`): secondary copy (`.color-light`): descriptions, meta labels, the "Hey, I'm" lead-in, sidebar header.
- **Ring Steel** (`ring-steel`): stroke color baked into the background ring SVGs, shown at 35% opacity.

### White opacity tiers
Depth and state are expressed by stepping white's alpha, not by introducing new grays:
- **Glass** (`glass`, 5%): frosted chrome background with `backdrop-filter: blur(1.5rem)`.
- 4% / 6% / 8% / 12%: hover wash, current-item wash, mobile bar button rest / hover.
- **Hairline** (`hairline`, 10%): dividers, card and image borders, meta separators.
- **Quarter** (25%): inactive dot and number indicators.
- **Stamped Index** (`stamped-index`, 55%): the two-digit numbers in section titles.
- **Underline Rest** (`underline-rest`, 35%): resting underline on text links.
- **Idle Text** (`idle-text`, 55%): unselected sidebar items and mobile nav items (≈5:1 on void).
- **Hover Text** (`hover-text`, 80%): hover/focus on idle items.

### Named Rules
**The Pilot Light Rule.** Teal is a signal, not a color scheme. It's only ever used for hairlines or tiny indicators at low opacity; it never fills a surface, never colors body text, and never becomes a button.

**The Opacity Ladder Rule.** New states and surfaces step along the white-alpha ladder above. Don't introduce new gray hexes for text or borders.

**The Readable Floor Rule.** Text a visitor must read never goes below 55% white (≈5:1 on void). That includes section index numbers, even though they are `aria-hidden`. The 10–35% steps are for hairlines, underlines and indicators only.

## Typography

**Display / Readout Font:** IBM Plex Mono (monospace fallback)
**Label / Nav Font:** IBM Plex Sans Condensed (sans-serif fallback)
**Body Font:** IBM Plex Sans (sans-serif fallback)

**Character:** One superfamily in three cuts, like the type on a single manufacturer's machine. Condensed caps are the stamped plate, Mono is the readout, Sans is the manual.

Sizes are fluid tokens (`--text-200` … `--text-900`) that step up at 35em and 45em. Frontmatter values are the base (mobile) step.

### Hierarchy
- **Display** (Mono 400, `min(clamp(5rem, 8vw + 1rem, 9.375rem), 25vw)`, line-height 1.1, uppercase; the 25vw cap keeps it inside narrow or text-enlarged viewports): the C∆RLOS wordmark only. Pulled left by `-0.13em` for optical alignment.
- **Headline** (Mono 400, `--text-700`: 1.5 → 2.5 → 3.5rem, line-height 1.1): large readouts; also the orb CTA label at `--text-600` (1 → 1.5 → 2rem).
- **Title** (Sans Condensed 400, `--text-500`: 1 → 1.25 → 1.75rem, uppercase, tracking 0.1em): numbered section titles. The index number is set in 700 weight at 55% white. Compact variant drops to `--text-300` with 0.05em tracking and truncates.
- **Body** (Sans 400, `--text-400`: 0.9375 → 1rem, line-height 1.5): reading text, capped at 50ch in grid containers and 55ch in panels; 65ch for text-only pages.
- **Nav** (Sans Condensed 400, uppercase, tracking 0.05em): primary navigation and sidebar items.
- **Label** (Mono 400, `--text-200` 0.875rem, uppercase): metadata values, text links, mobile bar button, empty states.

### Named Rules
**The Stamped Plate Rule.** Anything that names or indexes (section titles, nav, list items) is uppercase Condensed or Mono with positive tracking. Reading text is never uppercase.

**The Catalogue Number Rule.** Top-level sections carry a two-digit index (`00`–`03`) at 55% white, hidden from assistive tech (`aria-hidden`).

## Layout

- **Page grid** (`.grid-container`): single centered column on mobile (centered text, 1rem inline padding, 3rem bottom). From 45em: four columns `minmax(1rem,1fr) repeat(2, minmax(0,40rem)) minmax(1rem,1fr)` with a 2rem gap, text left-aligned. The home page bottom-anchors its content (`padding-bottom: max(6rem, 20vh)`) with copy in column 2 and the CTA in column 3.
- **Text pages** (About, Projects placeholder) center a 40rem–65ch measure.
- **Experiments shell**: a fixed-height viewport (`100dvh` minus header) with a sidebar (`min(16rem, 38vw)` at 45em, 20rem at 63em) and a content column capped at 40–48rem. Below 45em the sidebar becomes a left drawer opened from a fixed bottom bar.
- **All experiments**: masonry via CSS columns, 1 → 2 (45em) → 3 (63em) columns, 1.25rem gaps, 72rem max.
- **Rhythm**: vertical spacing uses the `.flow` owl selector (`--flow-space`, default 1rem; 0.5rem small; 0.75rem in panels; 2rem on About).
- **Breakpoints**: 35em, 45em (the main desktop switch), 63em, 75em (background ring placement).

## Elevation & Depth

Surfaces are flat. There are no drop shadows anywhere in the system. Depth comes from two sources only: the white-opacity ladder (a slightly brighter wash for elevated or current items) and frosted glass for chrome that floats over content: the primary nav bar, the experiment sidebar, and the mobile bottom bar. Glass is `hsl(white / 0.05)` with `backdrop-filter: blur(1.5rem)`, falling back to void at 95% where blur isn't supported. Glass panels have one rounded side (1em) facing into the page and a square side flush to the viewport edge.

### Named Rules
**The No-Shadow Rule.** Never add a `box-shadow` for elevation. If something must sit above, it becomes glass or steps up the opacity ladder.

**The Glass-Is-Chrome Rule.** Frosted glass is reserved for navigation chrome that floats. Content cards and panels stay flat with a hairline border.

## Shapes

Geometric and engineered. The defining shape is the **circle**: the logo (a circle with a ∆ cut out), the orb CTA, the dot and number indicators, and the dashed orbital rings. Everything else is rectangular with restrained radii: 8px on preview panels and cards, 6px on images inside them, 0.35em on sidebar items and the mobile bar button. Glass chrome uses a 1em radius on the inner side only, like a drawer pulled out from the wall. Borders are 1px hairlines; active and underline indicators use a heavier 0.2rem stroke; text-link underlines are 0.15rem.

## Components

### Buttons
- **Orb (signature CTA):** a perfect circle (`aspect-ratio: 1`, 50% radius), white fill, void Mono uppercase label at `--text-600`, `0 2em` padding. On hover/focus a 15% white halo fades in (500ms linear) and expands to 1.5× scale (750ms ease-in-out). Used once per page at most.
- **Mobile bar button:** full-width, 8% white wash, graphite Mono uppercase label, 0.35em radius, 12% on hover/focus.

### Navigation
- **Primary nav:** glass bar flush to the right edge, Condensed uppercase links with tracking 0.05em, each prefixed by a bold two-digit index. Underline indicators (0.2rem bottom border): transparent at rest, 50% on hover/focus, full white when active (`aria-current="page"`). Index numbers hide between 35em and 45em. A 1px teal hairline at 25% runs from the logo to the nav on desktop.
- **Mobile (<35rem):** a right-side glass drawer covering 70% of the width, slides in over 500ms ease-in-out. Items stack; idle items at 55% white, hover at 80%. The closed drawer is `inert`; Escape closes it and returns focus to the toggle. The active item gets a 0.2rem left border instead of an underline. Hamburger/close icon (24px) inside a 44px tap target.

### Experiment sidebar
- **Style:** glass panel with an inner 1em radius, Mono uppercase "Pick an experiment" header over a hairline. Items are full-width Condensed uppercase buttons, truncated with ellipsis.
- **States:** idle 55% white → hover/focus 80% white with a 4% wash → current: full white, 6% wash, 0.2rem left white bar, right corners rounded 0.35em.
- **Mobile:** opened as a left drawer (85% width) from the fixed bottom bar.

### Cards / Containers
- **Experiment panel / card:** flat, 8px radius, 1px hairline border (8–10% white), void at 35% background, 1–1.25rem padding. No shadow.
- **Images inside:** 6px radius, 1px hairline border, `object-fit: contain`.
- **Meta list:** a two-column `dl` above a hairline: graphite uppercase labels at 0.875rem, Mono uppercase values.

### Links
- **Text link:** white Mono uppercase, no text-decoration; 0.15rem bottom border at 35% white, full white on hover/focus. External links use a trailing `↗`, internal "see more" links use `→`.

### Indicators
- **Underline / dot / number indicators:** tab and carousel affordances on the white-opacity ladder: 25% rest, 50% hover, 100% selected. Number indicators invert to a white fill with void text when selected.

### Background Rings (signature)
- Eight dashed and solid circle and ellipse SVGs (ring-steel stroke, 35% opacity) layered off-canvas to the top right on desktop, below the content on mobile. Each rotates continuously, alternating direction, with linear periods between 80s and 350s; under `prefers-reduced-motion: reduce` they hold still in place. Decorative (`aria-hidden`, `pointer-events: none`). Home page only.

## Do's and Don'ts

### Do:
- **Do** express every state change by stepping white opacity or drawing an underline/left bar (rest 55% → hover 80% → active 100% for text; 25% → 50% → 100% for strokes and indicators).
- **Do** prefix top-level section titles with a 55% white two-digit index in Condensed bold.
- **Do** keep chrome on glass (`white / 0.05` + `blur(1.5rem)`) with the void/95% fallback, and keep content surfaces flat with 1px hairlines.
- **Do** keep mechanical motion slow and linear (tens to hundreds of seconds per revolution) so it reads as ambient machinery, not animation.
- **Do** set the name as **C∆RLOS** in Mono at display size; the ∆ is a fixed brand mark (it echoes the ∆ cut-out in the circular logo).
- **Do** rely on the global focus ring (2px solid white, 4px offset) or a stronger designed equivalent. The site's accessibility claim requires WCAG 2.1 AA.
- **Do** mark links that open a new tab with visually hidden "(opens in new tab)" text next to the `↗`.

### Don't:
- **Don't** use teal as a fill, text color, or button. It stays a hairline-scale signal.
- **Don't** add drop shadows, gradients, or new gray hex values.
- **Don't** set reading text in uppercase, Condensed, or Mono.
- **Don't** use more than one orb CTA in a view.
- **Don't** introduce rounded "pill" or soft-card styling. Radii stay at 0.35em / 6px / 8px, or a full circle.
- **Don't** add motion without a `prefers-reduced-motion` fallback that keeps the end state (rings hold still, drawers appear without sliding).
