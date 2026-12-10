// Input: one keyboard turn at a time. Arrow keys, WASD and vi keys move;
// 1/2/3 answer an encounter; E eats a ration; Enter starts; R restarts.
// Keys are queued and taken one per turn so a held key never double-moves.
export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_EAT = 4;

const MOVE_KEYS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  K: [0, -1], J: [0, 1], H: [-1, 0], L: [1, 0],
};

export function createInput(target) {
  const queue = [];
  let actions = 0;

  function onKey(event) {
    const key = event.key;
    if (MOVE_KEYS[key]) {
      queue.push({ type: 'move', dx: MOVE_KEYS[key][0], dy: MOVE_KEYS[key][1] });
      event.preventDefault();
      return;
    }
    if (key === '1' || key === '2' || key === '3') {
      queue.push({ type: 'choice', key });
      event.preventDefault();
      return;
    }
    if (key === 'Enter' || key === ' ') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
      return;
    }
    if (key === 'r' || key === 'R') {
      actions |= ACTION_RESTART;
      return;
    }
    if (key === 'e' || key === 'E') {
      actions |= ACTION_EAT;
      return;
    }
  }

  target.addEventListener('keydown', onKey);

  return {
    /** The next queued discrete key, or null. */
    takeKey() {
      return queue.shift() || null;
    },
    /** One-shot action bits (confirm / restart / eat); cleared on read. */
    takeActions() {
      const value = actions;
      actions = 0;
      return value;
    },
  };
}
