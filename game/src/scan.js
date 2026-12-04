// Starward Survey — scan.js
// The verbs of the expedition: scanning worlds, surveying anomalies,
// salvaging the derelict, docking, and the station market. Every discovery
// pays credits at once and writes a line in the survey log.

import { RUN, SHIP, ECONOMY, MARKET_ROWS } from './config.js';
import { addLog } from './world.js';

function scanRange(world) {
  return SHIP.scanRange + (world.state.upgrades.scanner ? 80 : 0);
}

function distTo(ship, place) {
  return Math.hypot(ship.x - place.x, ship.y - place.y);
}

export function nearestUncharted(world) {
  const { ship } = world.state;
  let best = null;
  let bestD = Infinity;
  for (const p of world.planets) {
    if (p.charted) continue;
    const d = distTo(ship, p);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best ? { planet: best, distance: bestD } : null;
}

export function nearestStation(world) {
  const { ship } = world.state;
  let best = null;
  let bestD = Infinity;
  for (const s of world.stations) {
    const d = distTo(ship, s);
    if (d < bestD) { bestD = d; best = s; }
  }
  return { station: best, distance: bestD };
}

// What can the E key do right now? Returns a scan target, a station, or
// null. Docking wins over scanning when both are in reach.
export function actionAtHand(world) {
  const { state } = world;
  if (state.docked) return { kind: 'undock' };
  const { station, distance } = nearestStation(world);
  if (station && distance < SHIP.dockRange) return { kind: 'dock', ref: station };
  const range = scanRange(world);
  for (const p of world.planets) {
    if (!p.charted && distTo(state.ship, p) < p.r + range) {
      return { kind: 'scan', ref: p };
    }
  }
  for (const a of world.anomalies) {
    if (!a.surveyed && distTo(state.ship, a) < a.r + range) {
      return { kind: 'survey', ref: a };
    }
  }
  const d = world.derelict;
  if (!d.salvaged && distTo(state.ship, d) < d.r + range) {
    return { kind: 'salvage', ref: d };
  }
  return null;
}

export function startAction(world, audio) {
  const { state } = world;
  if (state.scan || state.over || state.screen !== 'play') return false;
  const act = actionAtHand(world);
  if (!act) return false;
  if (act.kind === 'dock') { dockAt(world, act.ref, audio); return true; }
  if (act.kind === 'undock') { undock(world, audio); return true; }
  state.scan = { kind: act.kind, ref: act.ref, progress: 0, seconds: 0 };
  if (audio) audio.ping();
  return true;
}

export function updateScan(world, dt, audio) {
  const { state } = world;
  const scan = state.scan;
  if (!scan) return;
  const target = scan.ref;
  const range = scanRange(world);
  const rim = target.r + range;
  // Moving out of reach breaks the channel.
  if (distTo(state.ship, target) > rim + 60) {
    state.scan = null;
    return;
  }
  scan.seconds += dt;
  scan.progress = Math.min(1, scan.seconds / RUN.scanSeconds);
  if (scan.progress >= 1) {
    state.scan = null;
    completeScan(world, scan, audio);
  }
}

function completeScan(world, scan, audio) {
  const { state } = world;
  const ref = scan.ref;
  if (scan.kind === 'scan') {
    ref.charted = true;
    state.charted += 1;
    state.discoveries += 1;
    state.credits += ref.reward;
    addLog(world, `CHARTED ${ref.name} — +${ref.reward} cr`);
    if (audio) audio.chime();
  } else if (scan.kind === 'survey') {
    ref.surveyed = true;
    state.discoveries += 1;
    state.credits += ref.reward;
    addLog(world, `ANOMALY ${ref.name} — clue logged · +${ref.reward} cr`);
    if (audio) audio.chime();
  } else if (scan.kind === 'salvage') {
    ref.salvaged = true;
    state.discoveries += 1;
    const before = state.fuel;
    state.fuel = Math.min(state.fuelMax, state.fuel + ref.fuelGift);
    addLog(world, `SALVAGED ${ref.name} — +${Math.round(state.fuel - before)} fuel`);
    if (audio) audio.chime();
  }
  if (state.course && state.course.ref === ref) state.course = null;
}

export function dockAt(world, station, audio) {
  const { state } = world;
  state.docked = station;
  state.course = null;
  state.scan = null;
  state.ship.vx = 0;
  state.ship.vy = 0;
  addLog(world, `DOCKED at ${station.name}`);
  if (audio) audio.clunk();
}

export function undock(world, audio) {
  const { state } = world;
  if (!state.docked) return;
  const name = state.docked.name;
  state.docked = null;
  // Drift clear of the docking ring so E does not instantly re-dock.
  state.ship.x += 130;
  addLog(world, `Undocked from ${name}`);
  if (audio) audio.clunk();
}

// Market: buy one row by id. Returns true when the purchase lands.
export function buy(world, id, audio) {
  const { state } = world;
  if (!state.docked) return false;
  const item = ECONOMY[id];
  if (!item) return false;
  if (item.once && state.upgrades[id]) return false;
  if (state.credits < item.cost) return false;
  if (id === 'refuel' && state.fuel >= state.fuelMax) return false;
  if (id === 'repair' && state.hull >= 100) return false;
  state.credits -= item.cost;
  if (id === 'refuel') {
    state.fuel = Math.min(state.fuelMax, state.fuel + item.amount);
  } else if (id === 'repair') {
    state.hull = Math.min(100, state.hull + item.amount);
  } else if (id === 'tank') {
    state.upgrades.tank = true;
    state.fuelMax += 50;
    state.fuel = Math.min(state.fuelMax, state.fuel + 50);
  } else if (id === 'scanner') {
    state.upgrades.scanner = true;
  } else if (id === 'drive') {
    state.upgrades.drive = true;
  } else if (id === 'plating') {
    state.upgrades.plating = true;
  }
  addLog(world, `BOUGHT ${item.label} — ${item.cost} cr`);
  if (audio) audio.clunk();
  return true;
}

export function marketRowDefs(world) {
  return MARKET_ROWS.map((id) => {
    const item = ECONOMY[id];
    const owned = item.once ? world.state.upgrades[id] : false;
    const disabled = owned
      || world.state.credits < item.cost
      || (id === 'refuel' && world.state.fuel >= world.state.fuelMax)
      || (id === 'repair' && world.state.hull >= 100);
    return { id, label: item.label, cost: item.cost, owned, disabled };
  });
}
