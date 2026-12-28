// Aim and weight input: the mouse picks the target line, A/D or Q/E choose
// the turn, W/S or the wheel set the weight, and a dotted prediction drawn
// from the real physics shows where the stone will bend and stop.

import { SHEET, clampToSheetAim } from './sheet-geometry.js';
import { clampReleaseSpeed, releaseSpeedToStopAt, shotNameForWeight } from './curl-and-sweep.js';
import { createStone, releaseStone, stepStones, stoneSpeed } from './stone-physics.js';

export function createAimState() {
  return {
    targetX: 0,
    targetY: SHEET.teeY,
    turn: 1,
    speed: releaseSpeedToStopAt(SHEET.teeY - SHEET.hackY),
    weightTouched: false,
    sweeping: false,
    mouseX: 640,
    mouseY: 200,
  };
}

export function aimAngleFromTarget(aim) {
  return Math.atan2(aim.targetX, aim.targetY - SHEET.hackY);
}

export function moveAimTarget(aim, sheetX, sheetY) {
  const clamped = clampToSheetAim(sheetX, sheetY);
  aim.targetX = clamped.x;
  aim.targetY = clamped.y;
  if (!aim.weightTouched) {
    const distance = Math.hypot(aim.targetX, aim.targetY - SHEET.hackY);
    aim.speed = clampReleaseSpeed(releaseSpeedToStopAt(distance));
  }
}

export function adjustWeight(aim, delta) {
  aim.speed = clampReleaseSpeed(aim.speed + delta);
  aim.weightTouched = true;
}

export function setTurn(aim, turn) {
  aim.turn = turn > 0 ? 1 : -1;
}

export function resetWeightForNextStone(aim) {
  aim.weightTouched = false;
  aim.targetX = 0;
  aim.targetY = SHEET.teeY;
  aim.speed = clampReleaseSpeed(releaseSpeedToStopAt(SHEET.teeY - SHEET.hackY));
}

export function currentShotCall(aim) {
  return shotNameForWeight(aim.speed);
}

// Simulate the delivery on cloned stones so the player sees the curl bend,
// the first contact, and roughly where everything settles before releasing.
export function predictShotPath(stones, aim, team) {
  const ghost = createStone(team, SHEET.centreX, SHEET.hackY);
  releaseStone(ghost, aimAngleFromTarget(aim), aim.speed, aim.turn);
  const clones = stones.filter((s) => !s.removed).map((s) => ({ ...s }));
  const all = [...clones, ghost];
  const path = [{ x: ghost.x, y: ghost.y }];
  let firstContact = null;
  const dt = 1 / 60;
  for (let step = 0; step < 60 * 9; step++) {
    const before = clones.map((s) => ({ x: s.x, y: s.y }));
    stepStones(all, dt, null, false);
    if (!firstContact) {
      for (let i = 0; i < clones.length; i++) {
        if (Math.hypot(clones[i].x - before[i].x, clones[i].y - before[i].y) > 0.001
            && stoneSpeed(clones[i]) > 0.05) {
          firstContact = { x: ghost.x, y: ghost.y, victim: clones[i] };
          break;
        }
      }
    }
    if (step % 4 === 0) path.push({ x: ghost.x, y: ghost.y });
    if (all.every((s) => stoneSpeed(s) < 0.05)) break;
    if (ghost.y > SHEET.backY + 1 || Math.abs(ghost.x) > SHEET.halfWidth + 1) break;
  }
  path.push({ x: ghost.x, y: ghost.y });
  return { path, restX: ghost.x, restY: ghost.y, firstContact };
}
