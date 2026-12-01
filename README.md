# 🌲 Embervale — Bertahan di Hutan Senja

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/hadiba924-prog/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/hadiba924-prog/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A complete, original 2D survival game that plays offline in a desktop
browser from its own static files — no network request, no library, no
downloaded assets. Every pixel is drawn with canvas code and every sound
is synthesised with WebAudio.

**Bounty:** [Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200) on make.fun

## The game

You are Rin, a wanderer stranded in Embervale, a forest that turns from
golden afternoon to a wolf-haunted night. By day you gather wood, stone
and berries around the lake; before dusk you must build a campfire,
craft a spear, and raise wooden walls. When night falls the wolves come
out of the dark — the fire keeps them back and heals you, but your hunger
keeps falling, and only dawn sets you free.

Survive until the morning of Day 2 to win.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No install, no build step.

| Input | Action |
|---|---|
| WASD / arrow keys | Move |
| E | Gather the nearest tree / rock / berry bush |
| Mouse click | Attack with your spear (also gathers when close) |
| 1 | Build a campfire — 5 wood + 3 stone |
| 2 | Craft a spear — 2 wood + 1 stone |
| 3 | Build a wooden wall — 4 wood |
| 4 | Craft a torch — 1 wood |
| 5 | Eat a berry — restores 25 hunger |
| M | Mute / unmute sound |
| P | Pause |
| R | Play again (after the end screen) |

## Features

- **Day–night cycle** — morning, noon, dusk and night with a changing sky
  and ground; darkness falls for real at night and only firelight and
  torches cut through it.
- **Health & hunger** — hunger drains over time, starvation hurts, and
  standing near a lit campfire slowly heals you.
- **Gathering & crafting** — chop trees, mine rocks, pick berries; craft a
  campfire, a spear, walls and a torch. Every craft spends real resources.
- **Wolves at night** — they hunt you after dark, keep away from firelight,
  and are blocked by the walls you built. Kill two to complete the night's
  objective.
- **Objectives on screen** — a step-by-step chain (gather wood → stone →
  build the fire → gather berries → defeat the wolves → survive to dawn)
  with live progress counts.
- **A living forest** — a seeded world with a lake, a clearing, oaks and
  pines that sway, berry bushes, rocks, flowers and grass; the same seed
  always grows the same forest.
- **Synthesised sound** — chops, pickups, crafting chimes, wolf howls and
  a soft wind loop, all made with WebAudio. No audio files.
- **Title, pause, win and game-over screens** — a complete game, start to
  finish.

## Layout

```
main.ts            entry program (Node 22, stdlib only): copies game/ +
                   screenshots/ to /output and writes dossier.json
vendor/
  makefun-game.ts  kit library, copied unchanged
game/
  index.html       the page (loads src/main.js, nothing else)
  src/
    config.js      every shared number: balance, recipes, phases
    random.js      seeded PRNG + small math helpers
    world.js       the seeded forest: trees, rocks, bushes, lake
    input.js       keyboard + mouse, with just-pressed events
    audio.js       WebAudio synth: every sound effect + wind
    game.js        the rules: movement, gathering, crafting,
                   hunger, the clock, wolves, objectives
    render.js      all drawing: world, entities, night light, HUD
    main.js        boot, frame loop, screenshot staging (?shot=…)
screenshots/      4 real renders of the game in headless Chrome
```

## Screenshots

1. `1-day.png` — cover: a bright morning, chopping a tree, full HUD.
2. `2-dusk.png` — dusk, the first campfire lit as the light fades.
3. `3-night.png` — night: campfire glow, walls up, three wolves closing in.
4. `4-craft.png` — midday crafting: berries picked, fire burning, full inventory.

## License

MIT — see [LICENSE](LICENSE).
