// End scoring, exactly as curling counts it: the team with the stone closest
// to the button scores one point for every one of its stones that lies closer
// than the opponent's best stone. Only stones biting the house can count.

import { SHEET, distanceToButton, stoneIsInHouse } from './sheet-geometry.js';

export function stonesInHouse(stones) {
  return stones.filter((s) => !s.removed && stoneIsInHouse(s));
}

export function closestStone(stones) {
  let best = null;
  for (const stone of stonesInHouse(stones)) {
    if (!best || distanceToButton(stone) < distanceToButton(best)) best = stone;
  }
  return best;
}

export function countingStones(stones) {
  const inHouse = stonesInHouse(stones)
    .map((stone) => ({ stone, dist: distanceToButton(stone) }))
    .sort((a, b) => a.dist - b.dist);
  if (inHouse.length === 0) return { team: -1, stones: [], points: 0 };
  const scoringTeam = inHouse[0].stone.team;
  const counting = [];
  for (const entry of inHouse) {
    if (entry.stone.team !== scoringTeam) break;
    counting.push(entry.stone);
  }
  return { team: scoringTeam, stones: counting, points: counting.length };
}

// Score one finished end. Returns who scored and how many; a blank end
// (nobody in the house) scores nothing and the hammer stays put.
export function scoreEnd(stones) {
  const result = countingStones(stones);
  if (result.points === 0) {
    return { scoringTeam: -1, points: 0, blank: true, counting: [] };
  }
  return {
    scoringTeam: result.team,
    points: result.points,
    blank: false,
    counting: result.stones,
  };
}

// Live "shot rock" readout for the HUD: who is counting right now, and how
// many, while the end is still being played.
export function liveCount(stones) {
  const result = countingStones(stones);
  if (result.points === 0) return { team: -1, points: 0, label: 'House is empty' };
  return {
    team: result.team,
    points: result.points,
    label: `Counting ${result.points}`,
  };
}

export function describeEndResult(result, teamNames) {
  if (result.blank) return 'Blank end — no score, hammer stays';
  const name = teamNames[result.scoringTeam];
  return result.points === 1
    ? `${name} scores 1`
    : `${name} scores ${result.points}`;
}

export function isStoneShotRock(stone, stones) {
  const best = closestStone(stones);
  return best !== null && best.id === stone.id;
}

export function houseRadiusForRing(ring) {
  if (ring === 'twelve') return SHEET.houseOuterR;
  if (ring === 'eight') return SHEET.houseMiddleR;
  if (ring === 'four') return SHEET.houseInnerR;
  return SHEET.buttonR;
}
