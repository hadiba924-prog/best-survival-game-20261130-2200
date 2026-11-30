// Embervale — the world: one lake, one clearing, and a seeded forest.
// One clear job: turn a seed into every tree, rock, berry bush, flower and
// grass tuft, plus the queries the game needs (nearest gatherable, collisions).

import { WORLD_W, WORLD_H } from "./config.js";
import { mulberry32, range, rangeInt, clamp } from "./random.js";

export function generateWorld(seed) {
  const rng = mulberry32(seed);
  const lake = { x: 1980, y: 480, rx: 300, ry: 190 };
  const clearing = { x: 700, y: 900, r: 260 };

  const inLake = (x, y) => {
    const dx = (x - lake.x) / lake.rx;
    const dy = (y - lake.y) / lake.ry;
    return dx * dx + dy * dy < 1;
  };
  const inClearing = (x, y) => {
    const dx = x - clearing.x;
    const dy = y - clearing.y;
    return dx * dx + dy * dy < clearing.r * clearing.r;
  };
  const scatter = (minEdge) => {
    for (let tries = 0; tries < 40; tries++) {
      const x = range(rng, 60, WORLD_W - 60);
      const y = range(rng, 60, WORLD_H - 60);
      if (!inLake(x, y) && !inClearing(x, y)) return { x, y };
    }
    return { x: WORLD_W / 2, y: WORLD_H / 2 };
  };

  const trees = [];
  for (let i = 0; i < 110; i++) {
    const p = scatter();
    trees.push({
      ...p,
      kind: i % 5 === 0 ? "pine" : "oak",
      size: range(rng, 0.85, 1.35),
      wood: 3,
      sway: range(rng, 0, Math.PI * 2),
    });
  }
  const rocks = [];
  for (let i = 0; i < 42; i++) {
    const p = scatter();
    rocks.push({ ...p, size: range(rng, 0.7, 1.3), stone: 3, rot: range(rng, 0, Math.PI * 2) });
  }
  const bushes = [];
  for (let i = 0; i < 30; i++) {
    const p = scatter();
    bushes.push({ ...p, size: range(rng, 0.8, 1.25), berries: 3 });
  }
  const flowers = [];
  for (let i = 0; i < 90; i++) {
    const p = scatter();
    flowers.push({ ...p, color: ["#e86a92", "#f2d16b", "#ffffff", "#b388e8"][rangeInt(rng, 0, 3)] });
  }
  const grass = [];
  for (let i = 0; i < 420; i++) {
    const p = scatter();
    grass.push({ ...p, h: range(rng, 6, 14), lean: range(rng, -0.4, 0.4) });
  }

  return { seed, lake, clearing, trees, rocks, bushes, flowers, grass };
}

export function isInLake(world, x, y) {
  const dx = (x - world.lake.x) / world.lake.rx;
  const dy = (y - world.lake.y) / world.lake.ry;
  return dx * dx + dy * dy < 1;
}

export function clampToWorld(x, y, radius) {
  return {
    x: clamp(x, radius + 8, WORLD_W - radius - 8),
    y: clamp(y, radius + 8, WORLD_H - radius - 8),
  };
}

// Nearest thing the player can gather, or null. Trees give wood, rocks stone,
// bushes berries. A depleted node stays on the map as a stump / pebble.
export function nearestGatherable(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  const consider = (list, kind, amountKey) => {
    for (const n of list) {
      if (n[amountKey] <= 0) continue;
      const dx = n.x - x;
      const dy = n.y - y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestD) {
        bestD = d;
        best = { node: n, kind };
      }
    }
  };
  consider(world.trees, "wood", "wood");
  consider(world.rocks, "stone", "stone");
  consider(world.bushes, "berry", "berries");
  return best;
}

// A tree trunk / big rock blocks movement; bushes and stumps do not.
export function collidesWithSolid(world, x, y, radius) {
  for (const t of world.trees) {
    if (t.wood <= 0) continue;
    const dx = t.x - x;
    const dy = t.y - y;
    if (dx * dx + dy * dy < (radius + 13 * t.size) * (radius + 13 * t.size)) return true;
  }
  for (const r of world.rocks) {
    if (r.stone <= 0) continue;
    const dx = r.x - x;
    const dy = r.y - y;
    if (dx * dx + dy * dy < (radius + 15 * r.size) * (radius + 15 * r.size)) return true;
  }
  return false;
}
