/** Every number that changes how the canvas feels, in one place. */
export const SETTINGS = {
  minZoom: 0.1,
  maxZoom: 8,
  /** Snap distance in screen pixels, the same at any zoom. */
  snapPx: 6,
  /** Smallest object side, in world units. */
  minSize: 8,
  historyLimit: 100,
  /** Key repeats closer together than this become one undo step. */
  groupMs: 500,
  /** Zoom change per wheel pixel (exponential, so in and out feel the same). */
  wheelZoomSpeed: 0.01,
  /** Most a single wheel event can count for, so a mouse notch isn't a huge jump. */
  wheelZoomMaxPx: 30,
  /** Visible handle size, and the larger area that accepts a touch. */
  handlePx: 9,
  touchHandlePx: 28,
  /** Movement before a press becomes a drag. Fingers are less steady than a mouse. */
  dragStartPx: 3,
  touchDragStartPx: 8,
  panStepPx: 40,
  /** How long Fit and 100% take to get there. Instant with reduced motion. */
  glideMs: 150,
  hoverOutline: true,
} as const;
