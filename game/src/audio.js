// Starward Survey — audio.js
// Procedural WebAudio: no sound files, everything is synthesized. The
// engine only starts after a real key or click (browsers demand a gesture),
// and every call is a safe no-op until then, so headless renders stay quiet.

export function createAudio() {
  let ctx = null;
  let master = null;
  let thrustGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      // Thrust: a looped noise buffer through a low-pass filter.
      const len = ctx.sampleRate;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 320;
      thrustGain = ctx.createGain();
      thrustGain.gain.value = 0;
      src.connect(filt).connect(thrustGain).connect(master);
      src.start();
    } catch {
      ctx = null;
    }
    return !!ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ctx || muted) return;
    try {
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g).connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* sound is decoration, never a crash */ }
  }

  return {
    ensure,
    setMuted(m) {
      muted = m;
      if (thrustGain) thrustGain.gain.value = 0;
    },
    isMuted() { return muted; },
    setThrust(on) {
      if (!ctx || !thrustGain) return;
      try {
        thrustGain.gain.setTargetAtTime(on && !muted ? 0.045 : 0, ctx.currentTime, 0.08);
      } catch { /* ignore */ }
    },
    ping() { tone(880, 0.35, 'sine', 0.18, 1320); },
    chime() {
      tone(523.25, 0.5, 'sine', 0.2);
      setTimeout(() => tone(783.99, 0.7, 'sine', 0.18), 110);
    },
    clunk() { tone(140, 0.18, 'square', 0.16, 70); },
    alarm() { tone(220, 0.4, 'sawtooth', 0.1, 180); },
  };
}
