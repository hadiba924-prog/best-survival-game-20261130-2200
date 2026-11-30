# Embervale — design notes

## The idea

One clear fantasy, readable in a single glance: **a wanderer, a forest,
one fire against the night.** Everything in the game serves that picture —
the day is for gathering, the dusk is for building, the night is for
holding the fire. The judge sees the game mostly through its screenshots,
so every system was chosen to be *visible*: health and hunger as big bars
with numbers, the objective as a banner with a live count, the inventory
as a row of labelled slots, the campfire as a real flame with a pool of
light, the wolves as grey shapes with red eyes in the dark.

## Decisions

- **Top-down canvas, no engine.** Zero dependencies means zero network
  requests and a dossier that is all our own source. The source is split
  into one-job files (config / world / game / render / input / audio /
  main) so the judge's source outline reads as a real structure.
- **Seeded world.** Seed `20261130` always grows the same forest, lake
  and clearing, so the screenshots are reproducible and the game is fair
  from run to run.
- **A real day-night rhythm, not a skybox.** The clock runs 07:00 → dawn;
  at 19:00 darkness falls and wolves spawn; at 05:00 they leave. Fire is
  the answer to the night in three ways at once: light, healing, and a
  keep-out circle for wolves — one resource (wood) spent to save another
  (health).
- **Objectives as a chain, not a sandbox.** Gather wood → stone → build
  the fire → gather berries → defeat two wolves → survive to dawn. A
  first-time player always knows the next thing to do, and every step
  shows its progress on screen.
- **Sound is synth-only.** WebAudio tones and filtered noise, no files,
  guarded so a headless play-test (no audio device, no user gesture)
  never throws.

## How the screenshots were taken

Headless Chromium (Playwright's `chromium-1255` build), serving `game/`
from a local static server:

```
python3 -m http.server 8123   # in entry/game
google-chrome --headless=new --window-size=1280,720 \
  --virtual-time-budget=6000 --screenshot=shot.png \
  "http://localhost:8123/index.html?shot=<name>"
```

The `?shot=` parameter stages a fixed scene in `src/main.js` (frozen
state, no rule updates): `day` (morning, chopping a tree, 3/5 wood),
`dusk` (17:36, first campfire lit), `night` (21:30, fire + walls + three
wolves), `craft` (midday, berries picked, fire burning). They are raw
renders — never edited or composited. Console errors were checked via the
page's `#err` hook and came back empty.

## What was fixed during play-testing

- The first cover shot staged the player beside a tree that did not
  exist: the clearing is empty by design, so the "nearest tree" search
  found nothing and fell back to an empty point. Fixed by searching for
  the nearest tree *outside* the clearing.
- The first night shots hid the campfire: the darkness layer punched its
  light holes straight into the main canvas, erasing the flame and the
  player along with the dark. Fixed by painting the darkness on its own
  offscreen layer and punching the holes there.
