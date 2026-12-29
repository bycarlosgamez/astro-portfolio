# Canvas v1: design

**Status:** direction approved by Carlos on 2026-12-22 (DOM elements, chair scene). Items marked *(proposed)* are defaults for him to confirm.

## Intent

A tiny design tool that runs in the browser: pan, zoom, select, move, resize, snap and undo, built from scratch. It should show that Carlos can design and build a hard interface, make it feel right, and prove that it's fast. It's published as a full-page experiment at `/experiments/canvas`.

It opens on a simple chair made of rectangles, which visitors can pull apart and rebuild. Carlos designs and builds chairs, so the scene is his, and it gives people something to do straight away.

## Goals

- Direct manipulation that feels exact with a mouse, trackpad, touch or keyboard.
- With 500 added objects, the page's own work stays under **8.3 ms per frame** (95th percentile) while panning and dragging. That's the frame budget at 120 fps.
- Code that's worth reading: small modules, with pure logic separated from the DOM.
- A short, honest write-up: what was slow, what changed, and the measurements.

## Not in v1

Rotation, text editing, layers panel, groups, saving, export, collaboration, drawing new shapes, resizing several objects at once.

It would be a failure if it had many features and felt loose, or if it claimed a speed nobody measured.

## Constraints

- Plain TypeScript and the DOM. No new packages, for the site or for tests.
- WCAG 2.1 AA. Every action works without a mouse, and reduced motion is respected.
- Chrome, Safari and Firefox, current versions. No page overflow at 320px.
- The look follows `DESIGN.md`: deep slate, white at set opacities, hairlines, no shadows. Selection is white. Teal appears only as the 1px snap line.
- The repo and page are public: no private details in code, copy or commits.

## Approaches

| Approach | Trade-off |
| --- | --- |
| **DOM elements (chosen)** | Real focus and accessibility, and it shows browser knowledge. Slows down first with very many objects. |
| `<canvas>` 2D | Handles more objects, but accessibility and text are rebuilt by hand. |
| WebGL | Fastest, and too much for a first version. |

A speed check comes before any polish. If DOM elements can't meet the budget with 500 objects, stop and choose again with Carlos.

## How it works

**Coordinates.** Objects live in world units. The camera is `{ x, y, zoom }`, and `screen = world × zoom + camera`. Zoom runs from 10% to 800%.

**Drawing.** One layer element carries the camera transform. Each object is a positioned `div` inside it. Selection outlines, handles and snap lines sit in a separate overlay in screen units, so they stay the same size at any zoom. State changes are drawn once per animation frame, and only changed objects are touched. Nothing reads layout during a gesture.

**Undo.** Each finished gesture is one step, however long the drag. Repeated arrow keys within 500 ms join into one step. The last 100 steps are kept. Panning and zooming aren't undo steps.

### Pointer and touch

| Input | Result |
| --- | --- |
| Click object / Shift-click | Select it / add or remove it |
| Drag object | Move the selection |
| Drag empty space (mouse) | Select everything the box touches |
| Drag a handle | Resize, down to 8 × 8 units |
| Wheel or two-finger scroll | Pan |
| Pinch, or Ctrl/Cmd + wheel | Zoom towards the pointer |
| Space + drag, or middle button | Pan |
| One finger on empty space / two fingers | Pan / pan and zoom |
| Escape during a drag | Cancel and put everything back |

**Snapping.** Edges and centres snap to other objects' edges and centres within 6 screen pixels, at any zoom. A teal line shows the match. Holding Alt turns snapping off. *(proposed)*

### Keyboard, when the canvas has focus

The canvas is one Tab stop, so Tab always leaves it.

| Key | Result |
| --- | --- |
| N / P | Next / previous object, selecting it and bringing it into view |
| Shift + N / P | Next / previous object, added to the selection |
| Arrows | Move the selection by 1 (Shift: 10). With nothing selected, pan by 40px |
| Alt + arrows | Resize the selected object by 1 (Shift: 10) |
| Delete or Backspace | Delete the selection |
| Ctrl/Cmd + A | Select all |
| Ctrl/Cmd + Z, with Shift | Undo, redo |
| + / − / 0 / 1 | Zoom in, zoom out, 100%, fit the scene |
| Escape | Clear the selection |

Browser shortcuts that aren't listed keep working. A polite live region announces selection, moves, sizes, deletes, undo and redo, such as "Seat selected" and "Seat, x 12, y 220".

### Controls on screen

Undo, Redo, zoom out, zoom level (press for 100%), zoom in, Fit, Add 500, Reset and Help. They are real buttons, at least 44px on touch. Help is a native `<dialog>` listing the keys. The status line shows the object count and the page's work per frame, for example `10 objects · 2.1 ms per frame`. The number appears only after something has been measured.

### Opening scene

Ten parts, in world units (`x, y, width, height`):

| Part | Position and size |
| --- | --- |
| Left post | 0, 0, 16, 220 |
| Right post | 224, 0, 16, 220 |
| Top rail | 16, 0, 208, 40 |
| Upper slat | 16, 72, 208, 24 |
| Lower slat | 16, 128, 208, 24 |
| Left leg | 0, 248, 16, 200 |
| Right leg | 224, 248, 16, 200 |
| Apron | 16, 248, 208, 32 |
| Stretcher | 16, 360, 208, 12 |
| Seat | −12, 220, 264, 28 |

*(proposed: Carlos may want to redraw it from one of his own chairs.)*

## Decisions for Carlos while it's being built

Snap distance, zoom speed, handle size, and whether objects show a hover outline. They're kept together in one settings file so he can tune them by feel.

## Done when

- The speed goal is met and recorded, with the machine, browser and method.
- All pointer, touch and keyboard actions above work, in all three browsers.
- Automated checks pass, and Carlos has tried it on a real phone.
- The write-up is his, in his words.
