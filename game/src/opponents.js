// Haunted Midnight GP — the seven rivals. Each one drives the centreline
// with its own racing line (a slow sideways weave), its own top speed from
// its skill value, and a rubber band that keeps the field close: a rival
// far ahead of you eases off, one far behind finds a little extra pace.
// Rivals also get slightly quicker every lap, so the fight never goes flat.

import { clamp, lerp } from './physics.js';
import { pointAt, TRACK_LENGTH } from './track.js';
import { RIVAL_TOP_SPEED, ROAD_HALF } from './config.js';

export function makeRivals(defs, playerProgress) {
  // Grid: two columns behind the line, best skill at the front.
  const ordered = defs.slice().sort((a, b) => b.skill - a.skill);
  return ordered.map((def, i) => {
    const row = Math.floor(i / 2);
    const col = i % 2;
    const startS = playerProgress - 34 - row * 30;
    return {
      def,
      s: startS,
      lateral: col === 0 ? -20 : 20,
      weavePhase: i * 1.7,
      speed: 0,
      x: 0, y: 0, angle: 0,
      lap: 1,
      progress: startS,
      wobble: 0,
    };
  });
}

function targetSpeed(rival, playerProgress, lap) {
  // Base pace from skill, a touch quicker each lap.
  let target = RIVAL_TOP_SPEED * rival.def.skill * (1 + (lap - 1) * 0.03);
  // Rubber band: within a 500px window the rival matches your pace.
  const gap = playerProgress - rival.progress;
  if (gap > 60) target *= 1 + clamp(gap / 1400, 0, 0.10);
  else if (gap < -60) target *= 1 - clamp(-gap / 1400, 0, 0.09);
  // Ease off for the hairpin and the chicane so rivals look like they
  // brake for corners instead of railing the centreline.
  const frac = ((rival.s % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH / TRACK_LENGTH;
  if ((frac > 0.16 && frac < 0.24) || (frac > 0.60 && frac < 0.68)) target *= 0.72;
  return target;
}

export function stepRivals(rivals, playerProgress, playerLap, dt, time, frozen) {
  for (const r of rivals) {
    if (!frozen) {
      const target = targetSpeed(r, playerProgress, playerLap);
      const accel = r.speed < target ? 240 : 320;
      r.speed += clamp(target - r.speed, -accel * dt, accel * dt);
      r.speed = Math.max(0, r.speed);
      r.s += r.speed * dt;
      r.progress += r.speed * dt;
      // Gentle weave across the road: each rival holds a different line.
      const weave = Math.sin(time * 0.35 + r.weavePhase) * 16;
      r.lateral = clamp(lerp(r.lateral, weave, dt * 0.8), -ROAD_HALF + 14, ROAD_HALF - 14);
      r.lap = r.progress < 0 ? 1 : 1 + Math.floor(r.progress / TRACK_LENGTH);
    }
    const p = pointAt(r.s, r.lateral);
    r.x = p.x;
    r.y = p.y;
    r.angle = p.angle;
  }
}

// Overall race order: sort everyone by (lap, progress) descending.
export function raceOrder(player, rivals) {
  const all = [{ ref: player, isPlayer: true, lap: player.lap, progress: player.progress }];
  for (const r of rivals) all.push({ ref: r, isPlayer: false, lap: r.lap, progress: r.progress });
  all.sort((a, b) => (b.lap - a.lap) || (b.progress - a.progress));
  return all;
}

// Player position (1..8) from the current race order.
export function playerPosition(player, rivals) {
  const order = raceOrder(player, rivals);
  return order.findIndex((e) => e.isPlayer) + 1;
}
