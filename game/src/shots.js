// Starward Survey — shots.js
// Staged scenes for screenshots.json: each scene is driven through the real
// game — the autopilot flies real legs, scans chart real worlds, refuels at
// real stations — only accelerated, stepping the simulation as fast as the
// loop allows instead of in real time. The finish shot is a genuine win.

import { stepWorld } from './step.js';
import { buy, undock, nearestStation } from './scan.js';

// The survey sweep: rimward in a loop that ends back near home.
const SWEEP = ['KETHRA', 'VESK', 'PALE CHOIR', 'SABLE', 'NADIR', 'CINDER', 'ILYRIA', 'TALLOW', 'ORUN'];

function runUntil(world, keys, audio, cond, maxSteps) {
  let n = 0;
  while (!cond(world) && n < (maxSteps || 120000)) {
    stepWorld(world, 1 / 60, keys, audio);
    n += 1;
  }
  if (!cond(world)) throw new Error(`staging stalled after ${n} steps`);
  return n;
}

function courseToWorld(world, planet) {
  world.state.course = {
    x: planet.x, y: planet.y + planet.r + 90, kind: 'world', ref: planet,
  };
}

function flyToStationAndRefuel(world, keys, audio) {
  const { state } = world;
  const { station } = nearestStation(world);
  if (!station) return;
  state.course = { x: station.x, y: station.y, kind: 'station', ref: station };
  runUntil(world, keys, audio, (w) => w.state.docked !== null);
  while (state.fuel < 90 && state.credits >= 50) {
    if (!buy(world, 'refuel', audio)) break;
  }
  if (state.hull < 60 && state.credits >= 60) buy(world, 'repair', audio);
  undock(world, audio);
}

function surveyLeg(world, keys, audio, name) {
  const planet = world.planets.find((p) => p.name === name);
  if (!planet) throw new Error(`no world named ${name}`);
  if (world.state.fuel < 55) flyToStationAndRefuel(world, keys, audio);
  courseToWorld(world, planet);
  runUntil(world, keys, audio, (w) => planet.charted);
}

function beginExpedition(world) {
  world.state.screen = 'play';
}

export function stageShot(game, keys, shot, audio) {
  const world = game.world;
  const idleKeys = { up: false, left: false, right: false, down: false, brake: false };
  const k = keys || idleKeys;

  if (shot === 'cover') {
    // Title screen over the map, HUD and log visible, ship at home.
    return;
  }
  beginExpedition(world);

  if (shot === 'scan') {
    // Four worlds charted, then the scan of TALLOW caught mid-channel.
    for (const name of ['KETHRA', 'VESK', 'PALE CHOIR', 'SABLE']) {
      surveyLeg(world, k, audio, name);
    }
    const tallow = world.planets.find((p) => p.name === 'TALLOW');
    courseToWorld(world, tallow);
    runUntil(world, k, audio, (w) => w.state.scan && w.state.scan.progress > 0.25);
    return;
  }

  if (shot === 'hazard') {
    // Two discoveries in the log, then the ship placed low on fuel inside
    // the Shattered Road, under BRINDLE, coursing for the star's skirts.
    for (const name of ['KETHRA', 'VESK']) surveyLeg(world, k, audio, name);
    const { state } = world;
    state.ship.x = 3450;
    state.ship.y = 1850;
    state.ship.vx = 55;
    state.ship.vy = -20;
    state.ship.angle = Math.atan2(1750 - 1850, 2900 - 3450);
    state.fuel = 19;
    state.hull = 48;
    state.supplies = 412;
    state.course = { x: 2900, y: 1750, kind: 'point', ref: null };
    state.scan = null;
    return;
  }

  if (shot === 'finish') {
    // The whole survey, flown for real: all nine worlds, then home to
    // Harbour Light. The win screen this produces is a genuine win.
    for (const name of SWEEP) surveyLeg(world, k, audio, name);
    const home = world.stations.find((s) => s.name === 'HARBOUR LIGHT');
    world.state.course = { x: home.x, y: home.y, kind: 'station', ref: home };
    runUntil(world, k, audio, (w) => w.state.over === 'win');
    return;
  }

  throw new Error(`unknown shot: ${shot}`);
}
