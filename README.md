# Aurora Curling Club ❄🥌

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/zetinhere/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/zetinhere/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

A complete curling game that plays offline in a desktop browser from static
files — built for the [make.fun best curling game bounty](https://make.fun/bounty/best-curling-game-20261228-2125).

**Ember vs Glacier**, eight stones an end, under an aurora sky: draws that
curl home, centre guards the free-guard zone protects, freezes, thundering
takeouts, the hammer changing hands, blank ends, and an extra end when it's
tied. Play the Glacier AI skip (Club / Pro / Champion — it searches real
simulated deliveries and values the position each shot leaves) or share the
hack with a second player.

## How to play

- **Mouse** aims the skip's broom · **←/→** fine aim
- **1–4** shot call: Guard / Draw / Freeze / Takeout (weight preset)
- **Q / E** set the turn (out-turn / in-turn) — the preview line bends with it
- **Hold SPACE** to charge the weight meter (Guard → Draw → Hit → Peel),
  release to deliver
- **Hold SPACE / mouse** while your stone slides to **sweep** — farther and
  straighter, brushes polishing a trail in the ice
- **P** pause · **M** mute

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

No build step, no network requests: `game/index.html` and its ES modules are
the whole game. Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
copies `game/` + `screenshots/` to `out/` and writes the dossier.

## Layout

- `game/src/config.js` — sheet geometry, teams, weight zones
- `game/src/physics.js` — friction, curl, sweeping, granite collisions
- `game/src/rules.js` — counting an end, hammer, free-guard zone, valuation
- `game/src/ai.js` — the Glacier skip's shot search
- `game/src/render.js` — the rink, stones, brush trails, scoreboard
- `game/src/audio.js` — synthesised rumble, clacks, swishes (no audio files)
- `game/src/main.js` — match flow and input
- `game/src/shots.js` — screenshot scenes played through the real physics

MIT licensed. Good curling!
