// Screenshot scenes behind ?shot=start|choice|return|end. Each one plays the
// real rules forward from a fresh world, steered by a simple autopilot that
// walks a breadth-first path to its next goal, so every frame is what a real
// game looks like and the same seed always gives the same frame.
import { EVENT_DEAD, EVENT_WON, EVENT_QUEST } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const MAX_TURNS = 1500;

/** Next goal: the nearest unclaimed gear the road needs, else the objective, else home. */
function nextGoal(world) {
  const s = world.state;
  if (!s.questDone) {
    const need = [];
    if (!s.gear.crampons) need.push('c');
    if (!s.gear.rope) need.push('r');
    if (!s.gear.lantern) need.push('l');
    for (const glyph of need) {
      for (let y = 0; y < s.grid.length; y += 1) {
        for (let x = 0; x < s.grid[y].length; x += 1) {
          if (s.grid[y][x] === glyph) return { x, y };
        }
      }
    }
    return s.objective;
  }
  return s.home;
}

function nearestGuardian(world) {
  const s = world.state;
  const alive = s.guardians.filter((g) => g.alive);
  alive.sort((a, b) => (Math.abs(a.x - s.player.x) + Math.abs(a.y - s.player.y))
    - (Math.abs(b.x - s.player.x) + Math.abs(b.y - s.player.y)));
  // The first guardian a road actually reaches (one may sit behind a cliff
  // the player cannot cross without rope).
  for (const g of alive) {
    const path = world.findPath(s.player, { x: g.x, y: g.y }, true);
    if (path && path.length >= 2) return g;
  }
  return null;
}

/** Walk one step along the path to `goal`; returns the move's event (0 if stuck). */
function walkToward(world, goal, stepOnGuardians) {
  const s = world.state;
  const path = world.findPath(s.player, goal, stepOnGuardians);
  if (!path || path.length < 2) return 0;
  const step = path[1];
  return world.move(step.x - s.player.x, step.y - s.player.y);
}

/**
 * One autopilot turn. `style` picks the encounter policy: 'safe' spends a
 * flare when it has one and otherwise fights only with full health; 'bold'
 * hunts guardians and always fights, never eats, so it dies like a hurried
 * player; 'seeker' walks straight into the nearest guardian to open a choice.
 */
function autopilotTurn(world, style) {
  const s = world.state;
  if (s.choice) {
    if (style === 'bold') return world.resolveChoice('2');
    if (s.flares > 0) return world.resolveChoice('1');
    if (s.hp >= 12) return world.resolveChoice('2');
    return world.resolveChoice('3');
  }
  if (style === 'bold') {
    const guardian = nearestGuardian(world);
    if (guardian) return walkToward(world, guardian, true);
  }
  if (style === 'seeker') {
    const guardian = nearestGuardian(world);
    if (guardian) return walkToward(world, guardian, true);
  }
  if (style !== 'bold' && s.hp <= 8 && s.rations > 0) return world.eat();
  return walkToward(world, nextGoal(world), false);
}

function playUntil(world, style, stop) {
  for (let i = 0; i < MAX_TURNS; i += 1) {
    const event = autopilotTurn(world, style);
    if (stop(world, event)) break;
    if (world.state.outcome) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the title. choice: mid-encounter with the choice banner open.
 * return: past the quest, on the changed road home. end: the run's outcome.
 */
export function stageShot(name, world) {
  if (name === 'choice') {
    playUntil(world, 'seeker', (w) => w.state.choice !== null);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'return') {
    playUntil(world, 'safe', (w, event) => (event & EVENT_QUEST) !== 0);
    // A dozen steps into the changed pass, so rockfall and storm show.
    for (let i = 0; i < 12 && !world.state.outcome; i += 1) autopilotTurn(world, 'safe');
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    playUntil(world, 'bold', (w, event) => (event & (EVENT_DEAD | EVENT_WON)) !== 0);
    if (!world.state.outcome) {
      // The bold pilot survived: finish it honestly with the safe pilot.
      playUntil(world, 'safe', (w, event) => (event & (EVENT_DEAD | EVENT_WON)) !== 0);
    }
    return { screen: SCREEN_OVER, best: world.state.turns };
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
