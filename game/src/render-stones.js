// Rendering stones, the aim ghost, the predicted curl path and the two
// sweepers scrubbing ahead of a sliding stone. Stones are dark granite with
// a bright team handle so coral versus gold reads instantly from above.

import {
  SHEET, TEAM_COLOURS, TEAM_DARK, sheetXToPixel, sheetYToPixel,
  pixelsPerSheetUnitX,
} from './sheet-geometry.js';
import { roundRect } from './render-sheet.js';

export function stonePixelRadius() {
  return SHEET.stoneR * pixelsPerSheetUnitX();
}

export function drawStone(ctx, stone, options = {}) {
  const px = sheetXToPixel(stone.x);
  const py = sheetYToPixel(stone.y);
  const r = stonePixelRadius();
  ctx.save();
  if (options.ghost) ctx.globalAlpha = 0.55;

  // Soft shadow on the ice.
  ctx.fillStyle = 'rgba(15, 45, 75, 0.35)';
  ctx.beginPath();
  ctx.ellipse(px + 3, py + 5, r * 0.95, r * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Granite body with a polished rim.
  const body = ctx.createRadialGradient(px - r * 0.35, py - r * 0.4, r * 0.15, px, py, r);
  body.addColorStop(0, '#7d8a99');
  body.addColorStop(0.55, '#46525f');
  body.addColorStop(1, '#232c36');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(px, py, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240, 248, 255, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Team-coloured top cap and handle, rotating with the stone's turn.
  ctx.fillStyle = TEAM_COLOURS[stone.team];
  ctx.beginPath();
  ctx.arc(px, py, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = TEAM_DARK[stone.team];
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.translate(px, py);
  ctx.rotate(stone.angle || 0);
  ctx.fillStyle = TEAM_DARK[stone.team];
  roundRect(ctx, -r * 0.52, -r * 0.16, r * 1.04, r * 0.32, r * 0.16);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(r * 0.38, 0, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (options.counting) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 230, 130, 0.95)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(px, py, r + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawAllStones(ctx, stones, countingIds = new Set()) {
  const sorted = [...stones].filter((s) => !s.removed).sort((a, b) => a.y - b.y);
  for (const stone of sorted) {
    drawStone(ctx, stone, { counting: countingIds.has(stone.id) });
  }
}

// Dotted predicted path: the bend the curl will make, ending in a ghost
// stone where the delivery should come to rest.
export function drawPredictedPath(ctx, prediction, team) {
  if (!prediction || prediction.path.length < 2) return;
  ctx.save();
  prediction.path.forEach((point, i) => {
    if (i % 2 === 1) return;
    const px = sheetXToPixel(point.x);
    const py = sheetYToPixel(point.y);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#173a5e';
    ctx.beginPath();
    ctx.arc(px, py, 3.4, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.strokeStyle = TEAM_COLOURS[team];
  ctx.lineWidth = 2.4;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.arc(sheetXToPixel(prediction.restX), sheetYToPixel(prediction.restY),
    stonePixelRadius(), 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (prediction.firstContact) {
    const cx = sheetXToPixel(prediction.firstContact.x);
    const cy = sheetYToPixel(prediction.firstContact.y);
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 9); ctx.lineTo(cx + 9, cy + 9);
    ctx.moveTo(cx + 9, cy - 9); ctx.lineTo(cx - 9, cy + 9);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawAimTarget(ctx, aim, team) {
  const px = sheetXToPixel(aim.targetX);
  const py = sheetYToPixel(aim.targetY);
  ctx.save();
  ctx.strokeStyle = TEAM_COLOURS[team];
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(px, py, 13, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(px - 19, py); ctx.lineTo(px - 7, py);
  ctx.moveTo(px + 7, py); ctx.lineTo(px + 19, py);
  ctx.moveTo(px, py - 19); ctx.lineTo(px, py - 7);
  ctx.moveTo(px, py + 7); ctx.lineTo(px, py + 19);
  ctx.stroke();
  // Broom held by the skip at the target, the classic aiming point.
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(px + 16, py + 26);
  ctx.lineTo(px + 4, py + 4);
  ctx.stroke();
  ctx.fillStyle = TEAM_COLOURS[team];
  roundRect(ctx, px - 4, py - 2, 18, 8, 3);
  ctx.fill();
  ctx.restore();
}

// Two sweepers scrubbing just ahead of the stone, brushes blurred by motion,
// team scarves flying. Drawn top-down as hooded figures with brush heads.
export function drawSweepers(ctx, stone, time, team) {
  if (!stone) return;
  const speed = Math.hypot(stone.vx, stone.vy);
  const dirX = speed > 0.1 ? stone.vx / speed : 0;
  const dirY = speed > 0.1 ? stone.vy / speed : 1;
  const aheadX = stone.x + dirX * 0.95;
  const aheadY = stone.y + dirY * 0.95;
  const perpX = -dirY;
  const perpY = dirX;
  for (const side of [-1, 1]) {
    const scrub = Math.sin(time * 22 + side * 2.1) * 0.22;
    const brushX = aheadX + perpX * side * 0.38 + dirX * scrub;
    const brushY = aheadY + perpY * side * 0.38 + dirY * scrub;
    const bodyX = aheadX + perpX * side * 1.25 - dirX * 0.75;
    const bodyY = aheadY + perpY * side * 1.25 - dirY * 0.75;
    drawOneSweeper(ctx, bodyX, bodyY, brushX, brushY, team, side, time);
  }
}

function drawOneSweeper(ctx, bodyX, bodyY, brushX, brushY, team, side, time) {
  const bx = sheetXToPixel(bodyX);
  const by = sheetYToPixel(bodyY);
  const hx = sheetXToPixel(brushX);
  const hy = sheetYToPixel(brushY);
  ctx.save();
  // Brush handle.
  ctx.strokeStyle = '#7a5636';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  // Brush head, wide and bright so the scrubbing reads at thumbnail size.
  ctx.strokeStyle = '#f2f7fa';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(hx - 16, hy + side * 3);
  ctx.lineTo(hx + 16, hy - side * 3);
  ctx.stroke();
  ctx.strokeStyle = TEAM_COLOURS[team];
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(hx - 16, hy + side * 3 - 4);
  ctx.lineTo(hx + 16, hy - side * 3 - 4);
  ctx.stroke();
  // Hooded parka body from above, with a team scarf.
  ctx.fillStyle = 'rgba(15, 45, 75, 0.35)';
  ctx.beginPath();
  ctx.ellipse(bx + 3, by + 5, 17, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  const coat = ctx.createRadialGradient(bx - 5, by - 6, 3, bx, by, 19);
  coat.addColorStop(0, team === 0 ? '#8a3b4d' : '#7a5a24');
  coat.addColorStop(1, '#2c2f4a');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.arc(bx, by, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(bx, by - 3, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = TEAM_COLOURS[team];
  ctx.beginPath();
  ctx.arc(bx, by - 5, 8.5, Math.PI, Math.PI * 2);
  ctx.fill();
  const scarfWave = Math.sin(time * 9 + side) * 4;
  ctx.strokeStyle = TEAM_COLOURS[team];
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(bx, by + 8);
  ctx.quadraticCurveTo(bx + side * 14, by + 16 + scarfWave, bx + side * 22, by + 26);
  ctx.stroke();
  ctx.restore();
}

// The deliverer sliding out of the hack behind the stone at release.
export function drawDeliverer(ctx, stone, team, time) {
  if (!stone) return;
  const bx = sheetXToPixel(stone.x + 0.55);
  const by = sheetYToPixel(stone.y - 1.15);
  ctx.save();
  ctx.strokeStyle = '#7a5636';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(sheetXToPixel(stone.x + 0.3), sheetYToPixel(stone.y - 0.4));
  ctx.stroke();
  ctx.fillStyle = '#2c2f4a';
  ctx.beginPath();
  ctx.arc(bx, by, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(bx, by - 3, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = TEAM_COLOURS[team];
  ctx.beginPath();
  ctx.arc(bx, by - 5, 8, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
