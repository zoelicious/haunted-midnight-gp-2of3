// Haunted Midnight GP — the HUD, drawn on the canvas every frame so it is
// baked into every screenshot: lap, speed, position, best lap, minimap,
// countdown lights, messages, and the finish results table.

import { VIEW_W, VIEW_H, TOTAL_LAPS, CAR_COUNT, CONTROLS_TEXT, PALETTE, KMH_FACTOR } from './config.js';
import { TRACK_SAMPLES, TRACK_LENGTH } from './track.js';
import { fmtTime, fmtPos } from './physics.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, s, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = (weight || 700) + ' ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

// Minimap: the whole loop as a small outline, bottom-right, with a dot
// per car (purple for you, body colour for rivals).
export function drawMinimap(ctx, player, rivals) {
  const mw = 218;
  const mh = 128;
  const mx = VIEW_W - mw - 16;
  const my = VIEW_H - mh - 16;
  panel(ctx, mx, my, mw, mh);
  text(ctx, 'GRAVEYARD LOOP', mx + 10, my + 17, 11, PALETTE.dim, 700);

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const s of TRACK_SAMPLES) {
    if (s.x < minX) minX = s.x;
    if (s.x > maxX) maxX = s.x;
    if (s.y < minY) minY = s.y;
    if (s.y > maxY) maxY = s.y;
  }
  const pad = 12;
  const scale = Math.min((mw - pad * 2) / (maxX - minX), (mh - 30) / (maxY - minY));
  const ox = mx + (mw - (maxX - minX) * scale) / 2;
  const oy = my + 22 + (mh - 22 - (maxY - minY) * scale) / 2;
  const mapX = (x) => ox + (x - minX) * scale;
  const mapY = (y) => oy + (y - minY) * scale;

  ctx.strokeStyle = '#e8e4d8';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < TRACK_SAMPLES.length; i++) {
    const s = TRACK_SAMPLES[i];
    if (i === 0) ctx.moveTo(mapX(s.x), mapY(s.y));
    else ctx.lineTo(mapX(s.x), mapY(s.y));
  }
  ctx.closePath();
  ctx.stroke();
  // Start line tick on the minimap.
  const s0 = TRACK_SAMPLES[0];
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(mapX(s0.x) - 5, mapY(s0.y));
  ctx.lineTo(mapX(s0.x) + 5, mapY(s0.y));
  ctx.stroke();

  for (const r of rivals) {
    ctx.fillStyle = r.def.body;
    ctx.beginPath();
    ctx.arc(mapX(r.x), mapY(r.y), 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#b388ff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(mapX(player.x), mapY(player.y), 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

// Full HUD pass. `race` is the race state, `pos` the player's position,
// `speedKmh` the display speed. Drawn last, on top of the world.
export function drawHud(ctx, race, player, rivals, pos, speedKmh, nowMs) {
  // Top-left: lap + lap time + best lap.
  panel(ctx, 14, 12, 252, 96);
  text(ctx, 'HAUNTED MIDNIGHT GP', 26, 34, 13, PALETTE.purple, 800);
  text(ctx, 'LAP ' + Math.min(race.lap, TOTAL_LAPS) + '/' + TOTAL_LAPS, 26, 66, 26, PALETTE.text, 800);
  const lapMs = race.phase === 'racing' || race.phase === 'finished'
    ? race.elapsedMs - race.lapStartMs : 0;
  text(ctx, 'LAP ' + fmtTime(lapMs), 150, 66, 15, PALETTE.dim, 700);
  text(ctx, 'BEST LAP  ' + fmtTime(race.bestLapMs), 26, 92, 14, PALETTE.gold, 700);
  if (race.lastLapMs !== null) {
    text(ctx, 'LAST ' + fmtTime(race.lastLapMs), 168, 92, 12, PALETTE.dim, 700);
  }

  // Top-centre: speed, big.
  panel(ctx, VIEW_W / 2 - 110, 12, 220, 72);
  text(ctx, String(Math.round(speedKmh)), VIEW_W / 2, 58, 40, PALETTE.text, 800, 'center');
  text(ctx, 'km/h', VIEW_W / 2 + 62, 58, 15, PALETTE.dim, 700);
  text(ctx, 'SPEED', VIEW_W / 2, 76, 11, PALETTE.dim, 700, 'center');

  // Top-right: position + race clock.
  panel(ctx, VIEW_W - 266, 12, 252, 96);
  text(ctx, fmtPos(pos) + ' / ' + CAR_COUNT, VIEW_W - 26, 66, 30, PALETTE.text, 800, 'right');
  text(ctx, 'POSITION', VIEW_W - 26, 34, 13, PALETTE.purple, 800, 'right');
  text(ctx, 'RACE ' + fmtTime(race.elapsedMs), VIEW_W - 26, 92, 14, PALETTE.dim, 700, 'right');

  // Bottom-left: controls strip.
  panel(ctx, 14, VIEW_H - 40, 560, 26);
  text(ctx, CONTROLS_TEXT, 26, VIEW_H - 22, 12, PALETTE.dim, 600);

  drawMinimap(ctx, player, rivals);

  // Countdown lights, centre screen.
  if (race.phase === 'countdown') {
    const shown = race.countShown;
    const cx = VIEW_W / 2;
    const cy = VIEW_H / 2 - 40;
    panel(ctx, cx - 190, cy - 74, 380, 148);
    for (let i = 0; i < 3; i++) {
      const lx = cx - 96 + i * 96;
      const lit = shown <= 3 - i && shown >= 1;
      ctx.fillStyle = lit ? '#ff3b30' : 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.arc(lx, cy - 8, 34, 0, Math.PI * 2);
      ctx.fill();
      if (lit) {
        ctx.fillStyle = 'rgba(255,59,48,0.25)';
        ctx.beginPath();
        ctx.arc(lx, cy - 8, 44, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    text(ctx, shown >= 1 ? String(shown) : 'GO!', cx, cy + 56, 30, shown >= 1 ? PALETTE.text : '#7CFC00', 800, 'center');
  }

  // Mid-race banner ("LAP 2", "FINAL LAP!").
  if (race.message && nowMs < race.messageUntil) {
    text(ctx, race.message, VIEW_W / 2, 190, 44, PALETTE.gold, 800, 'center');
  }

  // Title screen prompt.
  if (race.phase === 'title') {
    panel(ctx, VIEW_W / 2 - 260, VIEW_H / 2 - 30, 520, 96);
    text(ctx, 'HAUNTED MIDNIGHT GP', VIEW_W / 2, VIEW_H / 2 + 6, 34, PALETTE.text, 800, 'center');
    text(ctx, 'Press SPACE or click to start the midnight race', VIEW_W / 2, VIEW_H / 2 + 38, 15, PALETTE.dim, 700, 'center');
  }

  // Pause veil.
  if (race.phase === 'paused') {
    ctx.fillStyle = 'rgba(5,5,12,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    text(ctx, 'PAUSED — press ESC to resume', VIEW_W / 2, VIEW_H / 2, 30, PALETTE.text, 800, 'center');
  }

  // Finish results table.
  if (race.phase === 'finished') {
    const rows = race.finalResults;
    const rh = 34;
    const th = 64 + rows.length * rh + 76;
    const tx = VIEW_W / 2 - 250;
    const ty = VIEW_H / 2 - th / 2;
    panel(ctx, tx, ty, 500, th);
    text(ctx, 'RACE COMPLETE', VIEW_W / 2, ty + 34, 26, PALETTE.gold, 800, 'center');
    text(ctx, 'You finished ' + fmtPos(race.finalPosition) + ' of ' + CAR_COUNT +
      '  ·  Best lap ' + fmtTime(race.bestLapMs), VIEW_W / 2, ty + 58, 14, PALETTE.text, 700, 'center');
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const y = ty + 64 + i * rh + 20;
      ctx.fillStyle = r.isPlayer ? 'rgba(179,136,255,0.25)' : 'transparent';
      ctx.fillRect(tx + 8, y - 18, 484, 28);
      ctx.fillStyle = r.color;
      ctx.fillRect(tx + 22, y - 12, 14, 14);
      text(ctx, String(r.pos), tx + 58, y, 15, PALETTE.text, 800);
      text(ctx, '#' + r.number + '  ' + r.name, tx + 92, y, 15, r.isPlayer ? PALETTE.text : PALETTE.dim, r.isPlayer ? 800 : 600);
      text(ctx, r.gap, tx + 478, y, 14, PALETTE.dim, 700, 'right');
    }
    text(ctx, 'Press R to race again', VIEW_W / 2, ty + th - 18, 13, PALETTE.dim, 600, 'center');
  }
}
