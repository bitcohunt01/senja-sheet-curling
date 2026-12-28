// Stone-to-stone collisions: near-elastic granite impacts with momentum
// transfer, so take-outs, raises, freezes and hit-and-rolls all behave the
// way a curler expects. Returns the hardest impact for sound and sparks.

import { SHEET } from './sheet-geometry.js';

export const STONE_RESTITUTION = 0.94;   // granite is lively, not bouncy
export const TANGENTIAL_KEEP = 0.92;     // slight grip on glancing contact

export function resolveStoneCollisions(stones) {
  let hardestImpact = 0;
  let impactPoint = null;
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const hit = collidePair(stones[i], stones[j]);
      if (hit.impact > hardestImpact) {
        hardestImpact = hit.impact;
        impactPoint = hit.point;
      }
    }
  }
  return { hardestImpact, impactPoint };
}

export function collidePair(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minDist = SHEET.stoneR * 2;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist || distSq === 0) return { impact: 0, point: null };
  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;

  // Separate overlapping stones so clusters in the house stay stable.
  const overlap = (minDist - dist) / 2;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;

  const relativeNormalSpeed = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (relativeNormalSpeed >= 0) return { impact: 0, point: null };

  // Equal masses: exchange the normal component of velocity, scaled by
  // restitution. The struck stone takes the line, the shooter rolls off.
  const impulse = -(1 + STONE_RESTITUTION) * relativeNormalSpeed / 2;
  a.vx -= impulse * nx;
  a.vy -= impulse * ny;
  b.vx += impulse * nx;
  b.vy += impulse * ny;

  // A whisper of tangential grip keeps glancing hits from looking like ice
  // hockey pucks and lets a shooter roll to the side after contact.
  const tx = -ny;
  const ty = nx;
  const aTangent = a.vx * tx + a.vy * ty;
  const bTangent = b.vx * tx + b.vy * ty;
  const grip = (1 - TANGENTIAL_KEEP) * 0.5;
  a.vx += (bTangent - aTangent) * grip * tx;
  a.vy += (bTangent - aTangent) * grip * ty;
  b.vx += (aTangent - bTangent) * grip * tx;
  b.vy += (aTangent - bTangent) * grip * ty;

  // Rotation transfers a little: a spinning shooter kicks the struck stone
  // sideways, which is how a hit-and-roll is born.
  b.vx += a.turn * 0.12 * tx;
  b.vy += a.turn * 0.12 * ty;
  a.spinKick = (a.spinKick || 0) + Math.abs(relativeNormalSpeed) * 0.4;

  return {
    impact: Math.abs(relativeNormalSpeed),
    point: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
  };
}

export function anyStoneMoving(stones, threshold = 0.04) {
  return stones.some((s) => Math.hypot(s.vx, s.vy) > threshold);
}

export function stopSlowStones(stones) {
  for (const stone of stones) {
    if (Math.hypot(stone.vx, stone.vy) < 0.045) {
      stone.vx = 0;
      stone.vy = 0;
    }
  }
}
