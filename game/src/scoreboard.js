import { CANVAS } from './config.js';

// The scoreboard bar across the top of the screen: both club names and crests, the score
// in big digits, the running match clock, and — for the player on the keyboard — a stamina
// bar and a shot-power bar while a shot is charging. Everything is drawn large enough to
// stay readable when the screenshot is shrunk to contact-sheet size.
export function drawScoreboard(ctx, match) {
  const h = CANVAS.scoreboardHeight;
  ctx.fillStyle = '#101623';
  ctx.fillRect(0, 0, CANVAS.width, h);
  ctx.fillStyle = '#f6a21c';
  ctx.fillRect(0, h - 4, CANVAS.width, 4);

  // The cup name rides along the top middle, clear of the score and clock.
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#9fb4c8';
  ctx.fillText('F L O O D L I G H T   C U P', CANVAS.width / 2, 11);

  drawTeamChip(ctx, 24, match.homeTeam, 'left');
  drawTeamChip(ctx, CANVAS.width - 24, match.awayTeam, 'right');

  // Score in the middle, with the clock just right of it.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.score.home} - ${match.score.away}`, CANVAS.width / 2 - 92, 38);

  ctx.font = 'bold 30px ui-monospace, monospace';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(match.clock.label(), CANVAS.width / 2 + 66, 38);

  drawStaminaBar(ctx, match);
  if (match.chargePower > 0) drawChargeBar(ctx, match.chargePower);
}

// One side of the bar: a shirt-coloured chip with the club name beside it.
function drawTeamChip(ctx, edgeX, team, side) {
  const y = 34;
  ctx.fillStyle = team.shirt;
  const chipX = side === 'left' ? edgeX : edgeX - 34;
  ctx.fillRect(chipX, y - 13, 34, 26);
  ctx.fillStyle = team.stripe;
  ctx.fillRect(chipX, y - 3, 34, 6);
  ctx.font = 'bold 25px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  if (side === 'left') {
    ctx.textAlign = 'left';
    ctx.fillText(team.name.toUpperCase(), edgeX + 46, y + 1);
  } else {
    ctx.textAlign = 'right';
    ctx.fillText(team.name.toUpperCase(), edgeX - 46, y + 1);
  }
}

// The controlled player's stamina along the bottom-left of the bar: green, amber, red.
function drawStaminaBar(ctx, match) {
  const w = 118;
  const x = 24;
  const y = CANVAS.scoreboardHeight - 12;
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#9fb4c8';
  ctx.fillText('STAMINA', x, y);
  ctx.fillStyle = '#2a3446';
  ctx.fillRect(x + 56, y - 4, w, 8);
  const v = match.stamina.value;
  ctx.fillStyle = v > 0.45 ? '#57b26a' : v > 0.2 ? '#e8c547' : '#d94f4f';
  ctx.fillRect(x + 56, y - 4, w * v, 8);
}

// Shot power while the shoot key is held: a filling bar in the middle of the board.
function drawChargeBar(ctx, power) {
  const w = 170;
  const x = CANVAS.width / 2 - w / 2;
  const y = CANVAS.scoreboardHeight - 13;
  ctx.fillStyle = '#2a3446';
  ctx.fillRect(x, y, w, 7);
  ctx.fillStyle = power > 0.85 ? '#d94f4f' : '#ffd94d';
  ctx.fillRect(x, y, w * power, 7);
}
