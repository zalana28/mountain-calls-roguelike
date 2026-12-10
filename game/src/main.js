// Boot and the one loop: the game is turn-based, so the loop only paints;
// each key press is one turn. Screens: title, play (with encounters), over.
//
// ?seed=N fixes the mountain. ?shot=start|choice|return|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, DEFAULT_SEED } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_DEAD, EVENT_WON } from './world.js';
import { ACTION_CONFIRM, ACTION_EAT, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : DEFAULT_SEED;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed), seed);
// Debug handle for the headless playtest (read-only state inspection).
window.__mountain = world;
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(window);
  let screen = SCREEN_TITLE;
  let best = readBest();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    screen = SCREEN_PLAY;
    announce(`Playing. Seed ${seed}. ${world.state.quest.name}.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.outcome === 'WON' && world.state.turns > 0) {
      if (best === 0 || world.state.turns < best) {
        best = world.state.turns;
        saveBest(best);
      }
    }
    announce(world.state.outcome === 'WON' ? 'You made it home. Quest complete.' : `You died — ${world.state.cause}.`);
  }

  function handleKey() {
    const key = input.takeKey();
    if (key) {
      if (screen !== SCREEN_PLAY) return;
      if (key.type === 'move') {
        const event = world.move(key.dx, key.dy);
        if (event & (EVENT_DEAD | EVENT_WON)) endGame();
      } else if (key.type === 'choice') {
        if (world.state.choice) {
          const event = world.resolveChoice(key.key);
          if (event & (EVENT_DEAD | EVENT_WON)) endGame();
        }
      }
      return;
    }
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) startGame();
    else if (actions & ACTION_EAT && screen === SCREEN_PLAY) {
      world.eat();
    }
  }

  function frame() {
    requestAnimationFrame(frame);
    handleKey();
    renderer.draw(world.state, screen, best);
  }

  announce('When the Mountain Calls. Press Enter to climb.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
