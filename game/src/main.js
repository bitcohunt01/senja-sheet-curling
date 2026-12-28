// Senja Sheet — main game loop. Eight ends of curling on a frozen lake at
// dusk: aim at the skip's broom, choose weight and curl, deliver, then sweep
// to bend the line home. Play the AI skip (Club or Championship) or a friend
// on the same keyboard.

import { SHEET, VIEW, TEAM_NAMES, TEAM_COLOURS, pixelToSheetX, pixelToSheetY, stoneIsInFreeGuardZone } from './sheet-geometry.js';
import { createMatch, teamToThrow, recordStoneThrown, isEndComplete, finishEnd, advanceToNextEnd } from './match-state.js';
import { createStone, releaseStone, stepStones, removeOutOfPlayStones, stoneSpeed } from './stone-physics.js';
import { anyStoneMoving } from './collision-resolver.js';
import { countingStones, liveCount, describeEndResult } from './scoring-ends.js';
import { planAiShot, applyAiExecutionError } from './ai-skip-planner.js';
import { createAimState, moveAimTarget, adjustWeight, setTurn, resetWeightForNextStone, predictShotPath, aimAngleFromTarget, currentShotCall } from './aim-and-weight-input.js';
import { createBrushTrail, layBrushMark, kickUpSpray, updateBrushTrail, drawBrushTrail } from './brush-trail.js';
import { drawDuskLake, drawIceSheet, drawLanterns, roundRect } from './render-sheet.js';
import { drawAllStones, drawStone, drawPredictedPath, drawAimTarget, drawSweepers, drawDeliverer } from './render-stones.js';
import { drawHudPanels } from './render-hud-scoreboard.js';
import { createSoundSynth, ensureAudio, setRumbleLevel, setSweepLevel, playStoneClick, playReleaseWhoosh, playEndCheer, toggleMute } from './sound-synth.js';
import { parseShotQuery, buildShotScene } from './shot-scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

export function createGame() {
  return {
    match: createMatch({ mode: 'ai', difficulty: 'club' }),
    aim: createAimState(),
    trail: createBrushTrail(),
    sound: createSoundSynth(),
    phase: 'title',           // title | aim | sliding | endsummary | matchover
    currentTeam: 0,
    movingStone: null,
    sweepingNow: false,
    sweepHeld: false,
    skipCall: 'Draw to the button',
    liveLabel: 'House is empty',
    banner: '',
    time: 2.5,
    aiTimer: 0,
    summaryTimer: 0,
    touchedAnother: false,
    preShotSnapshot: null,
    preShotThrownTotal: 0,
    frozenShot: false,
    prediction: null,
  };
}

const game = createGame();
const shotQuery = parseShotQuery(window.location.search);
if (shotQuery) buildShotScene(game, shotQuery.shot, shotQuery.seed);

export function startMatch(mode, difficulty) {
  game.match = createMatch({ mode, difficulty });
  game.trail = createBrushTrail();
  game.phase = 'aim';
  game.banner = '';
  beginTurn();
}

export function beginTurn() {
  game.currentTeam = teamToThrow(game.match);
  resetWeightForNextStone(game.aim);
  game.movingStone = null;
  game.sweepingNow = false;
  updateLiveLabel();
  const aiTurn = isAiTurn();
  game.skipCall = aiTurn
    ? 'Fajar skip is reading the house…'
    : suggestPlayerCall();
  game.aiTimer = aiTurn ? 1.15 : 0;
  announce(`${game.match.message}. ${TEAM_NAMES[game.currentTeam]} to throw.`);
}

export function isAiTurn() {
  return game.match.mode === 'ai' && game.currentTeam === 1 && game.phase === 'aim';
}

function suggestPlayerCall() {
  const counting = countingStones(game.match.stones);
  if (counting.points === 0) return 'Draw to the button';
  if (counting.team === game.currentTeam) return 'Guard your counting stone, or draw another in';
  return 'Take out their shot rock, or draw around the guard';
}

export function deliverCurrentStone(plan) {
  const team = game.currentTeam;
  game.preShotSnapshot = game.match.stones.map((s) => ({ stone: s, x: s.x, y: s.y, removed: s.removed }));
  game.preShotThrownTotal = game.match.stonesThrown[0] + game.match.stonesThrown[1];
  const stone = createStone(team, SHEET.centreX, SHEET.hackY);
  releaseStone(stone, plan.aimAngle, plan.speed, plan.turn);
  game.match.stones.push(stone);
  recordStoneThrown(game.match, team);
  game.movingStone = stone;
  game.touchedAnother = false;
  game.phase = 'sliding';
  game.banner = '';
  ensureAudio(game.sound);
  playReleaseWhoosh(game.sound);
}

export function playerDeliver() {
  if (game.phase !== 'aim' || isAiTurn()) return;
  deliverCurrentStone({
    aimAngle: aimAngleFromTarget(game.aim),
    speed: game.aim.speed,
    turn: game.aim.turn,
  });
}

export function aiDeliver() {
  const plan = planAiShot(game.match, game.currentTeam);
  const executed = applyAiExecutionError(plan, game.match.difficulty, Math.random);
  game.skipCall = `Fajar skip calls: ${plan.call}`;
  game.aim.turn = executed.turn;
  game.aim.speed = executed.speed;
  deliverCurrentStone(executed);
}

function aiWantsToSweep() {
  const stone = game.movingStone;
  if (!stone || game.match.mode !== 'ai' || stone.team !== 1) return false;
  // The rival sweepers work a draw that is dying short of the house.
  return stoneSpeed(stone) < 2.4 && stone.y > SHEET.farHogY - 2 && stone.y < SHEET.teeY;
}

export function updateGame(dt) {
  if (game.frozenShot) return;
  game.time += dt;
  updateBrushTrail(game.trail, dt, game.time);

  if (game.phase === 'aim' && isAiTurn()) {
    game.aiTimer -= dt;
    if (game.aiTimer <= 0) aiDeliver();
  }

  if (game.phase === 'sliding') {
    const stone = game.movingStone;
    game.sweepingNow = Boolean(stone && stoneSpeed(stone) > 0.25
      && (game.sweepHeld || aiWantsToSweep()));
    const subSteps = 3;
    for (let i = 0; i < subSteps; i++) {
      const result = stepStones(game.match.stones, dt / subSteps, stone, game.sweepingNow);
      if (result.hardestImpact > 0.35) {
        game.touchedAnother = true;
        playStoneClick(game.sound, result.hardestImpact);
      }
    }
    if (stone && stoneSpeed(stone) > 0.3) {
      const dirY = stone.vy / Math.max(stoneSpeed(stone), 0.001);
      layBrushMark(game.trail, stone.x, stone.y + dirY * 0.8,
        game.sweepingNow ? 1 : 0.35, game.time);
      if (game.sweepingNow) kickUpSpray(game.trail, stone.x, stone.y + 0.8, Math.random);
    }
    setRumbleLevel(game.sound, stone ? stoneSpeed(stone) : 0);
    setSweepLevel(game.sound, game.sweepingNow);
    if (!anyStoneMoving(game.match.stones)) settleShot();
  } else {
    game.sweepingNow = false;
    setRumbleLevel(game.sound, 0);
    setSweepLevel(game.sound, false);
  }

  if (game.phase === 'endsummary') {
    game.summaryTimer -= dt;
    if (game.summaryTimer <= 0) continueAfterEnd();
  }
}

export function settleShot() {
  const stone = game.movingStone;
  removeOutOfPlayStones(game.match.stones, stone, game.touchedAnother);
  const fgzMessage = enforceFreeGuardZone(stone);
  game.movingStone = null;
  game.sweepingNow = false;
  updateLiveLabel();
  if (fgzMessage) game.banner = fgzMessage;
  if (isEndComplete(game.match)) {
    const result = finishEnd(game.match);
    game.phase = 'endsummary';
    game.summaryTimer = 3.4;
    game.banner = `${describeEndResult(result, TEAM_NAMES)} · Senja ${game.match.totals[0]} — ${game.match.totals[1]} Fajar`;
    game.skipCall = result.blank ? 'Blank end — hammer stays put' : 'End complete';
    playEndCheer(game.sound, result.points >= 3);
    announce(game.banner);
  } else {
    game.phase = 'aim';
    beginTurn();
    if (fgzMessage) game.banner = fgzMessage;
  }
}

// Free-guard zone: before the fifth stone of the end, an opponent guard in
// front of the house may not be removed. Break it and the stones are
// restored and the delivered stone is taken out of play.
export function enforceFreeGuardZone(deliveredStone) {
  if (!game.preShotSnapshot || game.preShotThrownTotal >= 4) return '';
  const violated = game.preShotSnapshot.some((entry) =>
    entry.stone.team !== deliveredStone.team
    && !entry.removed
    && stoneIsInFreeGuardZone({ x: entry.x, y: entry.y })
    && entry.stone.removed);
  if (!violated) return '';
  for (const entry of game.preShotSnapshot) {
    entry.stone.x = entry.x;
    entry.stone.y = entry.y;
    entry.stone.vx = 0;
    entry.stone.vy = 0;
    entry.stone.removed = entry.removed;
  }
  deliveredStone.removed = true;
  return 'Free-guard zone! Guard restored, stone removed';
}

export function continueAfterEnd() {
  const continues = advanceToNextEnd(game.match);
  game.trail = createBrushTrail();
  if (!continues) {
    game.phase = 'matchover';
    game.currentTeam = -1;
    const winner = TEAM_NAMES[game.match.matchWinner];
    game.banner = `${winner} wins ${game.match.totals[0]} — ${game.match.totals[1]} · Press R to play again`;
    game.skipCall = `${winner} takes the lantern cup!`;
    game.liveLabel = `Final: Senja ${game.match.totals[0]} — ${game.match.totals[1]} Fajar`;
    playEndCheer(game.sound, true);
    announce(game.banner);
  } else {
    game.phase = 'aim';
    game.banner = game.match.message;
    beginTurn();
  }
}

function updateLiveLabel() {
  const live = liveCount(game.match.stones);
  game.liveLabel = live.team >= 0
    ? `${TEAM_NAMES[live.team]} counting ${live.points}`
    : 'House is empty';
}

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

export function renderGame() {
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  const offsetX = (canvas.width - VIEW.width * scale) / 2;
  const offsetY = (canvas.height - VIEW.height * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#16233d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);

  drawDuskLake(ctx, game.time);
  drawIceSheet(ctx);
  drawBrushTrail(ctx, game.trail, game.time);

  const counting = countingStones(game.match.stones);
  const countingIds = new Set(counting.stones.map((s) => s.id));
  drawAllStones(ctx, game.match.stones, countingIds);

  if (game.phase === 'aim' && game.currentTeam >= 0) {
    game.prediction = predictShotPath(game.match.stones, game.aim, game.currentTeam);
    drawPredictedPath(ctx, game.prediction, game.currentTeam);
    drawAimTarget(ctx, game.aim, game.currentTeam);
    const waiting = createStone(game.currentTeam, SHEET.centreX, SHEET.hackY);
    waiting.angle = game.aim.turn > 0 ? -0.5 : 0.5;
    drawStone(ctx, waiting, {});
  }
  if (game.movingStone && !game.movingStone.removed) {
    if (game.movingStone.y < 4.2) drawDeliverer(ctx, game.movingStone, game.movingStone.team, game.time);
    if (game.sweepingNow) drawSweepers(ctx, game.movingStone, game.time, game.movingStone.team);
  }
  drawLanterns(ctx, game.time);
  drawHudPanels(ctx, game);
  if (game.phase === 'title') drawTitleOverlay(ctx);
  if (game.phase === 'endsummary') drawEndSummaryOverlay(ctx);
  if (game.phase === 'matchover' && !game.frozenShot) drawMatchOverOverlay(ctx);
  if (game.phase === 'matchover' && game.frozenShot) drawMatchOverOverlay(ctx);
}

const titleButtons = [
  { x: 440, y: 470, w: 400, h: 52, label: '1 · Play vs AI — Club skip', mode: 'ai', difficulty: 'club' },
  { x: 440, y: 534, w: 400, h: 52, label: '2 · Play vs AI — Championship skip', mode: 'ai', difficulty: 'championship' },
  { x: 440, y: 598, w: 400, h: 52, label: '3 · Local 2-player match', mode: 'local2p', difficulty: 'club' },
];

export function drawTitleOverlay(c) {
  c.save();
  c.fillStyle = 'rgba(14, 20, 42, 0.72)';
  c.fillRect(378, 0, 524, VIEW.height);
  c.textAlign = 'center';
  c.fillStyle = '#ffd98a';
  c.font = '900 58px Georgia, serif';
  c.fillText('Senja Sheet', 640, 128);
  c.fillStyle = '#ffe9b0';
  c.font = '700 19px system-ui, sans-serif';
  c.fillText('Curling on a frozen lake at dusk', 640, 162);
  c.fillStyle = '#e6f0fa';
  c.font = '600 17px system-ui, sans-serif';
  const lines = [
    'Eight ends under the lanterns. Coral Senja',
    'against gold Fajar — draw, guard, take out,',
    'and sweep the line home with the hammer.',
    '',
    'Mouse aims · W/S weight · A/D curl',
    'Click delivers · Hold SPACE to sweep',
  ];
  lines.forEach((line, i) => c.fillText(line, 640, 212 + i * 27));
  for (const button of titleButtons) {
    c.fillStyle = 'rgba(255, 150, 80, 0.92)';
    roundRect(c, button.x, button.y, button.w, button.h, 14);
    c.fill();
    c.fillStyle = '#2a1c10';
    c.font = '800 19px system-ui, sans-serif';
    c.fillText(button.label, 640, button.y + 34);
  }
  c.restore();
}

export function drawEndSummaryOverlay(c) {
  const result = game.match.lastEndResult;
  if (!result) return;
  c.save();
  c.fillStyle = 'rgba(16, 24, 48, 0.9)';
  roundRect(c, 430, 250, 420, 190, 20);
  c.fill();
  c.strokeStyle = 'rgba(255,190,110,0.65)';
  c.lineWidth = 2;
  c.stroke();
  c.textAlign = 'center';
  c.fillStyle = '#ffd98a';
  c.font = '900 34px Georgia, serif';
  c.fillText(`End ${game.match.endScores.length} complete`, 640, 310);
  c.fillStyle = '#ffffff';
  c.font = '800 27px system-ui, sans-serif';
  c.fillText(describeEndResult(result, TEAM_NAMES), 640, 356);
  c.fillStyle = '#cfe3f5';
  c.font = '700 20px system-ui, sans-serif';
  c.fillText(`Senja ${game.match.totals[0]} — ${game.match.totals[1]} Fajar`, 640, 392);
  c.font = '600 15px system-ui, sans-serif';
  c.fillText('Next end coming up…', 640, 420);
  c.restore();
}

export function drawMatchOverOverlay(c) {
  const winner = game.match.matchWinner >= 0 ? TEAM_NAMES[game.match.matchWinner] : 'Senja';
  c.save();
  c.fillStyle = 'rgba(16, 24, 48, 0.88)';
  roundRect(c, 415, 218, 450, 250, 22);
  c.fill();
  c.strokeStyle = 'rgba(255,190,110,0.7)';
  c.lineWidth = 2;
  c.stroke();
  c.textAlign = 'center';
  c.fillStyle = '#ffd98a';
  c.font = '900 30px Georgia, serif';
  c.fillText('🏮 Lantern Cup Final 🏮', 640, 278);
  c.fillStyle = TEAM_COLOURS[game.match.matchWinner >= 0 ? game.match.matchWinner : 0];
  c.font = '900 46px system-ui, sans-serif';
  c.fillText(`${winner} wins!`, 640, 336);
  c.fillStyle = '#ffffff';
  c.font = '800 30px system-ui, sans-serif';
  c.fillText(`Senja ${game.match.totals[0]} — ${game.match.totals[1]} Fajar`, 640, 384);
  c.fillStyle = '#cfe3f5';
  c.font = '600 16px system-ui, sans-serif';
  c.fillText('Eight ends under the lanterns · Press R to play again', 640, 424);
  c.restore();
}

function canvasToDesign(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
  const offsetX = (rect.width - VIEW.width * scale) / 2;
  const offsetY = (rect.height - VIEW.height * scale) / 2;
  return {
    x: (event.clientX - rect.left - offsetX) / scale,
    y: (event.clientY - rect.top - offsetY) / scale,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const point = canvasToDesign(event);
  game.aim.mouseX = point.x;
  game.aim.mouseY = point.y;
  if (game.phase === 'aim' && !isAiTurn()) {
    moveAimTarget(game.aim, pixelToSheetX(point.x), pixelToSheetY(point.y));
  }
});

canvas.addEventListener('mousedown', (event) => {
  ensureAudio(game.sound);
  const point = canvasToDesign(event);
  if (game.phase === 'title') {
    const button = titleButtons.find((b) =>
      point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h);
    if (button) startMatch(button.mode, button.difficulty);
    return;
  }
  if (game.phase === 'aim') playerDeliver();
  else if (game.phase === 'sliding') game.sweepHeld = true;
  else if (game.phase === 'endsummary') continueAfterEnd();
});

window.addEventListener('mouseup', () => { game.sweepHeld = false; });
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  if (game.phase === 'aim' && !isAiTurn()) adjustWeight(game.aim, event.deltaY < 0 ? 0.18 : -0.18);
}, { passive: false });

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  ensureAudio(game.sound);
  if (game.phase === 'title') {
    if (key === '1') startMatch('ai', 'club');
    if (key === '2') startMatch('ai', 'championship');
    if (key === '3') startMatch('local2p', 'club');
    return;
  }
  if (key === ' ') { game.sweepHeld = true; event.preventDefault(); }
  if (key === 'a' || key === 'q') setTurn(game.aim, -1);
  if (key === 'd' || key === 'e') setTurn(game.aim, 1);
  if (key === 'w' || key === 'arrowup') adjustWeight(game.aim, 0.18);
  if (key === 's' || key === 'arrowdown') adjustWeight(game.aim, -0.18);
  if (key === 'enter') playerDeliver();
  if (key === 'm') toggleMute(game.sound);
  if (key === 'r') startMatch(game.match.mode, game.match.difficulty);
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ') game.sweepHeld = false;
});

function resizeCanvas() {
  if (game.frozenShot) {
    canvas.width = VIEW.width;
    canvas.height = VIEW.height;
    canvas.style.width = `${VIEW.width}px`;
    canvas.style.height = `${VIEW.height}px`;
    return;
  }
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

let lastTimestamp = performance.now();
function frameLoop(timestamp) {
  const dt = Math.min(0.033, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  updateGame(dt);
  renderGame();
  requestAnimationFrame(frameLoop);
}
requestAnimationFrame(frameLoop);
