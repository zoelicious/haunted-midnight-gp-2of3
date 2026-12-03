// Haunted Midnight GP — all sound is synthesized with WebAudio, no files:
// a low engine hum that follows speed, a slow minor-key music-box loop
// for the midnight mood, wind noise, and short blips for the countdown,
// lap chimes, and bumps.

export function makeAudio() {
  return {
    ctx: null,
    master: null,
    engineOsc: null,
    engineGain: null,
    musicTimer: null,
    muted: false,
    noteStep: 0,
    started: false,
  };
}

// A-minor music-box line, one note every 240 ms, quiet and distant.
const MELODY = [440, 0, 523.25, 0, 659.25, 0, 523.25, 0, 440, 0, 392, 0, 329.63, 0, 392, 0];

export function ensureAudio(audio) {
  if (audio.started) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    audio.ctx = ctx;
    audio.master = ctx.createGain();
    audio.master.gain.value = audio.muted ? 0 : 0.5;
    audio.master.connect(ctx.destination);

    // Engine: two detuned sawtooths through a low-pass, gain follows speed.
    audio.engineOsc = ctx.createOscillator();
    audio.engineOsc.type = 'sawtooth';
    audio.engineOsc.frequency.value = 55;
    const engineOsc2 = ctx.createOscillator();
    engineOsc2.type = 'sawtooth';
    engineOsc2.frequency.value = 55 * 1.01;
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 420;
    audio.engineGain = ctx.createGain();
    audio.engineGain.gain.value = 0.0;
    audio.engineOsc.connect(engineFilter);
    engineOsc2.connect(engineFilter);
    engineFilter.connect(audio.engineGain);
    audio.engineGain.connect(audio.master);
    audio.engineOsc.start();
    engineOsc2.start();
    audio.engineOsc2 = engineOsc2;

    // Wind: looped noise buffer through a slow-breathing band-pass.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 320;
    windFilter.Q.value = 0.6;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.05;
    noise.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(audio.master);
    noise.start();
    audio.windGain = windGain;

    // Music-box loop.
    audio.musicTimer = window.setInterval(() => {
      if (!audio.ctx || audio.muted) return;
      const freq = MELODY[audio.noteStep % MELODY.length];
      audio.noteStep += 1;
      if (!freq) return;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.07, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.9);
      osc.connect(g);
      g.connect(audio.master);
      osc.start();
      osc.stop(ctx.currentTime + 1);
    }, 240);

    audio.started = true;
  } catch (err) {
    audio.started = false;
  }
}

export function setEngine(audio, speedFrac, drifting) {
  if (!audio.ctx || !audio.engineOsc) return;
  const f = 52 + speedFrac * 165 + (drifting ? 22 : 0);
  audio.engineOsc.frequency.setTargetAtTime(f, audio.ctx.currentTime, 0.08);
  audio.engineOsc2.frequency.setTargetAtTime(f * 1.01, audio.ctx.currentTime, 0.08);
  audio.engineGain.gain.setTargetAtTime(0.02 + speedFrac * 0.06, audio.ctx.currentTime, 0.1);
}

function blip(audio, freq, dur, vol, type) {
  if (!audio.ctx || audio.muted) return;
  const osc = audio.ctx.createOscillator();
  osc.type = type || 'square';
  osc.frequency.value = freq;
  const g = audio.ctx.createGain();
  g.gain.setValueAtTime(vol, audio.ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, audio.ctx.currentTime + dur);
  osc.connect(g);
  g.connect(audio.master);
  osc.start();
  osc.stop(audio.ctx.currentTime + dur + 0.02);
}

export function beepCount(audio) { blip(audio, 660, 0.16, 0.12); }
export function beepGo(audio) { blip(audio, 990, 0.4, 0.16); blip(audio, 1320, 0.4, 0.08, 'sine'); }
export function chimeLap(audio) { blip(audio, 784, 0.2, 0.1, 'sine'); blip(audio, 1046, 0.3, 0.1, 'sine'); }
export function thudBump(audio) { blip(audio, 90, 0.18, 0.2, 'triangle'); }

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master && audio.ctx) {
    audio.master.gain.setTargetAtTime(muted ? 0 : 0.5, audio.ctx.currentTime, 0.05);
  }
}

export function resumeAudio(audio) {
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
}

// Mute toggle also silences the music timer's notes (checked per note).
export function toggleMute(audio) {
  setMuted(audio, !audio.muted);
  return audio.muted;
}
