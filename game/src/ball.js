import { TUNING } from './config.js';

// The ball: position, velocity, a height (z) so shots visibly rise and dip, spin, and a
// short motion trail. A ball with an owner is dribbled at that player's feet; a loose ball
// rolls with friction until someone picks it up or it crosses a line.
export function createBall(x, y) {
  return {
    x,
    y,
    z: 0,          // height above the grass, in pixels of lift
    vx: 0,
    vy: 0,
    vz: 0,         // vertical speed while a shot is airborne
    spin: 0,
    owner: null,   // player currently dribbling, or null when loose
    lastTouch: null,
    trail: [],     // recent positions, drawn fading so a fast ball stays readable
    update(dt) {
      if (this.owner) {
        const lead = 15;
        const fx = Math.cos(this.owner.facing);
        const fy = Math.sin(this.owner.facing);
        this.x = this.owner.x + fx * lead;
        this.y = this.owner.y + fy * lead;
        this.vx = this.owner.vx;
        this.vy = this.owner.vy;
        this.z = 0;
        this.vz = 0;
        this.trail.length = 0; // no ghosting while the ball is at someone's feet
      } else {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        const decay = Math.exp(-TUNING.ballFriction * dt);
        this.vx *= decay;
        this.vy *= decay;
        if (Math.hypot(this.vx, this.vy) < 6) { this.vx = 0; this.vy = 0; }
        if (this.z > 0 || this.vz > 0) {
          this.z += this.vz * dt;
          this.vz -= 620 * dt;
          if (this.z <= 0) { this.z = 0; this.vz = 0; }
        }
        this.spin += Math.hypot(this.vx, this.vy) * dt * 0.05;
      }
      this.trail.unshift({ x: this.x, y: this.y, z: this.z });
      if (this.trail.length > 12) this.trail.pop();
    },
    speed() {
      return Math.hypot(this.vx, this.vy);
    },
    // Kick the ball loose in a direction; used by tackles, clearances and kickoff resets.
    knockLoose(dirX, dirY, power) {
      this.owner = null;
      const len = Math.hypot(dirX, dirY) || 1;
      this.vx = (dirX / len) * power;
      this.vy = (dirY / len) * power;
    },
    draw(ctx) {
      drawTrail(ctx, this);
      // Shadow stays on the grass and shrinks as the ball rises, which sells the height.
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(this.x, this.y + TUNING.ballRadius * 0.8, TUNING.ballRadius * (1 - this.z * 0.008), TUNING.ballRadius * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      const lift = this.z;
      const r = TUNING.ballRadius + this.z * 0.06;
      ctx.fillStyle = '#fdfdfd';
      ctx.beginPath();
      ctx.arc(this.x, this.y - lift, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#20242c';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Pentagon patches, rotated by spin, so the ball reads as a football even mid-flight.
      ctx.fillStyle = '#20242c';
      for (let i = 0; i < 5; i += 1) {
        const a = this.spin + (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(this.x + Math.cos(a) * r * 0.55, this.y - lift + Math.sin(a) * r * 0.55, r * 0.26, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(this.x, this.y - lift, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    },
  };
}

// Fading ghosts of the last few positions: the eye can follow a driven shot across the pitch.
function drawTrail(ctx, ball) {
  for (let i = ball.trail.length - 1; i >= 3; i -= 1) {
    const p = ball.trail[i];
    const alpha = 0.16 * (1 - i / ball.trail.length);
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y - p.z, TUNING.ballRadius * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
}
