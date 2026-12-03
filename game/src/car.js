// Haunted Midnight GP — the player's ghost car: arcade physics with a
// drift state, grass slowdown, and a bump shake on contact.

import { clamp, wrapAngle, angleDelta } from './physics.js';
import { nearestSample, sampleAt, TRACK_LENGTH } from './track.js';
import {
  PLAYER_TOP_SPEED, DRIFT_SPEED, DRIFT_STEER, GRASS_DRAG, ROAD_HALF,
} from './config.js';

export function makePlayerCar(def, startS, lateral) {
  const p = sampleAt(startS);
  return {
    def,
    x: p.x + p.nx * lateral,
    y: p.y + p.ny * lateral,
    angle: p.angle,
    speed: 0,
    // Velocity direction lags the nose when drifting; `slide` is the gap.
    slide: 0,
    drifting: false,
    sampleIndex: 0,
    lateral,
    progress: startS,
    offRoad: false,
    shake: 0,
    // Skid-mark trail: pairs of rear-wheel world points, newest last.
    skidLeft: [],
    skidRight: [],
    smoke: [],
  };
}

function rearWheel(car, side) {
  // side -1 = left rear, +1 = right rear (in car-local space).
  const bx = Math.cos(car.angle);
  const by = Math.sin(car.angle);
  const px = -by;
  const py = bx;
  return {
    x: car.x - bx * 13 + px * 9 * side,
    y: car.y - by * 13 + py * 9 * side,
  };
}

function recordSkids(car) {
  const L = rearWheel(car, -1);
  const R = rearWheel(car, 1);
  car.skidLeft.push(L);
  car.skidRight.push(R);
  if (car.skidLeft.length > 90) {
    car.skidLeft.shift();
    car.skidRight.shift();
  }
  if (car.skidLeft.length > 2) {
    const a = car.skidLeft[car.skidLeft.length - 2];
    const b = car.skidLeft[car.skidLeft.length - 1];
    if (Math.hypot(b.x - a.x, b.y - a.y) > 26) {
      // A gap means the mark broke (teleport / respawn): cut the trail.
      car.skidLeft.length = 0;
      car.skidRight.length = 0;
    }
  }
}

// One physics step. `input` is { up, down, left, right } booleans, `dt`
// seconds. `frozen` (shot mode) skips everything.
export function stepPlayer(car, input, dt, frozen) {
  if (frozen) return;
  const accel = 300;
  const brake = 420;
  const reverseTop = 90;
  const drag = 0.35;

  if (input.up) car.speed += accel * dt;
  else if (input.down) {
    if (car.speed > 5) car.speed -= brake * dt;
    else car.speed -= accel * 0.45 * dt;
  } else {
    car.speed -= Math.sign(car.speed) * drag * Math.abs(car.speed) * dt * 0.6;
    if (Math.abs(car.speed) < 4) car.speed = 0;
  }
  // Rolling drag grows with speed so the car settles at its top speed.
  car.speed -= car.speed * 0.22 * dt;
  car.speed = clamp(car.speed, -reverseTop, PLAYER_TOP_SPEED);

  // Steering bites less the faster you go: braking early into the hairpin
  // is how you win time here.
  const steerAuthority = clamp(1.25 - Math.abs(car.speed) / 420, 0.42, 1.25);
  const steerRate = 2.5 * steerAuthority;
  let steer = 0;
  if (input.left) steer -= 1;
  if (input.right) steer += 1;
  const dir = car.speed >= 0 ? 1 : -1;
  car.angle += steer * steerRate * dir * dt * clamp(Math.abs(car.speed) / 60, 0, 1);

  // Drift: hard steering above the drift speed slides the tail out. The
  // nose keeps turning but the velocity direction lags behind, so the car
  // travels sideways, scrubs speed, and leaves skid marks + smoke.
  const wantDrift = Math.abs(steer) > 0 && Math.abs(car.speed) > DRIFT_SPEED;
  car.drifting = wantDrift && Math.abs(car.slide) < 0.9;
  if (car.drifting) {
    car.slide += steer * DRIFT_STEER * dt * 2.2;
    car.speed -= Math.abs(car.slide) * 26 * dt;
    recordSkids(car);
    if (Math.random() < 0.5) {
      const w = rearWheel(car, Math.random() < 0.5 ? -1 : 1);
      car.smoke.push({ x: w.x, y: w.y, r: 4, life: 0.7, max: 0.7 });
    }
  } else {
    car.slide *= Math.pow(0.02, dt);
    if (Math.abs(car.slide) < 0.01) car.slide = 0;
  }
  car.slide = clamp(car.slide, -0.85, 0.85);

  // Move along the velocity direction (nose + slide), not the nose alone.
  const moveAngle = car.angle + car.slide;
  car.x += Math.cos(moveAngle) * car.speed * dt;
  car.y += Math.sin(moveAngle) * car.speed * dt;

  // Grass check: off the asphalt the car drags and kicks up dust.
  const near = nearestSample(car.x, car.y, car.sampleIndex);
  car.sampleIndex = near.index;
  car.lateral = near.lateral;
  car.offRoad = Math.abs(near.lateral) > ROAD_HALF + 2;
  if (car.offRoad) {
    car.speed *= 1 - GRASS_DRAG * dt;
    if (Math.abs(car.speed) > 60 && Math.random() < 0.4) {
      car.smoke.push({ x: car.x, y: car.y, r: 5, life: 0.5, max: 0.5, dust: true });
    }
  }
  // Track progress along the lap (used for lap counting + positions).
  const rawS = near.s;
  let delta = rawS - (car.progress % TRACK_LENGTH);
  if (delta > TRACK_LENGTH / 2) delta -= TRACK_LENGTH;
  if (delta < -TRACK_LENGTH / 2) delta += TRACK_LENGTH;
  car.progress += delta;
  if (car.shake > 0) car.shake = Math.max(0, car.shake - dt * 3);

  // Age smoke puffs.
  for (let i = car.smoke.length - 1; i >= 0; i--) {
    const p = car.smoke[i];
    p.life -= dt;
    p.r += 14 * dt;
    if (p.life <= 0) car.smoke.splice(i, 1);
  }
}

// Nudge the player back onto the road after a hard shunt, keeping the lap
// progress honest (no shortcut through the graveyard).
export function resetPlayerToRoad(car) {
  const p = sampleAt(car.progress % TRACK_LENGTH);
  car.x = p.x;
  car.y = p.y;
  car.angle = p.angle;
  car.speed = Math.min(car.speed, 80);
  car.slide = 0;
  car.skidLeft.length = 0;
  car.skidRight.length = 0;
}
