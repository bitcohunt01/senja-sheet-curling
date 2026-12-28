// Deterministic screenshot scenes (?shot=cover|aim|sweep|end&seed=N). Each
// scene is a real game state built from the same match, physics and render
// code as live play — stones in the house, a brush trail on the ice, the
// hammer and score on screen — frozen at a rich moment.

import { SHEET, TEAM_SENJA, TEAM_FAJAR } from './sheet-geometry.js';
import { createStone } from './stone-physics.js';
import { createMatch } from './match-state.js';
import { createAimState } from './aim-and-weight-input.js';
import { seedSweepTrailAlongCurve, kickUpSpray } from './brush-trail.js';
import { seededRandom } from './sheet-geometry.js';

export function parseShotQuery(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  if (!['cover', 'aim', 'sweep', 'end'].includes(shot)) return null;
  return { shot, seed: Number(params.get('seed') || 1) };
}

function placedStone(team, x, y, angle) {
  const stone = createStone(team, x, y);
  stone.delivered = true;
  stone.angle = angle;
  return stone;
}

// A mid-end house battle: coral counting two, gold biting, guards up, and a
// coral draw sliding in with the sweepers on it and their trail behind.
export function buildCoverScene(game, seed) {
  const match = game.match;
  match.end = 5;
  match.hammerTeam = TEAM_SENJA;
  match.endScores = [
    { senja: 2, fajar: 0 }, { senja: 0, fajar: 1 },
    { senja: 1, fajar: 0 }, { senja: 0, fajar: 2 },
  ];
  match.totals = [3, 3];
  match.stonesThrown = [5, 6];
  match.stones = [
    placedStone(TEAM_SENJA, 0.25, SHEET.teeY + 0.15, 0.6),     // shot rock
    placedStone(TEAM_SENJA, -0.95, SHEET.teeY - 0.75, 2.1),    // counting two
    placedStone(TEAM_FAJAR, 1.15, SHEET.teeY + 0.85, 1.2),     // gold biting
    placedStone(TEAM_FAJAR, -1.7, SHEET.teeY + 1.15, 2.8),
    placedStone(TEAM_SENJA, 1.85, SHEET.teeY - 1.25, 0.2),
    placedStone(TEAM_FAJAR, -0.35, SHEET.teeY - 2.05, 1.7),    // top of house
    placedStone(TEAM_SENJA, -0.55, 10.15, 0.9),                // centre guard
    placedStone(TEAM_FAJAR, 1.35, 9.55, 2.4),                  // corner guard
    placedStone(TEAM_FAJAR, -2.3, SHEET.teeY - 0.4, 0.4),
    placedStone(TEAM_SENJA, 2.45, SHEET.teeY + 0.35, 1.9),
  ];
  const sliding = placedStone(TEAM_SENJA, 0.95, 10.75, 1.1);
  sliding.vx = -0.35;
  sliding.vy = 2.6;
  sliding.turn = -1;
  match.stones.push(sliding);
  game.movingStone = sliding;
  game.sweepingNow = true;
  game.phase = 'sliding';
  game.currentTeam = TEAM_SENJA;
  game.skipCall = 'Draw to the button — sweep it home!';
  game.liveLabel = 'Senja counting 2';
  game.banner = 'End 5 · Senja 3 — 3 Fajar';
  layTrailBehindStone(game, sliding, seed);
}

export function buildAimScene(game, seed) {
  buildCoverScene(game, seed);
  game.trail = { marks: [], spray: [] };
  const match = game.match;
  match.stones = match.stones.filter((s) => s !== game.movingStone);
  match.stonesThrown = [5, 5];
  game.movingStone = null;
  game.sweepingNow = false;
  game.phase = 'aim';
  game.currentTeam = TEAM_SENJA;
  game.aim = createAimState();
  game.aim.targetX = 0.55;
  game.aim.targetY = SHEET.teeY + 0.7;
  game.aim.turn = 1;
  game.aim.speed = 8.9;               // take-out weight on the gold stone
  game.aim.weightTouched = true;
  game.skipCall = 'Take out the gold shot rock!';
  game.liveLabel = 'Senja counting 2';
  game.banner = 'Aim · weight · curl · deliver';
}

export function buildSweepScene(game, seed) {
  const match = game.match;
  match.end = 7;
  match.hammerTeam = TEAM_FAJAR;
  match.endScores = [
    { senja: 2, fajar: 0 }, { senja: 0, fajar: 1 }, { senja: 1, fajar: 0 },
    { senja: 0, fajar: 2 }, { senja: 2, fajar: 0 }, { senja: 0, fajar: 1 },
  ];
  match.totals = [5, 4];
  match.stonesThrown = [6, 6];
  match.stones = [
    placedStone(TEAM_FAJAR, 0.3, SHEET.teeY - 0.2, 1.4),
    placedStone(TEAM_SENJA, -1.05, SHEET.teeY + 0.65, 0.5),
    placedStone(TEAM_SENJA, 1.5, SHEET.teeY + 1.0, 2.2),
    placedStone(TEAM_FAJAR, -1.85, SHEET.teeY - 1.0, 2.9),
    placedStone(TEAM_SENJA, -0.5, 10.3, 1.0),
    placedStone(TEAM_FAJAR, 0.95, 9.7, 0.1),
  ];
  const sliding = placedStone(TEAM_SENJA, -1.15, 7.4, 0.8);
  sliding.vx = 0.55;
  sliding.vy = 3.4;
  sliding.turn = 1;
  match.stones.push(sliding);
  game.movingStone = sliding;
  game.sweepingNow = true;
  game.phase = 'sliding';
  game.currentTeam = TEAM_SENJA;
  game.aim.turn = 1;
  game.aim.speed = 6.4;
  game.skipCall = 'Sweep! Bend it around the guard!';
  game.liveLabel = 'Fajar counting 1';
  game.banner = 'Sweeping bends the line';
  layTrailBehindStone(game, sliding, seed);
}

export function buildEndScene(game, seed) {
  buildCoverScene(game, seed);
  game.trail = { marks: [], spray: [] };
  const match = game.match;
  match.stones = match.stones.filter((s) => s !== game.movingStone);
  match.endScores = [
    { senja: 2, fajar: 0 }, { senja: 0, fajar: 1 }, { senja: 1, fajar: 0 },
    { senja: 0, fajar: 2 }, { senja: 3, fajar: 0 }, { senja: 0, fajar: 1 },
    { senja: 1, fajar: 0 }, { senja: 2, fajar: 0 },
  ];
  match.totals = [9, 4];
  match.end = 8;
  match.stonesThrown = [8, 8];
  match.matchWinner = TEAM_SENJA;
  game.movingStone = null;
  game.sweepingNow = false;
  game.phase = 'matchover';
  game.currentTeam = -1;
  game.skipCall = 'Senja takes the lantern cup!';
  game.liveLabel = 'Final: Senja 9 — 4 Fajar';
  game.banner = 'Senja wins 9 — 4 · Press R to play again';
}

function layTrailBehindStone(game, stone, seed) {
  const random = seededRandom(seed * 977 + 13);
  const points = [];
  for (let i = 0; i < 26; i++) {
    const t = i / 25;
    points.push({
      x: stone.x - stone.vx * t * 1.9 + Math.sin(t * 5.2) * 0.16,
      y: stone.y - 0.4 - t * 4.6,
      age: t * 2.6,
    });
  }
  seedSweepTrailAlongCurve(game.trail, points, game.time);
  for (let i = 0; i < 8; i++) {
    kickUpSpray(game.trail, stone.x, stone.y + 0.7, random);
  }
}

export function buildShotScene(game, shot, seed) {
  game.match = createMatch({ mode: 'ai', difficulty: 'championship' });
  game.aim = createAimState();
  if (shot === 'cover') buildCoverScene(game, seed);
  else if (shot === 'aim') buildAimScene(game, seed);
  else if (shot === 'sweep') buildSweepScene(game, seed);
  else buildEndScene(game, seed);
  game.frozenShot = true;
}
