// Haunted Midnight GP — the track: a closed Catmull-Rom loop sampled into
// dense points, plus the lookups the cars and the renderer need.
//
// The loop is sampled once at load. Each sample carries its position, the
// road direction (tangent angle), the outward normal, and its distance
// along the lap, so cars can be placed by "how far round the lap" and the
// game can tell how far a car is from the centreline.

import { TRACK_POINTS, ROAD_HALF } from './config.js';

// One Catmull-Rom segment between p1 and p2, with p0/p3 as neighbours.
function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

const STEPS_PER_SEGMENT = 26;

function buildSamples() {
  const pts = TRACK_POINTS;
  const n = pts.length;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let k = 0; k < STEPS_PER_SEGMENT; k++) {
      raw.push(catmullRom(p0, p1, p2, p3, k / STEPS_PER_SEGMENT));
    }
  }
  // Walk the raw points, drop near-duplicates, and accumulate lap distance.
  const samples = [];
  let total = 0;
  for (let i = 0; i < raw.length; i++) {
    const p = raw[i];
    const prev = samples.length ? samples[samples.length - 1] : null;
    if (prev) {
      const d = Math.hypot(p.x - prev.x, p.y - prev.y);
      if (d < 2.5) continue;
      total += d;
    }
    samples.push({ x: p.x, y: p.y, s: total, angle: 0, nx: 0, ny: 0 });
  }
  const count = samples.length;
  for (let i = 0; i < count; i++) {
    const a = samples[(i - 1 + count) % count];
    const b = samples[(i + 1) % count];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const s = samples[i];
    s.angle = Math.atan2(dy, dx);
    // Outward normal (left of travel for a clockwise loop).
    s.nx = -dy / len;
    s.ny = dx / len;
  }
  return { samples, total };
}

const built = buildSamples();
export const TRACK_SAMPLES = built.samples;
export const TRACK_LENGTH = built.total;
export const SAMPLE_COUNT = built.samples.length;

// Sample at a lap distance s (wraps around the lap).
export function sampleAt(s) {
  let d = ((s % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH;
  const step = TRACK_LENGTH / SAMPLE_COUNT;
  const idx = Math.floor(d / step) % SAMPLE_COUNT;
  const a = TRACK_SAMPLES[idx];
  const b = TRACK_SAMPLES[(idx + 1) % SAMPLE_COUNT];
  const t = (d - idx * step) / step;
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    angle: a.angle,
    nx: a.nx + (b.nx - a.nx) * t,
    ny: a.ny + (b.ny - a.ny) * t,
    index: idx,
  };
}

// Point at lap distance s, shifted sideways by `lateral` (positive = left).
export function pointAt(s, lateral) {
  const p = sampleAt(s);
  return { x: p.x + p.nx * lateral, y: p.y + p.ny * lateral, angle: p.angle };
}

// Nearest-sample lookup for an arbitrary point. The search starts from a
// hint index (the caller's last known sample) and scans a window around it,
// which keeps it cheap and stable frame to frame.
export function nearestSample(x, y, hint) {
  const count = SAMPLE_COUNT;
  const window = 90;
  let best = hint || 0;
  let bestD = Infinity;
  for (let k = -window; k <= window; k++) {
    const i = (((hint || 0) + k) % count + count) % count;
    const s = TRACK_SAMPLES[i];
    const dx = s.x - x;
    const dy = s.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  // If the hint was stale (teleport / shot preset), fall back to a full scan.
  if (bestD > 120 * 120) {
    for (let i = 0; i < count; i++) {
      const s = TRACK_SAMPLES[i];
      const dx = s.x - x;
      const dy = s.y - y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
  }
  const s = TRACK_SAMPLES[best];
  const dx = x - s.x;
  const dy = y - s.y;
  // Signed sideways distance from the centreline.
  const lateral = dx * s.nx + dy * s.ny;
  return { index: best, s: s.s, lateral, dist: Math.sqrt(bestD), sample: s };
}

// Is a point on the asphalt? Used for grass slowdown and dust.
export function isOnRoad(x, y, hint) {
  const near = nearestSample(x, y, hint);
  return { onRoad: Math.abs(near.lateral) <= ROAD_HALF, near };
}

// Lap fraction (0..1) of a sample index.
export function fractionOf(index) {
  return TRACK_SAMPLES[index].s / TRACK_LENGTH;
}
