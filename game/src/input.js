// Rooftop Rumble: keyboard input. Two players share one keyboard; each side
// gets its own key map, and the game reads edges (a press this step) for
// attacks and jumps so a held key never fires twice.
const KEYS = new Set();
const PRESSED = new Set();

export const P1_MAP = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  heavy: 'KeyG',
};

export const P2_MAP = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'KeyK',
  heavy: 'KeyL',
};

export function installKeyboard() {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    KEYS.add(event.code);
    PRESSED.add(event.code);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    KEYS.delete(event.code);
    // Note: PRESSED is deliberately not cleared here. A quick tap fires
    // keydown and keyup between two frames; the edge must survive until the
    // next tick reads it, or the press would be lost. Stale edges are
    // dropped instead when a screen changes (see clearPressed in main.js).
  });
  window.addEventListener('blur', () => {
    KEYS.clear();
    PRESSED.clear();
  });
}

/** Read one player's controls for this step; `pressed` edges are consumed. */
export function readPlayer(map) {
  const held = (code) => KEYS.has(code);
  const edge = (code) => {
    if (!PRESSED.has(code)) return false;
    PRESSED.delete(code);
    return true;
  };
  return {
    move: (held(map.right) ? 1 : 0) - (held(map.left) ? 1 : 0),
    jump: edge(map.jump),
    block: held(map.block),
    jab: edge(map.jab),
    heavy: edge(map.heavy),
  };
}

/** Any fresh key edge at all (used on the title and match-end screens). */
export function anyKeyPressed() {
  if (PRESSED.size === 0) return false;
  PRESSED.clear();
  return true;
}

/** Drop every pending key edge, e.g. keys held down when a screen changes. */
export function clearPressed() {
  PRESSED.clear();
}

/** A scripted input, for the screenshot autopilot: same shape as readPlayer. */
export function scriptedInput({ move = 0, jump = false, block = false, jab = false, heavy = false } = {}) {
  return { move, jump, block, jab, heavy };
}
