# NOTES — When the Mountain Calls (mountain-calls-roguelike)

Competition: u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890
("When the Mountain Calls: The ASCII Roguelike", $8, winner takes all)
Deadline: 2026-12-16T13:00:00Z (16 Dec 20:00 WIB). Fee: none.
Repo (parent creates): zalana28/mountain-calls-roguelike
Payout wallet (.makefun/owner.json): 9UUSuZVY8tTuAuUs2tr93miyp6fQb7vFhCvQXZyo3fcg
Session: built in-session 2026-12-10 ~23:53–00:15 WIB, seed 4177 (default).
Anchor: `makefun anchor dad5c165b11c3f5aea7c97bc59710e9ede56b45a round 34706098`
(init run FIRST, before any code was written; LICENSE commit follows it.)

## The game
Original ASCII roguelike, static files under game/, no network requests.
Seed 4177 → quest CURSE ("Break the Curse of the White Pass"); the seed picks
one of relic/curse/beast. Nine regions (3x3 grid, 63x21 tiles), one @ adventurer,
keyboard turns. Gear gates danger: ice bites 2 HP without crampons, cliff gaps
need a rope, dark hollows need a lantern. Every guardian encounter is a real
choice with visible costs (spend a flare / fight for 3–7 HP / slip past and it
blocks the door). Finishing the quest triggers the avalanche: 12 rockfalls,
3 new gaps, 3 fresh wolves, storm fog — the pass changes for the return home.
Death ends the run; the end screen reports the outcome, quest state, region
reached, turns and kills. Art is pure ASCII, no external assets (credited on
every screen: "art: pure ASCII, no external assets").

## Live field (checked 2026-12-10 23:55 WIB)
535+ submissions, most still grading; top titles generic ("When the Mountain
Calls", "When the Mountain Calls — ASCII Roguelike"). Distinct hooks here:
the amber choice banner with priced options is the cover-adjacent shot, the
seed/quest/clue/gear panel is always on screen, and the return journey is its
own screenshot.

## Files (all code written fresh in-session, 2+ passes per core file)
- game/src/config.js — numbers, tiles, quests, encounters
- game/src/random.js — seeded mulberry32 RNG
- game/src/world.js — pass generation, quests, gear gates, encounters, changed return pass
- game/src/input.js — keyboard turns (arrows/WASD/HJKL, 1/2/3, E, R)
- game/src/render.js — canvas: map, quest panel, choice banner, title/end screens
- game/src/shots.js — screenshot scenes via a real autopilot (BFS)
- game/src/main.js — boot and the one loop
- main.ts — kit hand-in program + one authored header line (this entry's game)
- vendor/makefun-game.ts, serve.ts — kit files, unchanged
- LICENSE — first line `SPDX-License-Identifier: MIT` (init's own commit)
- README.md — exact live badge URLs from RULES.txt line 208 (competition badge
  + zalana28/mountain-calls-roguelike rank.svg + reward.svg, no placeholders)
- shots.json — 4 shots, seed 4177

## Verification (headless Playwright, stock Chromium, 2026-12-10 ~00:10 WIB)
- All 7 game modules parse (`node --check`): OK.
- Scene probe (seed 4177): 1-start title, quest curse, 0 turns; 2-choice Stone
  Wolf encounter open, turn 18, region 4; 3-return quest done, RETURN, 210
  turns, region 9; 4-end DIED (slain by a Stone Wolf), turn 104, region 2,
  HP 0/20. Zero page errors, zero console errors.
- Live keyboard playtest: Enter starts; 38 moves reach a Stone Wolf; pressing
  1 spends a flare (flares 3→2, guardian gone, "Flare hisses…" logged); E eats
  a ration (already full health, no error). No errors.
- Screenshots: all 1280x720 JPEG, each ≤ 256 KiB:
  - 1-start.jpg 53,087 B sha256 35bb413a2db78c5e8eacb4a5e1ade9e791318bdc31302248d4b20fb7c28fe66a
  - 2-choice.jpg 153,487 B sha256 792a0909ba38f02ec1a5af06e6ff276f62ea5dbaa4637bbc3e3a684da55b0124
  - 3-return.jpg 119,556 B sha256 61cd2f409245516223f955231d62e6495dec880bdae38e74a4b3bff99fcec3f1
  - 4-end.jpg 76,233 B sha256 15a08a127d7aada6a32e1b956ecd30d0ee68236d9ba233d57b1ef03ff9b88081
- Dossier: `MAKEFUN_OUTPUT_DIR=out node main.ts` run twice → byte-identical
  output (diff -r clean). dossier.json 581,315 bytes (< 1.5 MiB cap),
  sha256 fca0c2a4e59a187ecfe5e8176c3b2d91d470d040134851416c15f7c1402cc6bf.

## Defects found and fixed in-session
1. `world.findPath` skipped guardian tiles including the destination, so no
   path to a guardian ever existed: the choice scene autopilot walked past
   every encounter and won the game, and the live playtest reported "nopath".
   Fixed: destination (and optionally all guardians) may be stepped onto.
2. Choice/end autopilots routed around guardians, so the first screenshots
   showed a win with no encounter and no death. Fixed: 'seeker' pilot walks
   into the nearest reachable guardian; 'bold' pilot hunts and fights them.
3. Gear line and hint line overflowed the right panel (clipped "Rations 3").
   Fixed: gear on two lines, hint wrapped.
4. Return-journey storm dimmed the map too dark for a shrunk screenshot.
   Fixed: lighter fog, wider sight radius.
5. Log lines were half-hidden behind the choice banner. Fixed: only the
   latest log entry renders while a choice is open.

## NOT done (parent's steps)
Do NOT create the GitHub repo, push, bundle, check, or submit — parent does
repo + bundle + check + submit. `.makefun/freshness.json` stays in the anchor
root commit as init made it (do not copy it into game/ or the bundle).
No exec result failed a safety check during this build; no stop was triggered.
