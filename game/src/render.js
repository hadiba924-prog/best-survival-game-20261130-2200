// Embervale — rendering: every pixel is drawn with canvas code, no assets.
// One clear job: turn the game state into a readable picture — the forest,
// the lake, the player, the wolves, the campfire glow, the night darkness,
// and a big clear HUD (health, hunger, clock, objective, inventory).

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PLAYER, RECIPES, COLORS } from "./config.js";
import { phaseForHour, isNightHour } from "./game.js";
import { clamp } from "./random.js";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, bg, label) {
  roundRect(ctx, x, y, w, h, 6);
  ctx.fillStyle = bg;
  ctx.fill();
  if (frac > 0) {
    roundRect(ctx, x + 2, y + 2, (w - 4) * clamp(frac, 0, 1), h - 4, 4);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.font = "bold 15px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + 10, y + h / 2 + 1);
}

function drawTree(ctx, t, time) {
  const sway = Math.sin(time * 0.9 + t.sway) * 2.5 * t.size;
  ctx.save();
  ctx.translate(t.x + sway, t.y);
  if (t.wood <= 0) {
    // Stump: the tree was chopped down.
    ctx.fillStyle = "#7a5230";
    ctx.beginPath();
    ctx.ellipse(0, 0, 14 * t.size, 9 * t.size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c89a62";
    ctx.beginPath();
    ctx.ellipse(0, -2, 10 * t.size, 6 * t.size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  ctx.fillStyle = "#6b4423";
  ctx.fillRect(-5 * t.size, -6, 10 * t.size, 14);
  if (t.kind === "pine") {
    ctx.fillStyle = "#1f5c2e";
    for (let i = 0; i < 3; i++) {
      const w = (44 - i * 11) * t.size;
      const y = -14 - i * 20 * t.size;
      ctx.beginPath();
      ctx.moveTo(0, y - 22 * t.size);
      ctx.lineTo(w / 2, y);
      ctx.lineTo(-w / 2, y);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = "#2e6b2f";
    ctx.beginPath();
    ctx.arc(-14 * t.size, -26 * t.size, 20 * t.size, 0, Math.PI * 2);
    ctx.arc(12 * t.size, -30 * t.size, 22 * t.size, 0, Math.PI * 2);
    ctx.arc(0, -44 * t.size, 21 * t.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3f8a3a";
    ctx.beginPath();
    ctx.arc(-6 * t.size, -34 * t.size, 13 * t.size, 0, Math.PI * 2);
    ctx.arc(10 * t.size, -26 * t.size, 10 * t.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRock(ctx, r) {
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.rot);
  if (r.stone <= 0) {
    ctx.fillStyle = "#8d9299";
    ctx.beginPath();
    ctx.ellipse(0, 0, 12 * r.size, 7 * r.size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  ctx.fillStyle = "#7d838c";
  ctx.beginPath();
  ctx.moveTo(-18 * r.size, 6);
  ctx.lineTo(-10 * r.size, -14 * r.size);
  ctx.lineTo(8 * r.size, -16 * r.size);
  ctx.lineTo(18 * r.size, 4);
  ctx.lineTo(10 * r.size, 10);
  ctx.lineTo(-8 * r.size, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#a9aeb6";
  ctx.beginPath();
  ctx.moveTo(-10 * r.size, -14 * r.size);
  ctx.lineTo(8 * r.size, -16 * r.size);
  ctx.lineTo(2 * r.size, -4);
  ctx.lineTo(-6 * r.size, -4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBush(ctx, b, time) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.fillStyle = "#2a5d2a";
  ctx.beginPath();
  ctx.arc(-10 * b.size, -4, 13 * b.size, 0, Math.PI * 2);
  ctx.arc(10 * b.size, -4, 13 * b.size, 0, Math.PI * 2);
  ctx.arc(0, -12 * b.size, 14 * b.size, 0, Math.PI * 2);
  ctx.fill();
  if (b.berries > 0) {
    ctx.fillStyle = "#e5486b";
    const bob = Math.sin(time * 2 + b.x) * 1.5;
    for (let i = 0; i < b.berries; i++) {
      const a = -0.6 + i * 0.6;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 11 * b.size, -10 * b.size + Math.sin(a) * 6 + bob, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCampfire(ctx, f, time) {
  const flick = 1 + Math.sin(time * 11 + f.x) * 0.12 + Math.sin(time * 23 + f.y) * 0.08;
  ctx.save();
  ctx.translate(f.x, f.y);
  // Warm glow on the ground.
  const glow = ctx.createRadialGradient(0, 0, 10, 0, 0, 150 * flick);
  glow.addColorStop(0, "rgba(255, 170, 60, 0.55)");
  glow.addColorStop(1, "rgba(255, 170, 60, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 150 * flick, 0, Math.PI * 2);
  ctx.fill();
  // Stones ring.
  ctx.fillStyle = "#8d9299";
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 24, Math.sin(a) * 15, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Crossed logs.
  ctx.strokeStyle = "#6b4423";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-14, 8);
  ctx.lineTo(14, -8);
  ctx.moveTo(14, 8);
  ctx.lineTo(-14, -8);
  ctx.stroke();
  // Flame: two layered teardrops.
  const h = 34 * flick;
  ctx.fillStyle = "#ff7a1a";
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.quadraticCurveTo(14, -h * 0.4, 9, 0);
  ctx.quadraticCurveTo(0, 8, -9, 0);
  ctx.quadraticCurveTo(-14, -h * 0.4, 0, -h);
  ctx.fill();
  ctx.fillStyle = "#ffd23e";
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.62);
  ctx.quadraticCurveTo(8, -h * 0.25, 5, 2);
  ctx.quadraticCurveTo(0, 6, -5, 2);
  ctx.quadraticCurveTo(-8, -h * 0.25, 0, -h * 0.62);
  ctx.fill();
  // Rising embers.
  ctx.fillStyle = "rgba(255, 200, 90, 0.9)";
  for (let i = 0; i < 3; i++) {
    const et = (time * 0.7 + i * 0.33 + f.x * 0.01) % 1;
    ctx.beginPath();
    ctx.arc(Math.sin(i * 9 + time) * 8, -10 - et * 46, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWall(ctx, w) {
  ctx.save();
  ctx.translate(w.x, w.y);
  ctx.rotate(w.angle + Math.PI / 2);
  ctx.fillStyle = "#8a5a2b";
  ctx.fillRect(-26, -8, 52, 16);
  ctx.strokeStyle = "#5e3a17";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-26, -2);
  ctx.lineTo(26, -2);
  ctx.moveTo(-26, 4);
  ctx.lineTo(26, 4);
  ctx.stroke();
  ctx.fillStyle = "#a9743a";
  ctx.fillRect(-26, -8, 6, 16);
  ctx.fillRect(20, -8, 6, 16);
  ctx.restore();
}

function drawWolf(ctx, w, time) {
  const bob = Math.sin(w.walkPhase) * 2;
  ctx.save();
  ctx.translate(w.x, w.y + bob * 0.4);
  ctx.rotate(w.angle);
  ctx.fillStyle = w.hitFlash > 0 ? "#e8e8e8" : "#5a6068";
  // Tail.
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(-34, -8 + bob);
  ctx.lineTo(-32, 4 + bob);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head + snout + ears.
  ctx.beginPath();
  ctx.arc(26, -2, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(34, -6);
  ctx.lineTo(44, -2);
  ctx.lineTo(34, 2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(20, -12);
  ctx.lineTo(24, -22);
  ctx.lineTo(28, -12);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(28, -12);
  ctx.lineTo(33, -21);
  ctx.lineTo(36, -11);
  ctx.closePath();
  ctx.fill();
  // Legs.
  ctx.strokeStyle = "#4a4f56";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (const lx of [-14, -6, 8, 16]) {
    const sw = Math.sin(w.walkPhase + lx) * 5;
    ctx.beginPath();
    ctx.moveTo(lx, 8);
    ctx.lineTo(lx + sw, 18);
    ctx.stroke();
  }
  // Glowing eyes.
  ctx.fillStyle = "#ff3b30";
  ctx.beginPath();
  ctx.arc(30, -6, 2.6, 0, Math.PI * 2);
  ctx.arc(30, 1, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Health bar.
  if (w.hp < 30) {
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(-22, -34, 44, 6);
    ctx.fillStyle = "#e5484d";
    ctx.fillRect(-21, -33, 42 * (w.hp / 30), 4);
  }
  ctx.restore();
}

function drawPlayer(ctx, p, time) {
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : Math.sin(time * 2) * 0.8;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.3);
  // Shadow.
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 16, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.fillStyle = "#3a2c1c";
  const step = p.moving ? Math.sin(p.walkPhase) * 5 : 0;
  ctx.fillRect(-9 + step, 8, 7, 10);
  ctx.fillRect(2 - step, 8, 7, 10);
  // Cloak body.
  ctx.fillStyle = p.hurtFlash > 0 ? "#ff8a8a" : "#2f6b4f";
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.quadraticCurveTo(17, -12, 15, 12);
  ctx.lineTo(-15, 12);
  ctx.quadraticCurveTo(-17, -12, 0, -26);
  ctx.fill();
  // Belt + satchel.
  ctx.fillStyle = "#d8c27a";
  ctx.fillRect(-13, -2, 26, 4);
  ctx.fillStyle = "#8a5a2b";
  ctx.fillRect(8, 0, 10, 9);
  // Head + hood.
  ctx.fillStyle = "#f0c08a";
  ctx.beginPath();
  ctx.arc(0, -28, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2f6b4f";
  ctx.beginPath();
  ctx.arc(0, -30, 12.5, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12, -30);
  ctx.lineTo(12, -30);
  ctx.lineTo(0, -44);
  ctx.closePath();
  ctx.fill();
  // Spear in hand (points where the player faces).
  ctx.save();
  ctx.rotate(p.angle);
  const spearLen = p.hasSpear ? 58 : 40;
  ctx.strokeStyle = "#8a5a2b";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(14, 6);
  ctx.lineTo(14 + spearLen, 6);
  ctx.stroke();
  ctx.fillStyle = p.hasSpear ? "#c9c9c9" : "#9aa0a8";
  ctx.beginPath();
  ctx.moveTo(14 + spearLen, 6);
  ctx.lineTo(14 + spearLen + 12, 1);
  ctx.lineTo(14 + spearLen + 12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Torch glow in hand.
  if (p.hasTorch) {
    ctx.fillStyle = "rgba(255, 190, 80, 0.9)";
    ctx.beginPath();
    ctx.arc(-16, -6, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Swing arc.
  if (p.swing > 0) {
    ctx.save();
    ctx.rotate(p.angle);
    ctx.globalAlpha = p.swing;
    ctx.strokeStyle = "rgba(255, 240, 180, 0.9)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 62, -0.9, 0.9);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawWorld(ctx, state, time) {
  const { world, camera } = state;
  const camX = camera.x - VIEW_W / 2;
  const camY = camera.y - VIEW_H / 2;
  const hour = (state.clock / 3600) % 24;
  const phase = phaseForHour(hour);

  // Ground.
  ctx.fillStyle = phase.ground;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Soft light patches so the grass is not flat.
  ctx.fillStyle = "rgba(255,255,220,0.05)";
  for (let i = 0; i < 14; i++) {
    const px = ((i * 397) % WORLD_W) - camX;
    const py = ((i * 211) % WORLD_H) - camY;
    ctx.beginPath();
    ctx.ellipse(px, py, 180, 110, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(-camX, -camY);

  // Grass tufts (only the ones on screen).
  ctx.strokeStyle = "rgba(20,60,20,0.55)";
  ctx.lineWidth = 2;
  for (const g of world.grass) {
    if (g.x < camX - 20 || g.x > camX + VIEW_W + 20 || g.y < camY - 20 || g.y > camY + VIEW_H + 20) continue;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x + g.lean * 6, g.y - g.h);
    ctx.stroke();
  }

  // Lake.
  const lake = world.lake;
  ctx.fillStyle = "#3f7fb8";
  ctx.beginPath();
  ctx.ellipse(lake.x, lake.y, lake.rx, lake.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5da3d6";
  ctx.beginPath();
  ctx.ellipse(lake.x - 20, lake.y - 12, lake.rx * 0.8, lake.ry * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const wy = lake.y - 60 + i * 42 + Math.sin(time * 1.3 + i * 2) * 4;
    ctx.beginPath();
    ctx.moveTo(lake.x - 150 + i * 30, wy);
    ctx.quadraticCurveTo(lake.x - 100 + i * 30, wy - 6, lake.x - 50 + i * 30, wy);
    ctx.stroke();
  }
  ctx.fillStyle = "#c9b458";
  ctx.font = "bold 22px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("DANAU EMBER", lake.x, lake.y + 6);

  // Flowers.
  for (const f of world.flowers) {
    if (f.x < camX - 10 || f.x > camX + VIEW_W + 10 || f.y < camY - 10 || f.y > camY + VIEW_H + 10) continue;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rocks and bushes, then trees (sorted with entities by y for depth).
  const drawables = [];
  for (const r of world.rocks) drawables.push({ y: r.y, draw: () => drawRock(ctx, r) });
  for (const b of world.bushes) drawables.push({ y: b.y, draw: () => drawBush(ctx, b, time) });
  for (const t of world.trees) drawables.push({ y: t.y, draw: () => drawTree(ctx, t, time) });
  for (const w of state.walls) drawables.push({ y: w.y, draw: () => drawWall(ctx, w) });
  for (const f of state.campfires) drawables.push({ y: f.y, draw: () => drawCampfire(ctx, f, time) });
  for (const wolf of state.wolves) drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf, time) });
  drawables.push({ y: state.player.y, draw: () => drawPlayer(ctx, state.player, time) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Floaters (+1 KAYU, -9 HP...).
  ctx.font = "bold 17px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  for (const f of state.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  // World border: a ring of dark pines so the edge reads.
  ctx.strokeStyle = "rgba(10, 30, 10, 0.6)";
  ctx.lineWidth = 26;
  ctx.strokeRect(13, 13, WORLD_W - 26, WORLD_H - 26);

  ctx.restore();

  // --- day / night light ---
  // The darkness is painted on its own layer and the light holes are punched
  // out of THAT layer only: punching holes straight into the main canvas
  // would erase the campfire, the player and the wolves standing in the light.
  const night = isNightHour(hour);
  let dark = 0;
  if (night) dark = hour >= 19 ? clamp((hour - 19) / 1.5, 0.15, 0.62) : 0.62;
  else if (hour >= 16) dark = clamp((hour - 16) / 3, 0, 0.3);
  else if (hour < 5) dark = 0.62;
  if (dark > 0) {
    const layer = getDarkLayer();
    const lctx = layer.getContext("2d");
    lctx.clearRect(0, 0, VIEW_W, VIEW_H);
    lctx.globalCompositeOperation = "source-over";
    lctx.fillStyle = `rgba(8, 12, 34, ${dark})`;
    lctx.fillRect(0, 0, VIEW_W, VIEW_H);
    lctx.globalCompositeOperation = "destination-out";
    const cut = (sx, sy, r) => {
      const g = lctx.createRadialGradient(sx, sy, 10, sx, sy, r);
      g.addColorStop(0, "rgba(0,0,0,0.95)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(sx, sy, r, 0, Math.PI * 2);
      lctx.fill();
    };
    for (const f of state.campfires) cut(f.x - camX, f.y - camY, 210);
    if (state.player.hasTorch) cut(state.player.x - camX, state.player.y - camY, 130);
    ctx.drawImage(layer, 0, 0);
  }

  return { camX, camY, night, dark };
}

let darkLayer = null;
function getDarkLayer() {
  if (!darkLayer) {
    darkLayer = document.createElement("canvas");
    darkLayer.width = VIEW_W;
    darkLayer.height = VIEW_H;
  }
  return darkLayer;
}

function drawHUD(ctx, state, time) {
  const p = state.player;
  const hour = (state.clock / 3600) % 24;
  const phase = phaseForHour(hour);
  const hh = Math.floor(hour);
  const mm = Math.floor((hour - hh) * 60);
  const clockText = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;

  // Top-left panel: title, day, clock, phase.
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, 14, 12, 300, 96, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudBorder;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#ffd23e";
  ctx.font = "bold 24px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("🌲 EMBERVALE", 28, 42);
  ctx.fillStyle = COLORS.text;
  ctx.font = "bold 20px 'Trebuchet MS', sans-serif";
  ctx.fillText(`Hari ${state.day}  •  ${clockText}  •  ${phase.name}`, 28, 72);
  ctx.fillStyle = phase.name === "MALAM" ? "#9db8ff" : COLORS.textDim;
  ctx.font = "16px 'Trebuchet MS', sans-serif";
  ctx.fillText(isNightHour(hour) ? "🌙 Malam — serigala berkeliaran!" : "☀️ Siang — kumpulkan & bangun", 28, 96);

  // Top-right panel: health + hunger.
  ctx.fillStyle = COLORS.hudPanel;
  roundRect(ctx, VIEW_W - 314, 12, 300, 96, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.hudBorder;
  ctx.lineWidth = 2;
  ctx.stroke();
  bar(ctx, VIEW_W - 300, 24, 272, 26, p.health / PLAYER.maxHealth, COLORS.health, COLORS.healthBg, `❤️  ${Math.ceil(p.health)} / ${PLAYER.maxHealth}`);
  bar(ctx, VIEW_W - 300, 62, 272, 26, p.hunger / PLAYER.maxHunger, COLORS.hunger, COLORS.hungerBg, `🍖  ${Math.ceil(p.hunger)} / ${PLAYER.maxHunger}`);
  if (p.hunger < 25) {
    ctx.fillStyle = Math.floor(time * 3) % 2 === 0 ? "#ff6b6b" : "#fff";
    ctx.font = "bold 15px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("LAPAR! Tekan 5 untuk makan berry", VIEW_W - 28, 100);
  }

  // Objective banner, top centre.
  const obj = state.objectiveIndex < 6
    ? ["Kumpulkan kayu", "Kumpulkan batu", "Bangun api unggun  (tekan 1)", "Kumpulkan berry untuk makan", "Kalahkan 2 serigala malam ini", "Bertahanlah sampai fajar!"][state.objectiveIndex]
    : "Bertahanlah sampai fajar!";
  const targets = [5, 3, 1, 4, 2, 1];
  const kinds = ["wood", "stone", "campfire", "berry", "wolves", "dawn"];
  const kind = kinds[state.objectiveIndex];
  let prog = state.objectiveProgress;
  if (kind === "wood") prog = state.inv.wood;
  if (kind === "stone") prog = state.inv.stone;
  if (kind === "berry") prog = state.inv.berry;
  if (kind === "campfire") prog = state.inv.campfire;
  if (kind === "wolves") prog = state.wolvesKilled;
  const objText = `🎯 ${obj}: ${Math.min(prog, targets[state.objectiveIndex])}/${targets[state.objectiveIndex]}`;
  ctx.font = "bold 21px 'Trebuchet MS', sans-serif";
  const ow = ctx.measureText(objText).width + 36;
  ctx.fillStyle = "rgba(20, 32, 16, 0.78)";
  roundRect(ctx, (VIEW_W - ow) / 2, 12, ow, 44, 10);
  ctx.fill();
  ctx.strokeStyle = "#ffd23e";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#ffe27a";
  ctx.textAlign = "center";
  ctx.fillText(objText, VIEW_W / 2, 42);

  // Message toast under the objective.
  if (state.messageTimer > 0) {
    ctx.font = "bold 18px 'Trebuchet MS', sans-serif";
    const mw = ctx.measureText(state.message).width + 30;
    ctx.fillStyle = "rgba(12, 20, 12, 0.8)";
    roundRect(ctx, (VIEW_W - mw) / 2, 64, mw, 36, 9);
    ctx.fill();
    ctx.fillStyle = COLORS.text;
    ctx.textAlign = "center";
    ctx.fillText(state.message, VIEW_W / 2, 88);
  }

  // Inventory bar, bottom centre: 6 slots with counts.
  const slots = [
    { icon: "🪵", label: "Kayu", count: state.inv.wood, key: "" },
    { icon: "🪨", label: "Batu", count: state.inv.stone, key: "" },
    { icon: "🫐", label: "Berry", count: state.inv.berry, key: "5" },
    { icon: "🔥", label: "Api", count: state.inv.campfire, key: "1" },
    { icon: "🗡️", label: "Tombak", count: state.inv.spear, key: "2" },
    { icon: "🪵", label: "Dinding", count: state.inv.wall, key: "3" },
  ];
  const slotW = 86;
  const slotH = 62;
  const gap = 8;
  const totalW = slots.length * slotW + (slots.length - 1) * gap;
  const startX = (VIEW_W - totalW) / 2;
  const startY = VIEW_H - slotH - 14;
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    const x = startX + i * (slotW + gap);
    ctx.fillStyle = "rgba(12, 20, 12, 0.78)";
    roundRect(ctx, x, startY, slotW, slotH, 9);
    ctx.fill();
    ctx.strokeStyle = s.count > 0 ? COLORS.hudBorder : "rgba(216,194,122,0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = "26px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(s.icon, x + slotW / 2, startY + 30);
    ctx.fillStyle = COLORS.text;
    ctx.font = "bold 15px 'Trebuchet MS', sans-serif";
    ctx.fillText(`${s.label} ×${s.count}`, x + slotW / 2, startY + 52);
    if (s.key) {
      ctx.fillStyle = "#ffd23e";
      ctx.font = "bold 12px 'Trebuchet MS', sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`[${s.key}]`, x + 6, startY + 14);
    }
  }

  // Craft hints, bottom-left.
  ctx.fillStyle = "rgba(12, 20, 12, 0.72)";
  roundRect(ctx, 14, VIEW_H - 132, 268, 118, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(216,194,122,0.5)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#ffd23e";
  ctx.font = "bold 16px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("⚒️  CRAFTING", 26, VIEW_H - 108);
  ctx.fillStyle = COLORS.text;
  ctx.font = "15px 'Trebuchet MS', sans-serif";
  ctx.fillText("[1] Api Unggun  5🪵+3🪨", 26, VIEW_H - 84);
  ctx.fillText("[2] Tombak  2🪵+1🪨    [3] Dinding  4🪵", 26, VIEW_H - 62);
  ctx.fillText("[4] Obor  1🪵   [5] Makan berry", 26, VIEW_H - 40);
  ctx.fillStyle = COLORS.textDim;
  ctx.fillText("WASD gerak • E kumpul • Klik serang • M bisu", 26, VIEW_H - 20);

  // Kill counter, bottom-right.
  ctx.fillStyle = "rgba(12, 20, 12, 0.72)";
  roundRect(ctx, VIEW_W - 214, VIEW_H - 58, 200, 44, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(216,194,122,0.5)";
  ctx.stroke();
  ctx.fillStyle = COLORS.text;
  ctx.font = "bold 17px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(`🐺 Serigala kalah: ${state.wolvesKilled}`, VIEW_W - 114, VIEW_H - 30);
}

function drawTitle(ctx, state, time) {
  ctx.fillStyle = "rgba(8, 14, 8, 0.55)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd23e";
  ctx.font = "bold 64px 'Trebuchet MS', sans-serif";
  ctx.fillText("🌲 EMBERVALE 🌲", VIEW_W / 2, 190);
  ctx.fillStyle = "#fff8e0";
  ctx.font = "bold 30px 'Trebuchet MS', sans-serif";
  ctx.fillText("Bertahan di Hutan Senja", VIEW_W / 2, 238);
  ctx.font = "19px 'Trebuchet MS', sans-serif";
  ctx.fillStyle = "#e8e0c0";
  ctx.fillText("Kumpulkan kayu, batu & berry di siang hari. Bangun api unggun sebelum malam.", VIEW_W / 2, 292);
  ctx.fillText("Saat malam tiba, serigala-serigala keluar dari kegelapan. Bertahanlah sampai fajar!", VIEW_W / 2, 320);
  ctx.fillStyle = "#ffd23e";
  ctx.font = "bold 22px 'Trebuchet MS', sans-serif";
  const blink = Math.floor(time * 1.6) % 2 === 0;
  if (blink) ctx.fillText("▶  TEKAN ENTER / KLIK UNTUK MULAI  ◀", VIEW_W / 2, 400);
  ctx.fillStyle = "#d9d2b8";
  ctx.font = "17px 'Trebuchet MS', sans-serif";
  ctx.fillText("WASD bergerak  •  E mengumpulkan  •  Klik menyerang  •  1-5 crafting  •  M bisu", VIEW_W / 2, 452);
  ctx.fillText("Dekat api unggun: nyawa pulih & serigala menjauh  •  Makan berry saat lapar", VIEW_W / 2, 480);
}

function drawEnd(ctx, state, won) {
  ctx.fillStyle = won ? "rgba(20, 50, 20, 0.72)" : "rgba(50, 10, 10, 0.72)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = "center";
  ctx.fillStyle = won ? "#ffe27a" : "#ff8a8a";
  ctx.font = "bold 58px 'Trebuchet MS', sans-serif";
  ctx.fillText(won ? "☀️ KAMU BERTAHAN! ☀️" : "💀 KAMU TIDAK BERTAHAN 💀", VIEW_W / 2, 260);
  ctx.fillStyle = "#fff8e0";
  ctx.font = "22px 'Trebuchet MS', sans-serif";
  ctx.fillText(
    won
      ? `Fajar menyingsing di Embervale. Kamu selamat sampai Hari ${state.day}!`
      : "Hutan senja menelanmu... tapi setiap fajar adalah kesempatan baru.",
    VIEW_W / 2,
    316,
  );
  ctx.font = "bold 20px 'Trebuchet MS', sans-serif";
  ctx.fillText(
    `Kayu ${state.inv.wood}  •  Batu ${state.inv.stone}  •  Berry ${state.inv.berry}  •  Api unggun ${state.inv.campfire}  •  Serigala kalah ${state.wolvesKilled}`,
    VIEW_W / 2,
    372,
  );
  ctx.fillStyle = "#ffd23e";
  ctx.font = "bold 22px 'Trebuchet MS', sans-serif";
  ctx.fillText("Tekan R untuk bermain lagi", VIEW_W / 2, 440);
}

export function render(ctx, game, time) {
  const state = game.state;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawWorld(ctx, state, time);
  drawHUD(ctx, state, time);
  if (state.mode === "title") drawTitle(ctx, state, time);
  if (state.mode === "dead") drawEnd(ctx, state, false);
  if (state.mode === "won") drawEnd(ctx, state, true);
}
