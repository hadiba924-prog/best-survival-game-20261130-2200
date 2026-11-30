// Embervale — the game itself: state, rules and the update step.
// One clear job: everything that changes over time — movement, gathering,
// crafting, hunger, the day-night clock, wolves, campfires and objectives.
// Rendering lives in render.js; this file only decides what is true.

import {
  DAY_LENGTH_S,
  DAY_START_HOUR,
  PLAYER,
  WOLF,
  RECIPES,
  OBJECTIVES,
  PHASES,
  WORLD_W,
  WORLD_H,
} from "./config.js";
import { generateWorld, isInLake, clampToWorld, nearestGatherable, collidesWithSolid } from "./world.js";
import { clamp, dist } from "./random.js";

export function phaseForHour(hour) {
  for (const p of PHASES) {
    if (hour >= p.from && hour < p.to) return p;
  }
  return PHASES[3];
}

export function isNightHour(hour) {
  return hour >= 19 || hour < 5;
}

export function createGame(seed = 20261130) {
  const world = generateWorld(seed);
  const state = {
    seed,
    world,
    mode: "title", // title | playing | dead | won
    day: 1,
    clock: DAY_START_HOUR * 3600, // seconds since midnight
    time: 0, // total seconds played
    player: {
      x: world.clearing.x,
      y: world.clearing.y + 40,
      angle: -Math.PI / 2,
      health: PLAYER.maxHealth,
      hunger: PLAYER.maxHunger,
      attackTimer: 0,
      swing: 0, // 0..1 swing animation
      hasSpear: false,
      hasTorch: false,
      hurtFlash: 0,
      walkPhase: 0,
      moving: false,
    },
    inv: { wood: 0, stone: 0, berry: 0, campfire: 0, spear: 0, wall: 0, torch: 0 },
    campfires: [],
    walls: [],
    wolves: [],
    wolvesKilled: 0,
    wolvesSpawnedTonight: 0,
    objectiveIndex: 0,
    objectiveProgress: 0,
    message: "",
    messageTimer: 0,
    floaters: [], // {x, y, text, color, life}
    swingArc: null, // {angle, life} drawn by the renderer
    camera: { x: world.clearing.x, y: world.clearing.y + 40 },
    howled: false,
    won: false,
  };

  function say(text, seconds = 3) {
    state.message = text;
    state.messageTimer = seconds;
  }

  function addFloater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, life: 1.4 });
  }

  function currentObjective() {
    return OBJECTIVES[Math.min(state.objectiveIndex, OBJECTIVES.length - 1)];
  }

  function advanceObjective() {
    state.objectiveIndex = Math.min(state.objectiveIndex + 1, OBJECTIVES.length - 1);
    state.objectiveProgress = 0;
  }

  function checkObjectives(events) {
    const obj = currentObjective();
    if (!obj) return;
    if (obj.kind === "wood" || obj.kind === "stone" || obj.kind === "berry") {
      state.objectiveProgress = state.inv[obj.kind];
      if (state.objectiveProgress >= obj.target) {
        events.push({ type: "objective", text: `Selesai: ${obj.text}!` });
        advanceObjective();
      }
    } else if (obj.kind === "campfire") {
      state.objectiveProgress = state.inv.campfire;
      if (state.objectiveProgress >= 1) {
        events.push({ type: "objective", text: "Api unggun menyala! Malam jadi aman." });
        advanceObjective();
      }
    } else if (obj.kind === "wolves") {
      state.objectiveProgress = state.wolvesKilled;
      if (state.objectiveProgress >= obj.target) {
        events.push({ type: "objective", text: "Serigala-serigala itu kabur!" });
        advanceObjective();
      }
    } else if (obj.kind === "dawn") {
      const hour = (state.clock / 3600) % 24;
      if (state.day >= 2 && hour >= 5 && hour < 11) {
        state.won = true;
        state.mode = "won";
        events.push({ type: "win" });
      }
    }
  }

  function spawnWolf(events) {
    const p = state.player;
    const angle = Math.random() * Math.PI * 2;
    const r = 620;
    const x = clamp(p.x + Math.cos(angle) * r, 60, WORLD_W - 60);
    const y = clamp(p.y + Math.sin(angle) * r, 60, WORLD_H - 60);
    state.wolves.push({
      x,
      y,
      hp: WOLF.health,
      attackTimer: 0,
      angle: 0,
      walkPhase: Math.random() * 6,
      hitFlash: 0,
      growlTimer: 0,
    });
    state.wolvesSpawnedTonight++;
    if (!state.howled) {
      state.howled = true;
      events.push({ type: "howl" });
      say("🐺 LOLONGAN SERIGALA! Malam telah tiba...", 4);
    }
  }

  function gather(events) {
    const p = state.player;
    const found = nearestGatherable(state.world, p.x, p.y, PLAYER.gatherRange);
    if (!found) return;
    const { node, kind } = found;
    if (kind === "wood") {
      node.wood -= 1;
      state.inv.wood += 1;
      addFloater(node.x, node.y - 30, "+1 KAYU", "#e8b06a");
      events.push({ type: "chop" });
    } else if (kind === "stone") {
      node.stone -= 1;
      state.inv.stone += 1;
      addFloater(node.x, node.y - 24, "+1 BATU", "#cfd4da");
      events.push({ type: "chop" });
    } else {
      node.berries -= 1;
      state.inv.berry += 1;
      addFloater(node.x, node.y - 20, "+1 BERRY", "#ff7d9c");
      events.push({ type: "pickup" });
    }
    p.swing = 1;
    p.attackTimer = 0.35;
    checkObjectives(events);
  }

  function attack(events) {
    const p = state.player;
    if (p.attackTimer > 0) return;
    p.attackTimer = PLAYER.attackCooldown;
    p.swing = 1;
    const reach = p.hasSpear ? PLAYER.attackRange + 46 : PLAYER.attackRange;
    const dmg = p.hasSpear ? 22 : 12;
    state.swingArc = { angle: p.angle, life: 0.18 };
    let hit = false;
    for (const w of state.wolves) {
      const d = dist(p.x, p.y, w.x, w.y);
      if (d > reach + WOLF.radius) continue;
      let da = Math.atan2(w.y - p.y, w.x - p.x) - p.angle;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      if (Math.abs(da) > PLAYER.attackArc) continue;
      w.hp -= dmg;
      w.hitFlash = 0.25;
      w.x += Math.cos(Math.atan2(w.y - p.y, w.x - p.x)) * 26;
      w.y += Math.sin(Math.atan2(w.y - p.y, w.x - p.x)) * 26;
      hit = true;
      addFloater(w.x, w.y - 28, `-${dmg}`, "#ffd23e");
    }
    // A swing near a tree or rock also gathers from it.
    if (!hit) {
      const found = nearestGatherable(state.world, p.x, p.y, reach);
      if (found) gather(events);
      else events.push({ type: "swing" });
    } else {
      events.push({ type: "wolfHit" });
    }
  }

  function craft(kind, events) {
    const inv = state.inv;
    if (kind === "campfire") {
      if (inv.wood < RECIPES.campfire.wood || inv.stone < RECIPES.campfire.stone) {
        say(`Butuh ${RECIPES.campfire.wood} kayu + ${RECIPES.campfire.stone} batu untuk api unggun!`, 2.5);
        return;
      }
      inv.wood -= RECIPES.campfire.wood;
      inv.stone -= RECIPES.campfire.stone;
      inv.campfire += 1;
      const p = state.player;
      state.campfires.push({ x: p.x + Math.cos(p.angle) * 56, y: p.y + Math.sin(p.angle) * 56, lit: true, born: state.time });
      addFloater(p.x, p.y - 44, "🔥 API UNGGUN DIBANGUN!", "#ffb347");
      events.push({ type: "craft" });
      events.push({ type: "fire" });
      say("Api unggun menyala — serigala tak berani mendekat, nyawamu pulih di dekatnya.", 4);
    } else if (kind === "spear") {
      if (inv.wood < RECIPES.spear.wood || inv.stone < RECIPES.spear.stone) {
        say(`Butuh ${RECIPES.spear.wood} kayu + ${RECIPES.spear.stone} batu untuk tombak!`, 2.5);
        return;
      }
      if (state.player.hasSpear) {
        say("Kamu sudah punya tombak.", 2);
        return;
      }
      inv.wood -= RECIPES.spear.wood;
      inv.stone -= RECIPES.spear.stone;
      inv.spear += 1;
      state.player.hasSpear = true;
      addFloater(state.player.x, state.player.y - 44, "🗡️ TOMBAK DIBUAT!", "#ffe27a");
      events.push({ type: "craft" });
    } else if (kind === "wall") {
      if (inv.wood < RECIPES.wall.wood) {
        say(`Butuh ${RECIPES.wall.wood} kayu untuk dinding!`, 2.5);
        return;
      }
      inv.wood -= RECIPES.wall.wood;
      inv.wall += 1;
      const p = state.player;
      state.walls.push({ x: p.x + Math.cos(p.angle) * 52, y: p.y + Math.sin(p.angle) * 52, angle: p.angle, hp: 40 });
      addFloater(p.x, p.y - 44, "🪵 DINDING DIBANGUN!", "#d8a05a");
      events.push({ type: "craft" });
    } else if (kind === "torch") {
      if (inv.wood < 1) {
        say("Butuh 1 kayu untuk obor!", 2);
        return;
      }
      inv.wood -= 1;
      inv.torch += 1;
      state.player.hasTorch = true;
      events.push({ type: "craft" });
      say("Obor menyala — kamu membawa cahaya ke mana pun pergi.", 3);
    } else if (kind === "eat") {
      if (inv.berry < 1) {
        say("Tidak ada berry. Cari semak berry merah!", 2.5);
        return;
      }
      inv.berry -= 1;
      state.player.hunger = clamp(state.player.hunger + 25, 0, PLAYER.maxHunger);
      addFloater(state.player.x, state.player.y - 44, "+25 LAPAR", "#ff8fb0");
      events.push({ type: "eat" });
    }
    checkObjectives(events);
  }

  function update(dt, input, events) {
    if (state.mode !== "playing") return;
    const p = state.player;
    state.time += dt;

    // --- clock: a day is DAY_LENGTH_S seconds; hour wraps at midnight ---
    const prevHour = (state.clock / 3600) % 24;
    state.clock += dt * (86400 / DAY_LENGTH_S);
    const hour = (state.clock / 3600) % 24;
    if (hour < prevHour) {
      state.day += 1;
      state.howled = false;
      state.wolvesSpawnedTonight = 0;
    }
    const night = isNightHour(hour);

    // --- movement ---
    const axis = input.moveAxis();
    p.moving = axis.x !== 0 || axis.y !== 0;
    if (p.moving) {
      const nx = p.x + axis.x * PLAYER.speed * dt;
      const ny = p.y + axis.y * PLAYER.speed * dt;
      const tryPos = (x, y) => {
        if (isInLake(state.world, x, y)) return false;
        if (collidesWithSolid(state.world, x, y, PLAYER.radius)) return false;
        for (const w of state.walls) {
          if (dist(x, y, w.x, w.y) < PLAYER.radius + 20) return false;
        }
        return true;
      };
      if (tryPos(nx, p.y)) p.x = nx;
      if (tryPos(p.x, ny)) p.y = ny;
      const clamped = clampToWorld(p.x, p.y, PLAYER.radius);
      p.x = clamped.x;
      p.y = clamped.y;
      p.angle = Math.atan2(axis.y, axis.x);
      p.walkPhase += dt * 11;
    }

    // Face the mouse when it moves far from the player (aiming).
    const cam = state.camera;
    const mx = input.mouse.worldX;
    const my = input.mouse.worldY;
    if (dist(p.x, p.y, mx, my) > 70) p.angle = Math.atan2(my - p.y, mx - p.x);

    // --- timers ---
    if (p.attackTimer > 0) p.attackTimer -= dt;
    if (p.swing > 0) p.swing = Math.max(0, p.swing - dt * 3.2);
    if (p.hurtFlash > 0) p.hurtFlash -= dt;
    if (state.swingArc) {
      state.swingArc.life -= dt;
      if (state.swingArc.life <= 0) state.swingArc = null;
    }
    if (state.messageTimer > 0) state.messageTimer -= dt;
    for (const f of state.floaters) {
      f.life -= dt;
      f.y -= 26 * dt;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);

    // --- hunger & health ---
    p.hunger = clamp(p.hunger - PLAYER.hungerPerSecond * dt, 0, PLAYER.maxHunger);
    if (p.hunger <= 0) {
      p.health -= PLAYER.starveDamagePerSecond * dt;
      if (Math.floor(state.time * 2) !== Math.floor((state.time - dt) * 2)) {
        addFloater(p.x, p.y - 46, "LAPAR!", "#ff6b6b");
      }
    }
    let nearFire = false;
    for (const f of state.campfires) {
      if (dist(p.x, p.y, f.x, f.y) < 170) nearFire = true;
    }
    if (nearFire && p.health < PLAYER.maxHealth && p.hunger > 0) {
      p.health = clamp(p.health + PLAYER.fireRegenPerSecond * dt, 0, PLAYER.maxHealth);
    }
    if (p.health <= 0) {
      p.health = 0;
      state.mode = "dead";
      events.push({ type: "dead" });
      return;
    }

    // --- night wolves ---
    if (night) {
      const want = state.day === 1 ? 2 : 3;
      if (state.wolvesSpawnedTonight < want && state.wolves.length < want) {
        if (Math.random() < dt * 0.25) spawnWolf(events);
      }
    }
    for (const w of state.wolves) {
      if (w.hitFlash > 0) w.hitFlash -= dt;
      if (w.attackTimer > 0) w.attackTimer -= dt;
      w.walkPhase += dt * 9;
      const d = dist(w.x, w.y, p.x, p.y);
      let vx = 0;
      let vy = 0;
      if (d > 10) {
        vx = ((p.x - w.x) / d) * (night ? WOLF.nightSpeed : WOLF.speed);
        vy = ((p.y - w.y) / d) * (night ? WOLF.nightSpeed : WOLF.speed);
      }
      w.x += vx * dt;
      w.y += vy * dt;
      const wc = clampToWorld(w.x, w.y, WOLF.radius);
      w.x = wc.x;
      w.y = wc.y;
      w.angle = Math.atan2(p.y - w.y, p.x - w.x);
      // Wolves block on walls.
      for (const wall of state.walls) {
        if (dist(w.x, w.y, wall.x, wall.y) < WOLF.radius + 20) {
          const a = Math.atan2(w.y - wall.y, w.x - wall.x);
          w.x = wall.x + Math.cos(a) * (WOLF.radius + 21);
          w.y = wall.y + Math.sin(a) * (WOLF.radius + 21);
        }
      }
      // A lit campfire is a hard circle wolves never enter: clamp them out
      // to its edge. A soft push alone fails — a wolf coming from the far
      // side of the fire is pushed straight into a player standing beside
      // it. Standing close to the fire is what keeps you safe; step away
      // from it and the wolves can reach you.
      for (const f of state.campfires) {
        const fd = dist(w.x, w.y, f.x, f.y);
        if (fd < WOLF.fireKeepOut) {
          const a = Math.atan2(w.y - f.y, w.x - f.x);
          w.x = f.x + Math.cos(a) * WOLF.fireKeepOut;
          w.y = f.y + Math.sin(a) * WOLF.fireKeepOut;
        }
      }
      if (d < WOLF.radius + PLAYER.radius + 6 && w.attackTimer <= 0) {
        w.attackTimer = WOLF.attackCooldown;
        p.health -= WOLF.damage;
        p.hurtFlash = 0.5;
        addFloater(p.x, p.y - 46, `-${WOLF.damage} HP`, "#ff5b5b");
        events.push({ type: "hurt" });
        if (p.health <= 0) {
          p.health = 0;
          state.mode = "dead";
          events.push({ type: "dead" });
          return;
        }
      }
    }
    state.wolves = state.wolves.filter((w) => {
      if (w.hp > 0) return true;
      state.wolvesKilled++;
      addFloater(w.x, w.y - 30, "SERIGALA KALAH!", "#ffe27a");
      events.push({ type: "wolfDown" });
      checkObjectives(events);
      return false;
    });
    // At dawn the remaining wolves melt back into the forest.
    if (!night && state.wolves.length > 0) {
      state.wolves = [];
      say("Fajar menyingsing — serigala-serigala itu pergi.", 4);
    }

    // --- camera follows the player ---
    const tx = clamp(p.x, 640, WORLD_W - 640);
    const ty = clamp(p.y, 360, WORLD_H - 360);
    cam.x += (tx - cam.x) * Math.min(1, dt * 5);
    cam.y += (ty - cam.y) * Math.min(1, dt * 5);

    // --- actions ---
    if (input.justPressed("e")) gather(events);
    if (input.consumeClick()) attack(events);
    if (input.justPressed("1")) craft("campfire", events);
    if (input.justPressed("2")) craft("spear", events);
    if (input.justPressed("3")) craft("wall", events);
    if (input.justPressed("4")) craft("torch", events);
    if (input.justPressed("5")) craft("eat", events);

    checkObjectives(events);
  }

  function start() {
    state.mode = "playing";
    say("Kumpulkan 5 kayu dan 3 batu — lalu bangun api unggun sebelum malam!", 5);
  }

  function hour() {
    return (state.clock / 3600) % 24;
  }

  return { state, update, start, gather, craft, attack, checkObjectives, currentObjective, hour, say };
}
