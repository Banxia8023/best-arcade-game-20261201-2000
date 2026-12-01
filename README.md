# Glimmer Reef

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Banxia8023/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Banxia8023/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the make.fun bounty "Make the best arcade game". Swim a diver through a glowing reef, chain pearls into combos, and dodge the eels and urchins — wave after wave, until the reef wins.

## How to play

- **Move:** arrow keys or WASD, or hold the mouse button and the diver swims toward the pointer.
- **Catch pearls:** each pearl is worth 10 points times your combo. Catch pearls in a row without taking a hit and the combo climbs to x5.
- **Golden pearls:** worth 50 times the combo — but catching one stirs up a surge of eels.
- **Clear a wave:** collect the wave's pearl quota to advance; each wave is faster and fuller.
- **Lives:** 3. An eel or an urchin costs one life and resets the combo.
- **Pause:** P or Esc. **Restart:** Space or click.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network requests: `game/` is plain static files.

## Files

- `game/index.html` — the page; `game/src/` holds the game, one file per job: `config.js` (tuning), `world.js` (rules), `render.js` (drawing), `input.js` (keyboard + pointer), `audio.js` (synthesized sound effects), `shots.js` (screenshot scenes), `random.js` (seeded RNG), `main.js` (loop and screens).
- `main.ts` — the make.fun entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored library.
- `screenshots/` — three real renders of the game in a browser (title, play, game over), taken with `?shot=start|play|end&seed=1`.

## Screenshots

The cover is the title screen; the play shot shows wave 4 at 1,375 points with a x5 combo, and the game-over shot shows the final score after twelve waves.
