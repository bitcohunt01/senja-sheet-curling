// Rendering the rink: a frozen lake at dusk. Deep teal ice, warm lanterns
// along both banks, snow drifts, pine silhouettes and a coral-gold house
// painted under the surface, seen from directly above.

import {
  SHEET, VIEW, sheetXToPixel, sheetYToPixel, pixelsPerSheetUnitX,
  pixelsPerSheetUnitY, seededRandom,
} from './sheet-geometry.js';

const pebbleDots = buildPebbleTexture();
const snowSpecks = buildSnowSpecks();
const pineTrees = buildPineSilhouettes();

export function drawDuskLake(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#2b2a55');
  sky.addColorStop(0.35, '#4a3568');
  sky.addColorStop(0.62, '#8a4a63');
  sky.addColorStop(1, '#1d2c4e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Low sun glow behind the house end of the lake.
  const sun = ctx.createRadialGradient(640, 60, 10, 640, 60, 520);
  sun.addColorStop(0, 'rgba(255, 170, 90, 0.55)');
  sun.addColorStop(0.4, 'rgba(255, 120, 80, 0.18)');
  sun.addColorStop(1, 'rgba(255, 120, 80, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  drawPineSilhouettes(ctx);
  drawSnowBanks(ctx, time);
}

function buildPineSilhouettes() {
  const random = seededRandom(712367);
  const trees = [];
  for (let i = 0; i < 46; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    trees.push({
      x: 640 + side * (300 + random() * 330),
      y: random() * VIEW.height,
      h: 34 + random() * 58,
      lean: (random() - 0.5) * 6,
    });
  }
  return trees;
}

function drawPineSilhouettes(ctx) {
  ctx.fillStyle = 'rgba(18, 26, 48, 0.75)';
  for (const tree of pineTrees) {
    const w = tree.h * 0.42;
    ctx.beginPath();
    ctx.moveTo(tree.x + tree.lean, tree.y - tree.h);
    ctx.lineTo(tree.x - w / 2, tree.y);
    ctx.lineTo(tree.x + w / 2, tree.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(tree.x - 2, tree.y, 4, 8);
  }
}

function buildSnowSpecks() {
  const random = seededRandom(4451);
  const specks = [];
  for (let i = 0; i < 260; i++) {
    specks.push({ x: random() * VIEW.width, y: random() * VIEW.height, r: 0.8 + random() * 1.8 });
  }
  return specks;
}

function drawSnowBanks(ctx, time) {
  // Snowy banks hugging both sides of the sheet.
  for (const side of [-1, 1]) {
    const innerX = 640 + side * 212;
    const outerX = 640 + side * 300;
    const grad = ctx.createLinearGradient(innerX, 0, outerX, 0);
    grad.addColorStop(0, 'rgba(226, 238, 250, 0.95)');
    grad.addColorStop(1, 'rgba(150, 170, 205, 0.25)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(innerX, 0);
    for (let y = 0; y <= VIEW.height; y += 36) {
      ctx.lineTo(innerX + side * (10 + 14 * Math.sin(y * 0.021 + side)), y);
    }
    ctx.lineTo(outerX, VIEW.height);
    ctx.lineTo(outerX, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (const speck of snowSpecks) {
    const drift = Math.sin(time * 0.4 + speck.y * 0.05) * 3;
    ctx.beginPath();
    ctx.arc(speck.x + drift, speck.y, speck.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function buildPebbleTexture() {
  const random = seededRandom(90210);
  const dots = [];
  for (let i = 0; i < 900; i++) {
    dots.push({
      x: (random() * 2 - 1) * SHEET.halfWidth,
      y: random() * SHEET.sheetTopY,
      r: 0.6 + random() * 1.3,
      light: random() > 0.5,
    });
  }
  return dots;
}

export function drawIceSheet(ctx) {
  const left = sheetXToPixel(-SHEET.halfWidth);
  const right = sheetXToPixel(SHEET.halfWidth);
  const top = sheetYToPixel(SHEET.sheetTopY);
  const bottom = sheetYToPixel(SHEET.sheetBottomY);

  // Boardwalk edge and shadow so the sheet sits on the lake.
  ctx.fillStyle = 'rgba(10, 16, 34, 0.55)';
  roundRect(ctx, left - 16, top - 10, right - left + 32, bottom - top + 22, 18);
  ctx.fill();
  ctx.fillStyle = '#5d4232';
  roundRect(ctx, left - 11, top - 6, right - left + 22, bottom - top + 14, 14);
  ctx.fill();

  const ice = ctx.createLinearGradient(0, top, 0, bottom);
  ice.addColorStop(0, '#bfe6ef');
  ice.addColorStop(0.25, '#8fd0e2');
  ice.addColorStop(0.65, '#6fb6d4');
  ice.addColorStop(1, '#4f97bd');
  ctx.fillStyle = ice;
  roundRect(ctx, left, top, right - left, bottom - top, 8);
  ctx.fill();

  // Pebbled ice texture.
  for (const dot of pebbleDots) {
    ctx.fillStyle = dot.light ? 'rgba(255,255,255,0.35)' : 'rgba(40,110,150,0.22)';
    ctx.beginPath();
    ctx.arc(sheetXToPixel(dot.x), sheetYToPixel(dot.y), dot.r, 0, Math.PI * 2);
    ctx.fill();
  }

  drawHouse(ctx);
  drawSheetLines(ctx);
  drawHack(ctx);
}

export function drawHouse(ctx) {
  const cx = sheetXToPixel(SHEET.centreX);
  const cy = sheetYToPixel(SHEET.teeY);
  const rx = pixelsPerSheetUnitX();
  const ry = pixelsPerSheetUnitY();
  const rings = [
    [SHEET.houseOuterR, '#e2483a'],   // 12-foot coral ring
    [SHEET.houseMiddleR, '#f4f8fb'],  // 8-foot white ring
    [SHEET.houseInnerR, '#1f7fa8'],   // 4-foot deep teal ring
    [SHEET.buttonR, '#ffc233'],       // gold button
  ];
  for (const [radius, colour] of rings) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius * rx, radius * ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(20, 50, 80, 0.35)';
  ctx.lineWidth = 1.5;
  for (const [radius] of rings) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius * rx, radius * ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawSheetLines(ctx) {
  const left = sheetXToPixel(-SHEET.halfWidth);
  const right = sheetXToPixel(SHEET.halfWidth);
  const line = (y, colour, width) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(left, sheetYToPixel(y));
    ctx.lineTo(right, sheetYToPixel(y));
    ctx.stroke();
  };
  line(SHEET.farHogY, '#d63a2e', 5);            // far hog line
  line(SHEET.nearHogY, '#d63a2e', 5);           // near hog line
  line(SHEET.teeY, 'rgba(30, 70, 110, 0.55)', 2);   // tee line
  line(SHEET.backY, 'rgba(30, 70, 110, 0.7)', 3);   // back line

  // Centre line, dashed, the line every draw is judged against.
  ctx.strokeStyle = 'rgba(30, 70, 110, 0.4)';
  ctx.lineWidth = 2;
  ctx.setLineDash([9, 8]);
  ctx.beginPath();
  ctx.moveTo(sheetXToPixel(0), sheetYToPixel(SHEET.sheetBottomY));
  ctx.lineTo(sheetXToPixel(0), sheetYToPixel(SHEET.sheetTopY));
  ctx.stroke();
  ctx.setLineDash([]);

  // Side lines.
  ctx.strokeStyle = 'rgba(240, 250, 255, 0.8)';
  ctx.lineWidth = 3;
  ctx.strokeRect(left, sheetYToPixel(SHEET.sheetTopY),
    right - left, sheetYToPixel(SHEET.sheetBottomY) - sheetYToPixel(SHEET.sheetTopY));

  // Tiny line labels a skip would recognise.
  ctx.fillStyle = 'rgba(20, 55, 90, 0.75)';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HOG LINE', left + 6, sheetYToPixel(SHEET.farHogY) - 6);
  ctx.fillText('TEE LINE', left + 6, sheetYToPixel(SHEET.teeY) - 6);
  ctx.fillText('BACK LINE', left + 6, sheetYToPixel(SHEET.backY) - 6);
}

export function drawHack(ctx) {
  const cx = sheetXToPixel(0);
  const cy = sheetYToPixel(SHEET.hackY);
  ctx.fillStyle = '#33465e';
  roundRect(ctx, cx - 26, cy - 7, 52, 14, 5);
  ctx.fill();
  ctx.fillStyle = '#e8f2f8';
  roundRect(ctx, cx - 20, cy - 3, 14, 6, 3);
  ctx.fill();
  roundRect(ctx, cx + 6, cy - 3, 14, 6, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(20, 55, 90, 0.8)';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HACK', cx, cy + 24);
}

export function drawLanterns(ctx, time) {
  const left = sheetXToPixel(-SHEET.halfWidth) - 34;
  const right = sheetXToPixel(SHEET.halfWidth) + 34;
  for (let i = 0; i < 7; i++) {
    const y = 58 + i * 102;
    drawOneLantern(ctx, left, y, time, i);
    drawOneLantern(ctx, right, y + 30, time, i + 3);
  }
}

function drawOneLantern(ctx, x, y, time, phase) {
  const flicker = 0.82 + 0.18 * Math.sin(time * 7 + phase * 1.7);
  const glow = ctx.createRadialGradient(x, y, 2, x, y, 56 * flicker);
  glow.addColorStop(0, 'rgba(255, 196, 96, 0.85)');
  glow.addColorStop(0.35, 'rgba(255, 150, 64, 0.32)');
  glow.addColorStop(1, 'rgba(255, 140, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 56 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a20';
  roundRect(ctx, x - 7, y - 11, 14, 22, 4);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  roundRect(ctx, x - 4.5, y - 7, 9, 14, 3);
  ctx.fill();
  ctx.fillStyle = '#2c1f18';
  ctx.fillRect(x - 1.5, y + 11, 3, 16);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
