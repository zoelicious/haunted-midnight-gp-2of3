// Haunted Midnight GP — shared constants, track control points, car roster.
// Everything here is original: a midnight graveyard grand prix, top-down 2D.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// Road geometry. The loop stays inside a margin so the HUD panels at the
// screen edges never sit on top of the asphalt.
export const ROAD_HALF = 46;
export const TRACK_MARGIN = 96;

// Closed-loop centreline control points, clockwise from the start straight
// at the bottom. The right-hand hairpin curls around the haunted house;
// the top edge carries the S-curves; the left edge carries the chicane.
export const TRACK_POINTS = [
  { x: 300, y: 596 }, { x: 560, y: 608 }, { x: 830, y: 600 },
  { x: 1030, y: 566 }, { x: 1140, y: 470 }, { x: 1152, y: 350 },
  { x: 1100, y: 232 }, { x: 990, y: 158 }, { x: 830, y: 150 },
  { x: 720, y: 108 }, { x: 580, y: 148 }, { x: 440, y: 112 },
  { x: 300, y: 158 }, { x: 190, y: 240 }, { x: 148, y: 360 },
  { x: 160, y: 470 }, { x: 210, y: 556 },
];

// The haunted house sits outside the road at the hairpin (top right).
export const HAUNTED_HOUSE = { x: 1035, y: 300 };
// The old graveyard fills the infield; tombstones are scattered by seed.
export const GRAVEYARD = { x: 640, y: 360, rx: 300, ry: 130 };
// Full moon, top sky between the lap panel and the speed panel, clear of
// the road and of every HUD panel.
export const MOON = { x: 350, y: 56, r: 30 };

// Race setup.
export const TOTAL_LAPS = 3;
export const CAR_COUNT = 8;
export const COUNTDOWN_MS = 3000;
export const FINISH_LINE_S = 0; // progress 0 == the start/finish line

// Player car: a purple-black ghost coupe, number 29.
export const PLAYER_DEF = {
  name: 'YOU', number: 29, body: '#7b2fbe', trim: '#1a1026',
  accent: '#b388ff', shape: 'ghost', skill: 1.0,
};

// Seven rivals. Each has its own colour AND its own top-down silhouette,
// so the field reads at a glance even in a small screenshot.
export const RIVAL_DEFS = [
  { name: 'MORT', number: 7,  body: '#c0392b', trim: '#2b0d0d', accent: '#ff8a7a', shape: 'formula', skill: 0.985 },
  { name: 'BELA', number: 13, body: '#e67e22', trim: '#2b1a05', accent: '#ffd28a', shape: 'pickup',  skill: 0.97 },
  { name: 'GRIM', number: 66, body: '#16a085', trim: '#06231f', accent: '#7fe8d2', shape: 'coupe',   skill: 0.955 },
  { name: 'WILLOW', number: 4, body: '#2980b9', trim: '#0a1c2b', accent: '#8ecfff', shape: 'beetle',  skill: 0.94 },
  { name: 'RAVEN', number: 21, body: '#8e44ad', trim: '#1d0a26', accent: '#e0aaff', shape: 'batwing', skill: 0.925 },
  { name: 'COFFIN', number: 8, body: '#95a5a6', trim: '#222222', accent: '#f2f2f2', shape: 'truck',   skill: 0.91 },
  { name: 'HOLLOW', number: 31, body: '#d4ac0d', trim: '#2b2102', accent: '#fff176', shape: 'stock',  skill: 0.895 },
];

// Jack-o-lantern posts along the outside of the road (fractions of lap).
export const LANTERN_FRACTIONS = [0.06, 0.16, 0.28, 0.38, 0.47, 0.56, 0.66, 0.76, 0.86, 0.95];
// Dead trees dotted around the outside (fractions of lap, side +1 outside).
export const TREE_FRACTIONS = [0.11, 0.22, 0.33, 0.44, 0.52, 0.63, 0.71, 0.82, 0.91];
// Bats that cross the sky on their own looping paths.
export const BATS = [
  { cx: 320, cy: 90, r: 150, speed: 0.21, phase: 0.0 },
  { cx: 900, cy: 80, r: 190, speed: 0.16, phase: 2.1 },
  { cx: 640, cy: 70, r: 260, speed: 0.12, phase: 4.0 },
];

// Controls, shown on screen at all times (bottom-left HUD strip).
export const CONTROLS_TEXT = '↑/W accelerate · ↓/S brake · ←/→ steer · SPACE start · R restart · M mute · ESC pause';

// Speed display: track speed is px/s; this factor turns it into km/h.
export const KMH_FACTOR = 0.92;
// Top speed of the player car in px/s.
export const PLAYER_TOP_SPEED = 345;
// Rival top speeds are scaled from this by their skill value.
export const RIVAL_TOP_SPEED = 335;

// Drift tuning: steering hard above this speed slides the tail out.
export const DRIFT_SPEED = 175;
export const DRIFT_STEER = 0.62;
// Grass (off the asphalt) drag and the dust it kicks up.
export const GRASS_DRAG = 0.55;

// Colours for the night graveyard palette.
export const PALETTE = {
  grassDark: '#0d1f10', grassLight: '#122a15', grassNight: '#0a180c',
  asphalt: '#2e2a33', asphaltEdge: '#e8e4d8', asphaltCenter: '#c9a227',
  kerbRed: '#a93226', kerbWhite: '#e8e4d8',
  moon: '#f5eeda', moonGlow: 'rgba(245,238,218,0.20)',
  fog: 'rgba(190,200,220,0.05)',
  pumpkin: '#ff7f11', pumpkinGlow: 'rgba(255,127,17,0.35)',
  panel: 'rgba(8,10,18,0.72)', panelBorder: 'rgba(179,136,255,0.55)',
  text: '#f2eefc', dim: '#b9b3cc', gold: '#ffd54a', purple: '#b388ff',
};
