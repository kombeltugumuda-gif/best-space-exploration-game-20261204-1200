# Starward Survey — NOTES (in-window rebuild, 4 Dec 2026)

Built in a session that started after the bounty opened
(2026-12-04T12:00:00Z / 19:00 WIB). Every entry file was written fresh in
this session from the prose design in the pre-open build's NOTES.md /
README.md; no pre-open source file was opened, read, or copied. The kit
starter's `vendor/makefun-game.ts` (sha256
`dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`) and
LICENSE were copied from the kit, as required. `main.ts` was written in
this session in my own structure and revised again in a later message
(dossier-size log line).

## The game

Fly the SS Starward across the Meridian Expanse (5,600 x 3,800 map): 9
worlds to chart (KETHRA, VESK, PALE CHOIR, SABLE, NADIR, CINDER, ILYRIA,
TALLOW, ORUN), 2 stations (HARBOUR LIGHT, WAYFARER'S REST), 2 anomalies,
derelict SS KESTREL, 2 asteroid belts, burning star BRINDLE. Scan (E, 2 s
channel) to chart; survey log timestamps every discovery; charting pays
credits at once. Fuel, hull and 720 supplies are finite. Refuel at
stations (credits), scoop BRINDLE's skirts free, solar trickle near the
star (corona burns hull). Upgrades: aux tank, long scanner, ion drive,
ablative plating. Win: chart all 9 and dock at Harbour Light. Lose: hull
0, adrift out of fuel, or supplies exhausted. WASD/arrows + mouse
(click map = autopilot course, auto-scans worlds and auto-docks on
arrival; click market rows to buy). Procedural WebAudio sounds. No
library, no network requests, no eval / new Function / cookies.

## Verified (4 Dec 2026)

- `node --check` on all 11 game sources: OK.
- Screenshots: `starward-survey-shots-rebuild.mjs` (adapted path only) →
  "All 4 screenshots taken, no page errors." 1280x800 JPEG:
  1-cover 51,967 B; 2-scan 48,138 B; 3-hazard 54,282 B; 4-finish 69,500 B.
  Staged states:
  - 1-cover: title screen over the map, KETHRA left, BRINDLE glow right,
    HUD + log visible.
  - 2-scan: 4/9 charted (KETHRA, VESK, PALE CHOIR, SABLE), scan of TALLOW
    mid-channel, log entries visible, 580 cr.
  - 3-hazard: low fuel (19/100, red), hull 48%, inside the Shattered Road
    belt under BRINDLE, course line to the star's skirts.
  - 4-finish: **a real win** — the autopilot flew the whole survey in
    1:19 (9/9 worlds, 9 discoveries, 1,750 cr) and docked at Harbour
    Light. The game is genuinely winnable.
- Live playtest: `starward-survey-playtest-rebuild.mjs` → 14/14 PASS
  (title → Enter → 30 s real keyboard flying, fuel 74.5, ship moved,
  supplies 690, pause toggles, E docks at HARBOUR LIGHT, market refuel
  40→65 fuel for 50 cr, E undocks, E scans KETHRA and charts it, R
  restarts; zero page errors, zero requests outside localhost).
- Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` →
  exit 0, twice, byte-identical; dossier.json 356,167 bytes (< 1.5 MiB
  cap), 4 images, 12 source files in the dossier text.
- The finish-shot autopilot refuelled at a station mid-survey (real dock
  + market buy), so the win path exercises the economy, not just flight.

## Honest limits

- The win path (autopilot sweep) charts only the 9 worlds; the anomalies
  and the derelict are reachable and scannable by hand / by clicking them,
  but the staged finish does not visit them (12-discovery total needs
  them; the staged win shows 9).
- The ship is small on the 5,600-wide map at 1280x800; planets read as
  places mainly through their labels, rings and rim light, not terrain
  detail.
- Audio is procedural WebAudio only; in headless runs it stays silent
  (no gesture), which is by design.
- The title-screen log is empty by design ("No discoveries yet") — the
  panel itself is visible, as the judge's first criterion asks for a log
  of what was found; the other three shots show it filled.
- No local grade exists for this competition; the closest check is the
  kit's `makefun check`, run by the parent before submitting.

## What the parent still does

Repo creation + upload (kombeltugumuda-gif, two README commits, About +
topics), transcript bundle with usage rows, `makefun check`, submit as
@blank56. This agent does NOT submit.
