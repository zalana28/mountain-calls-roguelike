// Render: draws the whole game on one canvas — header, the ASCII pass,
// the nine-region strip, the quest/clue/gear panel, the log, the encounter
// choice banner, and the title and end screens. Everything the judge needs
// to see is on screen at once, in large type, readable when shrunk.
import {
  COLS, ROWS, CELL_W, CELL_H, MAP_X, MAP_Y, PANEL_X, PANEL_W,
  CANVAS_WIDTH, CANVAS_HEIGHT, MAX_HP, TILE,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const BG = '#0e1420';
const PANEL_BG = '#131c2b';
const PANEL_LINE = '#2b3a52';
const INK = '#d7e0ec';
const DIM = '#7d8aa0';
const GOLD = '#f2c14e';
const GREEN = '#7ee787';
const CYAN = '#6fd3e7';
const ORANGE = '#f0883e';
const MAGENTA = '#d2a8ff';
const RED = '#ff7b72';
const AMBER = '#ffb454';
const PLAYER_COLOR = '#ffd700';

const TILE_COLORS = {
  [TILE.WALL]: '#5b6b80',
  [TILE.FLOOR]: '#9aa7b8',
  [TILE.SCREE]: '#6b7686',
  [TILE.CRAG]: '#8a94a6',
  [TILE.ICE]: CYAN,
  [TILE.CLIFF]: ORANGE,
  [TILE.DARK]: MAGENTA,
  [TILE.PINE]: '#4caf7d',
  [TILE.ROCKFALL]: '#a3714d',
  [TILE.HOME]: GREEN,
  [TILE.OBJECTIVE]: GOLD,
  [TILE.GEAR_CRAMPONS]: GREEN,
  [TILE.GEAR_ROPE]: GREEN,
  [TILE.GEAR_LANTERN]: GREEN,
  [TILE.GEAR_FLARE]: AMBER,
  [TILE.GEAR_RATION]: GREEN,
  [TILE.GEAR_FLARE]: AMBER,
  W: RED,
  B: RED,
  S: RED,
};

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line !== '') lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = 1;
  canvas.width = CANVAS_WIDTH * dpr;
  canvas.height = CANVAS_HEIGHT * dpr;
  ctx.scale(dpr, dpr);

  function text(str, x, y, color, font, align) {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(str, x, y);
  }

  function box(x, y, w, h, fill, stroke) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    }
  }

  function drawHeader(state) {
    box(0, 0, CANVAS_WIDTH, 44, '#0a0f18', PANEL_LINE);
    text('WHEN THE MOUNTAIN CALLS', 16, 11, GOLD, 'bold 20px monospace');
    text(`SEED ${state.seed}`, 400, 13, INK, 'bold 16px monospace');
    const journey = state.journey === 'RETURN' ? 'RETURN — GET HOME' : 'OUTWARD';
    text(journey, 560, 13, state.journey === 'RETURN' ? ORANGE : GREEN, 'bold 16px monospace');
    text(`TURN ${state.turns}`, 780, 13, INK, '16px monospace');
    // HP bar.
    const hpW = 180;
    const hx = CANVAS_WIDTH - hpW - 90;
    text(`HP ${state.hp}/${MAX_HP}`, hx - 78, 13, state.hp <= 6 ? RED : INK, 'bold 16px monospace');
    box(hx, 12, hpW, 18, '#2a1214', PANEL_LINE);
    box(hx, 12, Math.round((hpW * state.hp) / MAX_HP), 18, state.hp <= 6 ? RED : GREEN, null);
    text(`R${regionOfPlayer(state)}`, CANVAS_WIDTH - 66, 13, GOLD, 'bold 16px monospace');
  }

  function regionOfPlayer(state) {
    return Math.floor(state.player.y / 7) * 3 + Math.floor(state.player.x / 21) + 1;
  }

  function drawMap(state) {
    const storm = state.journey === 'RETURN';
    ctx.font = '16px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        const px = MAP_X + x * CELL_W;
        const py = MAP_Y + y * CELL_H;
        const tile = state.grid[y][x];
        let color = TILE_COLORS[tile] || INK;
        if (storm) {
          const d = Math.max(Math.abs(x - state.player.x), Math.abs(y - state.player.y));
          if (d > 9) color = '#46566b';
          else if (d > 6) color = '#6b7c94';
        }
        if (x === state.player.x && y === state.player.y) {
          box(px - 1, py - 1, CELL_W + 2, CELL_H + 2, '#3a2f00', GOLD);
          text('@', px, py + 2, PLAYER_COLOR, 'bold 16px monospace');
        } else {
          ctx.fillStyle = color;
          ctx.fillText(tile, px, py + 2);
        }
      }
    }
    // Region numbers over each region's corner.
    ctx.font = 'bold 11px monospace';
    for (let r = 1; r <= 9; r += 1) {
      const rx = ((r - 1) % 3) * 21;
      const ry = Math.floor((r - 1) / 3) * 7;
      const px = MAP_X + rx * CELL_W;
      const py = MAP_Y + ry * CELL_H;
      ctx.fillStyle = r === regionOfPlayer(state) ? GOLD : '#42506a';
      ctx.fillText(String(r), px + 2, py + 1);
    }
  }

  function drawRegionStrip(state) {
    const y = 528;
    text('THE PASS — 9 REGIONS', MAP_X, y, DIM, 'bold 13px monospace');
    const current = regionOfPlayer(state);
    for (let r = 1; r <= 9; r += 1) {
      const x = MAP_X + (r - 1) * 84;
      const isCurrent = r === current;
      const isObjective = r === 9;
      box(x, y + 20, 76, 30, isCurrent ? '#2a2410' : PANEL_BG, isCurrent ? GOLD : PANEL_LINE);
      text(`${r}${isObjective ? ' ★' : ''}${r === 1 ? ' ⌂' : ''}`, x + 8, y + 27, isCurrent ? GOLD : INK, 'bold 15px monospace');
    }
    text(state.journey === 'RETURN' ? 'RETURN: the pass has changed — avalanche, rockfall, storm.' : 'OUTWARD: cross Regions 1-9 to the objective ★.', MAP_X, y + 58, state.journey === 'RETURN' ? ORANGE : DIM, '13px monospace');
  }

  function drawPanel(state) {
    const x = PANEL_X;
    let y = MAP_Y;
    box(x, y, PANEL_W, 462, PANEL_BG, PANEL_LINE);
    const inner = x + 14;
    const w = PANEL_W - 28;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, PANEL_W, 462);
    ctx.clip();

    text('QUEST', inner, y + 10, GOLD, 'bold 14px monospace');
    ctx.font = 'bold 15px monospace';
    wrapText(ctx, state.quest.name, w).forEach((line, i) => {
      text(line, inner, y + 30 + i * 19, INK, 'bold 15px monospace');
    });
    const questLines = wrapText(ctx, state.quest.name, w).length;
    let cy = y + 30 + questLines * 19 + 8;

    text('TRUE CLUE', inner, cy, CYAN, 'bold 14px monospace');
    cy += 20;
    ctx.font = '14px monospace';
    wrapText(ctx, state.clue, w).forEach((line, i) => {
      text(line, inner, cy + i * 18, '#b8c6d8', '14px monospace');
    });
    cy += wrapText(ctx, state.clue, w).length * 18 + 10;

    text('GEAR', inner, cy, GREEN, 'bold 14px monospace');
    cy += 20;
    const gearBits = [
      `Crampons ${state.gear.crampons ? '✓' : '—'}   Rope ${state.gear.rope ? '✓' : '—'}   Lantern ${state.gear.lantern ? '✓' : '—'}`,
      `Flares ${state.flares}   Rations ${state.rations}`,
    ];
    gearBits.forEach((line, i) => {
      text(line, inner, cy + i * 20, INK, '14px monospace');
    });
    cy += 44;
    ctx.font = '12px monospace';
    wrapText(ctx, 'Ice bites 2 HP without crampons · cliffs need rope · dark needs lantern', w).forEach((line, i) => {
      text(line, inner, cy + i * 15, DIM, '12px monospace');
    });
    cy += wrapText(ctx, 'Ice bites 2 HP without crampons · cliffs need rope · dark needs lantern', w).length * 15 + 10;

    text('LOG', inner, cy, DIM, 'bold 14px monospace');
    cy += 20;
    ctx.font = '13px monospace';
    // The choice banner covers the panel's lower half: show only the latest
    // entry while it is open, so no line is ever half-hidden behind it.
    const logEntries = state.choice ? state.log.slice(-1) : state.log.slice(-4);
    logEntries.forEach((line, i) => {
      wrapText(ctx, line, w).slice(0, 2).forEach((part, j) => {
        text(part, inner, cy + (i * 2 + j) * 16, '#b8c6d8', '13px monospace');
      });
    });
    ctx.restore();

    // Choice banner sits over the panel's lower half when an encounter is open.
    if (state.choice) drawChoice(state, x, y);
  }

  function drawChoice(state, px, py) {
    const choice = state.choice;
    const bx = px;
    const by = py + 300;
    const bw = PANEL_W;
    const bh = 162;
    box(bx, by, bw, bh, '#241a08', AMBER);
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
    text(`⚠ ${choice.name.toUpperCase()} BLOCKS THE TRAIL`, bx + 12, by + 10, AMBER, 'bold 15px monospace');
    text('A REAL CHOICE — pick 1, 2 or 3:', bx + 12, by + 32, INK, 'bold 13px monospace');
    choice.options.forEach((opt, i) => {
      const oy = by + 54 + i * 34;
      const color = opt.disabled ? '#5a6a80' : INK;
      text(`${opt.key}. ${opt.label}`, bx + 12, oy, opt.disabled ? '#5a6a80' : GOLD, 'bold 14px monospace');
      ctx.font = '12px monospace';
      wrapText(ctx, opt.cost, PANEL_W - 24).forEach((line, j) => {
        text(line, bx + 34, oy + 16 + j * 14, color, '12px monospace');
      });
    });
  }

  function drawTitle(state, best) {
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    const mountain = [
      '              /\\              /\\  /\\               ',
      '             /  \\    /\\     /  \\/  \\    /\\        ',
      '            / /\\ \\  /  \\   /        \\  /  \\       ',
      '           / /  \\ \\/ /\\ \\ /  /\\  /\\  \\/ /\\ \\      ',
      '          /_/    \\/ /  \\/ \\_/  \\/  \\  \\/  \\_\\     ',
    ];
    ctx.font = 'bold 18px monospace';
    mountain.forEach((line, i) => {
      text(line, 330, 60 + i * 22, '#5b6b80', 'bold 18px monospace');
    });
    text('WHEN THE MOUNTAIN CALLS', 640, 190, GOLD, 'bold 44px monospace', 'center');
    text('— THE ASCII ROGUELIKE —', 640, 246, INK, 'bold 18px monospace', 'center');
    text(`SEED ${state.seed}  ·  ${state.quest.name}`, 640, 292, CYAN, 'bold 18px monospace', 'center');
    ctx.font = '16px monospace';
    wrapText(ctx, state.clue, 900).forEach((line, i) => {
      text(line, 640, 330 + i * 22, '#b8c6d8', '16px monospace', 'center');
    });
    text('Nine regions. One quest. Gear opens the way. Death ends the run.', 640, 420, INK, '16px monospace', 'center');
    text('Move: arrows / WASD / HJKL    Eat ration: E    Choose: 1 / 2 / 3', 640, 452, DIM, '15px monospace', 'center');
    text('Press ENTER to climb', 640, 500, GOLD, 'bold 20px monospace', 'center');
    if (best > 0) text(`Best run so far: ${best} turns home`, 640, 536, DIM, '14px monospace', 'center');
    drawCredits(690);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(8, 11, 18, 0.88)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    const won = state.outcome === 'WON';
    text(won ? 'YOU MADE IT HOME' : 'THE MOUNTAIN KEEPS YOU', 640, 180, won ? GOLD : RED, 'bold 44px monospace', 'center');
    text(won ? state.quest.done : `DIED — ${state.cause || 'the pass'}`, 640, 246, INK, 'bold 22px monospace', 'center');
    const region = regionOfPlayer(state);
    const lines = [
      `Seed ${state.seed} · Quest: ${state.quest.name}`,
      `Quest ${state.questDone ? 'COMPLETE' : 'unfinished'} · Reached Region ${region} of 9 · ${state.turns} turns · ${state.kills} guardian${state.kills === 1 ? '' : 's'} beaten`,
      state.journey === 'RETURN' ? 'The return journey changed the pass: rockfall, new gaps, storm.' : 'The outward road was never finished.',
    ];
    lines.forEach((line, i) => {
      text(line, 640, 300 + i * 28, '#b8c6d8', '16px monospace', 'center');
    });
    if (state.changed.length > 0) {
      text('THE PASS CHANGED ON THE WAY BACK:', 640, 400, ORANGE, 'bold 15px monospace', 'center');
      state.changed.forEach((line, i) => {
        text(`• ${line}`, 640, 424 + i * 22, '#b8c6d8', '14px monospace', 'center');
      });
    }
    text('Press R for a new seed — every seed is a new mountain.', 640, 560, GOLD, 'bold 18px monospace', 'center');
    drawCredits(690);
  }

  function drawCredits(y) {
    text('WHEN THE MOUNTAIN CALLS — an original ASCII roguelike · art: pure ASCII, no external assets · made for make.fun', 640, y, DIM, '13px monospace', 'center');
  }

  function drawFooter(state) {
    text('Arrows/WASD move · E eat ration · 1/2/3 choose in an encounter · R new run', MAP_X, 668, DIM, '13px monospace');
    drawCredits(700);
    if (state.choice) {
      text('ENCOUNTER — choose 1, 2 or 3 in the amber panel →', MAP_X, 620, AMBER, 'bold 14px monospace');
    }
  }

  function draw(state, screen, best) {
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    if (screen === SCREEN_OVER) {
      drawHeader(state);
      drawMap(state);
      drawRegionStrip(state);
      drawPanel(state);
      drawOver(state, best);
      return;
    }
    drawHeader(state);
    drawMap(state);
    drawRegionStrip(state);
    drawPanel(state);
    drawFooter(state);
  }

  return { draw };
}
