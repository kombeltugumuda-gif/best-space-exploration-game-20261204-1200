// Starward Survey — world.js
// Builds the whole expedition: the map's places, the ship, and the run
// state (fuel, hull, supplies, credits, log). A fresh world is a fresh run.

import {
  MAP, SHIP, RUN, STAR, WORLDS, STATIONS, ANOMALIES, DERELICT, BELTS,
} from './config.js';
import { makeRng, range } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const planets = WORLDS.map((w) => ({ ...w, charted: false }));
  const stations = STATIONS.map((s) => ({ ...s }));
  const anomalies = ANOMALIES.map((a) => ({ ...a, surveyed: false }));
  const derelict = { ...DERELICT, salvaged: false };
  const belts = BELTS.map((b) => {
    const rocks = [];
    for (let i = 0; i < b.rocks; i += 1) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * b.r;
      rocks.push({
        x: b.x + Math.cos(a) * d,
        y: b.y + Math.sin(a) * d,
        r: range(rng, 5, 13),
        spin: range(rng, -0.6, 0.6),
      });
    }
    return { ...b, rocks };
  });
  // Starfield: fixed stars scattered over the whole map, plus a few bright
  // ones the renderer gives a cross flare.
  const stars = [];
  for (let i = 0; i < 520; i += 1) {
    stars.push({
      x: rng() * MAP.width,
      y: rng() * MAP.height,
      r: range(rng, 0.6, 2.1),
      bright: rng() < 0.06,
      tw: range(rng, 0, Math.PI * 2),
    });
  }
  const state = {
    screen: 'title',      // title | play
    time: 0,              // expedition clock, seconds
    fuel: RUN.startFuel,
    fuelMax: RUN.startFuelMax,
    hull: RUN.startHull,
    credits: RUN.startCredits,
    supplies: RUN.startSupplies,
    charted: 0,           // worlds charted, of 9
    discoveries: 0,       // worlds + anomalies + derelict
    log: [],              // [{ t, text }] oldest first
    docked: null,         // station object while docked
    paused: false,
    over: null,           // null | 'win' | 'hull' | 'fuel' | 'supplies'
    winStats: null,
    ship: {
      x: SHIP.spawnX, y: SHIP.spawnY,
      vx: 0, vy: 0,
      angle: SHIP.spawnAngle,
    },
    course: null,         // { x, y, kind, ref } autopilot target
    scan: null,           // { kind, ref, progress, seconds }
    upgrades: { tank: false, scanner: false, drive: false, plating: false },
    muted: false,
    thrusting: false,
    rockCooldown: 0,
    alarmCooldown: 0,
  };
  return {
    seed, rng, star: { ...STAR }, planets, stations, anomalies, derelict,
    belts, stars, state,
    ui: { marketRows: [] },   // filled by the renderer each frame
  };
}

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function addLog(world, text) {
  const { state } = world;
  state.log.push({ t: state.time, text });
  if (state.log.length > 30) state.log.shift();
}
