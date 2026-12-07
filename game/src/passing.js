import { TUNING } from './config.js';

// Passing: the ball is played ahead of the receiver — a lead pass into the space they are
// running into, weighted by distance so short passes stay gentle and long switches fly.
// A pass can be intercepted: any opponent the ball rolls close to may take possession.
export function passBall(world, passer, receiver) {
  const ball = world.ball;
  if (ball.owner !== passer) return false;
  const leadSeconds = 0.38;
  const targetX = receiver.x + receiver.vx * leadSeconds;
  const targetY = receiver.y + receiver.vy * leadSeconds;
  return strikeBall(world, passer, targetX, targetY, TUNING.passSpeed);
}

// A pass toward open space in the passer's facing direction, when no team-mate is picked:
// the keyboard pass with nobody selected knocks the ball ahead for a runner.
export function passIntoSpace(world, passer) {
  const reach = 130;
  const targetX = passer.x + Math.cos(passer.facing) * reach;
  const targetY = passer.y + Math.sin(passer.facing) * reach;
  return strikeBall(world, passer, targetX, targetY, TUNING.passSpeed * 0.8);
}

// Shared strike: release the ball from the passer's feet toward a target point.
export function strikeBall(world, passer, targetX, targetY, baseSpeed) {
  const ball = world.ball;
  const dx = targetX - ball.x;
  const dy = targetY - ball.y;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = Math.max(250, Math.min(baseSpeed, 200 + dist * 1.15));
  ball.owner = null;
  ball.lastTouch = passer;
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.z = 0;
  ball.vz = 0;
  passer.facing = Math.atan2(dy, dx);
  world.sound?.kick(0.5);
  return true;
}

// Pick the team-mate a keyboard pass should find: the one most in the direction the
// carrier is facing or moving, so passing feels like it goes where you point.
export function choosePassTarget(world, passer, mates) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of mates) {
    if (mate === passer || mate.role === 'gk') continue;
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 30) continue;
    const toMate = Math.atan2(dy, dx);
    let angleGap = Math.abs(toMate - passer.facing);
    if (angleGap > Math.PI) angleGap = Math.PI * 2 - angleGap;
    const score = (1 - angleGap / Math.PI) * 2 - dist / 900;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}
