// The rival skip's brain: reads the house, then calls a shot the way a real
// skip would — draw behind cover, guard the counting stone, take out the
// shot rock when behind, or peel guards late. Championship skips miss less.

import { SHEET, distanceToButton, stoneIsGuard, stoneIsInHouse } from './sheet-geometry.js';
import { countingStones } from './scoring-ends.js';
import { releaseSpeedToStopAt, clampReleaseSpeed } from './curl-and-sweep.js';
import { stonesRemaining } from './match-state.js';

export function planAiShot(match, team) {
  const stones = match.stones.filter((s) => !s.removed);
  const mine = stones.filter((s) => s.team === team);
  const theirs = stones.filter((s) => s.team !== team);
  const counting = countingStones(stones);
  const iCount = counting.team === team && counting.points > 0;
  const theyCount = counting.team !== team && counting.points > 0;
  const myStonesLeft = stonesRemaining(match, team);
  const theirBest = bestStoneOf(theirs);
  const myBest = bestStoneOf(mine);
  const guardsMine = mine.filter(stoneIsGuard);
  const guardsTheirs = theirs.filter(stoneIsGuard);
  const lateEnd = myStonesLeft <= 2;
  const hasHammer = match.hammerTeam === team;

  // Behind late with their stone shot: take it out.
  if (theyCount && theirBest && (lateEnd || counting.points >= 2)) {
    return takeOutPlan(theirBest, 'Take out the shot rock');
  }
  // Counting with a guard already up: draw another one in behind it.
  if (iCount && guardsMine.length > 0 && !lateEnd) {
    return drawPlan(offsetTarget(myBest, 0.9), 'Draw in behind the guard');
  }
  // Counting without cover early: put a guard in front of the house.
  if (iCount && guardsMine.length === 0 && myStonesLeft >= 4) {
    return guardPlan(myBest ? myBest.x * 0.7 : 0, 'Guard the counting stone');
  }
  // They count one and it is buried behind their guard: draw around it.
  if (theyCount && guardsTheirs.length > 0 && !lateEnd) {
    const side = theirBest && theirBest.x >= 0 ? -1.6 : 1.6;
    return drawPlan({ x: side, y: SHEET.teeY - 0.6 }, 'Draw around the guard');
  }
  // They count and it is open: hit it, even mid-end, if we are chasing.
  if (theyCount && theirBest && !hasHammer) {
    return takeOutPlan(theirBest, 'Hit the shot rock');
  }
  // Empty house: with hammer, draw to the button; without, centre guard.
  if (!iCount && !theyCount) {
    if (hasHammer || myStonesLeft <= 3) return drawPlan({ x: 0.3, y: SHEET.teeY }, 'Draw to the button');
    return guardPlan(0, 'Centre guard');
  }
  // Default: draw to out-count, tucked to the side away from their best.
  const side = theirBest && theirBest.x >= 0 ? -1.2 : 1.2;
  return drawPlan({ x: side, y: SHEET.teeY + 0.4 }, 'Draw for shot rock');
}

export function bestStoneOf(stones) {
  let best = null;
  for (const stone of stones) {
    if (!stoneIsInHouse(stone)) continue;
    if (!best || distanceToButton(stone) < distanceToButton(best)) best = stone;
  }
  return best;
}

export function drawPlan(target, call) {
  const distance = Math.hypot(target.x, target.y - SHEET.hackY);
  const turn = target.x >= 0 ? -1 : 1;
  return {
    kind: 'draw',
    call,
    target,
    // Aim off the target against the curl: the stone bends back onto it.
    aimAngle: Math.atan2(target.x - turn * curlAllowance(target), target.y - SHEET.hackY),
    speed: clampReleaseSpeed(releaseSpeedToStopAt(distance) * 1.01),
    turn,
  };
}

export function guardPlan(guardX, call) {
  const target = { x: guardX, y: SHEET.farHogY + 2.6 };
  const distance = Math.hypot(target.x, target.y - SHEET.hackY);
  const turn = target.x >= 0 ? -1 : 1;
  return {
    kind: 'guard',
    call,
    target,
    aimAngle: Math.atan2(target.x - turn * curlAllowance(target), target.y - SHEET.hackY),
    speed: clampReleaseSpeed(releaseSpeedToStopAt(distance)),
    turn,
  };
}

export function takeOutPlan(victim, call) {
  const target = { x: victim.x, y: victim.y };
  const turn = target.x >= 0 ? -1 : 1;
  return {
    kind: 'takeout',
    call,
    target,
    aimAngle: Math.atan2(target.x - turn * curlAllowance(target) * 0.35, target.y - SHEET.hackY),
    speed: clampReleaseSpeed(9.4),
    turn,
  };
}

// A turning stone bends toward its turn, so the skip aims off the target by
// roughly the curl the stone will pick up on the way down the sheet.
export function curlAllowance(target) {
  const travel = Math.max(0, target.y - SHEET.hackY);
  return travel * 0.055;
}

export function offsetTarget(stone, amount) {
  if (!stone) return { x: 0, y: SHEET.teeY };
  return { x: stone.x + (stone.x >= 0 ? amount : -amount), y: stone.y + 0.5 };
}

// Execution error: club skips wobble, championship skips barely do.
export function applyAiExecutionError(plan, difficulty, random) {
  const angleError = difficulty === 'championship' ? 0.0035 : 0.009;
  const speedError = difficulty === 'championship' ? 0.12 : 0.34;
  return {
    ...plan,
    aimAngle: plan.aimAngle + (random() * 2 - 1) * angleError,
    speed: clampReleaseSpeed(plan.speed + (random() * 2 - 1) * speedError),
  };
}
