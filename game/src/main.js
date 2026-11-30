// Embervale — boot: wire the canvas, input, audio and game together.
// One clear job: start the frame loop, route input and sound events, and
// stage the four screenshot scenes (?shot=day|dusk|night|craft) so the
// screenshots are real renders of the game in a fixed, readable state.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H } from "./config.js";
import { createGame } from "./game.js";
import { render } from "./render.js";
import { createInput } from "./input.js";
import { createAudio } from "./audio.js";
import { clampToWorld } from "./world.js";
import { clamp } from "./random.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const input = createInput(canvas);
const audio = createAudio();
const game = createGame(20261130);
const state = game.state;

// The mouse aims in world coordinates: the game converts the screen point
// through the camera every frame.
function updateMouseWorld() {
  input.mouse.worldX = state.camera.x - VIEW_W / 2 + input.mouse.x;
  input.mouse.worldY = state.camera.y - VIEW_H / 2 + input.mouse.y;
}

function playEvent(ev) {
  switch (ev.type) {
    case "chop":
      audio.chop();
      break;
    case "pickup":
      audio.pickup();
      break;
    case "craft":
      audio.craft();
      break;
    case "eat":
      audio.eat();
      break;
    case "hurt":
      audio.hurt();
      break;
    case "wolfHit":
      audio.wolfHit();
      break;
    case "howl":
      audio.howl();
      break;
    case "fire":
      audio.fire();
      break;
    case "win":
      audio.win();
      break;
    default:
      break;
  }
}

// --- screenshot staging: a fixed, readable scene per shot name ---
function stageShot(name) {
  const p = state.player;
  const setClock = (hour) => {
    state.clock = hour * 3600;
  };
  const place = (x, y) => {
    const c = clampToWorld(x, y, 20);
    p.x = c.x;
    p.y = c.y;
    state.camera.x = clamp(p.x, 640, WORLD_W - 640);
    state.camera.y = clamp(p.y, 360, WORLD_H - 360);
  };
  const nearTree = () => {
    // Nearest living tree just outside the clearing, so the cover shows
    // the player actually chopping a real tree (the clearing itself is empty).
    let best = null;
    let bestD = Infinity;
    for (const tr of state.world.trees) {
      if (tr.wood <= 0) continue;
      const d = Math.hypot(tr.x - 700, tr.y - 900);
      if (d > 290 && d < bestD) {
        bestD = d;
        best = tr;
      }
    }
    return best || { x: 700, y: 800 };
  };
  const nearBush = () => {
    let best = null;
    let bestD = Infinity;
    for (const b of state.world.bushes) {
      if (b.berries <= 0) continue;
      const d = Math.hypot(b.x - 700, b.y - 900);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best || { x: 800, y: 800 };
  };

  state.mode = "playing";
  state.messageTimer = 0;

  if (name === "day") {
    setClock(10.5);
    state.day = 1;
    const t = nearTree();
    place(t.x + 70, t.y + 46);
    p.angle = Math.atan2(t.y - p.y, t.x - p.x);
    state.inv.wood = 3;
    state.inv.stone = 2;
    state.inv.berry = 1;
    state.objectiveIndex = 0;
    state.objectiveProgress = 3;
    p.swing = 0.8;
    state.swingArc = { angle: p.angle, life: 0.18 };
    state.floaters.push({ x: t.x, y: t.y - 34, text: "+1 KAYU", color: "#e8b06a", life: 1.4 });
    game.say("Kumpulkan kayu: 3/5 — tebang pohon dengan E atau klik!", 99);
    state.messageTimer = 99;
  } else if (name === "dusk") {
    setClock(17.6);
    state.day = 1;
    state.inv.wood = 6;
    state.inv.stone = 4;
    state.inv.berry = 3;
    state.inv.campfire = 1;
    state.campfires.push({ x: 760, y: 880, lit: true, born: 0 });
    place(700, 800);
    p.angle = -0.6;
    state.objectiveIndex = 2;
    state.objectiveProgress = 1;
    game.say("Api unggun menyala! Siapkan tombak — malam segera tiba.", 99);
    state.messageTimer = 99;
  } else if (name === "night") {
    setClock(21.5);
    state.day = 1;
    state.inv.wood = 8;
    state.inv.stone = 5;
    state.inv.berry = 4;
    state.inv.campfire = 1;
    state.inv.spear = 1;
    state.inv.wall = 2;
    p.hasSpear = true;
    state.campfires.push({ x: 760, y: 880, lit: true, born: 0 });
    state.walls.push({ x: 660, y: 800, angle: 0.4, hp: 40 });
    state.walls.push({ x: 860, y: 800, angle: -0.4, hp: 40 });
    place(700, 800);
    p.angle = 0.5;
    p.health = 74;
    p.hunger = 58;
    state.wolves = [
      { x: 950, y: 760, hp: 30, attackTimer: 0, angle: Math.PI, walkPhase: 1, hitFlash: 0, growlTimer: 0 },
      { x: 1020, y: 940, hp: 18, attackTimer: 0, angle: Math.PI, walkPhase: 3, hitFlash: 0.2, growlTimer: 0 },
      { x: 520, y: 980, hp: 30, attackTimer: 0, angle: 0, walkPhase: 2, hitFlash: 0, growlTimer: 0 },
    ];
    state.objectiveIndex = 4;
    state.objectiveProgress = 0;
    state.wolvesKilled = 1;
    game.say("🐺 LOLONGAN SERIGALA! Bertahanlah di dekat api!", 99);
    state.messageTimer = 99;
  } else if (name === "craft") {
    setClock(13.2);
    state.day = 1;
    const b = nearBush();
    place(b.x + 60, b.y + 50);
    p.angle = Math.atan2(b.y - p.y, b.x - p.x);
    state.inv.wood = 7;
    state.inv.stone = 4;
    state.inv.berry = 5;
    state.inv.campfire = 1;
    state.campfires.push({ x: 780, y: 860, lit: true, born: 0 });
    state.objectiveIndex = 3;
    state.objectiveProgress = 5;
    game.say("Berry dipetik! Tekan 5 untuk makan, 1 untuk api unggun.", 99);
    state.messageTimer = 99;
  }
  updateMouseWorld();
}

// A frozen screenshot scene: render frames but never advance the rules,
// so the picture is identical every time it is taken.
const params = new URLSearchParams(location.search);
const shotName = params.get("shot");
let frozen = false;
if (shotName) {
  stageShot(shotName);
  frozen = true;
  window.__embervaleShot = shotName;
}

// --- main loop ---
let last = performance.now();
let fpsTime = 0;

function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  fpsTime = now / 1000;

  if (!frozen) {
    updateMouseWorld();
    if (state.mode === "title") {
      if (input.justPressed("enter") || input.justPressed(" ") || input.consumeClick()) {
        audio.unlock();
        audio.startWind();
        game.start();
      }
    } else if (state.mode === "playing") {
      if (input.justPressed("m")) {
        const muted = audio.toggleMute();
        game.say(muted ? "Suara dimatikan (M)" : "Suara dinyalakan (M)", 2);
      }
      if (input.justPressed("p")) {
        state.mode = "paused";
      }
      const events = [];
      game.update(dt, input, events);
      for (const ev of events) playEvent(ev);
    } else if (state.mode === "paused") {
      if (input.justPressed("p") || input.justPressed("enter")) state.mode = "playing";
    } else if ((state.mode === "dead" || state.mode === "won") && input.justPressed("r")) {
      location.reload();
    }
  }

  render(ctx, game, fpsTime);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
window.__embervaleReady = true;
