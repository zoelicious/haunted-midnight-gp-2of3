// Haunted Midnight GP — keyboard + mouse input. Arrow keys / WASD drive,
// Space starts, R restarts, M mutes, Esc pauses. Holding the mouse (or a
// touch) drives too: left half steers left, right half steers right.

export function makeInput() {
  return {
    up: false, down: false, left: false, right: false,
    keys: {},
    mouseDown: false,
    mouseX: 0,
  };
}

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

export function attachInput(input, canvas, hooks) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    input.keys[e.code] = true;
    const dir = KEYMAP[e.code];
    if (dir) input[dir] = true;
    if (e.code === 'Space') hooks.onSpace();
    if (e.code === 'KeyR') hooks.onRestart();
    if (e.code === 'KeyM') hooks.onMute();
    if (e.code === 'Escape') hooks.onPause();
  });
  window.addEventListener('keyup', (e) => {
    input.keys[e.code] = false;
    const dir = KEYMAP[e.code];
    if (dir) {
      // Only release if no other key still holds that direction.
      const stillHeld = Object.keys(KEYMAP).some(
        (code) => KEYMAP[code] === dir && input.keys[code],
      );
      input[dir] = stillHeld;
    }
  });
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
    input.keys = {};
  });

  canvas.addEventListener('pointerdown', (e) => {
    input.mouseDown = true;
    input.mouseX = e.clientX;
    hooks.onPointerDown();
  });
  window.addEventListener('pointerup', () => {
    input.mouseDown = false;
  });
  window.addEventListener('pointermove', (e) => {
    input.mouseX = e.clientX;
  });
}

// Mouse/touch driving: holding drives forward; the pointer's half steers.
export function pointerDrive(input, canvasWidth) {
  if (!input.mouseDown) return { up: false, left: false, right: false };
  const rect = { width: canvasWidth };
  void rect;
  return {
    up: true,
    left: input.mouseX < window.innerWidth / 2,
    right: input.mouseX >= window.innerWidth / 2,
  };
}

// Merge keyboard and pointer state into one drive input for the car.
export function mergedDrive(input) {
  const p = pointerDrive(input, window.innerWidth);
  return {
    up: input.up || p.up,
    down: input.down,
    left: input.left || p.left,
    right: input.right || p.right,
  };
}
