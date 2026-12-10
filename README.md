[![make.fun](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/zalana28/mountain-calls-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/zalana28/mountain-calls-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

# When the Mountain Calls — The ASCII Roguelike

An original desktop-browser ASCII roguelike for the [make.fun bounty](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) ($8, winner takes all).

One adventurer (`@`) crosses a seeded mountain pass of **nine connected regions**, one keyboard turn at a time. Each seed sets exactly one quest — recover a relic, break a curse, or drive out a beast — with a true clue pointing the way. Gear found in the pass gates the dangers: crampons for the ice, rope for the cliff gaps, a lantern for the dark hollows. Finish the quest and the pass **changes behind you** — avalanche, rockfall, new gaps, a storm — for the journey home. Death ends the run.

## The tactical heart

Every ordinary encounter is a real choice, shown with its costs on screen:

1. **Spend a flare** — the thing backs off, no harm, but flares are scarce.
2. **Fight with your knife** — risk 3–7 HP, win the guardian's cache.
3. **Slip past** — costs the turn, and the guardian moves to block the door behind you.

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

Move with arrows / WASD / HJKL. `E` eats a ration (+6 HP). `1` / `2` / `3` answer an encounter. `R` starts a new run. `?seed=N` fixes the mountain; the default seed is 4177.

## Layout

- `game/src/config.js` — numbers, tiles, quests, encounters
- `game/src/random.js` — the seeded RNG (mulberry32)
- `game/src/world.js` — pass generation, quests, gear gates, encounters, the changed return pass
- `game/src/input.js` — keyboard turns
- `game/src/render.js` — canvas drawing: map, quest panel, choice banner, title and end screens
- `game/src/shots.js` — screenshot scenes, played by a real autopilot
- `game/src/main.js` — boot and the one loop
- `main.ts` — the make.fun hand-in program (copies `game/` + `screenshots/`, writes `dossier.json`)

Art is pure ASCII drawn by the game's own code — no external assets, no network requests.
