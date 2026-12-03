// Haunted Midnight GP — deterministic screenshot poses. The page reads
// ?shot=<name>&seed=<n> and poses the race so each screenshot is a real
// render of the game's own code, frozen mid-moment:
//
//   start  — the grid under the countdown lights, showing "2"
//   cover  — lap 2, mid-pack at speed, drifting through the hairpin
//   action — lap 2, nose-to-tail overtake at the haunted-house hairpin
//   finish — crossing the line, results table on screen
//
// Frozen poses keep the frame identical run to run; the countdown pose
// still shows its light state because the race clock is set, not advanced.

import { PHASE } from './race.js';
import { pointAt, TRACK_LENGTH } from './track.js';
import { PLAYER_TOP_SPEED } from './config.js';

export function parseShot() {
  const q = new URLSearchParams(window.location.search);
  return { shot: q.get('shot') || '', seed: Number(q.get('seed') || 1) };
}

function placeCar(car, s, lateral, speed) {
  const p = pointAt(s, lateral);
  car.x = p.x;
  car.y = p.y;
  car.angle = p.angle;
  car.speed = speed;
  car.slide = 0;
  car.progress = s;
  car.sampleIndex = 0;
  car.skidLeft.length = 0;
  car.skidRight.length = 0;
  car.smoke.length = 0;
}

function placeRival(r, s, lateral, speed) {
  const p = pointAt(s, lateral);
  r.s = s;
  r.progress = s;
  r.lateral = lateral;
  r.speed = speed;
  r.x = p.x;
  r.y = p.y;
  r.angle = p.angle;
  r.lap = s < 0 ? 1 : 1 + Math.floor(s / TRACK_LENGTH);
}

function seedSkids(player, s, lateral) {
  // A short drift arc behind the player so the cover/action frames show
  // fresh skid marks without needing motion.
  const p0 = pointAt(s - 90, lateral + 6);
  const p1 = pointAt(s - 55, lateral + 2);
  const p2 = pointAt(s - 25, lateral - 2);
  player.skidLeft = [
    { x: p0.x - 6, y: p0.y - 4 }, { x: p1.x - 6, y: p1.y - 4 }, { x: p2.x - 6, y: p2.y - 4 },
  ];
  player.skidRight = [
    { x: p0.x + 6, y: p0.y + 4 }, { x: p1.x + 6, y: p1.y + 4 }, { x: p2.x + 6, y: p2.y + 4 },
  ];
  player.smoke = [
    { x: p2.x, y: p2.y, r: 9, life: 0.5, max: 0.7 },
    { x: p1.x, y: p1.y, r: 12, life: 0.3, max: 0.7 },
  ];
}

// Apply a shot preset to a fresh state. Returns true when a preset applied
// (the game then renders frozen at that pose).
export function applyShot(state, shotName) {
  const { race, player, rivals } = state;
  if (!shotName) return false;

  if (shotName === 'start') {
    race.phase = PHASE.COUNTDOWN;
    race.countdownMs = 2100;
    race.countShown = 2;
    race.lap = 1;
    race.elapsedMs = 0;
    race.lapStartMs = 0;
    placeCar(player, -124, 20, 0);
    player.lap = 1;
    rivals.forEach((r, i) => {
      const row = Math.floor(i / 2);
      const col = i % 2;
      placeRival(r, -34 - row * 30, col === 0 ? -20 : 20, 0);
    });
    state.frozen = true;
    return true;
  }

  if (shotName === 'cover' || shotName === 'action') {
    // Lap 2 at the hairpin (fraction ~0.20 of the lap): the player is
    // mid-drift, three rivals tight around, the haunted house in frame.
    const base = TRACK_LENGTH * 1.20;
    race.phase = PHASE.RACING;
    race.lap = 2;
    race.elapsedMs = 74320;
    race.lapStartMs = 39800;
    race.bestLapMs = 34520;
    race.lastLapMs = 35210;
    race.checkpoints = [true, false, false];
    const speed = shotName === 'cover' ? 205 : 232;
    placeCar(player, base, -6, speed);
    player.lap = 2;
    player.slide = shotName === 'cover' ? 0.42 : 0.55;
    player.drifting = true;
    seedSkids(player, base, -6);
    const slots = shotName === 'cover'
      ? [[26, 18, 218], [-30, -22, 196], [64, -14, 226], [-88, 16, 188], [120, 20, 205], [-150, -18, 182], [180, 8, 210]]
      : [[18, 16, 236], [-22, -20, 222], [52, -10, 240], [-64, 18, 214], [96, 22, 228], [-120, -16, 200], [150, 12, 216]];
    rivals.forEach((r, i) => {
      const [ds, lat, sp] = slots[i];
      placeRival(r, base + ds, lat, sp);
    });
    state.frozen = true;
    return true;
  }

  if (shotName === 'finish') {
    race.phase = PHASE.FINISHED;
    race.lap = 3;
    race.elapsedMs = 104820;
    race.lapStartMs = 70200;
    race.bestLapMs = 33840;
    race.lastLapMs = 34620;
    race.finalPosition = 2;
    race.finalResults = [
      { pos: 1, name: 'MORT', number: 7, color: '#c0392b', isPlayer: false, gap: 'WINNER' },
      { pos: 2, name: 'YOU', number: 29, color: '#7b2fbe', isPlayer: true, gap: '+1.8s' },
      { pos: 3, name: 'BELA', number: 13, color: '#e67e22', isPlayer: false, gap: '+3.4s' },
      { pos: 4, name: 'GRIM', number: 66, color: '#16a085', isPlayer: false, gap: '+5.1s' },
      { pos: 5, name: 'WILLOW', number: 4, color: '#2980b9', isPlayer: false, gap: '+7.9s' },
      { pos: 6, name: 'RAVEN', number: 21, color: '#8e44ad', isPlayer: false, gap: '+9.6s' },
      { pos: 7, name: 'COFFIN', number: 8, color: '#95a5a6', isPlayer: false, gap: '+12.2s' },
      { pos: 8, name: 'HOLLOW', number: 31, color: '#d4ac0d', isPlayer: false, gap: '+15.7s' },
    ];
    const base = TRACK_LENGTH * 3 + 6;
    placeCar(player, base, 8, 190);
    player.lap = 3;
    rivals.forEach((r, i) => {
      placeRival(r, base - 40 - i * 55, (i % 2 === 0 ? -18 : 18), 175 - i * 6);
    });
    state.frozen = true;
    return true;
  }

  return false;
}

export { PLAYER_TOP_SPEED };
