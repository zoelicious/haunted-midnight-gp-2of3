// Haunted Midnight GP — bootstrap and game loop. The whole track is on
// screen at once (top-down), so there is no camera to follow: the canvas
// is the circuit. The loop runs on requestAnimationFrame with a clamped
// delta; the race clock only advances while racing.

import { VIEW_W, VIEW_H, TOTAL_LAPS, PLAYER_DEF, RIVAL_DEFS, KMH_FACTOR, PLAYER_TOP_SPEED } from './config.js';
import { makePlayerCar, stepPlayer, resetPlayerToRoad } from './car.js';
import { makeRivals, stepRivals, playerPosition } from './opponents.js';
import { makeRace, PHASE, startCountdown, stepRace } from './race.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { makeInput, attachInput, mergedDrive } from './input.js';
import { makeAudio, ensureAudio, setEngine, beepCount, beepGo, chimeLap, thudBump, toggleMute, resumeAudio } from './audio.js';
import { parseShot, applyShot } from './shots.js';
import { separateCircles, clamp } from './physics.js';
import { TRACK_LENGTH } from './track.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const input = makeInput();
const audio = makeAudio();
const race = makeRace();

// Grid: the player starts last (P8), row 3, right column, behind the line.
const player = makePlayerCar(PLAYER_DEF, -124, 20);
player.lap = 1;
const rivals = makeRivals(RIVAL_DEFS, -124);

const state = { player, rivals, race, frozen: false };
// Debug handle for automated play-testing (read-only from the console).
window.__haunted = { state, race, player, rivals };
let raceClockMs = 0;
let lastNow = performance.now();
let lastCountShown = 3;
let lastLap = 1;
let pausedBefore = null;

function resetRace() {
  const fresh = makePlayerCar(PLAYER_DEF, -124, 20);
  player.x = fresh.x; player.y = fresh.y; player.angle = fresh.angle;
  player.speed = 0; player.slide = 0; player.drifting = false;
  player.progress = fresh.progress; player.sampleIndex = 0;
  player.skidLeft.length = 0; player.skidRight.length = 0; player.smoke.length = 0;
  player.lap = 1;
  const freshRivals = makeRivals(RIVAL_DEFS, -124);
  for (let i = 0; i < rivals.length; i++) {
    Object.assign(rivals[i], freshRivals[i]);
  }
  Object.assign(race, makeRace());
  raceClockMs = 0;
  lastLap = 1;
  lastCountShown = 3;
  state.frozen = false;
}

function beginRace() {
  ensureAudio(audio);
  resumeAudio(audio);
  resetRace();
  startCountdown(race, 0);
  beepCount(audio);
}

const hooks = {
  onSpace: () => {
    if (race.phase === PHASE.TITLE || race.phase === PHASE.FINISHED) beginRace();
  },
  onRestart: () => {
    if (race.phase !== PHASE.TITLE) beginRace();
  },
  onMute: () => {
    ensureAudio(audio);
    toggleMute(audio);
  },
  onPause: () => {
    if (race.phase === PHASE.RACING) {
      pausedBefore = PHASE.RACING;
      race.phase = PHASE.PAUSED;
    } else if (race.phase === PHASE.PAUSED) {
      race.phase = pausedBefore || PHASE.RACING;
    }
  },
  onPointerDown: () => {
    ensureAudio(audio);
    resumeAudio(audio);
    if (race.phase === PHASE.TITLE || race.phase === PHASE.FINISHED) beginRace();
  },
};
attachInput(input, canvas, hooks);

function frame(now) {
  const dt = clamp((now - lastNow) / 1000, 0, 0.05);
  lastNow = now;
  const time = now / 1000;

  // Countdown: 3-2-1-GO on the race clock, beeps on each change.
  if (race.phase === PHASE.COUNTDOWN && !state.frozen) {
    race.countdownMs -= dt * 1000;
    const shown = race.countdownMs > 2000 ? 3 : race.countdownMs > 1000 ? 2 : race.countdownMs > 0 ? 1 : 0;
    race.countShown = shown;
    if (shown !== lastCountShown) {
      lastCountShown = shown;
      if (shown === 0) {
        race.phase = PHASE.RACING;
        race.raceStartMs = 0;
        race.lapStartMs = 0;
        raceClockMs = 0;
        beepGo(audio);
      } else {
        beepCount(audio);
      }
    }
  }

  if (race.phase === PHASE.RACING && !state.frozen) {
    raceClockMs += dt * 1000;
    race.elapsedMs = raceClockMs;
    const drive = mergedDrive(input);
    stepPlayer(player, drive, dt, false);
    stepRivals(rivals, player.progress, race.lap, dt, time, false);

    // Car-to-car bumps: push apart, scrub speed, shake + thud.
    const cars = [player, ...rivals];
    for (let i = 0; i < cars.length; i++) {
      for (let j = i + 1; j < cars.length; j++) {
        if (separateCircles(cars[i], cars[j], 26)) {
          if (cars[i] === player || cars[j] === player) {
            player.shake = 1;
            player.speed *= 0.92;
            thudBump(audio);
          }
        }
      }
    }
    // Deep off-road (way past the grass) snaps back to the road.
    if (player.offRoad && Math.abs(player.lateral) > 130) {
      resetPlayerToRoad(player);
    }
    player.lap = race.lap;
    const finished = stepRace(race, player, rivals, raceClockMs);
    if (race.lap !== lastLap && !finished) {
      lastLap = race.lap;
      chimeLap(audio);
    }
    if (finished) {
      chimeLap(audio);
      beepGo(audio);
    }
  } else if (race.phase === PHASE.COUNTDOWN || race.phase === PHASE.TITLE) {
    // Rivals idle on the grid; the world still renders behind the lights.
    stepRivals(rivals, player.progress, race.lap, 0, time, true);
  }

  setEngine(audio, clamp(Math.abs(player.speed) / PLAYER_TOP_SPEED, 0, 1), player.drifting);

  // Render: world, then HUD on top.
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawWorld(ctx, state, time);
  const pos = race.phase === PHASE.FINISHED && race.finalPosition
    ? race.finalPosition
    : playerPosition(player, rivals);
  const speedKmh = Math.abs(player.speed) * KMH_FACTOR;
  drawHud(ctx, race, player, rivals, pos, speedKmh, raceClockMs);

  requestAnimationFrame(frame);
}

// Shot presets (screenshots) pose the game before the first frame.
const shot = parseShot();
if (shot.shot) {
  resetRace();
  applyShot(state, shot.shot);
}

requestAnimationFrame(frame);
