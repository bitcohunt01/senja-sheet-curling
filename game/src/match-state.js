// Match state: an 8-end game, 8 stones per team per end thrown alternately,
// hammer (last stone) passing to the team that did not score, staying put on
// a blank end, and an extra end when the match is tied.

import { TEAM_SENJA, TEAM_FAJAR, TEAM_NAMES } from './sheet-geometry.js';
import { scoreEnd } from './scoring-ends.js';

export const ENDS_IN_MATCH = 8;
export const STONES_PER_TEAM = 8;

export function createMatch(options = {}) {
  return {
    mode: options.mode || 'ai',            // 'ai' or 'local2p'
    difficulty: options.difficulty || 'club', // 'club' or 'championship'
    end: 1,
    extraEnd: false,
    hammerTeam: TEAM_FAJAR,                // rival starts with hammer; player chases
    stonesThrown: [0, 0],
    stones: [],                            // stones in play this end
    endScores: [],                         // [{senja, fajar}] per finished end
    totals: [0, 0],
    lastEndResult: null,
    matchWinner: -1,
    message: 'End 1 — Fajar holds the hammer',
  };
}

export function teamToThrow(match) {
  const thrown = match.stonesThrown[0] + match.stonesThrown[1];
  if (thrown >= STONES_PER_TEAM * 2) return -1;
  const firstTeam = 1 - match.hammerTeam;   // non-hammer throws first
  return thrown % 2 === 0 ? firstTeam : match.hammerTeam;
}

export function stonesRemaining(match, team) {
  return STONES_PER_TEAM - match.stonesThrown[team];
}

export function isLastStoneOfEnd(match) {
  return match.stonesThrown[0] + match.stonesThrown[1] === STONES_PER_TEAM * 2 - 1;
}

export function isEndComplete(match) {
  return match.stonesThrown[0] + match.stonesThrown[1] >= STONES_PER_TEAM * 2;
}

export function recordStoneThrown(match, team) {
  match.stonesThrown[team] += 1;
}

// Finish the end: score it, update totals and hammer, decide whether the
// match is over, needs an extra end, or moves on.
export function finishEnd(match) {
  const result = scoreEnd(match.stones);
  const row = { senja: 0, fajar: 0 };
  if (!result.blank) {
    if (result.scoringTeam === TEAM_SENJA) row.senja = result.points;
    else row.fajar = result.points;
    match.totals[result.scoringTeam] += result.points;
    // The team that did not score takes the hammer next end.
    match.hammerTeam = 1 - result.scoringTeam;
  }
  match.endScores.push(row);
  match.lastEndResult = result;
  return result;
}

export function advanceToNextEnd(match) {
  const endsPlayed = match.endScores.length;
  if (endsPlayed >= ENDS_IN_MATCH) {
    if (match.totals[0] === match.totals[1]) {
      match.extraEnd = true;
      match.end = ENDS_IN_MATCH + 1;
      match.message = 'Tied — extra end decides it';
    } else {
      match.matchWinner = match.totals[0] > match.totals[1] ? TEAM_SENJA : TEAM_FAJAR;
      return false;
    }
  } else {
    match.end = endsPlayed + 1;
    match.message = `End ${match.end} — ${TEAM_NAMES[match.hammerTeam]} holds the hammer`;
  }
  match.stones = [];
  match.stonesThrown = [0, 0];
  return true;
}

export function matchIsOver(match) {
  return match.matchWinner >= 0;
}

export function hammerLabel(match) {
  return `Hammer: ${TEAM_NAMES[match.hammerTeam]}`;
}

export function endLabel(match) {
  return match.extraEnd ? 'Extra End' : `End ${match.end} of ${ENDS_IN_MATCH}`;
}
