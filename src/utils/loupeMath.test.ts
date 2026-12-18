import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLoupeImagePlacement,
  computeLoupePosition,
  isPointInsideHotspot,
} from './loupeMath';

test('computeLoupeImagePlacement centers the exact inspected pixel inside the loupe', () => {
  const containerWidth = 800;
  const containerHeight = 600;
  const loupeSize = 160;
  const zoom = 2.5;

  // Test inspecting the 2nd-floor window at (79%, 16%) => (632px, 96px)
  const cursorX = 632;
  const cursorY = 96;
  const placement = computeLoupeImagePlacement({
    cursorX,
    cursorY,
    containerWidth,
    containerHeight,
    loupeSize,
    zoom,
  });

  assert.equal(placement.imgWidth, 2000);
  assert.equal(placement.imgHeight, 1500);
  // The cursor pixel on the zoomed image is at (cursorX * zoom, cursorY * zoom).
  // Adding (offsetX, offsetY) must land at the exact center (loupeSize/2, loupeSize/2).
  assert.equal(placement.offsetX + cursorX * zoom, loupeSize / 2);
  assert.equal(placement.offsetY + cursorY * zoom, loupeSize / 2);
});

test('computeLoupePosition tracks cursor on desktop and flips below finger near top edge on touch', () => {
  const desktop = computeLoupePosition({
    cursorX: 600,
    cursorY: 90,
    containerWidth: 800,
    containerHeight: 600,
    loupeSize: 160,
    isTouch: false,
  });
  assert.deepEqual(desktop, { left: 600, top: 90, placedBelowFinger: false });

  const touchTopEdge = computeLoupePosition({
    cursorX: 300,
    cursorY: 55,
    containerWidth: 360,
    containerHeight: 270,
    loupeSize: 120,
    isTouch: true,
  });
  assert.equal(touchTopEdge.placedBelowFinger, true);
  assert.ok(touchTopEdge.top > 55);
  assert.ok(touchTopEdge.left <= 360 - 60 - 8);

  const touchBottom = computeLoupePosition({
    cursorX: 250,
    cursorY: 220,
    containerWidth: 360,
    containerHeight: 270,
    loupeSize: 120,
    isTouch: true,
  });
  assert.equal(touchBottom.placedBelowFinger, false);
  assert.ok(touchBottom.top < 220);
});

test('isPointInsideHotspot accurately matches rectangular anomaly regions without spillover', () => {
  const secondFloorWindow = { minX: 73, maxX: 90, minY: 4, maxY: 23 };
  // Clicking the pale face in the 2nd floor window hits
  assert.equal(isPointInsideHotspot(79.2, 15.8, secondFloorWindow, 2), true);
  // Clicking the izakaya sign below does NOT trigger the 2nd floor window
  assert.equal(isPointInsideHotspot(79.2, 34, secondFloorWindow, 2), false);
});
