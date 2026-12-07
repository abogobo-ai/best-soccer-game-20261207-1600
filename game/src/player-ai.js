import { PITCH, TUNING } from './config.js';
import { steerPlayer } from './players.js';
import { passBall } from './passing.js';
import { shootBall } from './shooting.js';

// Team-mate and opponent brains: goalkeepers track the ball, defenders hold a line that
// shifts with play, the nearest man presses the carrier, and a carrier dribbles at goal,
// passes when pressed and shoots in range. Runs every frame for every player except the
// one under keyboard control, so both teams play the same honest football.
export function updatePlayerAi(world, dt) {
  const ball = world.ball;
  for (const side of ['home', 'away']) {
    const mates = world.teams[side];
    const foes = world.teams[side === 'home' ? 'away' : 'home'];
    for (const p of mates) {
      if (p === world.controlled) continue;
      p.stealCooldown = Math.max(0, p.stealCooldown - dt);
      if (p.role === 'gk') moveGoalkeeper(world, p, dt);
      else if (ball.owner === p) carryBall(world, p, foes, dt);
      else if (ball.owner && ball.owner.team === p.team) supportCarrier(world, p, dt);
      else if (ball.owner) pressOrHold(world, p, mates, dt);
      else chaseOrHold(world, p, mates, dt);
    }
  }
}

// The keeper stays on his line and shuffles across to stay behind the ball — unless a
// loose ball is rolling free right in front of his goal, when he comes out and claims it.
function moveGoalkeeper(world, p, dt) {
  const ball = world.ball;
  if (!ball.owner && ball.speed() < 200) {
    const ownGoalX = p.team.attacksRight ? PITCH.left : PITCH.right;
    if (Math.abs(ball.x - ownGoalX) < 110 && Math.abs(ball.y - PITCH.centreY) < 130) {
      steerPlayer(p, ball.x, ball.y, TUNING.walkSpeed * 1.15, dt);
      return;
    }
  }
  const lineX = p.team.attacksRight ? PITCH.left + 26 : PITCH.right - 26;
  const targetY = clamp(ball.y, PITCH.centreY - 96, PITCH.centreY + 96);
  steerPlayer(p, lineX, targetY, TUNING.walkSpeed * 1.05, dt);
  p.facing = p.team.attacksRight ? 0 : Math.PI;
}

// An AI carrier: run at the goal you attack, shoot inside range, pass when a presser
// gets close or the dribble has gone on long enough.
function carryBall(world, p, foes, dt) {
  const goalX = p.team.attacksRight ? PITCH.right : PITCH.left;
  const distGoal = Math.abs(goalX - p.x);
  p.dribbleTime = (p.dribbleTime ?? 0) + dt;
  const nearestFoe = nearestPlayer(foes, p.x, p.y);
  const pressure = nearestFoe ? Math.hypot(nearestFoe.x - p.x, nearestFoe.y - p.y) : Infinity;
  if (distGoal < 250 && Math.abs(p.y - PITCH.centreY) < 190) {
    shootBall(world, p, 0.55 + Math.random() * 0.35);
    p.dribbleTime = 0;
    return;
  }
  if ((pressure < 58 || p.dribbleTime > 2.6) && p.dribbleTime > 0.5) {
    const mate = bestForwardMate(world, p);
    if (mate && passBall(world, p, mate)) { p.dribbleTime = 0; return; }
  }
  // Dribble: aim at goal, bending away from the nearest defender.
  let targetY = PITCH.centreY + (p.y - PITCH.centreY) * 0.35;
  if (nearestFoe && pressure < 90) targetY = p.y + (p.y > nearestFoe.y ? 60 : -60);
  steerPlayer(p, goalX, clamp(targetY, PITCH.top + 30, PITCH.bottom - 30), TUNING.dribbleSpeed, dt);
}

// Without the ball but on the carrier's team: spread out ahead of play, offering a pass.
function supportCarrier(world, p, dt) {
  const ball = world.ball;
  const push = p.team.attacksRight ? 120 : -120;
  const targetX = clamp(p.homeX + push + (ball.x - PITCH.centreX) * 0.25, PITCH.left + 24, PITCH.right - 24);
  const targetY = clamp(p.homeY + (ball.y - PITCH.centreY) * 0.3, PITCH.top + 24, PITCH.bottom - 24);
  steerPlayer(p, targetX, targetY, TUNING.walkSpeed * 0.9, dt);
}

// Against the ball: the closest man presses the carrier, everyone else drops onto their
// formation spot shifted toward the ball, which keeps a defensive shape.
function pressOrHold(world, p, mates, dt) {
  const ball = world.ball;
  const presser = nearestPlayer(mates.filter((m) => m.role !== 'gk'), ball.x, ball.y);
  if (p === presser) {
    steerPlayer(p, ball.x, ball.y, TUNING.walkSpeed * 1.12, dt);
  } else {
    const targetX = p.homeX + (ball.x - PITCH.centreX) * 0.22;
    const targetY = p.homeY + (ball.y - PITCH.centreY) * 0.22;
    steerPlayer(p, targetX, targetY, TUNING.walkSpeed * 0.85, dt);
  }
}

// Loose ball: one chaser per team goes to win it; the rest hold shape.
function chaseOrHold(world, p, mates, dt) {
  const ball = world.ball;
  const chaser = nearestPlayer(mates.filter((m) => m.role !== 'gk'), ball.x, ball.y);
  if (p === chaser) {
    steerPlayer(p, ball.x, ball.y, TUNING.walkSpeed * 1.08, dt);
  } else {
    steerPlayer(p, p.homeX + (ball.x - PITCH.centreX) * 0.15, p.homeY, TUNING.walkSpeed * 0.8, dt);
  }
}

// The team-mate furthest upfield who is not the keeper: the natural pass target.
function bestForwardMate(world, passer) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of world.teams[passer.team.id]) {
    if (mate === passer || mate.role === 'gk') continue;
    const forward = passer.team.attacksRight ? mate.x : -mate.x;
    const dist = Math.hypot(mate.x - passer.x, mate.y - passer.y);
    const score = forward - dist * 0.35;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

export function nearestPlayer(players, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) { bestDist = d; best = p; }
  }
  return best;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
