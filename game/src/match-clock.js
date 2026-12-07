import { MATCH } from './config.js';

// The match clock: counts real seconds up to the full match length and reports them as
// football minutes, so a 90-second game shows a 0' to 90' clock on the scoreboard.
// The clock only runs during open play — it pauses for kickoffs and goal celebrations.
export function createMatchClock(durationSeconds = MATCH.durationSeconds) {
  return {
    duration: durationSeconds,
    elapsed: 0,
    running: false,
    update(dt) {
      if (this.running) this.elapsed = Math.min(this.duration, this.elapsed + dt);
    },
    // Whole match minutes on the scoreboard, 0 to 90.
    minutes() {
      return Math.floor((this.elapsed / this.duration) * 90);
    },
    // The scoreboard label: minutes while the match runs, FT once it is done.
    label() {
      return this.isOver() ? 'FT' : `${this.minutes()}'`;
    },
    // mm:ss of real time left, for the full-time screen.
    remaining() {
      return Math.max(0, this.duration - this.elapsed);
    },
    isOver() {
      return this.elapsed >= this.duration;
    },
    reset() {
      this.elapsed = 0;
      this.running = false;
    },
  };
}
