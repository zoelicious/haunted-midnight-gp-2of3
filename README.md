# Haunted Midnight GP

![Best Racing Game](https://make.fun/badge/best-racing-game-20261202-2000.svg)
![Rank](https://make.fun/badge/best-racing-game-20261202-2000/rank.svg)
![Reward](https://make.fun/badge/best-racing-game-20261202-2000/reward.svg)

A midnight graveyard grand prix for the make.fun **Best Racing Game** bounty.
Top-down 2D canvas, no build step, no network requests — open `game/index.html`
in desktop Chrome and race.

## The game

- **A track you can recognise from one screenshot**: the full Graveyard Loop
  in one frame — bottom start straight, a right hairpin curled around the
  haunted house, S-curves across the top, a left chicane — with a checkered
  finish line, red/white kerbs, and jack-o-lanterns lighting the edges.
- **8 cars, each a different colour and silhouette**: your purple-black ghost
  coupe #29 starts P8 and fights through a formula car, a pickup, a beetle,
  a batwing, a truck, a stock car and a coupe, each with its own racing line.
- **3 laps, live positions, lap times, best lap**: LAP x/3, SPEED km/h,
  POSITION x/8, BEST LAP and a track minimap stay on screen in every frame,
  at the edges, never covering the road.
- **Braking pays**: steering bites less at high speed, so braking early into
  the hairpin wins time; steering hard at speed drifts the tail, leaves skid
  marks, kicks up smoke and scrubs speed. Grass drags you down and kicks up
  dust — cutting the graveyard never pays.
- **Feel**: a full moon, bats crossing the sky, flickering pumpkins, thin
  drifting fog (light enough that the track always reads), speed lines of
  headlight beams, bump shake on contact, a 3-2-1-GO light start, and a
  synthesized music-box melody + engine hum (WebAudio, no audio files).
- **Depth**: the field rubber-bands to stay close all race, rivals get
  quicker every lap, and each rival brakes for the hairpin and the chicane.

## Controls

| Key | Action |
| --- | --- |
| ↑ / W | Accelerate |
| ↓ / S | Brake / reverse |
| ← → / A D | Steer |
| Space / click | Start / restart |
| Esc | Pause |
| R | Restart race |
| M | Mute |

Mouse/touch: press and hold to drive, left/right half steers.

## Run it

```sh
# serve game/ with any static server, then open http://localhost:8137
node serve.ts
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node ../kit/cli/makefun.mjs check --kit ../kit --repo .
```

## Layout

```
.
├── main.ts            # entry program: copies game/ + screenshots/ to /output, writes dossier.json
├── serve.ts           # tiny static server for local play-testing
├── shots.json         # screenshot list (name + ?shot= preset)
├── vendor/
│   └── makefun-game.ts  # kit copy, unchanged
├── game/
│   ├── index.html
│   └── src/
│       ├── main.js      # bootstrap + game loop
│       ├── config.js    # constants, track points, car roster
│       ├── track.js     # Catmull-Rom loop + nearest-sample lookups
│       ├── car.js       # player physics: accel, steering, drift, grass
│       ├── opponents.js # rival AI: racing lines, rubber band, lap pace
│       ├── physics.js   # shared maths helpers
│       ├── race.js      # countdown, laps, timing, results
│       ├── hud.js       # lap/speed/position/best-lap/minimap/countdown
│       ├── render.js    # night graveyard world + car silhouettes + fog
│       ├── audio.js     # WebAudio synth: engine, music box, wind
│       ├── input.js     # keyboard + mouse/touch
│       └── shots.js     # deterministic screenshot poses
└── screenshots/
    ├── 1-cover.jpg
    ├── 2-start.jpg
    ├── 3-action.jpg
    └── 4-finish.jpg
```

## License

MIT — see `LICENSE`.
