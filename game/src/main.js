// Starward Survey — main.js
// Boot: build the world, wire input and audio, run the frame loop, and
// expose the small debug handle the playtest and the shot script use
// (window.__starward). With ?shot=<name> in the URL the game stages that
// screenshot scene instead of starting the loop.

import { createWorld } from './world.js';
import { createAudio } from './audio.js';
import { attachInput } from './input.js';
import { stepWorld } from './step.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);

const game = { world: createWorld(seed) };
const audio = createAudio();
const keys = attachInput(game, audio, canvas, () => {
  game.world = createWorld(seed);
});

// The handle the playtest drives: the live world, and the current screen.
window.__starward = {
  get world() { return game.world; },
  screen() { return game.world.state.screen; },
};

const shot = params.get('shot');
if (shot) {
  stageShot(game, keys, shot, audio);
  draw(ctx, game.world);
  window.__shotReady = true;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const w = game.world;
    if (w.state.screen === 'play' && !w.state.paused) stepWorld(w, dt, keys, audio);
    audio.setThrust(w.state.thrusting && w.state.screen === 'play' && !w.state.paused);
    draw(ctx, w);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
