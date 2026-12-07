// Keyboard input: a held-key set plus edge detection for the pass and shoot keys.
// Movement is WASD or the arrow keys; J / Z passes, K / X shoots (hold to charge, release
// to fire), Shift sprints, and Enter / Space starts or restarts the match.
export function createInput() {
  const held = new Set();
  const pressed = new Set();
  const released = new Set();
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    released.add(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
    pressed.clear();
    released.clear();
  });
  const any = (codes) => codes.some((code) => held.has(code));
  const tapped = (codes) => codes.some((code) => pressed.has(code));
  const letGo = (codes) => codes.some((code) => released.has(code));
  return {
    // Movement vector in screen space, normalised; {x:0,y:0} when no direction is held.
    moveVector() {
      let x = 0;
      let y = 0;
      if (any(['KeyA', 'ArrowLeft'])) x -= 1;
      if (any(['KeyD', 'ArrowRight'])) x += 1;
      if (any(['KeyW', 'ArrowUp'])) y -= 1;
      if (any(['KeyS', 'ArrowDown'])) y += 1;
      const len = Math.hypot(x, y);
      return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
    },
    sprintHeld() {
      return any(['ShiftLeft', 'ShiftRight']);
    },
    passHeld() {
      return any(['KeyJ', 'KeyZ']);
    },
    passTapped() {
      return tapped(['KeyJ', 'KeyZ']);
    },
    shootHeld() {
      return any(['KeyK', 'KeyX']);
    },
    shootReleased() {
      return letGo(['KeyK', 'KeyX']);
    },
    startTapped() {
      return tapped(['Enter', 'Space']);
    },
    // Called once per frame after the game has read the edges.
    endFrame() {
      pressed.clear();
      released.clear();
    },
  };
}
