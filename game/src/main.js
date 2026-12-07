import { GOAL, MATCH, PITCH, TEAMS, TUNING } from './config.js';
import { drawPitch } from './pitch.js';
import { createCrowd } from './crowd.js';
import { createBall } from './ball.js';
import { createSquads, drawPlayer, resetToFormation } from './players.js';
import { updatePlayerAi, nearestPlayer } from './player-ai.js';
import { passBall, passIntoSpace, choosePassTarget } from './passing.js';
import { createShotCharge } from './shooting.js';
import { createStaminaMeter } from './stamina.js';
import { drawScoreboard } from './scoreboard.js';
import { createMatchClock } from './match-clock.js';
import { createSoundEngine } from './sound.js';
import { createInput } from './input.js';

// Floodlight Derby: a full 5-a-side match — title screen, kickoff, open play with passing,
// pressing, rising shots and stamina, goal celebrations with a jumping crowd, and a
// full-time screen. With ?shot=cover|kickoff|goal|fulltime the game instead freezes one
// deterministic frame of the same match for screenshots.
function bootFloodlightDerby() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const world = createWorld();
  const shotScene = new URLSearchParams(window.location.search).get('shot');
  if (shotScene) {
    applyShotScene(world, shotScene);
    const renderFrozen = () => {
      drawFrame(ctx, world, 2.3);
      requestAnimationFrame(renderFrozen);
    };
    requestAnimationFrame(renderFrozen);
    return;
  }
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    stepMatch(world, dt);
    drawFrame(ctx, world, now / 1000);
    world.input.endFrame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Everything the match needs, in one object the modules share.
function createWorld() {
  const squads = createSquads(TEAMS.home, TEAMS.away);
  const world = {
    ball: createBall(PITCH.centreX, PITCH.centreY),
    crowd: createCrowd(),
    sound: createSoundEngine(),
    clock: createMatchClock(),
    input: createInput(),
    stamina: createStaminaMeter(),
    charge: createShotCharge(),
    teams: squads,
    homeTeam: TEAMS.home,
    awayTeam: TEAMS.away,
    score: { home: 0, away: 0 },
    state: 'title', // title | kickoff | play | goal | fulltime
    stateTime: 0,
    controlled: squads.home[3],
    lastScorer: null,
    gkHoldTime: 0,
    time: 0,
  };
  world.ball.owner = squads.home[4];
  return world;
}

function allPlayers(world) {
  return [...world.teams.home, ...world.teams.away];
}

// One tick of the match: state machine first, then the football.
function stepMatch(world, dt) {
  world.time += dt;
  world.stateTime += dt;
  world.crowd.update(dt, world.time);
  if (world.state === 'title') {
    if (world.input.startTapped()) startMatch(world);
    return;
  }
  if (world.state === 'fulltime') {
    if (world.input.startTapped()) startMatch(world);
    return;
  }
  if (world.state === 'kickoff') {
    world.ball.update(dt);
    if (world.stateTime >= MATCH.kickoffPauseSeconds) {
      world.state = 'play';
      world.clock.running = true;
    }
    return;
  }
  if (world.state === 'goal') {
    world.ball.update(dt);
    if (world.stateTime >= MATCH.goalCelebrationSeconds) resetKickoff(world, world.concededBy);
    return;
  }
  // state === 'play'
  world.clock.update(dt);
  if (world.clock.isOver()) {
    world.state = 'fulltime';
    world.stateTime = 0;
    world.clock.running = false;
    world.sound.whistle(true);
    return;
  }
  moveControlled(world, dt);
  updatePlayerAi(world, dt);
  world.ball.update(dt);
  handlePossession(world, dt);
  handleBallLines(world);
}

// (Re)start: fresh score, fresh clock, formation kickoff.
function startMatch(world) {
  world.sound.unlock();
  world.score.home = 0;
  world.score.away = 0;
  world.clock.reset();
  resetKickoff(world, 'away');
  world.sound.whistle();
}

// Put both teams on their spots and the ball on the centre spot with the side that
// conceded (or the away side at the start) to kick off.
function resetKickoff(world, toTeamId) {
  resetToFormation(world.teams.home);
  resetToFormation(world.teams.away);
  const taker = world.teams[toTeamId][4];
  world.ball.x = PITCH.centreX;
  world.ball.y = PITCH.centreY;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.z = 0;
  world.ball.vz = 0;
  world.ball.trail = [];
  world.ball.owner = taker;
  world.controlled = world.teams.home[3];
  world.state = 'kickoff';
  world.stateTime = 0;
  world.clock.running = false;
}

// The keyboard player: run with WASD/arrows, sprint on Shift while stamina lasts, pass on
// a tap of J/Z, charge a shot while K/X is held and fire on release. Control auto-switches
// to the home outfielder nearest the ball whenever possession changes hands.
function moveControlled(world, dt) {
  const input = world.input;
  // Auto-switch: whoever owns the ball for the home side is the player, otherwise the
  // home outfielder nearest the ball. The goalkeeper is never handed to the keyboard.
  const owner = world.ball.owner;
  if (owner && owner.team.id === 'home' && owner.role !== 'gk') {
    world.controlled = owner;
  } else if (!world.controlled || world.controlled.role === 'gk' || (owner && owner.team.id === 'home')) {
    world.controlled = nearestPlayer(world.teams.home.filter((m) => m.role !== 'gk'), world.ball.x, world.ball.y);
  }
  const p = world.controlled;
  const move = input.moveVector();
  const moving = move.x !== 0 || move.y !== 0;
  const sprinting = world.stamina.update(dt, input.sprintHeld(), moving);
  const hasBall = world.ball.owner === p;
  const speed = sprinting ? TUNING.sprintSpeed : hasBall ? TUNING.dribbleSpeed : TUNING.walkSpeed;
  if (moving) {
    p.x += move.x * speed * dt;
    p.y += move.y * speed * dt;
    p.vx = move.x * speed;
    p.vy = move.y * speed;
    p.facing = Math.atan2(move.y, move.x);
    const r = TUNING.playerRadius;
    p.x = Math.max(PITCH.left + r - 6, Math.min(PITCH.right - r + 6, p.x));
    p.y = Math.max(PITCH.top + r, Math.min(PITCH.bottom - r, p.y));
  } else {
    p.vx = 0;
    p.vy = 0;
  }
  // Passing on the tap edge.
  if (input.passTapped() && hasBall) {
    const target = choosePassTarget(world, p, world.teams.home);
    if (target) passBall(world, p, target);
    else passIntoSpace(world, p);
  }
  // Shooting: charge while held, fire on release.
  if (input.shootHeld() && !world.charge.charging && hasBall) world.charge.begin();
  world.charge.update(dt);
  if (input.shootReleased()) world.charge.release(world, p);
}

// Winning and losing the ball: a slow loose ball is picked up by whoever reaches it, a
// goalkeeper can gather a faster one, and a defender who gets tight to the carrier for a
// moment knocks the ball loose (no sliding tackles, this is a friendly).
function handlePossession(world, dt) {
  const ball = world.ball;
  if (!ball.owner) {
    const speed = ball.speed();
    let best = null;
    let bestDist = Infinity;
    for (const p of allPlayers(world)) {
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      const canTake = speed < 240 || (p.role === 'gk' && speed < 560 && d < 24);
      if (canTake && d < TUNING.pickupDistance + 4 && d < bestDist) { best = p; bestDist = d; }
    }
    if (best) {
      ball.owner = best;
      ball.vx = 0;
      ball.vy = 0;
      world.gkHoldTime = 0;
    }
    return;
  }
  const carrier = ball.owner;
  if (carrier.role === 'gk') {
    world.gkHoldTime += dt;
    if (world.gkHoldTime > 0.8) {
      const mate = nearestPlayer(world.teams[carrier.team.id].filter((m) => m.role !== 'gk'), carrier.x, carrier.y);
      if (mate) passBall(world, carrier, mate);
      world.gkHoldTime = 0;
    }
    return;
  }
  for (const foe of world.teams[carrier.team.id === 'home' ? 'away' : 'home']) {
    if (foe.role === 'gk' || foe.stealCooldown > 0) continue;
    const d = Math.hypot(foe.x - carrier.x, foe.y - carrier.y);
    if (d < TUNING.stealDistance) {
      ball.knockLoose(carrier.x - foe.x, carrier.y - foe.y, 190);
      foe.stealCooldown = 1.4;
      break;
    }
  }
}

// Lines: the ball bounces back off the touchlines and the goal lines outside the posts
// (five-a-side boards, play never stops), crosses inside the posts are goals — unless the
// ball is too high, which is over the bar and a goal kick to the keeper.
function handleBallLines(world) {
  const ball = world.ball;
  if (ball.owner) return;
  const r = TUNING.ballRadius;
  if (ball.y < PITCH.top + r) { ball.y = PITCH.top + r; ball.vy = Math.abs(ball.vy); }
  if (ball.y > PITCH.bottom - r) { ball.y = PITCH.bottom - r; ball.vy = -Math.abs(ball.vy); }
  const inMouth = Math.abs(ball.y - PITCH.centreY) < GOAL.mouthHalf;
  if (ball.x < PITCH.left - 6) {
    if (inMouth && ball.z <= TUNING.crossbarHeight) return goalScored(world, 'away');
    if (inMouth) return goalKick(world, 'home');
    ball.x = PITCH.left - 6;
    ball.vx = Math.abs(ball.vx);
  }
  if (ball.x > PITCH.right + 6) {
    if (inMouth && ball.z <= TUNING.crossbarHeight) return goalScored(world, 'home');
    if (inMouth) return goalKick(world, 'away');
    ball.x = PITCH.right + 6;
    ball.vx = -Math.abs(ball.vx);
  }
}

// A goal: score it, freeze the ball in the net, and let the crowd go up.
function goalScored(world, scorerTeamId) {
  world.score[scorerTeamId] += 1;
  world.lastScorer = scorerTeamId;
  world.concededBy = scorerTeamId === 'home' ? 'away' : 'home';
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.state = 'goal';
  world.stateTime = 0;
  world.clock.running = false;
  world.crowd.celebrate(11);
  world.sound.cheer();
  world.sound.whistle();
}

// Over the bar: the crowd gasps, and the defending keeper restarts with the ball at his feet.
function goalKick(world, keeperTeamId) {
  if (world.ball.z > 0) world.sound.nearMiss();
  const keeper = world.teams[keeperTeamId][0];
  world.ball.x = keeper.x + (keeperTeamId === 'home' ? 20 : -20);
  world.ball.y = keeper.y;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.z = 0;
  world.ball.vz = 0;
  world.ball.owner = keeper;
  world.gkHoldTime = 0;
}

// Draw one frame: pitch, crowd, players, ball, scoreboard, then any state overlay.
function drawFrame(ctx, world, timeSeconds) {
  drawPitch(ctx, timeSeconds);
  world.crowd.time = timeSeconds;
  world.crowd.drawFans(ctx);
  for (const p of allPlayers(world)) drawPlayer(ctx, p, p === world.controlled && world.state === 'play');
  world.ball.draw(ctx);
  world.crowd.drawConfetti(ctx);
  drawScoreboard(ctx, {
    homeTeam: world.homeTeam,
    awayTeam: world.awayTeam,
    score: world.score,
    clock: world.clock,
    stamina: world.stamina,
    chargePower: world.charge.charging ? world.charge.power : 0,
  });
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'goal') drawGoalBanner(ctx, world);
  if (world.state === 'fulltime') drawFulltime(ctx, world);
}

function panel(ctx, w, h) {
  const x = (1280 - w) / 2;
  const y = (800 - h) / 2;
  ctx.fillStyle = 'rgba(8,12,22,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#f6a21c';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  return { x, y };
}

function drawTitle(ctx, world) {
  const { x, y } = panel(ctx, 640, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('FLOODLIGHT DERBY', 640, y + 78);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillText(`${world.homeTeam.name}  vs  ${world.awayTeam.name}`, 640, y + 128);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = '#c8d6e2';
  ctx.fillText('WASD / arrows to run - J pass - hold K to shoot - Shift sprint', 640, y + 182);
  ctx.fillText('First to the final whistle: the clock runs 90 minutes.', 640, y + 214);
  ctx.fillStyle = '#57b26a';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER TO KICK OFF', 640, y + 272);
}

function drawGoalBanner(ctx, world) {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(8,12,22,0.45)';
  ctx.fillRect(0, 300, 1280, 150);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText('GOAL!', 640, 396);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  const scorer = world.lastScorer === 'home' ? world.homeTeam : world.awayTeam;
  ctx.fillText(`${scorer.name} score!  ${world.score.home} - ${world.score.away}`, 640, 436);
}

function drawFulltime(ctx, world) {
  const { y } = panel(ctx, 600, 300);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText('FULL TIME', 640, y + 66);
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`${world.score.home} - ${world.score.away}`, 640, y + 140);
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  const result = world.score.home === world.score.away
    ? 'Honours even at the Floodlight Cup'
    : `${(world.score.home > world.score.away ? world.homeTeam : world.awayTeam).name} win the Floodlight Cup`;
  ctx.fillText(result, 640, y + 192);
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = '#c8d6e2';
  ctx.fillText(`${world.homeTeam.name}  vs  ${world.awayTeam.name}`, 640, y + 228);
  ctx.fillStyle = '#57b26a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER TO PLAY AGAIN', 640, y + 268);
}

// The deterministic screenshot scenes. Each one arranges the real match objects — same
// pitch, same players, same ball — into the named moment and freezes it.
function applyShotScene(world, scene) {
  world.state = 'play';
  world.clock.running = false;
  const [h1, h4, h5, h8, h9] = world.teams.home;
  const [a1, a4, a5, a8, a9] = world.teams.away;
  const place = (p, x, y, facing) => { p.x = x; p.y = y; p.homeX = x; p.homeY = y; if (facing !== undefined) p.facing = facing; };
  if (scene === 'kickoff') {
    resetToFormation(world.teams.home);
    resetToFormation(world.teams.away);
    world.ball.x = PITCH.centreX;
    world.ball.y = PITCH.centreY;
    world.ball.owner = h9;
    world.clock.elapsed = 1;
    world.controlled = h8;
  } else if (scene === 'cover') {
    world.score.home = 1;
    world.clock.elapsed = (63.5 / 90) * MATCH.durationSeconds;
    place(h1, 150, 470, 0); place(h4, 330, 250, 0.4); place(h5, 350, 610, 0.2);
    place(h8, 830, 500, 0.1); place(h9, 1005, 385, 0.15);
    place(a1, 1140, 405, Math.PI); place(a4, 1075, 480, Math.PI - 0.4); place(a5, 990, 590, Math.PI);
    place(a8, 905, 300, Math.PI + 0.3); place(a9, 700, 350, Math.PI);
    const ball = world.ball;
    ball.owner = null;
    ball.x = 1062;
    ball.y = 392;
    ball.z = 12;
    ball.spin = 2.2;
    ball.trail = [
      { x: 1062, y: 392, z: 12 }, { x: 1046, y: 390, z: 10 }, { x: 1030, y: 389, z: 8 },
      { x: 1014, y: 387, z: 6 }, { x: 1000, y: 386, z: 4 },
    ];
    world.controlled = h9;
    world.crowd.excitement = 0.45;
  } else if (scene === 'goal') {
    world.score.home = 2;
    world.clock.elapsed = (78.5 / 90) * MATCH.durationSeconds;
    place(h1, 150, 432, 0); place(h4, 420, 300, 0.3); place(h5, 430, 570, 0.2);
    place(h8, 1010, 470, 0); place(h9, 1085, 420, 0);
    place(a1, 1150, 500, Math.PI); place(a4, 1060, 560, Math.PI); place(a5, 1000, 300, Math.PI);
    place(a8, 880, 380, Math.PI); place(a9, 760, 470, Math.PI);
    const ball = world.ball;
    ball.owner = null;
    ball.x = 1184;
    ball.y = 432;
    ball.z = 0;
    world.ball.trail = [];
    world.state = 'goal';
    world.lastScorer = 'home';
    world.controlled = h9;
    world.crowd.celebrate(7);
    for (let i = 0; i < 46; i += 1) world.crowd.update(1 / 30, 1.6);
    world.crowd.excitement = 1;
  } else if (scene === 'fulltime') {
    world.score.home = 2;
    world.score.away = 1;
    world.clock.elapsed = MATCH.durationSeconds;
    resetToFormation(world.teams.home);
    resetToFormation(world.teams.away);
    world.ball.x = PITCH.centreX;
    world.ball.y = PITCH.centreY;
    world.ball.owner = null;
    world.state = 'fulltime';
    world.controlled = null;
  }
}

bootFloodlightDerby();
