// HUD and scoreboard: a curling scoreboard grid (ends 1-8 plus total) on the
// left bank, hammer and stones-remaining always visible, and the shot panel
// on the right with weight meter, turn choice and the skip's call.

import { TEAM_NAMES, TEAM_COLOURS, VIEW } from './sheet-geometry.js';
import { ENDS_IN_MATCH, STONES_PER_TEAM, endLabel, hammerLabel, stonesRemaining } from './match-state.js';
import { MIN_RELEASE_SPEED, MAX_RELEASE_SPEED, turnName } from './curl-and-sweep.js';
import { roundRect } from './render-sheet.js';

export function drawHudPanels(ctx, game) {
  drawLeftPanel(ctx, game);
  drawRightPanel(ctx, game);
  if (game.banner) drawBanner(ctx, game.banner);
}

function panelBackground(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(16, 24, 48, 0.82)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 190, 110, 0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

export function drawLeftPanel(ctx, game) {
  const match = game.match;
  panelBackground(ctx, 22, 22, 356, 676);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '800 34px Georgia, serif';
  ctx.fillText('Senja Sheet', 44, 68);
  ctx.fillStyle = '#cfe3f5';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('Curling on a frozen lake at dusk', 44, 92);

  // End, hammer and whose stone it is: the three facts a judge looks for.
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 25px system-ui, sans-serif';
  ctx.fillText(endLabel(match), 44, 138);
  ctx.fillStyle = TEAM_COLOURS[match.hammerTeam];
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(`🔨 ${hammerLabel(match)}`, 44, 168);
  const turnTeam = game.currentTeam;
  if (turnTeam >= 0 && game.phase !== 'matchover') {
    ctx.fillStyle = TEAM_COLOURS[turnTeam];
    ctx.font = '700 19px system-ui, sans-serif';
    ctx.fillText(`${TEAM_NAMES[turnTeam]} to throw`, 44, 196);
  }
  if (game.liveLabel) {
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.fillText(game.liveLabel, 44, 224);
  }

  drawScoreboardGrid(ctx, match, 44, 248);
  drawHouseLegend(ctx, 44, 362);
  drawStonesRemaining(ctx, match, 44, 470);
  drawMatchTotals(ctx, match, 44, 560);
  ctx.restore();
}

export function drawScoreboardGrid(ctx, match, x, y) {
  const colW = 28;
  const rowH = 34;
  ctx.save();
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fc3e0';
  ctx.fillText('END', x + 24, y + 4);
  for (let end = 1; end <= ENDS_IN_MATCH; end++) {
    ctx.fillStyle = end === match.end && !match.extraEnd ? '#ffd98a' : '#9fc3e0';
    ctx.fillText(String(end), x + 62 + (end - 1) * colW, y + 4);
  }
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('TOT', x + 62 + ENDS_IN_MATCH * colW + 8, y + 4);

  for (let team = 0; team < 2; team++) {
    const rowY = y + 16 + team * rowH;
    ctx.fillStyle = team % 2 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
    roundRect(ctx, x - 6, rowY, 54 + ENDS_IN_MATCH * colW + 40, rowH - 4, 7);
    ctx.fill();
    ctx.fillStyle = TEAM_COLOURS[team];
    ctx.beginPath();
    ctx.arc(x + 8, rowY + 15, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(TEAM_NAMES[team].slice(0, 3).toUpperCase(), x + 20, rowY + 20);
    ctx.textAlign = 'center';
    ctx.font = '800 17px system-ui, sans-serif';
    for (let end = 0; end < ENDS_IN_MATCH; end++) {
      const row = match.endScores[end];
      const value = row ? (team === 0 ? row.senja : row.fajar) : null;
      ctx.fillStyle = value > 0 ? '#ffffff' : 'rgba(200,220,240,0.55)';
      ctx.fillText(value === null ? '·' : String(value), x + 62 + end * colW, rowY + 21);
    }
    ctx.fillStyle = '#ffd98a';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText(String(match.totals[team]), x + 68 + ENDS_IN_MATCH * colW, rowY + 22);
  }
  ctx.restore();
}

export function drawHouseLegend(ctx, x, y) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('Reading the house', x, y);
  ctx.fillStyle = 'rgba(225,238,250,0.92)';
  ctx.font = '600 14.5px system-ui, sans-serif';
  const lines = [
    'Dashed gold ring = counting stones',
    'Closest to the button scores the end',
    'Hammer throws last — plan for two',
    'Blank end keeps the hammer',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x, y + 26 + i * 22));
  ctx.restore();
}

export function drawStonesRemaining(ctx, match, x, y) {
  ctx.save();
  ctx.fillStyle = '#cfe3f5';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Stones left this end', x, y);
  for (let team = 0; team < 2; team++) {
    const rowY = y + 24 + team * 34;
    ctx.fillStyle = TEAM_COLOURS[team];
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(TEAM_NAMES[team], x, rowY + 5);
    if (match.hammerTeam === team) {
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText('🔨', x + 56, rowY + 5);
    }
    const left = stonesRemaining(match, team);
    for (let i = 0; i < STONES_PER_TEAM; i++) {
      ctx.beginPath();
      ctx.arc(x + 96 + i * 27, rowY, 10.5, 0, Math.PI * 2);
      if (i < left) {
        ctx.fillStyle = TEAM_COLOURS[team];
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(180,205,230,0.4)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

export function drawMatchTotals(ctx, match, x, y) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fc3e0';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('MATCH SCORE', x, y);
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillStyle = TEAM_COLOURS[0];
  ctx.fillText(`${TEAM_NAMES[0]} ${match.totals[0]}`, x, y + 44);
  ctx.fillStyle = TEAM_COLOURS[1];
  ctx.fillText(`${TEAM_NAMES[1]} ${match.totals[1]}`, x + 180, y + 44);
  ctx.fillStyle = 'rgba(207,227,245,0.8)';
  ctx.font = '600 13.5px system-ui, sans-serif';
  ctx.fillText(match.mode === 'local2p' ? 'Local 2-player match' :
    `Vs AI skip · ${match.difficulty === 'championship' ? 'Championship' : 'Club'} level`, x, y + 72);
  ctx.restore();
}

export function drawRightPanel(ctx, game) {
  panelBackground(ctx, 902, 22, 356, 676);
  ctx.save();
  ctx.textAlign = 'left';
  const x = 926;
  ctx.fillStyle = '#ffd98a';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('The Shot', x, 62);

  if (game.skipCall) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px system-ui, sans-serif';
    wrapText(ctx, `Skip's call: ${game.skipCall}`, x, 94, 310, 24);
  }

  drawWeightMeter(ctx, game.aim, x, 168);
  drawTurnIndicator(ctx, game.aim, x, 262);
  drawSweepIndicator(ctx, game, x, 362);
  drawControlsHelp(ctx, x, 452);
  ctx.restore();
}

export function drawWeightMeter(ctx, aim, x, y) {
  const w = 308;
  const t = (aim.speed - MIN_RELEASE_SPEED) / (MAX_RELEASE_SPEED - MIN_RELEASE_SPEED);
  ctx.save();
  ctx.fillStyle = '#cfe3f5';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WEIGHT', x, y);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText(gameShotName(aim.speed), x + 84, y);
  // Gradient track: guard green, draw gold, take-out coral.
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#3fae7a');
  grad.addColorStop(0.38, '#ffc233');
  grad.addColorStop(0.72, '#ff7a47');
  grad.addColorStop(1, '#e2483a');
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x, y + 14, w, 22, 11);
  ctx.fill();
  ctx.fillStyle = grad;
  roundRect(ctx, x, y + 14, Math.max(22, w * t), 22, 11);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + w * t, y + 25, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#22314f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#9fc3e0';
  ctx.font = '700 12.5px system-ui, sans-serif';
  ctx.fillText('GUARD', x, y + 56);
  ctx.textAlign = 'center';
  ctx.fillText('DRAW', x + w * 0.28, y + 56);
  ctx.fillText('TAKE-OUT', x + w * 0.63, y + 56);
  ctx.textAlign = 'right';
  ctx.fillText('PEEL', x + w, y + 56);
  ctx.restore();
}

function gameShotName(speed) {
  if (speed < 5.6) return 'Guard weight';
  if (speed < 6.9) return 'Draw weight';
  if (speed < 8.0) return 'Firm draw / raise';
  if (speed < 9.6) return 'Take-out weight';
  return 'Peel weight';
}

export function drawTurnIndicator(ctx, aim, x, y) {
  ctx.save();
  ctx.fillStyle = '#cfe3f5';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CURL', x, y);
  for (const turn of [-1, 1]) {
    const boxX = turn < 0 ? x : x + 158;
    const active = aim.turn === turn;
    ctx.fillStyle = active ? 'rgba(255, 194, 51, 0.9)' : 'rgba(255,255,255,0.1)';
    roundRect(ctx, boxX, y + 12, 150, 44, 10);
    ctx.fill();
    ctx.fillStyle = active ? '#22314f' : '#cfe3f5';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(turn < 0 ? '◀ Out-turn' : 'In-turn ▶', boxX + 75, y + 32);
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText(turn < 0 ? 'curls left · A' : 'curls right · D', boxX + 75, y + 49);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(207,227,245,0.85)';
  ctx.font = '600 13.5px system-ui, sans-serif';
  ctx.fillText(turnName(aim.turn), x, y + 80);
  ctx.restore();
}

export function drawSweepIndicator(ctx, game, x, y) {
  ctx.save();
  ctx.textAlign = 'left';
  const active = game.sweepingNow;
  ctx.fillStyle = active ? 'rgba(120, 220, 255, 0.92)' : 'rgba(255,255,255,0.1)';
  roundRect(ctx, x, y, 308, 52, 12);
  ctx.fill();
  ctx.fillStyle = active ? '#12314a' : '#cfe3f5';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText(active ? '🧹 SWEEPING! Bending…' : '🧹 Hold SPACE to sweep', x + 16, y + 33);
  ctx.restore();
}

export function drawControlsHelp(ctx, x, y) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText('How to play', x, y);
  ctx.fillStyle = 'rgba(225,238,250,0.92)';
  ctx.font = '600 14.5px system-ui, sans-serif';
  const lines = [
    'Mouse — aim at the skip\'s broom',
    'W / S or wheel — shot weight',
    'A / D — out-turn / in-turn curl',
    'Click or Enter — deliver the stone',
    'Hold SPACE — sweep: longer + bend',
    'M — mute · R — restart match',
    '',
    'Guards are protected early (FGZ).',
    'Extra end if the match is tied.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x, y + 28 + i * 22));
  ctx.restore();
}

export function drawBanner(ctx, text) {
  ctx.save();
  ctx.font = '900 23px system-ui, sans-serif';
  const w = Math.min(500, ctx.measureText(text).width + 48);
  const x = (VIEW.width - w) / 2;
  ctx.fillStyle = 'rgba(16, 24, 48, 0.88)';
  roundRect(ctx, x, 636, w, 56, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 190, 110, 0.6)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, 674);
  ctx.restore();
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}
