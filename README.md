# two-player-fighting-game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/barubinan123-boop/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/barubinan123-boop/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

EMBERFIST: 2 fighters, 12 moves, 3 arenas, 9-fight ladder, 4 special meters — a lantern-lit street brawl where Sari the Lantern Dancer, a fire-dancer with a temper like a struck match, fights Bram the Iron Cleaver, a retired butcher whose cleaver has ended 47 arguments.

## The game

Two fighters on one screen, best of 3 rounds, 60-second timer, KO or time-up decides each round. Every fighter has 6 moves — jab, round kick, low sweep, projectile, dash, and a meter-powered super — with distinct reach, startup and recovery, so matches reward reading your opponent. Hits freeze the action for a frame, blocks spark, and a full meter unlocks the super: Sari's Lantern Storm or Bram's Cleaver Quake.

Play it two ways: **VS CPU** climbs a 9-fight ladder across three brackets (Rookie Bracket, Market Circuit, Grand Lantern Final) with a harder CPU each time, or **2 players on one keyboard** for a local versus match.

Three arenas, each with its own palette and detail: the Lantern Market at dusk, Rooftop Rain in a midnight storm, and the Old Forge under furnace glow.

## Controls

- **P1:** A/D move · W jump · S block · F jab · G kick · H fireball · J super · double-tap A/D to dash
- **P2:** ←/→ move · ↑ jump · ↓ block · K jab · L kick · I fireball · O super · double-tap ←/→ to dash
- **Mouse:** click the menu — pick a fighter, a mode, an arena, and start.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests, no files outside `game/` — the whole game is static files plus synthesized WebAudio sound.

## How it is built

- `game/src/config.js` — fighters, moves, arenas, tuning
- `game/src/input.js` — two-player keyboard state, double-tap dash
- `game/src/audio.js` — synthesized sound effects and music (WebAudio, no files)
- `game/src/fighter.js` — fighter physics, states, move windows, hit resolution
- `game/src/ai.js` — CPU opponent: blocking, punishes, spacing, supers
- `game/src/render.js` — arena, fighters, projectiles, sparks
- `game/src/hud.js` — health bars, timer, rounds, meters, combos, controls
- `game/src/game.js` — main loop, match state machine, menu, ladder, screenshot staging
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

---

<sub>Entered on [make.fun](https://make.fun/?ref=s0awek38&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
