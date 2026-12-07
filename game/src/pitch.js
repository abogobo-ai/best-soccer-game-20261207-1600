import { CANVAS, GOAL, PITCH } from './config.js';

// Draws the whole stadium bowl: floodlit night surround, striped grass, every pitch marking
// (touchlines, halfway line, centre circle, both boxes, penalty spots, arcs, corner quadrants)
// and both goals with their nets. Called first every frame; everything else draws on top.
export function drawPitch(ctx, timeSeconds) {
  drawSurround(ctx, timeSeconds);
  drawGrass(ctx);
  drawMarkings(ctx);
  drawGoal(ctx, 'left');
  drawGoal(ctx, 'right');
}

// The dark bowl outside the grass: stand fascia boards with the two club names on them.
function drawSurround(ctx, timeSeconds) {
  ctx.fillStyle = '#0b1020';
  ctx.fillRect(0, CANVAS.scoreboardHeight, CANVAS.width, CANVAS.height - CANVAS.scoreboardHeight);
  const glow = ctx.createRadialGradient(PITCH.centreX, PITCH.centreY, 120, PITCH.centreX, PITCH.centreY, 760);
  glow.addColorStop(0, 'rgba(255,244,200,0.20)');
  glow.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, CANVAS.scoreboardHeight, CANVAS.width, CANVAS.height - CANVAS.scoreboardHeight);
  drawFloodlight(ctx, 60, 96, timeSeconds);
  drawFloodlight(ctx, CANVAS.width - 60, 96, timeSeconds);
  drawFloodlight(ctx, 60, CANVAS.height - 30, timeSeconds);
  drawFloodlight(ctx, CANVAS.width - 60, CANVAS.height - 30, timeSeconds);
}

function drawFloodlight(ctx, x, y, timeSeconds) {
  const flicker = 0.9 + 0.1 * Math.sin(timeSeconds * 7 + x);
  ctx.save();
  ctx.globalAlpha = 0.5 * flicker;
  ctx.fillStyle = '#ffeeb8';
  ctx.beginPath();
  ctx.arc(x, y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Alternating mowing stripes along the length of the pitch, clipped to the touchlines.
function drawGrass(ctx) {
  const stripes = 12;
  const stripeWidth = PITCH.width / stripes;
  ctx.save();
  ctx.beginPath();
  ctx.rect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
  ctx.clip();
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#2e8b3a' : '#268233';
    ctx.fillRect(PITCH.left + i * stripeWidth, PITCH.top, stripeWidth + 1, PITCH.height);
  }
  ctx.restore();
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// All the white line-work, drawn in one stroke style so it reads as one painted pitch.
function drawMarkings(ctx) {
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
  line(ctx, PITCH.centreX, PITCH.top, PITCH.centreX, PITCH.bottom);
  ctx.beginPath();
  ctx.arc(PITCH.centreX, PITCH.centreY, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(PITCH.centreX, PITCH.centreY, 4, 0, Math.PI * 2);
  ctx.fill();
  drawBox(ctx, 'left');
  drawBox(ctx, 'right');
  // Corner quadrants: a quarter arc inside each corner of the pitch.
  const cornerArcs = [
    [PITCH.left, PITCH.top, 0],
    [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI],
    [PITCH.left, PITCH.bottom, Math.PI * 1.5],
  ];
  for (const [cx, cy, start] of cornerArcs) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, start, start + Math.PI / 2);
    ctx.stroke();
  }
}

// Penalty box, six-yard box, penalty spot and the arc outside the box, for one end.
function drawBox(ctx, side) {
  const dir = side === 'left' ? 1 : -1;
  const edge = side === 'left' ? PITCH.left : PITCH.right;
  const boxDepth = 132;
  const boxHalf = 150;
  const smallDepth = 48;
  const smallHalf = 78;
  ctx.strokeRect(
    Math.min(edge, edge + dir * boxDepth),
    PITCH.centreY - boxHalf,
    boxDepth,
    boxHalf * 2,
  );
  ctx.strokeRect(
    Math.min(edge, edge + dir * smallDepth),
    PITCH.centreY - smallHalf,
    smallDepth,
    smallHalf * 2,
  );
  const spotX = edge + dir * 92;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(spotX, PITCH.centreY, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  const arcRadius = 66;
  const start = dir > 0 ? -0.93 : Math.PI - 0.93;
  const end = dir > 0 ? 0.93 : Math.PI + 0.93;
  ctx.arc(spotX, PITCH.centreY, arcRadius, start, end, dir < 0);
  ctx.stroke();
}

// One goal: posts, crossbar and a simple net drawn as a hatched box behind the line.
function drawGoal(ctx, side) {
  const x = side === 'left' ? PITCH.left : PITCH.right;
  const dir = side === 'left' ? -1 : 1;
  const top = PITCH.centreY - GOAL.mouthHalf;
  const bottom = PITCH.centreY + GOAL.mouthHalf;
  ctx.fillStyle = 'rgba(230,238,245,0.20)';
  ctx.fillRect(Math.min(x, x + dir * GOAL.depth), top, GOAL.depth, bottom - top);
  ctx.strokeStyle = 'rgba(230,238,245,0.55)';
  ctx.lineWidth = 1;
  for (let gx = 4; gx < GOAL.depth; gx += 7) {
    line(ctx, x + dir * gx, top, x + dir * gx, bottom);
  }
  for (let gy = top + 6; gy < bottom; gy += 9) {
    line(ctx, Math.min(x, x + dir * GOAL.depth), gy, Math.max(x, x + dir * GOAL.depth), gy);
  }
  ctx.strokeStyle = '#f4f7fa';
  ctx.lineWidth = 4;
  line(ctx, x, top, x + dir * GOAL.depth, top);
  line(ctx, x, bottom, x + dir * GOAL.depth, bottom);
  line(ctx, x + dir * GOAL.depth, top, x + dir * GOAL.depth, bottom);
  ctx.fillStyle = '#ffffff';
  for (const py of [top, bottom]) {
    ctx.beginPath();
    ctx.arc(x, py, GOAL.postRadius, 0, Math.PI * 2);
    ctx.fill();
  }
}
