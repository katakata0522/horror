export interface LoupeImagePlacementInput {
  cursorX: number;
  cursorY: number;
  containerWidth: number;
  containerHeight: number;
  loupeSize: number;
  zoom: number;
}

export interface LoupeImagePlacement {
  imgWidth: number;
  imgHeight: number;
  offsetX: number;
  offsetY: number;
}

export interface LoupePositionInput {
  cursorX: number;
  cursorY: number;
  containerWidth: number;
  containerHeight: number;
  loupeSize: number;
  isTouch: boolean;
}

export interface LoupePosition {
  left: number;
  top: number;
  placedBelowFinger: boolean;
}

export interface HotspotBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

/**
 * Computes exact pixel dimensions and offsets for an inner <img> inside a circular
 * optical loupe so that the image pixel at (cursorX, cursorY) lands at the exact
 * center (loupeSize / 2, loupeSize / 2) of the loupe lens.
 */
export function computeLoupeImagePlacement({
  cursorX,
  cursorY,
  containerWidth,
  containerHeight,
  loupeSize,
  zoom,
}: LoupeImagePlacementInput): LoupeImagePlacement {
  const safeWidth = Math.max(1, containerWidth);
  const safeHeight = Math.max(1, containerHeight);
  const safeZoom = Math.max(1, zoom);
  const halfLoupe = loupeSize / 2;

  return {
    imgWidth: safeWidth * safeZoom,
    imgHeight: safeHeight * safeZoom,
    offsetX: halfLoupe - cursorX * safeZoom,
    offsetY: halfLoupe - cursorY * safeZoom,
  };
}

/**
 * Computes the loupe center position inside the photo frame.
 * On desktop, the lens tracks the exact cursor center.
 * On touch screens, the lens floats clear of the fingertip and automatically flips
 * below the fingertip near the top edge so upper-frame details never clip out of view.
 */
export function computeLoupePosition({
  cursorX,
  cursorY,
  containerWidth,
  containerHeight,
  loupeSize,
  isTouch,
}: LoupePositionInput): LoupePosition {
  if (!isTouch) {
    return {
      left: cursorX,
      top: cursorY,
      placedBelowFinger: false,
    };
  }

  const margin = 8;
  const half = loupeSize / 2;
  const clampedLeft = Math.min(
    Math.max(cursorX, half + margin),
    Math.max(half + margin, containerWidth - half - margin)
  );

  const preferredAbove = cursorY - loupeSize * 0.85;
  const fitsAbove = preferredAbove - half >= margin;

  if (fitsAbove) {
    return {
      left: clampedLeft,
      top: preferredAbove,
      placedBelowFinger: false,
    };
  }

  const below = Math.min(
    cursorY + loupeSize * 0.85,
    Math.max(half + margin, containerHeight - half - margin)
  );

  return {
    left: clampedLeft,
    top: below,
    placedBelowFinger: true,
  };
}

/**
 * Checks whether a percentage point (0..100) falls inside a rectangular hotspot region,
 * with optional tolerance padding in percentage points.
 */
export function isPointInsideHotspot(
  xPercent: number,
  yPercent: number,
  bounds: HotspotBounds,
  paddingPercent = 0
): boolean {
  return (
    xPercent >= bounds.minX - paddingPercent &&
    xPercent <= bounds.maxX + paddingPercent &&
    yPercent >= bounds.minY - paddingPercent &&
    yPercent <= bounds.maxY + paddingPercent
  );
}
