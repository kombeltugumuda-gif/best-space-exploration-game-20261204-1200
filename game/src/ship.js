// Starward Survey — ship.js
// Flight: manual thrust and steering, the autopilot that flies a clicked
// course, and the fuel the engines burn. No hazards here — those live in
// step.js; this file only moves the ship.

import { MAP, SHIP, STAR } from './config.js';

export function normAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function driveFactor(world) {
  return world.state.upgrades.drive ? 1.35 : 1;
}

function maxSpeed(world) {
  return SHIP.maxSpeed * (world.state.upgrades.drive ? 1.25 : 1);
}

// Steer the ship toward a heading at the turn rate, then thrust if roughly
// aligned. Returns true while the engines are burning.
function steerToward(ship, targetAngle, dt, world) {
  const diff = normAngle(targetAngle - ship.angle);
  ship.angle += clamp(diff, -SHIP.turnRate * dt, SHIP.turnRate * dt);
  if (Math.abs(diff) < 0.6) {
    ship.vx += Math.cos(ship.angle) * SHIP.accel * driveFactor(world) * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.accel * driveFactor(world) * dt;
    return true;
  }
  return false;
}

// Retro-thrust against the current velocity. Returns true while burning.
function brakeShip(ship, dt, world, hard) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed < 2) { ship.vx = 0; ship.vy = 0; return false; }
  const power = (hard ? SHIP.brake * 1.8 : SHIP.brake) * driveFactor(world);
  const nx = ship.vx / speed;
  const ny = ship.vy / speed;
  const cut = Math.min(speed, power * dt);
  ship.vx -= nx * cut;
  ship.vy -= ny * cut;
  return true;
}

export function updateShip(world, dt, keys) {
  const { state } = world;
  const ship = state.ship;
  if (state.docked || state.over) { state.thrusting = false; return; }

  let burning = false;
  const manual = keys.up || keys.left || keys.right || keys.down || keys.brake;
  if (manual) state.course = null;   // any manual input cancels the course

  if (keys.left) ship.angle -= SHIP.turnRate * dt;
  if (keys.right) ship.angle += SHIP.turnRate * dt;
  if (keys.up && state.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP.accel * driveFactor(world) * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.accel * driveFactor(world) * dt;
    burning = true;
  }
  if (keys.down) burning = brakeShip(ship, dt, world, false) || burning;
  if (keys.brake) burning = brakeShip(ship, dt, world, true) || burning;

  // Autopilot: fly the clicked course, braking as the target nears.
  const course = state.course;
  if (!manual && course) {
    const dx = course.x - ship.x;
    const dy = course.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (dist < 70) {
      // Arrived. A world or station target stays active until its own
      // action (scan / dock) completes; a bare point clears at once.
      if (course.kind === 'point') state.course = null;
      else if (speed < 25) {
        ship.vx = 0; ship.vy = 0;
        if (course.kind === 'station' || course.kind === 'world') {
          // Hold position while the scan or dock resolves in step.js.
        }
      } else {
        brakeShip(ship, dt, world, false);
      }
    } else if (dist < 260 && speed > 80) {
      brakeShip(ship, dt, world, false);
    } else {
      burning = steerToward(ship, Math.atan2(dy, dx), dt, world) || burning;
    }
  }

  // Fuel burn and drift.
  if (burning && state.fuel > 0) {
    state.fuel = Math.max(0, state.fuel - SHIP.fuelBurn * dt);
  }
  state.thrusting = burning && state.fuel > 0;
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  const cap = maxSpeed(world);
  if (speed > cap) {
    ship.vx = (ship.vx / speed) * cap;
    ship.vy = (ship.vy / speed) * cap;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // The map has edges: bounce softly off them instead of flying away.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > MAP.width - 20) { ship.x = MAP.width - 20; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > MAP.height - 20) { ship.y = MAP.height - 20; ship.vy = -Math.abs(ship.vy) * 0.4; }
}

export function distanceToStar(world) {
  const { ship } = world.state;
  return Math.hypot(ship.x - world.star.x, ship.y - world.star.y);
}

export function shipSpeed(world) {
  return Math.hypot(world.state.ship.vx, world.state.ship.vy);
}
