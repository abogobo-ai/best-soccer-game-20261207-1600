import { CANVAS, PITCH } from './config.js';

// The crowd: a ring of spectators in the stands around the pitch, each a coloured dot with
// its own bounce phase. The crowd idles with a gentle wave, jumps when excitement is high
// (a goal), and is the source of the confetti that rains down during a celebration.
export function createCrowd() {
  const fans = [];
  const step = 17;
  for (let x = 14; x < CANVAS.width - 8; x += step) {
    for (let y = CANVAS.scoreboardHeight + 10; y < CANVAS.height - 6; y += step) {
      const insidePitch = x > PITCH.left - 26 && x < PITCH.right + 26 && y > PITCH.top - 26 && y < PITCH.bottom + 26;
      if (insidePitch) continue;
      fans.push({
        x: x + jitter(fans.length, 5),
        y: y + jitter(fans.length * 3, 4),
        phase: (fans.length * 0.37) % (Math.PI * 2),
        colour: FAN_COLOURS[fans.length % FAN_COLOURS.length],
      });
    }
  }
  return {
    fans,
    confetti: [],
    excitement: 0, // 0 calm .. 1 bouncing off the seats
    update(dt, timeSeconds) {
      this.excitement = Math.max(0, this.excitement - dt * 0.25);
      for (const piece of this.confetti) {
        piece.x += piece.vx * dt;
        piece.y += piece.vy * dt;
        piece.vy += 190 * dt;
        piece.spin += piece.spinSpeed * dt;
        if (piece.y > CANVAS.height + 12) piece.y = -12;
      }
      this.confetti = this.confetti.filter((piece) => piece.age < piece.life);
      for (const piece of this.confetti) piece.age += dt;
      this.time = timeSeconds;
    },
    // A goal: the whole stand jumps and a fixed, seeded burst of confetti falls, so the
    // ?shot=goal frame always shows exactly the same celebration.
    celebrate(seed) {
      this.excitement = 1;
      const rand = seededRandom(seed);
      const colours = ['#f6a21c', '#0f7f8c', '#ffffff', '#ffd94d', '#7fd4de'];
      for (let i = 0; i < 130; i += 1) {
        this.confetti.push({
          x: PITCH.left + rand() * PITCH.width,
          y: PITCH.top - 40 - rand() * 260,
          vx: (rand() - 0.5) * 40,
          vy: 40 + rand() * 90,
          spin: rand() * Math.PI,
          spinSpeed: (rand() - 0.5) * 7,
          size: 4 + rand() * 5,
          colour: colours[i % colours.length],
          age: 0,
          life: 6,
        });
      }
    },
    // The stands themselves; main.js draws this before the players.
    drawFans(ctx) {
      const bounce = this.excitement;
      for (const fan of this.fans) {
        const wave = Math.sin((this.time ?? 0) * 2.2 + fan.phase) * (1.5 + bounce * 5);
        const jump = bounce > 0.4 ? Math.abs(Math.sin((this.time ?? 0) * 9 + fan.phase)) * 6 * bounce : 0;
        ctx.fillStyle = fan.colour;
        ctx.beginPath();
        ctx.arc(fan.x, fan.y + wave - jump, 4.6, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    // Confetti falls over the pitch, so it is drawn last, above the players.
    drawConfetti(ctx) {
      for (const piece of this.confetti) {
        ctx.save();
        ctx.translate(piece.x, piece.y);
        ctx.rotate(piece.spin);
        ctx.fillStyle = piece.colour;
        ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
        ctx.restore();
      }
    },
    draw(ctx) {
      this.drawFans(ctx);
      this.drawConfetti(ctx);
    },
  };
}

const FAN_COLOURS = ['#d94f4f', '#e8c547', '#4f79d9', '#e6e6e6', '#57b26a', '#c97fd4', '#e08a3c', '#7fb3d9'];

// Small deterministic offsets so the stands do not look like graph paper.
function jitter(n, range) {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return (v - Math.floor(v) - 0.5) * range;
}

// A tiny linear congruential generator: same seed, same confetti, every screenshot run.
function seededRandom(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
