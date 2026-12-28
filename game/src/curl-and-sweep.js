// Curl and sweeping: a rotating stone bends sideways, more as it slows, and
// hard sweeping in front of the stone both stretches its run and visibly
// bends its line toward the turn. This is the heart of the shot feel.

export const ICE_FRICTION = 1.35;        // deceleration of a sliding stone
export const SWEPT_FRICTION_FACTOR = 0.68; // sweeping cuts friction to 68%
export const CURL_STRENGTH = 0.10;       // lateral bend of a turning stone
export const SWEEP_BEND_STRENGTH = 0.12; // extra bend while sweeping hard

export function turnName(turn) {
  return turn > 0 ? 'In-turn (curls right)' : 'Out-turn (curls left)';
}

// Lateral acceleration from the stone's rotation. Curl grows as the stone
// slows down, which is why a draw bends most near the house.
export function applyCurlAcceleration(stone, dt) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < 0.05 || stone.turn === 0) return;
  const slowFactor = Math.min(2.4, 6.5 / Math.max(speed, 1.2));
  const bend = CURL_STRENGTH * slowFactor * stone.turn;
  const px = stone.vy / speed;    // right-hand perpendicular: in-turn bends right
  const py = -stone.vx / speed;
  stone.vx += px * bend * dt;
  stone.vy += py * bend * dt;
}

// Sweeping polishes the ice ahead of the stone: less friction, longer run,
// and a clear extra bend toward the turn so the line visibly changes.
export function sweepReducesFriction(stone, sweeping) {
  return sweeping ? ICE_FRICTION * SWEPT_FRICTION_FACTOR : ICE_FRICTION;
}

export function applySweepBend(stone, sweeping, dt) {
  if (!sweeping) return;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < 0.05) return;
  const px = stone.vy / speed;
  const py = -stone.vx / speed;
  const bend = SWEEP_BEND_STRENGTH * stone.turn;
  stone.vx += px * bend * dt;
  stone.vy += py * bend * dt;
}

// Weight labels a skip would call: the same release speed means a different
// shot, and the HUD names it so players learn draw versus take-out weight.
export function shotNameForWeight(speed) {
  if (speed < 5.6) return 'Guard weight';
  if (speed < 6.9) return 'Draw weight';
  if (speed < 8.0) return 'Firm draw / raise';
  if (speed < 9.6) return 'Take-out weight';
  return 'Peel weight';
}

export const MIN_RELEASE_SPEED = 4.2;
export const MAX_RELEASE_SPEED = 11.5;

// Speed needed for a stone released at the hack to stop at a target distance
// on unswept ice, from v^2 = 2 * friction * distance.
export function releaseSpeedToStopAt(distance) {
  return Math.sqrt(2 * ICE_FRICTION * Math.max(distance, 0.5));
}

export function clampReleaseSpeed(speed) {
  return Math.max(MIN_RELEASE_SPEED, Math.min(MAX_RELEASE_SPEED, speed));
}
