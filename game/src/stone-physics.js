// Stone physics: fixed-step integration of sliding stones with ice friction,
// curl, sweeping and collisions. The same stepper drives the live game and
// the aim prediction, so the dotted line the player sees is honest.

import { SHEET, stoneHasLeftPlay } from './sheet-geometry.js';
import { applyCurlAcceleration, applySweepBend, sweepReducesFriction } from './curl-and-sweep.js';
import { resolveStoneCollisions, stopSlowStones } from './collision-resolver.js';

let nextStoneId = 1;

export function createStone(team, x, y) {
  return {
    id: nextStoneId++,
    team,
    x, y,
    vx: 0, vy: 0,
    turn: 1,          // +1 in-turn (curls right), -1 out-turn (curls left)
    angle: 0,         // handle rotation, drawn on the stone
    spinKick: 0,
    delivered: false, // has crossed into play this end
    removed: false,
  };
}

export function releaseStone(stone, aimAngle, speed, turn) {
  stone.x = SHEET.centreX;
  stone.y = SHEET.hackY;
  stone.vx = Math.sin(aimAngle) * speed;
  stone.vy = Math.cos(aimAngle) * speed;
  stone.turn = turn;
  stone.angle = turn > 0 ? -0.5 : 0.5;
  stone.delivered = true;
  stone.removed = false;
  return stone;
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

// One physics step. `sweeping` applies only to the stone currently being
// swept (the delivered stone while it slides); every other stone just curls
// and rubs against the ice.
export function stepStones(stones, dt, sweepingStone = null, sweeping = false) {
  for (const stone of stones) {
    if (stone.removed) continue;
    const speed = stoneSpeed(stone);
    if (speed > 0) {
      applyCurlAcceleration(stone, dt);
      const isSwept = sweeping && stone === sweepingStone;
      applySweepBend(stone, isSwept, dt);
      const friction = sweepReducesFriction(stone, isSwept);
      const newSpeed = Math.max(0, stoneSpeed(stone) - friction * dt);
      const scale = stoneSpeed(stone) > 0 ? newSpeed / stoneSpeed(stone) : 0;
      stone.vx *= scale;
      stone.vy *= scale;
      stone.x += stone.vx * dt;
      stone.y += stone.vy * dt;
      stone.angle += stone.turn * dt * (0.55 + (stone.spinKick || 0));
      stone.spinKick = Math.max(0, (stone.spinKick || 0) - dt * 2.2);
    }
  }
  const collisions = resolveStoneCollisions(stones.filter((s) => !s.removed));
  stopSlowStones(stones);
  return collisions;
}

// Stones that slide past the back line, off the side, or fail to cross the
// far hog line (without touching another stone) leave play.
export function removeOutOfPlayStones(stones, deliveredStone, touchedAnother) {
  const removed = [];
  for (const stone of stones) {
    if (stone.removed) continue;
    let out = stoneHasLeftPlay(stone);
    if (!out && stone === deliveredStone && !touchedAnother
        && stone.y + SHEET.stoneR < SHEET.farHogY && stoneSpeed(stone) === 0) {
      out = true; // hogged: never crossed the far hog line
    }
    if (out) {
      stone.removed = true;
      stone.vx = 0;
      stone.vy = 0;
      removed.push(stone);
    }
  }
  return removed;
}

export function cloneStonesForPrediction(stones) {
  return stones.filter((s) => !s.removed).map((s) => ({ ...s }));
}
