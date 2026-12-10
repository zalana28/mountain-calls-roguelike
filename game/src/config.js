// Config: every number that shapes When the Mountain Calls.
// One screen is 1280x720; the pass is a 63x21 grid of nine regions (3x3).
export const COLS = 63;
export const ROWS = 21;
export const REGION_COLS = 21;
export const REGION_ROWS = 7;
export const REGION_COUNT = 9;

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const CELL_W = 12;
export const CELL_H = 22;
export const MAP_X = 16;
export const MAP_Y = 56;
export const PANEL_X = 800;
export const PANEL_W = 464;

export const MAX_HP = 20;
export const START_FLARES = 2;
export const START_RATIONS = 1;
export const DEFAULT_SEED = 4177;

export const TILE = {
  WALL: '#',
  FLOOR: '.',
  SCREE: ',',
  CRAG: '^',
  ICE: '~',
  CLIFF: '=',
  DARK: '"',
  PINE: 'T',
  ROCKFALL: 'o',
  HOME: 'H',
  OBJECTIVE: 'X',
  GEAR_CRAMPONS: 'c',
  GEAR_ROPE: 'r',
  GEAR_LANTERN: 'l',
  GEAR_FLARE: 'f',
  GEAR_RATION: '+',
  WOLF: 'W',
  BANDIT: 'B',
  SPIRIT: 'S',
};

export const QUESTS = [
  {
    id: 'relic',
    name: 'RECOVER THE SUNKEN BELL',
    short: 'Relic',
    objective: 'the Sunken Bell',
    verb: 'Recover',
    done: 'THE BELL IS YOURS',
  },
  {
    id: 'curse',
    name: 'BREAK THE CURSE OF THE WHITE PASS',
    short: 'Curse',
    objective: 'the Curse-Stone',
    verb: 'Break',
    done: 'THE CURSE IS BROKEN',
  },
  {
    id: 'beast',
    name: 'DRIVE OUT THE WHITE BEAST',
    short: 'Beast',
    objective: 'the White Beast',
    verb: 'Drive out',
    done: 'THE BEAST IS DRIVEN OUT',
  },
];

export const GEAR_NAMES = {
  crampons: 'Crampons',
  rope: 'Rope',
  lantern: 'Lantern',
};

export const ENCOUNTERS = {
  W: { name: 'Stone Wolf', glyph: 'W', min: 3, max: 6, loot: 'ration' },
  B: { name: 'Pass Bandit', glyph: 'B', min: 4, max: 7, loot: 'flare' },
  S: { name: 'Snow Spirit', glyph: 'S', min: 2, max: 5, loot: 'ration' },
};

export const BEST_KEY = 'mountain-calls-best';
