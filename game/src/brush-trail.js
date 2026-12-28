// Brush trail and ice spray: while sweeping, the brushes scrub a bright
// polished trail into the frost ahead of the stone and kick up fine spray.
// The trail fades slowly, so a screenshot still shows where the sweepers
// worked and how the line bent.

import { sheetXToPixel, sheetYToPixel } from './sheet-geometry.js';

export function createBrushTrail() {
  return { marks: [], spray: [] };
}

export function layBrushMark(trail, x, y, strength, time) {
  trail.marks.push({ x, y, strength, born: time });
  if (trail.marks.length > 420) trail.marks.splice(0, trail.marks.length - 420);
}

export function kickUpSpray(trail, x, y, random) {
  for (let i = 0; i < 3; i++) {
    trail.spray.push({
      x: x + (random() - 0.5) * 0.7,
      y: y + (random() - 0.5) * 0.4,
      vx: (random() - 0.5) * 1.4,
      vy: 0.6 + random() * 1.2,
      life: 0.5 + random() * 0.4,
    });
  }
  if (trail.spray.length > 240) trail.spray.splice(0, trail.spray.length - 240);
}

export function updateBrushTrail(trail, dt, time) {
  trail.marks = trail.marks.filter((m) => time - m.born < 7);
  for (const particle of trail.spray) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }
  trail.spray = trail.spray.filter((p) => p.life > 0);
}

export function drawBrushTrail(ctx, trail, time) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const mark of trail.marks) {
    const age = time - mark.born;
    const alpha = Math.max(0, 0.55 - age * 0.07) * mark.strength;
    if (alpha <= 0.01) continue;
    const px = sheetXToPixel(mark.x);
    const py = sheetYToPixel(mark.y);
    ctx.strokeStyle = `rgba(235, 250, 255, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(px - 15, py + 3);
    ctx.lineTo(px + 15, py - 3);
    ctx.stroke();
    ctx.strokeStyle = `rgba(160, 220, 240, ${(alpha * 0.6).toFixed(3)})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(px - 17, py - 4);
    ctx.lineTo(px + 17, py + 4);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240, 252, 255, 0.85)';
  for (const particle of trail.spray) {
    const px = sheetXToPixel(particle.x);
    const py = sheetYToPixel(particle.y);
    ctx.beginPath();
    ctx.arc(px, py, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Pre-lay a believable sweep trail along a curve, used by the deterministic
// screenshot scenes so the polished line reads at thumbnail size.
export function seedSweepTrailAlongCurve(trail, points, time) {
  for (const point of points) {
    layBrushMark(trail, point.x, point.y + 0.75, 1, time - point.age);
    layBrushMark(trail, point.x + 0.35, point.y + 0.55, 0.8, time - point.age);
  }
}
