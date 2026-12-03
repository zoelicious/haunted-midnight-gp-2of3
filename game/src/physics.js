// Haunted Midnight GP — small shared maths helpers, no dependencies.

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Wrap an angle to (-PI, PI].
export function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a <= -Math.PI) a += Math.PI * 2;
  return a;
}

// Shortest signed turn from angle `from` towards angle `to`.
export function angleDelta(from, to) {
  return wrapAngle(to - from);
}

export function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

// Deterministic pseudo-random from an integer seed (mulberry32).
export function mulberry32(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Format milliseconds as M:SS.mmm for lap times.
export function fmtTime(ms) {
  if (ms === null || ms === undefined || !isFinite(ms)) return '--:--.---';
  const total = Math.max(0, Math.floor(ms));
  const m = Math.floor(total / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const mm = total % 1000;
  return m + ':' + String(s).padStart(2, '0') + '.' + String(mm).padStart(3, '0');
}

// Format a position as "4th" / "1st" / "2nd" / "3rd".
export function fmtPos(n) {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return n + 'th';
}

// Simple circle-vs-circle push-apart used for car-to-car bumps. Returns
// true when the two circles overlapped, and nudges both positions apart.
export function separateCircles(a, b, radiusSum) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d2 = dx * dx + dy * dy;
  if (d2 >= radiusSum * radiusSum || d2 === 0) return false;
  const d = Math.sqrt(d2);
  const push = (radiusSum - d) / 2;
  const nx = dx / d;
  const ny = dy / d;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  return true;
}

// Move a point forward along a heading by a distance.
export function forward(x, y, angle, d) {
  return { x: x + Math.cos(angle) * d, y: y + Math.sin(angle) * d };
}
