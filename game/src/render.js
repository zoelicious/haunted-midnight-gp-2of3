// Haunted Midnight GP — the renderer: a midnight graveyard seen top-down.
// Dark grass, a glowing full moon, the haunted house at the hairpin, a
// tombstone infield, jack-o-lanterns along the road, dead trees, bats, thin
// drifting fog (light enough that the track always reads), then the road
// itself with kerbs, centre dashes and the checkered start line, then the
// cars, their skid marks, smoke and headlight cones.

import {
  VIEW_W, VIEW_H, ROAD_HALF, HAUNTED_HOUSE, GRAVEYARD, MOON,
  LANTERN_FRACTIONS, TREE_FRACTIONS, BATS, PALETTE,
} from './config.js';
import { TRACK_SAMPLES, TRACK_LENGTH, sampleAt, pointAt } from './track.js';
import { mulberry32 } from './physics.js';

const rng = mulberry32(0xC0FFEE);
const TOMBSTONES = [];
for (let i = 0; i < 46; i++) {
  const a = rng() * Math.PI * 2;
  const r = Math.sqrt(rng());
  TOMBSTONES.push({
    x: GRAVEYARD.x + Math.cos(a) * r * GRAVEYARD.rx,
    y: GRAVEYARD.y + Math.sin(a) * r * GRAVEYARD.ry,
    w: 7 + rng() * 5, h: 11 + rng() * 7, tilt: (rng() - 0.5) * 0.5,
  });
}
const GRASS_TUFTS = [];
for (let i = 0; i < 260; i++) {
  GRASS_TUFTS.push({ x: rng() * VIEW_W, y: rng() * VIEW_H, r: 1 + rng() * 2.2 });
}

function drawMoon(ctx, time) {
  const glow = ctx.createRadialGradient(MOON.x, MOON.y, MOON.r * 0.4, MOON.x, MOON.y, MOON.r * 3.2);
  glow.addColorStop(0, PALETTE.moonGlow);
  glow.addColorStop(1, 'rgba(245,238,218,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(MOON.x - MOON.r * 3.2, MOON.y - MOON.r * 3.2, MOON.r * 6.4, MOON.r * 6.4);
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(MOON.x, MOON.y, MOON.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(180,170,140,0.55)';
  ctx.beginPath(); ctx.arc(MOON.x - 10, MOON.y - 6, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(MOON.x + 9, MOON.y + 10, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(MOON.x + 12, MOON.y - 12, 3.5, 0, Math.PI * 2); ctx.fill();
  void time;
}

function drawBats(ctx, time) {
  ctx.strokeStyle = 'rgba(10,8,16,0.9)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const b of BATS) {
    const a = b.phase + time * b.speed;
    const x = b.cx + Math.cos(a) * b.r;
    const y = b.cy + Math.sin(a) * b.r * 0.45;
    const flap = Math.sin(time * 9 + b.phase * 3) * 4;
    ctx.beginPath();
    ctx.moveTo(x - 9, y - flap);
    ctx.quadraticCurveTo(x - 3, y + 2, x, y);
    ctx.quadraticCurveTo(x + 3, y + 2, x + 9, y - flap);
    ctx.stroke();
  }
}

function drawHauntedHouse(ctx) {
  const h = HAUNTED_HOUSE;
  ctx.save();
  ctx.translate(h.x, h.y);
  // Crooked house body, tall roof, two lit windows, a leaning chimney.
  ctx.fillStyle = '#1c1226';
  ctx.fillRect(-34, -16, 68, 44);
  ctx.fillStyle = '#241631';
  ctx.beginPath();
  ctx.moveTo(-40, -16); ctx.lineTo(0, -52); ctx.lineTo(40, -16); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#160d1e';
  ctx.fillRect(22, -44, 10, 26);
  ctx.fillStyle = 'rgba(255,190,60,0.95)';
  ctx.fillRect(-26, 0, 12, 14);
  ctx.fillRect(12, 0, 12, 14);
  ctx.fillStyle = '#1c1226';
  ctx.fillRect(-21, 6, 2, 8);
  ctx.fillRect(17, 6, 2, 8);
  ctx.fillStyle = '#0e0a14';
  ctx.beginPath();
  ctx.arc(0, 22, 8, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(-8, 22, 16, 6);
  // Warm glow spilling from the windows onto the grass.
  const glow = ctx.createRadialGradient(0, 8, 4, 0, 8, 70);
  glow.addColorStop(0, 'rgba(255,190,60,0.20)');
  glow.addColorStop(1, 'rgba(255,190,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-70, -62, 140, 140);
  ctx.restore();
  ctx.fillStyle = '#c9c2b2';
  ctx.font = '700 11px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HAUNTED HOUSE', h.x, h.y + 48);
}

function drawTombstones(ctx) {
  for (const t of TOMBSTONES) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.tilt);
    ctx.fillStyle = '#8d8a99';
    ctx.beginPath();
    ctx.moveTo(-t.w / 2, t.h / 2);
    ctx.lineTo(-t.w / 2, -t.h / 4);
    ctx.arc(0, -t.h / 4, t.w / 2, Math.PI, 0);
    ctx.lineTo(t.w / 2, t.h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(40,38,52,0.8)';
    ctx.fillRect(-t.w / 2 + 1, t.h / 2 - 2, t.w - 2, 2);
    ctx.restore();
  }
}

function drawPumpkin(ctx, x, y, r, time, phase) {
  const flicker = 0.75 + 0.25 * Math.sin(time * 3 + phase);
  const glow = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.6);
  glow.addColorStop(0, 'rgba(255,127,17,' + (0.35 * flicker) + ')');
  glow.addColorStop(1, 'rgba(255,127,17,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.pumpkin;
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.85, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,50,0,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x - r * 0.35, y - r * 0.7); ctx.quadraticCurveTo(x - r * 0.2, y, x - r * 0.35, y + r * 0.7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + r * 0.35, y - r * 0.7); ctx.quadraticCurveTo(x + r * 0.2, y, x + r * 0.35, y + r * 0.7); ctx.stroke();
  // Jack-o-lantern face: triangle eyes, jagged grin, glowing.
  ctx.fillStyle = 'rgba(255,240,170,' + flicker + ')';
  ctx.beginPath(); ctx.moveTo(x - 7, y - 3); ctx.lineTo(x - 3, y - 8); ctx.lineTo(x - 1, y - 3); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 7, y - 3); ctx.lineTo(x + 3, y - 8); ctx.lineTo(x + 1, y - 3); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 7, y + 3); ctx.lineTo(x - 4, y + 7); ctx.lineTo(x - 1, y + 3);
  ctx.lineTo(x + 2, y + 7); ctx.lineTo(x + 5, y + 3); ctx.lineTo(x + 7, y + 6);
  ctx.lineTo(x + 7, y + 2); ctx.lineTo(x - 7, y + 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2f7a1e';
  ctx.fillRect(x - 1.5, y - r - 3, 3, 5);
}

function drawDeadTree(ctx, x, y, s) {
  ctx.strokeStyle = '#241a12';
  ctx.lineWidth = 3.5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 2 * s, y - 22 * s);
  ctx.stroke();
  ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(x + 1 * s, y - 12 * s); ctx.lineTo(x - 10 * s, y - 24 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 1.5 * s, y - 16 * s); ctx.lineTo(x + 12 * s, y - 28 * s); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 2 * s, y - 22 * s); ctx.lineTo(x + 4 * s, y - 34 * s); ctx.stroke();
}

function drawRoad(ctx) {
  // Asphalt ribbon: draw the sampled loop as a thick stroked path.
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = PALETTE.asphalt;
  ctx.lineWidth = ROAD_HALF * 2;
  ctx.beginPath();
  for (let i = 0; i < TRACK_SAMPLES.length; i++) {
    const s = TRACK_SAMPLES[i];
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  }
  ctx.closePath();
  ctx.stroke();
  // Pale edge lines.
  ctx.strokeStyle = PALETTE.asphaltEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < TRACK_SAMPLES.length; i++) {
    const s = TRACK_SAMPLES[i];
    const x = s.x + s.nx * (ROAD_HALF - 3);
    const y = s.y + s.ny * (ROAD_HALF - 3);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.stroke();
  ctx.beginPath();
  for (let i = 0; i < TRACK_SAMPLES.length; i++) {
    const s = TRACK_SAMPLES[i];
    const x = s.x - s.nx * (ROAD_HALF - 3);
    const y = s.y - s.ny * (ROAD_HALF - 3);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.stroke();
  // Centre dashes, gold.
  ctx.strokeStyle = PALETTE.asphaltCenter;
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 26]);
  ctx.beginPath();
  for (let i = 0; i < TRACK_SAMPLES.length; i++) {
    const s = TRACK_SAMPLES[i];
    if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
  }
  ctx.closePath(); ctx.stroke();
  ctx.setLineDash([]);
  // Red/white kerbs on the hairpin and the chicane: short ticks outside
  // the edge line, alternating colour.
  for (let i = 0; i < TRACK_SAMPLES.length; i += 2) {
    const frac = TRACK_SAMPLES[i].s / TRACK_LENGTH;
    const onHairpin = frac > 0.14 && frac < 0.26;
    const onChicane = frac > 0.58 && frac < 0.68;
    if (!onHairpin && !onChicane) continue;
    const s = TRACK_SAMPLES[i];
    const side = onHairpin ? 1 : -1;
    ctx.strokeStyle = (Math.floor(i / 2) % 2 === 0) ? PALETTE.kerbRed : PALETTE.kerbWhite;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(s.x + s.nx * (ROAD_HALF + 4) * side, s.y + s.ny * (ROAD_HALF + 4) * side);
    ctx.lineTo(s.x + s.nx * (ROAD_HALF + 4) * side + Math.cos(s.angle) * 7, s.y + s.ny * (ROAD_HALF + 4) * side + Math.sin(s.angle) * 7);
    ctx.stroke();
  }
  // Checkered start/finish line across the road at progress 0.
  const s0 = TRACK_SAMPLES[0];
  const px = -Math.sin(s0.angle);
  const py = Math.cos(s0.angle);
  const cell = 9;
  for (let r = -5; r < 5; r++) {
    for (let c = 0; c < 2; c++) {
      ctx.fillStyle = ((r + c) % 2 === 0) ? '#f2f2f2' : '#111111';
      const cx = s0.x + px * r * cell + Math.cos(s0.angle) * c * cell;
      const cy = s0.y + py * r * cell + Math.sin(s0.angle) * c * cell;
      ctx.fillRect(cx - cell / 2, cy - cell / 2, cell, cell);
    }
  }
}

// One car, top-down. Each `shape` is a different silhouette: the ghost
// coupe gets a wavy tail and a little ghost decal, the formula car a long
// nose and rear wing, the pickup a bed, the beetle a round roof, the
// batwing swept wings, the truck a boxy cab, the stock car a plain sedan.
export function drawCar(ctx, car, isPlayer, time) {
  ctx.save();
  ctx.translate(car.x, car.y);
  if (car.shake) {
    ctx.translate((Math.random() - 0.5) * car.shake * 6, (Math.random() - 0.5) * car.shake * 6);
  }
  ctx.rotate(car.angle);
  const def = car.def;
  const L = 30; // length (px), W = width
  const W = 17;

  // Headlight cones: pale light spilling forward (subtle, never blinding).
  const beam = ctx.createLinearGradient(14, 0, 95, 0);
  beam.addColorStop(0, 'rgba(255,244,190,0.20)');
  beam.addColorStop(1, 'rgba(255,244,190,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(12, -5); ctx.lineTo(95, -26); ctx.lineTo(95, 26); ctx.lineTo(12, 5);
  ctx.closePath(); ctx.fill();

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(1, 3, L / 2 + 2, W / 2 + 3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = def.body;
  ctx.strokeStyle = def.trim;
  ctx.lineWidth = 1.5;
  if (def.shape === 'formula') {
    ctx.beginPath();
    ctx.moveTo(L / 2 + 6, 0); ctx.lineTo(L / 2 - 4, -4); ctx.lineTo(-L / 2 + 6, -7);
    ctx.lineTo(-L / 2, -9); ctx.lineTo(-L / 2 - 4, -9); ctx.lineTo(-L / 2 - 4, 9);
    ctx.lineTo(-L / 2, 9); ctx.lineTo(-L / 2 + 6, 7); ctx.lineTo(L / 2 - 4, 4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (def.shape === 'pickup') {
    ctx.beginPath(); ctx.roundRect(-L / 2, -W / 2, L, W, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = def.trim;
    ctx.fillRect(-L / 2 + 3, -W / 2 + 3, 12, W - 6);
    ctx.fillStyle = def.body;
  } else if (def.shape === 'beetle') {
    ctx.beginPath(); ctx.ellipse(0, 0, L / 2, W / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (def.shape === 'batwing') {
    ctx.beginPath();
    ctx.moveTo(L / 2, 0); ctx.lineTo(4, -6); ctx.lineTo(-L / 2 + 2, -16);
    ctx.lineTo(-L / 2 + 8, -5); ctx.lineTo(-L / 2 + 8, 5); ctx.lineTo(-L / 2 + 2, 16);
    ctx.lineTo(4, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (def.shape === 'truck') {
    ctx.beginPath(); ctx.roundRect(-L / 2 - 4, -W / 2, L + 8, W, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = def.accent;
    ctx.fillRect(L / 2 - 10, -W / 2 + 2, 8, W - 4);
  } else if (def.shape === 'ghost') {
    // Ghost coupe: rounded nose, wavy sheet-metal tail, purple-black.
    ctx.beginPath();
    ctx.moveTo(L / 2, 0);
    ctx.quadraticCurveTo(L / 2 - 4, -W / 2, 2, -W / 2);
    ctx.lineTo(-L / 2 + 6, -W / 2);
    ctx.quadraticCurveTo(-L / 2 - 2, -W / 4, -L / 2 - 6, 0);
    ctx.quadraticCurveTo(-L / 2 - 2, W / 4, -L / 2 + 6, W / 2);
    ctx.lineTo(2, W / 2);
    ctx.quadraticCurveTo(L / 2 - 4, W / 2, L / 2, 0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.roundRect(-L / 2, -W / 2, L, W, 6); ctx.fill(); ctx.stroke();
  }

  // Windshield + roof.
  ctx.fillStyle = 'rgba(12,16,28,0.9)';
  ctx.beginPath(); ctx.roundRect(2, -W / 2 + 3, 8, W - 6, 2); ctx.fill();
  ctx.fillStyle = def.accent;
  ctx.beginPath(); ctx.roundRect(-8, -W / 2 + 4, 8, W - 8, 2); ctx.fill();
  // Wheels.
  ctx.fillStyle = '#0c0c0e';
  ctx.fillRect(7, -W / 2 - 2, 7, 3);
  ctx.fillRect(7, W / 2 - 1, 7, 3);
  ctx.fillRect(-11, -W / 2 - 2, 7, 3);
  ctx.fillRect(-11, W / 2 - 1, 7, 3);
  // Number roundel on the roof + headlights.
  ctx.fillStyle = '#f2eefc';
  ctx.beginPath(); ctx.arc(-3, 0, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14101e';
  ctx.font = '800 8px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(def.number), -3, 0.5);
  ctx.fillStyle = '#fff6c8';
  ctx.fillRect(L / 2 - 1, -6, 2, 3);
  ctx.fillRect(L / 2 - 1, 3, 2, 3);
  // Player marker: a gold chevron above the ghost car.
  if (isPlayer) {
    ctx.fillStyle = PALETTE.gold;
    const bob = Math.sin(time * 4) * 2;
    ctx.beginPath();
    ctx.moveTo(0, -W / 2 - 14 + bob); ctx.lineTo(-6, -W / 2 - 22 + bob); ctx.lineTo(6, -W / 2 - 22 + bob);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// The whole world in draw order: night grass, moon, bats, house, infield,
// roadside props, road, skid marks, smoke, cars, then a thin fog veil.
export function drawWorld(ctx, state, time) {
  const { player, rivals } = state;

  // Night grass with a soft radial vignette.
  const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 120, VIEW_W / 2, VIEW_H / 2, 760);
  g.addColorStop(0, PALETTE.grassLight);
  g.addColorStop(1, PALETTE.grassNight);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(60,110,60,0.35)';
  for (const t of GRASS_TUFTS) {
    ctx.fillRect(t.x, t.y, t.r, t.r);
  }

  drawMoon(ctx, time);
  drawBats(ctx, time);
  drawHauntedHouse(ctx);
  drawTombstones(ctx);

  // Jack-o-lanterns and dead trees outside the road.
  for (let i = 0; i < LANTERN_FRACTIONS.length; i++) {
    const p = pointAt(LANTERN_FRACTIONS[i] * TRACK_LENGTH, ROAD_HALF + 26);
    drawPumpkin(ctx, p.x, p.y, 10, time, i * 1.3);
  }
  for (let i = 0; i < TREE_FRACTIONS.length; i++) {
    const p = pointAt(TREE_FRACTIONS[i] * TRACK_LENGTH, -(ROAD_HALF + 30));
    drawDeadTree(ctx, p.x, p.y, 0.9 + (i % 3) * 0.25);
  }

  drawRoad(ctx);

  // Skid marks: dark arcs from the player's rear wheels.
  ctx.strokeStyle = 'rgba(12,10,14,0.55)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (const trail of [player.skidLeft, player.skidRight]) {
    ctx.beginPath();
    for (let i = 0; i < trail.length; i++) {
      if (i === 0) ctx.moveTo(trail[i].x, trail[i].y);
      else ctx.lineTo(trail[i].x, trail[i].y);
    }
    ctx.stroke();
  }

  // Smoke / dust puffs.
  for (const p of player.smoke) {
    const a = (p.life / p.max) * (p.dust ? 0.35 : 0.28);
    ctx.fillStyle = p.dust ? 'rgba(180,160,120,' + a + ')' : 'rgba(220,220,230,' + a + ')';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cars: rivals first, player on top.
  for (const r of rivals) drawCar(ctx, r, false, time);
  drawCar(ctx, player, true, time);

  // Thin drifting fog: two slow translucent bands + a soft veil, light
  // enough that the road and the cars always stay readable.
  ctx.fillStyle = PALETTE.fog;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (let i = 0; i < 3; i++) {
    const fx = ((time * (12 + i * 7) + i * 420) % (VIEW_W + 400)) - 200;
    const fy = 120 + i * 190;
    const fog = ctx.createRadialGradient(fx, fy, 10, fx, fy, 190);
    fog.addColorStop(0, 'rgba(200,210,230,0.06)');
    fog.addColorStop(1, 'rgba(200,210,230,0)');
    ctx.fillStyle = fog;
    ctx.beginPath();
    ctx.ellipse(fx, fy, 190, 55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Sample at a lap fraction — convenience for shot presets.
export { sampleAt };
