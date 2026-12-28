# Senja Sheet — Curling on a Frozen Lake at Dusk

[![make.fun competition](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/bitcohunt01/senja-sheet-curling/rank.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/bitcohunt01/senja-sheet-curling/reward.svg)](https://make.fun/c/best-curling-game-20261228-2125)

An original curling game built for the make.fun competition
[Make the best curling game](https://make.fun/c/best-curling-game-20261228-2125).

Eight ends under the lanterns on a frozen lake at dusk: coral **Senja**
against gold **Fajar**. Draw to the button, tuck guards in front of the
house, take out the shot rock, and sweep hard to bend the line home —
hammer, blank ends, free-guard zone and an extra end when it is tied.

## Play

- **Mouse** — aim at the skip's broom (the dotted line shows the curl)
- **W / S** or mouse wheel — shot weight (guard → draw → take-out → peel)
- **A / D** — out-turn / in-turn curl
- **Click** or **Enter** — deliver the stone
- **Hold SPACE** — sweep: the stone runs longer and its line bends
- **M** — mute · **R** — restart match

Modes: vs AI skip at Club or Championship level, or local 2-player.

## Run locally

```sh
node serve.ts        # serves game/ locally, no build step, no network
```

The game is plain static files under `game/` (vanilla canvas, ES modules,
synthesised WebAudio sound, no library). `main.ts` copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` using the
vendored `vendor/makefun-game.ts`.

## Layout

- `game/src/sheet-geometry.js` — sheet, house and line geometry
- `game/src/stone-physics.js` — fixed-step stone integration
- `game/src/curl-and-sweep.js` — curl bend and sweeping effect
- `game/src/collision-resolver.js` — granite impacts, take-outs and rolls
- `game/src/match-state.js` — ends, hammer, extra end
- `game/src/scoring-ends.js` — counting stones and end scoring
- `game/src/ai-skip-planner.js` — the rival skip's shot calling
- `game/src/aim-and-weight-input.js` — aim, weight and path prediction
- `game/src/render-sheet.js` / `render-stones.js` / `render-hud-scoreboard.js`
- `game/src/brush-trail.js`, `sound-synth.js`, `shot-scenes.js`, `main.js`

MIT licensed.
