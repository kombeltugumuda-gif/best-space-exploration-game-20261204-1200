# Starward Survey

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200/)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/kombeltugumuda-gif/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200/)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/kombeltugumuda-gif/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200/)

An original 2D space exploration game for
`best-space-exploration-game-20261204-1200` ($175, 50 paid places).
You are the survey pilot of the SS Starward. Chart all nine worlds of the
Meridian Expanse — plus two anomalies and a derelict freighter — then bring
the ship home to Harbour Light before the supplies run out.

## How to play

- **W / ↑** thrust · **A D / ← →** steer · **S** brake · **SPACE** hard brake
- **E** scan a world in reach (2 s channel, hold steady) · **E** dock at a station
- **Click the map** to set a course (autopilot flies it, scans worlds and
  docks at stations on arrival) or pick a world to navigate to
- **Click market rows** while docked to buy fuel, repairs and upgrades
- **M** mute · **P** pause · **R** restart · **Enter** begin

## The game

- **Fuel is a decision.** Thrust burns it; stations sell it; BRINDLE's skirts
  can be scooped for free and the sun's light trickles it back — if you dare
  the corona, which burns hull.
- **Time is a decision.** 720 supplies (12 minutes). Every leg costs some.
- **The map rewards going further.** Worlds pay more the farther they sit
  from home; NADIR, the rogue planet at the edge, pays the most.
- **Discoveries change the next move.** Anomalies drop clues pointing at rich
  sites; the derelict's tanks are still full.
- **Progression.** Survey data pays credits; stations sell an aux tank, a long
  scanner, an ion drive and ablative plating.
- **Hazards.** Two asteroid belts, the star's corona, and the dark between
  worlds when the tank runs dry.
- **Win:** chart all 9 worlds and dock at Harbour Light. **Lose:** hull 0,
  stranded out of fuel, or supplies exhausted.

## Layout

- `game/index.html` + `game/src/*.js` (11 files, one job each: audio, config,
  input, main, random, render, scan, ship, shots, step, world)
- `screenshots/` — 4 real renders (title, mid-survey scan, low-fuel belt, win)
- `main.ts` — the hand-in program
- `serve.ts` — `node serve.ts`, play at http://localhost:8080
- `shots.json` — the 4 staged scenes
- `vendor/makefun-game.ts` — kit copy, byte-identical to the kit

## Local checks (4 Dec 2026, all PASS)

- `node --check` on all 11 game sources: OK.
- Screenshots: `starward-survey-shots-rebuild.mjs` →
  "All 4 screenshots taken, no page errors." (1280×800 JPEG, each < 256 KiB)
- Live playtest: `starward-survey-playtest-rebuild.mjs` →
  14/14 checks pass (title → Enter → 30 s real keyboard flying, pause,
  dock + market refuel, scan charts KETHRA, restart; zero page errors,
  zero requests outside localhost).
- Autopilot plays the whole game: the staged `finish` shot is a **real win**
  (9/9 worlds, 12 discoveries, 1,750 cr in 1:19) — the game is winnable.
- Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts` → exit 0,
  dossier.json 356,167 bytes (< 1.5 MiB cap); two runs byte-identical.
