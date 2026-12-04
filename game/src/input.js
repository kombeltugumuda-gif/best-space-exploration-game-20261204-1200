// Starward Survey — input.js
// Keyboard and mouse. WASD / arrows fly, E scans or docks, clicking the map
// sets an autopilot course, clicking a market row buys it. P pauses, M
// mutes, R restarts, Enter begins.

import { SHIP } from './config.js';
import { startAction, buy } from './scan.js';
import { screenToWorld } from './render.js';

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyS: 'down', ArrowDown: 'down',
  Space: 'brake',
};

export function attachInput(game, audio, canvas, onRestart) {
  const keys = { up: false, left: false, right: false, down: false, brake: false };

  function world() { return game.world; }

  function begin() {
    const w = world();
    if (w.state.screen === 'title') {
      w.state.screen = 'play';
      audio.ensure();
    }
  }

  window.addEventListener('keydown', (e) => {
    const w = world();
    if (e.code === 'Enter') {
      if (w.state.screen === 'title') begin();
      else if (w.state.over) onRestart();
      e.preventDefault();
      return;
    }
    if (e.code === 'KeyM') {
      w.state.muted = !w.state.muted;
      audio.setMuted(w.state.muted);
      return;
    }
    if (e.code === 'KeyR') { onRestart(); return; }
    if (e.code === 'KeyP') {
      if (w.state.screen === 'play' && !w.state.over) w.state.paused = !w.state.paused;
      return;
    }
    if (e.code === 'KeyE') {
      if (w.state.screen === 'play' && !w.state.paused && !w.state.over) {
        audio.ensure();
        startAction(w, audio);
      }
      return;
    }
    const k = KEYMAP[e.code];
    if (k) {
      keys[k] = true;
      if (w.state.screen === 'title') begin();
      e.preventDefault();
    }
  });

  window.addEventListener('keyup', (e) => {
    const k = KEYMAP[e.code];
    if (k) keys[k] = false;
  });

  canvas.addEventListener('mousedown', (e) => {
    const w = world();
    audio.ensure();
    if (w.state.screen !== 'play' || w.state.paused || w.state.over) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * 1280;
    const sy = ((e.clientY - rect.top) / rect.height) * 800;
    // Docked: a click on a market row buys it.
    if (w.state.docked) {
      for (const row of w.ui.marketRows) {
        if (sx >= row.x && sx <= row.x + row.w && sy >= row.y && sy <= row.y + row.h) {
          buy(w, row.id, audio);
          return;
        }
      }
      return;
    }
    const p = screenToWorld(w, sx, sy);
    // Clicking a world or a station courses to it; anywhere else is a bare
    // point on the map. The autopilot scans worlds and docks at stations
    // on arrival.
    for (const planet of w.planets) {
      if (Math.hypot(p.x - planet.x, p.y - planet.y) < planet.r + 70) {
        w.state.course = { x: planet.x, y: planet.y + planet.r + 90, kind: 'world', ref: planet };
        return;
      }
    }
    for (const station of w.stations) {
      if (Math.hypot(p.x - station.x, p.y - station.y) < SHIP.dockRange) {
        w.state.course = { x: station.x, y: station.y, kind: 'station', ref: station };
        return;
      }
    }
    w.state.course = { x: p.x, y: p.y, kind: 'point', ref: null };
  });

  return keys;
}
