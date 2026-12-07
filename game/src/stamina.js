// A stamina meter for the player under keyboard control: sprinting drains it, walking and
// standing let it recover, and an empty meter means no sprint until it refills a little.
// Running the tank dry latches an "exhausted" state — the player must catch his breath
// (a quarter tank) before he can sprint again. Only the controlled player spends stamina;
// the AI paces itself.
export function createStaminaMeter() {
  return {
    value: 1,        // 0 empty .. 1 full
    sprinting: false,
    exhausted: false,
    drainPerSecond: 0.34,
    recoverPerSecond: 0.16,
    update(dt, wantsSprint, moving) {
      if (this.value <= 0) this.exhausted = true;
      if (this.exhausted && this.value > 0.25) this.exhausted = false;
      this.sprinting = wantsSprint && moving && this.canSprint();
      if (this.sprinting) {
        this.value = Math.max(0, this.value - this.drainPerSecond * dt);
      } else {
        this.value = Math.min(1, this.value + this.recoverPerSecond * dt);
      }
      return this.sprinting;
    },
    // Sprint is only allowed while there is something in the tank and breath is back.
    canSprint() {
      return this.value > 0.02 && !this.exhausted;
    },
  };
}
