# THERMAL LEDGER — Ride Rising Air or Fall: 24 Rings, 6 Contracts, 12 Landmarks, 18 Medals, 3 Modes

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/smarttochoice/best-flight-game-20261220-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/smarttochoice/best-flight-game-20261220-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

A complete flight game in the browser: chase view over a river canyon with
mesas, a delta and a snow ridge, aircraft in frame, instruments lit, target
rings and runway 36 ahead, altitude, speed and heading always on the HUD.

One world rule: your electric plane's battery only charges inside a rising
thermal column. Every route is a decision — chase the ring, or turn for
rising air before the battery dies. Six contracts (ring slalom, cargo drops,
landmark photography, rescue beacon, ridge gates, storm run, final landing),
24 rings, 12 named landmarks, 18 medals, 3 modes (Contracts, Free Flight,
Time Trial), credits and three upgrade paths between contracts. Stall, hull
damage, gear, cargo physics and procedural sound included.

Entered on [make.fun](https://make.fun/bounty/best-flight-game-20261220-1200)
for the "Make the best flight game" bounty ($100, 50 paid places).

## Run it

```sh
node serve.ts
# open http://localhost:8766/
```

Or open `game/index.html` through any static file server. No build step,
no network requests: every script and style is a file under `game/`.

## Controls

W/S throttle · A/D or mouse bank · ↑/↓ climb and dive · Space drop cargo ·
G gear · C camera · P pause · M mute

## Layout

- `game/js/config.js` — world rule, palettes, upgrades, medals
- `game/js/world.js` — canyon terrain height, rings, thermals, landmarks
- `game/js/missions.js` — 6 contracts and objective chains
- `game/js/physics.js` — throttle/stall/battery/thermal/landing model
- `game/js/render.js` — chase-camera projection, terrain mesh, aircraft
- `game/js/hud.js` — lit gauges, altitude/speed tapes, compass, minimap
- `game/js/audio.js` — synthesised motor, wind, chimes (no audio files)
- `main.ts` — hands `game/` + `screenshots/` to the grader, writes dossier

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
