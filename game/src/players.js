import { PITCH, TUNING } from './config.js';

// One footballer: position, velocity, facing, kit colours, shirt number and a role. Players
// are drawn as a shadowed circle in the team shirt with a contrasting stripe, shorts arc and
// the squad number on the back, so both kits stay readable at screenshot size.
export function createPlayer(team, role, number, x, y) {
  return {
    team,
    role,           // 'gk' | 'df' | 'mf' | 'fw'
    number,
    x,
    y,
    vx: 0,
    vy: 0,
    facing: team.attacksRight ? 0 : Math.PI,
    homeX: x,       // formation spot the AI drifts back to without the ball
    homeY: y,
    speedScale: role === 'gk' ? 0.92 : 1,
    stealCooldown: 0,
  };
}

// The 5-a-side formation for one team, as [role, number, x, y] rows in pitch coordinates.
// Home attacks left-to-right; away is mirrored through the centre spot.
export function formationRows(team) {
  const dir = team.attacksRight ? 1 : -1;
  const cx = PITCH.centreX;
  const cy = PITCH.centreY;
  const rows = [
    ['gk', 1, cx - dir * 468, cy],
    ['df', 4, cx - dir * 300, cy - 118],
    ['df', 5, cx - dir * 300, cy + 118],
    ['mf', 8, cx - dir * 130, cy + 10],
    ['fw', 9, cx - dir * 42, cy - 26],
  ];
  return rows.map(([role, number, x, y]) => ({ role, number, x, y }));
}

// Build both squads fresh for a kickoff: ten players on their formation spots.
export function createSquads(homeTeam, awayTeam) {
  const make = (team) => formationRows(team).map((row) => createPlayer(team, row.role, row.number, row.x, row.y));
  return { home: make(homeTeam), away: make(awayTeam) };
}

// Send every player back to their formation spot (kickoff after a goal or at full reset).
export function resetToFormation(players) {
  for (const p of players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.facing = p.team.attacksRight ? 0 : Math.PI;
  }
}

// Move a player toward a target point at a capped speed, keeping them on the pitch.
export function steerPlayer(p, targetX, targetY, speed, dt) {
  const dx = targetX - p.x;
  const dy = targetY - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 2) {
    const step = Math.min(dist, speed * p.speedScale * dt);
    p.vx = (dx / dist) * (step / dt);
    p.vy = (dy / dist) * (step / dt);
    p.x += (dx / dist) * step;
    p.y += (dy / dist) * step;
    p.facing = Math.atan2(dy, dx);
  } else {
    p.vx = 0;
    p.vy = 0;
  }
  const r = TUNING.playerRadius;
  p.x = Math.max(PITCH.left + r - 6, Math.min(PITCH.right - r + 6, p.x));
  p.y = Math.max(PITCH.top + r, Math.min(PITCH.bottom - r, p.y));
}

// Draw one player: shadow, shirt with the team's stripe, head, and the shirt number.
export function drawPlayer(ctx, p, isControlled) {
  const r = TUNING.playerRadius;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + r * 0.75, r * 0.95, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (isControlled) {
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = p.team.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  // The stripe: a band across the shirt in the facing direction.
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.facing);
  ctx.fillStyle = p.team.stripe;
  ctx.fillRect(-r, -3.4, r * 2, 6.8);
  ctx.fillStyle = p.team.shorts;
  ctx.fillRect(-r, r * 0.45, r * 2, r * 0.6);
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
  // Head.
  ctx.fillStyle = p.team.skin;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 5.4, 0, Math.PI * 2);
  ctx.fill();
  // Shirt number on the back, at the top rim of the shirt, outlined so it reads on both kits.
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = p.team.id === 'home' ? 'rgba(246,162,28,0.85)' : 'rgba(15,127,140,0.85)';
  ctx.strokeText(String(p.number), p.x, p.y - r + 4);
  ctx.fillStyle = p.team.id === 'home' ? '#191919' : '#ffffff';
  ctx.fillText(String(p.number), p.x, p.y - r + 4);
}
