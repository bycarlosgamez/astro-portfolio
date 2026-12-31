---
name: Carlos Gamez — Portfolio
description: A design engineer's working drawings — slate ink on paper, light or dark, with teal only for special cases.
colors:
  paper: "hsl(210 40% 96%)"
  ink: "hsl(229 85% 5%)"
  ink-soft: "hsl(215 22% 35%)"
  construction: "hsl(215 23% 65%)"
  solid: "hsl(212 29% 84%)"
  hatch: "hsl(215 18% 47%)"
  accent: "hsl(176 100% 24%)"
  surface: "hsl(210 40% 98%)"
  paper-dark: "hsl(229 85% 5%)"
  ink-dark: "hsl(210 40% 98%)"
  ink-soft-dark: "hsl(215 23% 65%)"
  construction-dark: "hsl(215 22% 35%)"
  solid-dark: "hsl(218 36% 18%)"
  hatch-dark: "hsl(215 18% 47%)"
  accent-dark: "hsl(174 100% 42%)"
  surface-dark: "hsl(223 48% 11%)"
typography:
  wordmark:
    fontFamily: "'IBM Plex Mono', monospace"
    fontSize: "clamp(4.4rem, 11vw, 9.375rem)"
    fontWeight: 400
    lineHeight: 0.8
    letterSpacing: "-0.02em"
  page-title:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "clamp(2.25rem, 5vw, 3.5rem)"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  tool-opening:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "2.5rem"
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  chapter:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "clamp(1.75rem, 1.4rem + 1.2vw, 2.25rem)"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  work-title:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "clamp(1.5rem, 2.6vw, 2rem)"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  task:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "1.875rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  task-narrow:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "1.75rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  opening-line:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "clamp(1.375rem, 2.4vw, 1.75rem)"
    fontWeight: 400
    lineHeight: 1.35
  section:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "1.375rem"
    fontWeight: 500
    lineHeight: 1.3
  lead:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "1.25rem"
    fontWeight: 400
    lineHeight: 1.45
  intro:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 400
    lineHeight: 1.5
  task-text:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.5
  code:
    fontFamily: "'IBM Plex Mono', monospace"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.65
  caption:
    fontFamily: "'IBM Plex Sans', sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  code-field:
    fontFamily: "'IBM Plex Mono', monospace"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
  marker:
    fontFamily: "'IBM Plex Mono', monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1
rounded:
  raw: "0"
  row: "0.25rem"
  field: "0.375rem"
  control: "0.5rem"
  image: "8px"
  group: "0.6875rem"
  role: "0.75rem"
  round: "50%"
spacing:
  tight: "0.375rem"
  small: "0.75rem"
  pane: "1.25rem"
  edge: "1.5rem"
  block: "2rem"
  columns: "3rem"
components:
  button-solid:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0.375rem 1.125rem"
    height: "2.75rem"
  button-solid-hover:
    backgroundColor: "{colors.ink-soft}"
  button-outlined:
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0.375rem 1.125rem"
    height: "2.75rem"
  button-outlined-hover:
    backgroundColor: "{colors.solid}"
  button-plain:
    textColor: "{colors.ink-soft}"
    typography: "{typography.body}"
    padding: "0.25rem 0"
  cta:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.intro}"
    rounded: "{rounded.control}"
    height: "3.375rem"
  field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "0.375rem 0.75rem"
    height: "2.75rem"
  nav-link:
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    padding: "0.5rem 0"
---

# Design System: Carlos Gamez — Portfolio

## Overview

**Creative North Star: "Working drawings"**

The site looks like the drawings a maker works from: slate lines on pale paper, real measurements, and hatching on what doesn't fit. A drawing is there to explain something true, faster than its text can. If it only decorates, it goes.

The page is quiet, so the work can be read. Titles and text are IBM Plex Sans in sentence case. IBM Plex Mono is for things a person could type or measure: token names, sizes, code. The C∆RLOS wordmark is the one exception.

There's a light theme and a dark one, with the same roles in both. Light is the default. Every page follows this document. The tokens are in `src/styles/drawing.css`, and the slate and teal scales are in `src/styles/global.css`.

**Key Characteristics:**
- Slate ink on paper, in light and dark
- Teal only for special cases: a measurement, or something that worked
- Solid, hatched and dashed each mean one thing, on every page
- Square corners for raw values, rounded ones for components
- Flat, with lines instead of shadows
- Things change when the visitor does something

## Colors

One family of slate blues does nearly everything, and teal is kept for special cases. Each role has a light and a dark value; the `-dark` names here are the same CSS variable under `data-theme='dark'`.

### Primary
- **Ink** (`ink`, `--ink`): text, outlines, the main button, the line above each part.
- **Paper** (`paper`, `--paper`): the page, and the text on a solid button.

### Tertiary
- **Accent** (`accent`, `--accent`): measurements in the drawings, the order the AI reads files in, the one value to write, and confirming that something worked ("Copied", "It matches"). At half strength, it's also the thin line in the header.

### Neutral
- **Soft ink** (`ink-soft`, `--ink-soft`): secondary text, helper lines in the drawings, the hover of a solid button.
- **Construction** (`construction`, `--construction`): dashed lines, the circles at the foot of a page, thin dividers. Never text.
- **Solid** (`solid`, `--solid`): the chosen version in a drawing, new lines of code, the hover of an outlined button.
- **Hatch** (`hatch`, `--hatch`): what's off the scale or replaced. Also thin lines between panes.
- **Surface** (`surface`, `--surface`): in the experiments, the pane that's in use.

### Named Rules
**The Special Cases Rule.** Teal means "this was measured" or "this worked". It's never decoration, never a button, and never a large area.

**The One Meaning Rule.** Solid means chosen. Hatching means off the scale, or replaced. Dashes are helper lines. A drawing never uses them for anything else.

**The Both Themes Rule.** Use the role (`--ink`, `--solid`), never a slate step or a hex value. Then the dark theme works by itself.

## Typography

**Reading and title font:** IBM Plex Sans (sans-serif fallback)
**Code and size font:** IBM Plex Mono (monospace fallback)

**Character:** plain and exact. Size and space make the hierarchy, with only a small step in weight: 400 for text, 500 for titles and buttons, 600 for a word that matters inside a sentence.

### Hierarchy
- **Wordmark** (Mono 400, `clamp(4.4rem, 11vw, 9.375rem)`; on phones `min(22.5vw, 8rem)`): C∆RLOS on Home, and nothing else.
- **Page title** (500, `clamp(2.25rem, 5vw, 3.5rem)`): one on each page. The folder experiment opens at 2.5rem.
- **Chapter** (500, `clamp(1.75rem, 1.4rem + 1.2vw, 2.25rem)`): the parts of a case study.
- **Work title** (500, `clamp(1.5rem, 2.6vw, 2rem)`): a project or an experiment in a list.
- **Task** (500, 1.875rem, or 1.75rem in the narrower folder column): what to do now in an experiment. 1.5rem on phones.
- **Section** (500, 1.375rem): inside a chapter.
- **Opening line and lead** (400, `clamp(1.375rem, 2.4vw, 1.75rem)` on About, 1.25rem in the case study): the sentence that says the most.
- **Body** (400, 1.0625rem, line-height 1.5): reading text. 56ch wide in the case study, 62ch on About, 40ch beside a drawing. 1.1875rem for the intro on Home, and 1.125rem for a task.
- **Code** (Mono 400, 0.9375rem): code, file names and token names. 1rem in the box where you write.
- **Caption** (400, 0.875rem): under pictures and in tables. The smallest size for reading. Only the numbers in small circles on the case study's diagrams are smaller (Mono, 0.75rem).

### Named Rules
**The Type It Rule.** Mono is for what someone could type or measure. If it's a sentence, it's Sans.

**The Sentence Case Rule.** No uppercase labels, no section numbers, and no small label above a title. What kind of work it is comes after the title.

**The Fourteen Pixel Rule.** Words in a drawing are never smaller than 14px on screen. They're sized by the width of the drawing, not of the window, and the shapes make room for them.

## Layout

- **Sheet** (`.sheet`): 73rem at most, with 1.5rem at the sides. The case study has the same width. The experiments go to 96rem, and the header lines up with them.
- **Home, Projects and Experiments:** one row for each work, five parts text and seven parts drawing, 3rem apart, with an ink line above. One column under 44rem.
- **About:** contact on the left (five parts), the story on the right (seven parts).
- **Case study:** a list of chapters (14rem) that stays in view beside the text, from 64em. Under 40em, each chapter ends with a link back to the list.
- **Experiments:** a frame with panes, divided by ink lines. What to do is always on the left; the thing it changes is on the right. On small screens the panes go under each other, with the one in use first.
- **Height matters too:** on a computer, the first screen of Home ends with the next title, so it's clear that the page goes on.
- **Small screens:** nothing is wider than a 320px screen, also when the text is enlarged to 200%.

## Elevation & Depth

Flat. There are no shadows, no glass and no gradients for depth. Lines divide the page, and a slightly lighter surface shows the pane that's in use. A `box-shadow` with no blur is only used to draw an outline that takes no space.

### Named Rules
**The Line Weight Rule.** 1.5px ink divides the main parts and outlines what you can press. 1px slate divides what's inside a part. Dashes never divide; they connect or measure.

## Shapes

Corners say what a thing is. A raw value is square: a colour, a size, a name that has to be exact, the box where you write a value. A component is rounded: 0.5rem for a button, 0.375rem for a field, 8px for a picture. Something that holds rounded things is a little rounder than they are: 0.6875rem around the theme buttons, 0.75rem for the role in Home's drawing. Full circles are for the logo, the switches and the construction circles.

## Components

### Buttons
- **Solid:** ink with paper text. The next thing to do, and one at a time. At least 2.75rem high; the one on Home is 3.375rem. Softer ink on hover.
- **Outlined:** a 1.5px ink line, for something else you can do. `solid` fills it on hover.
- **Plain:** underlined soft ink, 2rem high, for ways back and extras, like "Start again".
- **Light outline:** a 1px line, for the parts in Home's drawing.
- **Email address:** underlined, with a small copy icon. Pressing it copies it and says so. It never opens a mail app.
- A button says what it does, and stays where it was if you may press it again. The next step doesn't take its place.

### Links
- Ink, with a 1px underline that gets thicker on hover. In menus, and on phones, the space around them makes them at least 40px high.

### Navigation
- The logo, then Projects, Experiments and About. The current page is underlined. A thin teal line joins the logo and the menu from 45em. The same menu on phones, with no drawer.

### Fields
- A visible label, a 1.5px ink line, and what's wrong in words below it. The one value to write inside code has a square, teal 2px box, dashed when the value can't be read.

### Work row
- Title, kind, one or two sentences, and a drawing of what the work is about.

### Drawings (signature)
- SVG, 600 units wide, with the shared classes `outline`, `helper`, `measure` and `size`. Real sizes, and a text description that says the same as the picture. When something in a drawing is only illustrative, a note in its code says so.

### Experiments
- A short goal, one thing to do at a time, and the result beside it. Your place is kept while the tab is open, "Start again" can be undone, and the end leads to the next one.

### Construction circles
- Still circles at the foot of Projects, Experiments and About, a different set on each. Decorative, behind the text, and never under it.

### Motion
- Things change at once, when the visitor does something. Home's drawing is the exception: it lights up once, for four seconds, when the page opens. With less motion it doesn't, and nothing slides anywhere.

## Do's and Don'ts

### Do:
- **Do** start a drawing from something true: a real size, a real order, a real difference.
- **Do** use the role variables, and check both themes.
- **Do** keep one solid button in view: the next thing to do.
- **Do** make menu links and main controls at least 40px high, and keep the focus ring visible (2px ink, 4px away).
- **Do** say in words what a colour or a drawing shows, so it never depends on seeing it.
- **Do** write the name as **C∆RLOS** in Mono on Home, with "Carlos" for screen readers.
- **Do** meet WCAG 2.1 AA, by keyboard and at 320px too.

### Don't:
- **Don't** use teal to decorate, or for a button.
- **Don't** add shadows, glass, gradients or new greys.
- **Don't** set sentences in Mono or in uppercase.
- **Don't** put a number or a small label above a title.
- **Don't** let anything move by itself again and again.
- **Don't** take patterns from the older rules in `src/styles/global.css` (glass, rings, uppercase titles). No page uses that look any more.
