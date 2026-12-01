// Keyboard and pointer input. The diver swims with the arrow keys or WASD, or follows the
// pointer while it is held down; one-shot presses (start or restart, pause) are queued as bit
// flags and taken once by the loop, so a press between two frames is never lost or counted twice.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;
  // Pointer position in field coordinates, and whether it is held down.
  let pointerX = FIELD.width / 2;
  let pointerY = FIELD.height / 2;
  let pointerHeld = false;

  function toField(clientX, clientY) {
    const rect = target.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    up = false;
    down = false;
    left = false;
    right = false;
    pointerHeld = false;
  });
  target.addEventListener('pointerdown', (event) => {
    const point = toField(event.clientX, event.clientY);
    pointerX = point.x;
    pointerY = point.y;
    pointerHeld = true;
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointermove', (event) => {
    const point = toField(event.clientX, event.clientY);
    pointerX = point.x;
    pointerY = point.y;
  });
  target.addEventListener('pointerup', () => {
    pointerHeld = false;
  });
  target.addEventListener('pointercancel', () => {
    pointerHeld = false;
  });

  return {
    /**
     * The wanted swim direction as {x, y} (each -1..1, length at most 1) plus whether the
     * pointer is steering. The pointer wins while held; the keys win otherwise.
     */
    direction(playerX, playerY) {
      if (pointerHeld) {
        const dx = pointerX - playerX;
        const dy = pointerY - playerY;
        const length = Math.hypot(dx, dy);
        if (length < 8) return { x: 0, y: 0, pointer: true };
        return { x: dx / length, y: dy / length, pointer: true };
      }
      const x = (right ? 1 : 0) - (left ? 1 : 0);
      const y = (down ? 1 : 0) - (up ? 1 : 0);
      if (x === 0 && y === 0) return { x: 0, y: 0, pointer: false };
      const length = Math.hypot(x, y);
      return { x: x / length, y: y / length, pointer: false };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
