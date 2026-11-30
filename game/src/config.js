// Embervale — shared constants: world size, day cycle, recipes, balance.
// One clear job: every number the rest of the game agrees on lives here.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 2600;
export const WORLD_H = 1800;

// A full day lasts 4 real minutes; the clock starts at 07:00 on Day 1.
export const DAY_LENGTH_S = 240;
export const DAY_START_HOUR = 7;

export const PLAYER = {
  radius: 20,
  speed: 205,
  maxHealth: 100,
  maxHunger: 100,
  gatherRange: 78,
  attackRange: 92,
  attackArc: 1.9,
  attackCooldown: 0.42,
  hungerPerSecond: 0.55,
  starveDamagePerSecond: 2.2,
  fireRegenPerSecond: 3.0,
};

export const WOLF = {
  radius: 22,
  speed: 148,
  nightSpeed: 178,
  damage: 9,
  attackCooldown: 1.1,
  health: 30,
  // Wolves will not step inside a lit campfire's warm circle.
  fireKeepOut: 150,
};

export const RECIPES = {
  campfire: { wood: 5, stone: 3, name: "Api Unggun", key: "1", desc: "Cahaya + hangat: usir serigala, pulihkan nyawa" },
  spear: { wood: 2, stone: 1, name: "Tombak Kayu", key: "2", desc: "Serangan lebih jauh & lebih sakit" },
  wall: { wood: 4, stone: 0, name: "Dinding Kayu", key: "3", desc: "Halangi serigala (4 kayu)" },
  torch: { wood: 1, stone: 0, name: "Obor", key: "4", desc: "Cahaya kecil di sekitarmu (1 kayu)" },
  eat: { berry: 1, name: "Makan Berry", key: "5", desc: "Pulihkan lapar +25" },
};

// Objective chain shown on screen, one step at a time.
export const OBJECTIVES = [
  { id: "wood", text: "Kumpulkan kayu", target: 5, kind: "wood" },
  { id: "stone", text: "Kumpulkan batu", target: 3, kind: "stone" },
  { id: "fire", text: "Bangun api unggun  (tekan 1)", target: 1, kind: "campfire" },
  { id: "berry", text: "Kumpulkan berry untuk makan", target: 4, kind: "berry" },
  { id: "wolves", text: "Kalahkan 2 serigala malam ini", target: 2, kind: "wolves" },
  { id: "dawn", text: "Bertahanlah sampai fajar!", target: 1, kind: "dawn" },
];

export const PHASES = [
  { name: "PAGI", from: 5, to: 11, sky: "#8ec9e8", ground: "#5d8a44" },
  { name: "SIANG", from: 11, to: 16, sky: "#a5d8f0", ground: "#6a9a4c" },
  { name: "SENJA", from: 16, to: 19, sky: "#f2a35e", ground: "#7d7a42" },
  { name: "MALAM", from: 19, to: 24, sky: "#101a33", ground: "#2c3d2e" },
  { name: "MALAM", from: 0, to: 5, sky: "#0c1428", ground: "#26352a" },
];

export const COLORS = {
  hudPanel: "rgba(12, 20, 12, 0.72)",
  hudBorder: "#d8c27a",
  text: "#fff8e0",
  textDim: "#d9d2b8",
  health: "#e5484d",
  healthBg: "#3a1512",
  hunger: "#f5a623",
  hungerBg: "#3a2a10",
  wood: "#b07a3e",
  stone: "#9aa0a8",
  berry: "#d94f6b",
  spear: "#c9b458",
  wall: "#8a5a2b",
};
