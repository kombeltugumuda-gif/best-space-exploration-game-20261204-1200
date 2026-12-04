// Starward Survey — step.js
// One frame of the expedition: the clock, the scan channel, the ship, the
// star's heat and light, the asteroid belts, and the win / lose checks.

import { RUN, SHIP, STAR } from './config.js';
import { updateShip, shipSpeed, distanceToStar } from './ship.js';
import { updateScan, nearestStation, dockAt } from './scan.js';
import { addLog } from './world.js';

function inBelt(world) {
  const { ship } = world.state;
  for (const belt of world.belts) {
    if (Math.hypot(ship.x - belt.x, ship.y - belt.y) < belt.r) return belt;
  }
  return null;
}

export function stepWorld(world, dt, keys, audio) {
  const { state } = world;
  if (state.screen !== 'play' || state.paused || state.over) return;
  state.time += dt;
  state.supplies = Math.max(0, state.supplies - RUN.suppliesPerSecond * dt);

  updateScan(world, dt, audio);
  updateShip(world, dt, keys);

  // Autopilot arrivals: scan a world on arrival, dock at a station.
  const course = state.course;
  if (course && !state.docked) {
    const d = Math.hypot(course.x - state.ship.x, course.y - state.ship.y);
    if (d < 70 && shipSpeed(world) < 30) {
      if (course.kind === 'world' && course.ref && !course.ref.charted && !state.scan) {
        // Start the scan channel from the autopilot's arrival, so clicking
        // a world flies there and surveys it with no extra key.
        state.scan = { kind: 'scan', ref: course.ref, progress: 0, seconds: 0 };
        if (audio) audio.ping();
      } else if (course.kind === 'station' && course.ref) {
        dockAt(world, course.ref, audio);
      }
    }
  }

  // The star: scoop its skirts for free fuel, trickle on sunlight, burn
  // hull inside the corona.
  const starD = distanceToStar(world);
  const plating = state.upgrades.plating;
  if (starD < STAR.coronaRadius) {
    state.hull = Math.max(0, state.hull - STAR.coronaBurn * (plating ? 0.5 : 1) * dt);
    state.alarmCooldown -= dt;
    if (state.alarmCooldown <= 0 && audio) { audio.alarm(); state.alarmCooldown = 1.2; }
  } else if (starD < STAR.scoopOuter) {
    state.fuel = Math.min(state.fuelMax, state.fuel + STAR.scoopRate * dt);
  } else if (starD < STAR.solarOuter) {
    state.fuel = Math.min(state.fuelMax, state.fuel + STAR.solarRate * dt);
  }

  // Asteroid belts: a rock strike costs hull and shatters the rock.
  state.rockCooldown -= dt;
  const belt = inBelt(world);
  if (belt && state.rockCooldown <= 0) {
    for (let i = 0; i < belt.rocks.length; i += 1) {
      const rock = belt.rocks[i];
      const d = Math.hypot(state.ship.x - rock.x, state.ship.y - rock.y);
      if (d < rock.r + 12) {
        state.hull = Math.max(0, state.hull - (plating ? 4 : 8));
        belt.rocks.splice(i, 1);
        state.rockCooldown = 1;
        if (audio) audio.alarm();
        break;
      }
    }
  }

  // Low-fuel alarm, throttled.
  if (state.fuel < 20 && !state.docked) {
    state.alarmCooldown -= dt;
    if (state.alarmCooldown <= 0 && audio) { audio.alarm(); state.alarmCooldown = 2; }
  }

  // Win: all nine worlds charted, then docked at Harbour Light.
  if (state.charted >= 9 && state.docked && state.docked.name === 'HARBOUR LIGHT' && !state.over) {
    state.over = 'win';
    state.winStats = {
      time: state.time, credits: state.credits, discoveries: state.discoveries,
    };
    addLog(world, `SURVEY COMPLETE — 9/9 worlds charted`);
    if (audio) audio.chime();
    return;
  }

  // Lose: hull gone, adrift out of fuel, or supplies exhausted.
  if (state.hull <= 0) {
    state.over = 'hull';
    addLog(world, 'HULL BREACH — the SS Starward is lost');
  } else if (state.fuel <= 0 && shipSpeed(world) < 8 && !state.docked
    && starD >= STAR.scoopOuter) {
    state.over = 'fuel';
    addLog(world, 'ADRIFT — the tanks are dry and no star is near');
  } else if (state.supplies <= 0) {
    state.over = 'supplies';
    addLog(world, 'SUPPLIES EXHAUSTED — the expedition ends here');
  }
}

// The staged-shot autopilot refuels at the nearest station when the tank
// runs low, using the same dock and market calls a player uses.
export function refuelIfNeeded(world, audio) {
  const { state } = world;
  if (state.fuel > 55 || state.docked) return;
  const { station } = nearestStation(world);
  if (!station) return;
  state.course = { x: station.x, y: station.y, kind: 'station', ref: station };
}
