// World: builds the seeded nine-region pass and runs its rules.
// The pass is a 63x21 grid: nine regions in a 3x3 grid, each 21x7, joined by
// doors. One seed picks one quest, one true clue, and where the gear lies.
// Gear gates danger: ice costs HP without crampons, cliffs need a rope,
// dark hollows need a lantern. Finishing the quest remakes the pass.
import {
  COLS, ROWS, REGION_COLS, REGION_ROWS, TILE, QUESTS, ENCOUNTERS, MAX_HP,
} from './config.js';
import { createRandom } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_DEAD = 1;
export const EVENT_WON = 2;
export const EVENT_QUEST = 4;
export const EVENT_CHOICE = 8;

function regionOf(x, y) {
  return Math.floor(y / REGION_ROWS) * 3 + Math.floor(x / REGION_COLS) + 1;
}

function regionRect(region) {
  const r = region - 1;
  return {
    x0: (r % 3) * REGION_COLS,
    y0: Math.floor(r / 3) * REGION_ROWS,
    x1: (r % 3) * REGION_COLS + REGION_COLS - 1,
    y1: Math.floor(r / 3) * REGION_ROWS + REGION_ROWS - 1,
  };
}

function randomFloorIn(rng, grid, region, avoid) {
  const rect = regionRect(region);
  for (let tries = 0; tries < 200; tries += 1) {
    const x = rect.x0 + 1 + rng.int(0, REGION_COLS - 3);
    const y = rect.y0 + 1 + rng.int(0, REGION_ROWS - 3);
    const t = grid[y][x];
    if (t !== TILE.FLOOR && t !== TILE.SCREE) continue;
    if (avoid && avoid.some((p) => p.x === x && p.y === y)) continue;
    return { x, y };
  }
  return { x: rect.x0 + 2, y: rect.y0 + 2 };
}

export function createWorld(rng, seed) {
  const quest = QUESTS[((seed % 3) + 3) % 3];
  const grid = [];
  for (let y = 0; y < ROWS; y += 1) {
    grid.push(new Array(COLS).fill(TILE.FLOOR));
  }

  // Outer rock rim.
  for (let x = 0; x < COLS; x += 1) { grid[0][x] = TILE.WALL; grid[ROWS - 1][x] = TILE.WALL; }
  for (let y = 0; y < ROWS; y += 1) { grid[y][0] = TILE.WALL; grid[y][COLS - 1] = TILE.WALL; }

  // Region borders are rock with one door each way; the pass is one road.
  for (let r = 1; r <= 9; r += 1) {
    const rect = regionRect(r);
    // Vertical borders (between region columns).
    if (r % 3 !== 0) {
      const doorY = rect.y0 + 3 + rng.int(0, 1);
      for (let y = rect.y0; y <= rect.y1; y += 1) {
        if (y !== doorY) grid[y][rect.x1 + 1] = TILE.WALL;
      }
    }
    // Horizontal borders (between region rows).
    if (r <= 6) {
      const doorX = rect.x0 + 9 + rng.int(0, 3);
      for (let x = rect.x0; x <= rect.x1; x += 1) {
        if (x !== doorX) grid[rect.y1 + 1][x] = TILE.WALL;
      }
    }
  }

  // Scatter: crags, pines and scree, never on a door line.
  for (let i = 0; i < 46; i += 1) {
    const x = 1 + rng.int(0, COLS - 3);
    const y = 1 + rng.int(0, ROWS - 3);
    if (grid[y][x] !== TILE.FLOOR) continue;
    grid[y][x] = rng.next() < 0.5 ? TILE.CRAG : TILE.PINE;
  }
  for (let i = 0; i < 60; i += 1) {
    const x = 1 + rng.int(0, COLS - 3);
    const y = 1 + rng.int(0, ROWS - 3);
    if (grid[y][x] === TILE.FLOOR) grid[y][x] = TILE.SCREE;
  }

  // Danger bands, each gating one kind of gear.
  const iceRow = 2 + rng.int(0, 3);
  const iceRegion = 8;
  const iceRect = regionRect(iceRegion);
  for (let x = iceRect.x0 + 2; x <= iceRect.x1 - 2; x += 1) grid[iceRect.y0 + iceRow][x] = TILE.ICE;
  const cliffCol = 8 + rng.int(0, 4);
  const cliffRect = regionRect(5);
  for (let y = cliffRect.y0 + 1; y <= cliffRect.y1 - 1; y += 1) grid[y][cliffRect.x0 + cliffCol] = TILE.CLIFF;
  const darkRect = regionRect(6);
  for (let y = darkRect.y0 + 2; y <= darkRect.y1 - 2; y += 1) {
    for (let x = darkRect.x0 + 8; x <= darkRect.x0 + 12; x += 1) grid[y][x] = TILE.DARK;
  }

  const placed = [];
  const place = (tile, region) => {
    const p = randomFloorIn(rng, grid, region, placed);
    grid[p.y][p.x] = tile;
    placed.push(p);
    return p;
  };

  // Base camp (home) in region 1; the quest objective in region 9.
  const home = { x: regionRect(1).x0 + 2, y: regionRect(1).y0 + 3 };
  grid[home.y][home.x] = TILE.HOME;
  const objective = randomFloorIn(rng, grid, 9, [home]);
  grid[objective.y][objective.x] = TILE.OBJECTIVE;

  // Gear: the key to each danger, placed before it on the road.
  place(TILE.GEAR_CRAMPONS, 3);
  place(TILE.GEAR_ROPE, 4);
  place(TILE.GEAR_LANTERN, 6);
  place(TILE.GEAR_FLARE, 2);
  place(TILE.GEAR_FLARE, 7);
  place(TILE.GEAR_RATION, 2);
  place(TILE.GEAR_RATION, 5);
  place(TILE.GEAR_RATION, 8);

  // Guardians: ordinary encounters, one per region on the road.
  const guardians = [];
  const guardianKinds = [['W', 2], ['W', 4], ['B', 5], ['W', 7], ['S', 8]];
  for (const [kind, region] of guardianKinds) {
    const p = place(kind, region);
    guardians.push({ kind, x: p.x, y: p.y, alive: true });
  }

  const clue = clueFor(seed, quest);

  const state = {
    seed,
    quest,
    clue,
    grid,
    guardians,
    home,
    objective,
    player: { x: home.x + 1, y: home.y },
    hp: MAX_HP,
    flares: 2,
    rations: 1,
    gear: { crampons: false, rope: false, lantern: false },
    journey: 'OUTWARD',
    questDone: false,
    turns: 0,
    kills: 0,
    log: [
      `Seed ${seed} — ${quest.name}.`,
      clue,
      'Reach Region 9. Bring the answer home.',
    ],
    choice: null,
    outcome: null,
    cause: null,
    changed: [],
  };

  function say(text) {
    state.log.push(text);
    if (state.log.length > 6) state.log.shift();
  }

  function tileAt(x, y) {
    return grid[y][x];
  }

  function guardianAt(x, y) {
    return state.guardians.find((g) => g.alive && g.x === x && g.y === y) || null;
  }

  function passable(x, y) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
    const t = tileAt(x, y);
    if (t === TILE.WALL || t === TILE.CRAG || t === TILE.PINE || t === TILE.ROCKFALL) return false;
    if (t === TILE.CLIFF && !state.gear.rope) return false;
    if (t === TILE.DARK && !state.gear.lantern) return false;
    return true;
  }

  // Breadth-first path over tiles the player can stand on; ice costs extra.
  // Guardians block the road, except the destination itself when the caller
  // wants to step onto one (an encounter), or every guardian when asked.
  function findPath(from, to, stepOnGuardians) {
    const key = (x, y) => `${x},${y}`;
    const prev = new Map([[key(from.x, from.y), null]]);
    const queue = [from];
    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur.x === to.x && cur.y === to.y) {
        const path = [];
        let node = cur;
        while (node) { path.unshift(node); node = prev.get(key(node.x, node.y)); }
        return path;
      }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (!passable(nx, ny)) continue;
        if (guardianAt(nx, ny) && !stepOnGuardians && !(nx === to.x && ny === to.y)) continue;
        const k = key(nx, ny);
        if (prev.has(k)) continue;
        prev.set(k, cur);
        queue.push({ x: nx, y: ny });
      }
    }
    return null;
  }

  function damage(amount, cause) {
    state.hp -= amount;
    if (state.hp <= 0) {
      state.hp = 0;
      state.outcome = 'DIED';
      state.cause = cause;
      say(`You died — ${cause}. The mountain keeps you.`);
      return EVENT_DEAD;
    }
    return EVENT_NONE;
  }

  function changePass() {
    // The avalanche remakes the trail: rockfall blocks old ground, new gaps
    // open in the region walls, fresh wolves move in, and a storm closes in.
    const changes = [];
    let made = 0;
    for (let tries = 0; tries < 400 && made < 12; tries += 1) {
      const x = 1 + rng.int(0, COLS - 3);
      const y = 1 + rng.int(0, ROWS - 3);
      const t = grid[y][x];
      if (t !== TILE.FLOOR && t !== TILE.SCREE) continue;
      if (x === state.player.x && y === state.player.y) continue;
      if (x === home.x && y === home.y) continue;
      grid[y][x] = TILE.ROCKFALL;
      made += 1;
    }
    changes.push(`${made} rockfalls block the old trail`);
    let gaps = 0;
    for (let tries = 0; tries < 120 && gaps < 3; tries += 1) {
      const x = 1 + rng.int(0, COLS - 3);
      const y = 1 + rng.int(0, ROWS - 3);
      if (grid[y][x] !== TILE.WALL) continue;
      if (y === 0 || y === ROWS - 1 || x === 0 || x === COLS - 1) continue;
      grid[y][x] = TILE.FLOOR;
      gaps += 1;
    }
    changes.push(`${gaps} new gaps torn through the rock`);
    for (let i = 0; i < 3; i += 1) {
      const p = randomFloorIn(rng, grid, 1 + rng.int(0, 8), placed);
      grid[p.y][p.x] = 'W';
      state.guardians.push({ kind: 'W', x: p.x, y: p.y, alive: true });
    }
    changes.push('fresh wolves prowl the changed pass');
    changes.push('a snowstorm closes in — sight shrinks');
    state.changed = changes;
    state.journey = 'RETURN';
    say('THE PASS HAS CHANGED — an avalanche remade the trail!');
    say('Storm coming. Get home to Base Camp (H), Region 1.');
  }

  function completeQuest() {
    state.questDone = true;
    say(`${quest.done}! Now bring it home — Region 1.`);
    changePass();
    return EVENT_QUEST;
  }

  function openChoice(guardian) {
    const info = ENCOUNTERS[guardian.kind];
    state.choice = {
      guardian,
      name: info.name,
      options: [
        {
          key: '1',
          label: 'SPEND A FLARE',
          cost: state.flares > 0 ? 'Costs 1 flare — the thing backs off, no harm.' : 'NO FLARES LEFT — pick another way.',
          disabled: state.flares === 0,
        },
        {
          key: '2',
          label: 'FIGHT WITH YOUR KNIFE',
          cost: `Risk: lose ${info.min}-${info.max} HP. Win: take its cache (+1 ${info.loot}).`,
          disabled: false,
        },
        {
          key: '3',
          label: 'SLIP PAST — RETREAT',
          cost: 'Costs the turn. It moves to block the door behind you.',
          disabled: false,
        },
      ],
    };
    say(`${info.name} blocks the trail! Choose: flare, fight, or slip past.`);
    return EVENT_CHOICE;
  }

  function resolveChoice(key) {
    const choice = state.choice;
    if (!choice) return EVENT_NONE;
    const guardian = choice.guardian;
    const info = ENCOUNTERS[guardian.kind];
    state.choice = null;
    if (key === '1') {
      if (state.flares === 0) {
        say('No flares left — the choice is still open.');
        state.choice = choice;
        return EVENT_NONE;
      }
      state.flares -= 1;
      guardian.alive = false;
      grid[guardian.y][guardian.x] = TILE.FLOOR;
      say(`Flare hisses — the ${info.name} backs off into the dark. (1 flare left: ${state.flares})`);
      return EVENT_NONE;
    }
    if (key === '2') {
      const hurt = rng.int(info.min, info.max);
      guardian.alive = false;
      grid[guardian.y][guardian.x] = TILE.FLOOR;
      state.kills += 1;
      if (info.loot === 'flare') state.flares += 1;
      else state.rations += 1;
      say(`You fight the ${info.name} — it falls, but it costs you ${hurt} HP. (+1 ${info.loot})`);
      return damage(hurt, `slain by a ${info.name}`);
    }
    // Slip past: step away from the guardian, and it moves to block the door.
    const back = {
      x: state.player.x - Math.sign(guardian.x - state.player.x),
      y: state.player.y - Math.sign(guardian.y - state.player.y),
    };
    if (passable(back.x, back.y) && !guardianAt(back.x, back.y)) {
      state.player.x = back.x;
      state.player.y = back.y;
    }
    grid[guardian.y][guardian.x] = TILE.FLOOR;
    const door = nearestDoor(guardian);
    guardian.x = door.x;
    guardian.y = door.y;
    grid[door.y][door.x] = guardian.kind;
    say(`You slip past — but the ${info.name} moves to block the door behind you.`);
    return EVENT_NONE;
  }

  function nearestDoor(guardian) {
    // The door of the guardian's own region, on the side toward home.
    const region = regionOf(guardian.x, guardian.y);
    const rect = regionRect(region);
    const candidates = [];
    for (let y = rect.y0; y <= rect.y1; y += 1) {
      for (let x = rect.x0; x <= rect.x1; x += 1) {
        if (grid[y][x] === TILE.FLOOR || grid[y][x] === TILE.SCREE) {
          const nearWall = (x === rect.x0 || x === rect.x1 || y === rect.y0 || y === rect.y1);
          if (nearWall) candidates.push({ x, y });
        }
      }
    }
    if (candidates.length === 0) return { x: guardian.x, y: guardian.y };
    candidates.sort((a, b) => (Math.abs(a.x - home.x) + Math.abs(a.y - home.y)) - (Math.abs(b.x - home.x) + Math.abs(b.y - home.y)));
    return candidates[0];
  }

  function stepOn(x, y) {
    const t = tileAt(x, y);
    if (t === TILE.GEAR_CRAMPONS) {
      state.gear.crampons = true;
      grid[y][x] = TILE.FLOOR;
      say('Found CRAMPONS — the ice no longer bites.');
    } else if (t === TILE.GEAR_ROPE) {
      state.gear.rope = true;
      grid[y][x] = TILE.FLOOR;
      say('Found a ROPE — cliff gaps can be crossed.');
    } else if (t === TILE.GEAR_LANTERN) {
      state.gear.lantern = true;
      grid[y][x] = TILE.FLOOR;
      say('Found a LANTERN — the dark hollows open.');
    } else if (t === TILE.GEAR_FLARE) {
      state.flares += 1;
      grid[y][x] = TILE.FLOOR;
      say(`Found a FLARE cache. (Flares: ${state.flares})`);
    } else if (t === TILE.GEAR_RATION) {
      state.rations += 1;
      grid[y][x] = TILE.FLOOR;
      say(`Found RATIONS. (Rations: ${state.rations})`);
    } else if (t === TILE.ICE && !state.gear.crampons) {
      say('The ice bites — you slip and it costs 2 HP.');
      return damage(2, 'frozen on the ice');
    }
    if (t === TILE.OBJECTIVE && !state.questDone) return completeQuest();
    if (t === TILE.HOME && state.questDone && state.journey === 'RETURN') {
      state.outcome = 'WON';
      say(`${quest.done} — and you made it home. The mountain lets you go.`);
      return EVENT_WON;
    }
    return EVENT_NONE;
  }

  function move(dx, dy) {
    if (state.outcome) return EVENT_NONE;
    if (state.choice) return EVENT_NONE;
    const nx = state.player.x + dx;
    const ny = state.player.y + dy;
    const guardian = guardianAt(nx, ny);
    if (guardian) {
      state.turns += 1;
      return openChoice(guardian);
    }
    if (!passable(nx, ny)) {
      const t = tileAt(nx, ny);
      if (t === TILE.CLIFF) say('The gap is too wide — you need a ROPE.');
      else if (t === TILE.DARK) say('Too dark to enter — you need a LANTERN.');
      else if (t === TILE.ROCKFALL) say('Rockfall blocks the old trail — find another way.');
      else say('Rock. No way through.');
      return EVENT_NONE;
    }
    state.player.x = nx;
    state.player.y = ny;
    state.turns += 1;
    return stepOn(nx, ny);
  }

  function eat() {
    if (state.rations === 0) { say('No rations left.'); return EVENT_NONE; }
    if (state.hp >= MAX_HP) { say('Already at full health.'); return EVENT_NONE; }
    state.rations -= 1;
    state.hp = Math.min(MAX_HP, state.hp + 6);
    say(`You eat. (+6 HP — now ${state.hp}/${MAX_HP})`);
    state.turns += 1;
    return EVENT_NONE;
  }

  function reset() {
    // Rebuild is cheap and keeps every run honest: a fresh world per seed.
    const fresh = createWorld(createRandom(seed), seed);
    const keep = state;
    Object.assign(keep, fresh.state);
    // The fresh state's log is its own; keep the object identity callers hold.
  }

  return {
    state,
    tileAt,
    guardianAt,
    passable,
    findPath,
    move,
    eat,
    resolveChoice,
    reset,
    regionOf,
  };
}

function clueFor(seed, quest) {
  const iceRegion = 8;
  const lines = {
    relic: [
      `CLUE: The Bell sleeps beyond the frozen falls (Region ${iceRegion}). Crampons from the old hut (Region 3) open the ice.`,
      `CLUE: A shepherd swears the Bell rings under the ice (Region ${iceRegion}). Take crampons from the hut (Region 3) first.`,
    ],
    curse: [
      `CLUE: The Curse-Stone waits past the dark hollow (Region 6). A lantern from the shrine cache (Region 6) lights the way.`,
      `CLUE: Only lamplight breaks the curse (Region 6 hollow). The stone itself stands in Region 9.`,
    ],
    beast: [
      `CLUE: The White Beast dens in Region 9, past the cliff gap (Region 5). Rope from the climbers' cache (Region 4) gets you over.`,
      `CLUE: Track the Beast to Region 9 — but the gap in Region 5 needs rope, and the rope hangs in Region 4.`,
    ],
  };
  return lines[quest.id][seed % 2];
}
