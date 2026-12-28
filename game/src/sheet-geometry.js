// Sheet geometry for Senja Sheet: a vertical top-down curling sheet on a frozen
// lake at dusk. World units are sheet units: x runs across the sheet, y runs
// from the hack (delivery end, bottom of screen) toward the house (top).

export const SHEET = {
  halfWidth: 5,          // side lines at x = -5 and x = +5
  hackY: 0.9,            // delivery hack near the bottom
  nearHogY: 3.2,         // near hog line: a stone must cross the far hog line
  farHogY: 8.2,          // far hog line, guard zone starts here
  teeY: 13.9,            // centre of the house (the button)
  backY: 16.6,           // back line: stones fully past it are removed
  sheetTopY: 17.0,       // top edge of the ice (near-isotropic with width)
  sheetBottomY: 0,       // bottom edge of the ice
  houseOuterR: 2.65,     // 12-foot ring
  houseMiddleR: 1.78,    // 8-foot ring
  houseInnerR: 0.92,     // 4-foot ring
  buttonR: 0.34,         // the button at the centre
  stoneR: 0.44,          // stone radius in sheet units
  centreX: 0,
};

export const TEAM_SENJA = 0;   // coral stones, the player's team by default
export const TEAM_FAJAR = 1;   // gold stones, the rival skip's team
export const TEAM_NAMES = ['Senja', 'Fajar'];
export const TEAM_COLOURS = ['#ff5a47', '#ffc233'];
export const TEAM_DARK = ['#b92c1c', '#c98a00'];

// The canvas is designed at 1280x720 and letterboxed to any window size.
export const VIEW = { width: 1280, height: 720 };
export const SHEET_PIXELS = {
  centreX: 640,          // sheet centre line on screen
  topY: 26,              // pixel row of sheetTopY
  bottomY: 694,          // pixel row of sheetBottomY
  halfWidthPx: 196,      // pixel half width of the ice
};

export function sheetXToPixel(x) {
  return SHEET_PIXELS.centreX + (x / SHEET.halfWidth) * SHEET_PIXELS.halfWidthPx;
}

export function sheetYToPixel(y) {
  const t = (y - SHEET.sheetBottomY) / (SHEET.sheetTopY - SHEET.sheetBottomY);
  return SHEET_PIXELS.bottomY - t * (SHEET_PIXELS.bottomY - SHEET_PIXELS.topY);
}

export function pixelToSheetX(px) {
  return ((px - SHEET_PIXELS.centreX) / SHEET_PIXELS.halfWidthPx) * SHEET.halfWidth;
}

export function pixelToSheetY(py) {
  const t = (SHEET_PIXELS.bottomY - py) / (SHEET_PIXELS.bottomY - SHEET_PIXELS.topY);
  return SHEET.sheetBottomY + t * (SHEET.sheetTopY - SHEET.sheetBottomY);
}

export function pixelsPerSheetUnitX() {
  return SHEET_PIXELS.halfWidthPx / SHEET.halfWidth;
}

export function pixelsPerSheetUnitY() {
  return (SHEET_PIXELS.bottomY - SHEET_PIXELS.topY) / (SHEET.sheetTopY - SHEET.sheetBottomY);
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.centreX, stone.y - SHEET.teeY);
}

export function stoneIsInHouse(stone) {
  return distanceToButton(stone) <= SHEET.houseOuterR + SHEET.stoneR;
}

export function stoneIsGuard(stone) {
  // A guard sits between the far hog line and the house, in front of the rings.
  return stone.y > SHEET.farHogY && stone.y < SHEET.teeY - SHEET.houseOuterR
    && Math.abs(stone.x) < SHEET.halfWidth;
}

export function stoneIsInFreeGuardZone(stone) {
  return stoneIsGuard(stone);
}

export function stoneHasLeftPlay(stone) {
  const pastBack = stone.y - SHEET.stoneR > SHEET.backY;
  const offSide = Math.abs(stone.x) - SHEET.stoneR > SHEET.halfWidth;
  const behindHack = stone.y + SHEET.stoneR < SHEET.sheetBottomY;
  return pastBack || offSide || behindHack;
}

export function clampToSheetAim(x, y) {
  return {
    x: Math.max(-SHEET.halfWidth, Math.min(SHEET.halfWidth, x)),
    y: Math.max(SHEET.nearHogY, Math.min(SHEET.backY, y)),
  };
}

// Deterministic pseudo-random generator so screenshot scenes and ice pebble
// texture render identically on every load for a given seed.
export function seededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextSeededValue() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
