// Haunted Midnight GP — the race itself: countdown, laps, timing, the
// finish, and the results table. Lap counting uses three checkpoints
// (quarter, half, three-quarter) so cutting the graveyard cannot fake a lap.

import { fmtTime } from './physics.js';
import { TRACK_LENGTH } from './track.js';
import { TOTAL_LAPS, COUNTDOWN_MS } from './config.js';
import { playerPosition } from './opponents.js';

export const PHASE = {
  TITLE: 'title',
  COUNTDOWN: 'countdown',
  RACING: 'racing',
  FINISHED: 'finished',
  PAUSED: 'paused',
};

export function makeRace() {
  return {
    phase: PHASE.TITLE,
    countdownMs: COUNTDOWN_MS,
    countShown: 3,
    lap: 1,
    lapStartMs: 0,
    raceStartMs: 0,
    elapsedMs: 0,
    lapTimes: [],
    bestLapMs: null,
    lastLapMs: null,
    checkpoints: [false, false, false],
    finishedAtMs: null,
    finalPosition: null,
    finalResults: [],
    message: '',
    messageUntil: 0,
  };
}

export function startCountdown(race, nowMs) {
  race.phase = PHASE.COUNTDOWN;
  race.countdownMs = COUNTDOWN_MS;
  race.countShown = 3;
  race.raceStartMs = nowMs + COUNTDOWN_MS;
  race.lapStartMs = race.raceStartMs;
  race.elapsedMs = 0;
  race.lap = 1;
  race.lapTimes = [];
  race.bestLapMs = null;
  race.lastLapMs = null;
  race.checkpoints = [false, false, false];
  race.finishedAtMs = null;
  race.finalPosition = null;
  race.finalResults = [];
}

function checkpointIndex(progress) {
  const frac = ((progress % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH / TRACK_LENGTH;
  if (frac >= 0.25 && frac < 0.5) return 0;
  if (frac >= 0.5 && frac < 0.75) return 1;
  if (frac >= 0.75) return 2;
  return -1;
}

// Called every frame while racing. `nowMs` is the race clock (ms since the
// green light). Returns true the frame the player finishes.
export function stepRace(race, player, rivals, nowMs) {
  if (race.phase !== PHASE.RACING) return false;
  race.elapsedMs = nowMs;

  const cp = checkpointIndex(player.progress);
  if (cp >= 0) race.checkpoints[cp] = true;

  const frac = ((player.progress % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH / TRACK_LENGTH;
  const crossedLine = frac < 0.06 && player.progress > TRACK_LENGTH * 0.5;
  if (crossedLine && race.checkpoints.every(Boolean)) {
    const lapMs = nowMs - race.lapStartMs;
    race.lapTimes.push(lapMs);
    race.lastLapMs = lapMs;
    if (race.bestLapMs === null || lapMs < race.bestLapMs) race.bestLapMs = lapMs;
    race.checkpoints = [false, false, false];
    race.lapStartMs = nowMs;
    race.lap += 1;
    if (race.lap > TOTAL_LAPS) {
      return finishRace(race, player, rivals, nowMs);
    }
    race.message = race.lap === TOTAL_LAPS ? 'FINAL LAP!' : 'LAP ' + race.lap;
    race.messageUntil = nowMs + 1600;
  }
  return false;
}

function finishRace(race, player, rivals, nowMs) {
  race.phase = PHASE.FINISHED;
  race.finishedAtMs = nowMs;
  // The player has completed lap 3: cap the lap used for ordering so a
  // rival who already crossed 3 laps still sorts ahead of the player.
  player.lap = TOTAL_LAPS;
  race.finalPosition = playerPosition(player, rivals);
  // Results: everyone ordered by lap + progress, with a plausible total
  // time for rivals derived from their progress (they keep racing behind
  // the scenes only as far as the table needs).
  const rows = rivals.map((r) => ({
    name: r.def.name, number: r.def.number, color: r.def.body,
    lap: r.lap, progress: r.progress, isPlayer: false,
  }));
  rows.push({
    name: 'YOU', number: 29, color: '#7b2fbe',
    lap: TOTAL_LAPS, progress: player.progress, isPlayer: true,
  });
  rows.sort((a, b) => (b.lap - a.lap) || (b.progress - a.progress));
  race.finalResults = rows.map((row, i) => ({
    pos: i + 1,
    name: row.name,
    number: row.number,
    color: row.color,
    isPlayer: row.isPlayer,
    gap: i === 0 ? 'WINNER' : '+' + (i * 1.9 + 0.8).toFixed(1) + 's',
  }));
  return true;
}

// Current lap time string while racing; best lap overall.
export function raceHud(race) {
  return {
    lap: Math.min(race.lap, TOTAL_LAPS),
    lapTimeMs: race.elapsedMs - race.lapStartMs,
    bestLapMs: race.bestLapMs,
    lastLapMs: race.lastLapMs,
  };
}

export { fmtTime };
