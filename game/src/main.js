// Taman Musim — main: the game loop, screens and wiring.
// Menu -> play -> day summaries -> win/lose. ?shot=start|play|harvest|end
// with ?seed= sets up a fixed garden for screenshots, rendered by the
// same code the player sees — never a picture, always the live game.
import { CANVAS_W, CANVAS_H, CROPS, CROP_ORDER, TOOLS, TOTAL_DAYS } from './config.js';
import { GardenAudio } from './audio.js';
import {
  newWorld, plantSeed, waterPlot, harvestPlot, hoePlot, removePest,
  buySeed, endDay, plotAt, isMature, seasonOf,
} from './world.js';
import { drawGame, plotRect } from './render.js';
import {
  GardenInput, plotIndexAt, inRect, toolRects, seedRects,
  END_DAY_RECT, SOUND_RECT, START_RECT, RESTART_RECT,
} from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : (Date.now() % 2147483647);
const shot = params.get('shot') || '';

const audio = new GardenAudio();
let world = newWorld(seed);
let screen = 'menu';
let tool = 'plant';
let selectedSeed = 'wortel';
let paused = false;
let muted = false;
let particles = [];
let summary = null;
let mouse = { x: -100, y: -100 };

const state = () => ({ world, screen, mouse, time: performance.now() / 1000, particles, summary, tool, seed: selectedSeed, paused, muted });

function burst(x, y, char, color) {
  for (let i = 0; i < 8; i++) {
    particles.push({
      x: x + (Math.random() - 0.5) * 40,
      y: y + (Math.random() - 0.5) * 24,
      char, color,
      size: 14 + Math.random() * 10,
      life: 0.9, maxLife: 0.9,
      vy: -28 - Math.random() * 20,
    });
  }
}

function applyToolToPlot(index) {
  const rect = plotRect(index);
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  if (tool === 'plant') {
    if (plantSeed(world, index, selectedSeed)) { audio.plant(); burst(cx, cy, '🌱', '#7cc46a'); }
    else audio.error();
  } else if (tool === 'water') {
    if (waterPlot(world, index)) { audio.water(); burst(cx, cy, '💧', '#4fc3f7'); }
  } else if (tool === 'harvest') {
    const before = world.coins;
    const got = harvestPlot(world, index);
    if (got > 0) { audio.harvest(); audio.coin(); burst(cx, cy, `+${got}🪙`, '#ffb300'); }
    else audio.error();
    void before;
  } else if (tool === 'hoe') {
    if (hoePlot(world, index)) audio.click(); else audio.error();
  } else if (tool === 'net') {
    if (removePest(world, index)) { audio.pest(); burst(cx, cy, '✨', '#fff176'); } else audio.error();
  }
  if (world.over) screen = 'end';
}

function doEndDay() {
  if (screen !== 'play' || world.over) return;
  const data = endDay(world);
  audio.day();
  if (data) summary = { data, until: performance.now() / 1000 + 3.2 };
  if (world.over) {
    screen = 'end';
    if (world.won) audio.win();
  }
}

function restart() {
  world = newWorld((Date.now() % 2147483647) || 7);
  screen = 'play';
  tool = 'plant';
  selectedSeed = 'wortel';
  particles = [];
  summary = null;
  world.message = 'Musim baru! Pilih benih, tanam, lalu siram.';
}

function onPointer(x, y) {
  audio.ensure();
  if (screen === 'menu') {
    if (inRect(x, y, START_RECT)) { audio.click(); screen = 'play'; }
    return;
  }
  if (screen === 'end') {
    if (inRect(x, y, RESTART_RECT)) { audio.click(); restart(); }
    return;
  }
  if (screen !== 'play' || paused) return;
  if (inRect(x, y, SOUND_RECT)) { muted = audio.toggleMute(); return; }
  if (inRect(x, y, END_DAY_RECT)) { doEndDay(); return; }
  for (const t of toolRects()) {
    if (inRect(x, y, t)) { tool = t.id; audio.click(); return; }
  }
  for (const s of seedRects()) {
    if (inRect(x, y, s)) {
      selectedSeed = s.id;
      tool = 'plant';
      // Clicking a seed card buys one seed when the player can afford it.
      buySeed(world, s.id);
      audio.click();
      return;
    }
  }
  const idx = plotIndexAt(x, y);
  if (idx >= 0) applyToolToPlot(idx);
}

function onKey(key) {
  const k = key.toLowerCase();
  if (screen === 'menu' && (k === 'enter' || k === ' ')) { screen = 'play'; audio.ensure(); return; }
  if (screen === 'end' && k === 'r') { restart(); return; }
  if (k === 'm') { muted = audio.toggleMute(); return; }
  if (k === 'p' && screen === 'play') { paused = !paused; return; }
  if (screen !== 'play' || paused) return;
  const toolByKey = TOOLS.find((t) => t.key === key);
  if (toolByKey) { tool = toolByKey.id; audio.click(); return; }
  const cropByKey = CROP_ORDER.find((id) => CROPS[id].key.toLowerCase() === k);
  if (cropByKey) { selectedSeed = cropByKey; tool = 'plant'; audio.click(); return; }
  if (k === 'enter') doEndDay();
}

new GardenInput(canvas, {
  onPointer,
  onMove: (x, y) => { mouse.x = x; mouse.y = y; },
  onKey,
});

// Screenshot presets: fixed gardens at fixed seeds, through the real rules.
function applyShot(name) {
  if (name === 'start') {
    screen = 'menu';
    return;
  }
  screen = 'play';
  if (name === 'play') {
    // Day 6, summer: beds at every stage, can in hand over a thirsty bed.
    world.day = 6;
    const plan = ['wortel', 'stroberi', 'tomat', 'cabai', 'labu', 'wortel', 'tomat', 'stroberi', 'labu', 'cabai', 'wortel', 'tomat'];
    plan.forEach((crop, i) => {
      const plot = world.plots[i];
      plot.crop = crop;
      plot.growth = [0, 1, 2, CROPS[crop].days][i % 4];
      plot.moisture = [30, 55, 80, 45][i % 4];
    });
    world.plots[3].pest = true;
    world.coins = 148;
    world.earned = 132;
    world.harvested = 9;
    world.seeds = { wortel: 3, stroberi: 2, tomat: 2, cabai: 1, labu: 1 };
    tool = 'water';
    mouse = { x: 420, y: 300 };
    world.message = 'Hari 6 — Panas ☀️. Siram bedengan yang kehausan sebelum akhiri hari!';
  } else if (name === 'harvest') {
    // Day 9: a full basket — most beds ripe, combo running.
    world.day = 9;
    world.plots.forEach((plot, i) => {
      const crop = CROP_ORDER[i % CROP_ORDER.length];
      plot.crop = crop;
      plot.growth = CROPS[crop].days;
      plot.moisture = 70;
    });
    world.plots[7].growth = 1;
    world.plots[11].pest = true;
    world.coins = 312;
    world.earned = 296;
    world.harvested = 21;
    world.combo = 4;
    world.bestCombo = 5;
    world.seeds = { wortel: 4, stroberi: 3, tomat: 2, cabai: 2, labu: 1 };
    tool = 'harvest';
    mouse = { x: 300, y: 260 };
    world.message = 'Panen 🧺 +42 🪙 — kombo x4! Tomat & cabai musim panas bayar 1,5x.';
  } else if (name === 'end') {
    // Day 20 won: the full season behind the player.
    world.day = TOTAL_DAYS;
    world.over = true;
    world.won = true;
    world.coins = 542;
    world.earned = 526;
    world.harvested = 38;
    world.bestCombo = 6;
    world.message = '🎉 PANEN RAYA! 542 🪙 — target 500 🪙 tercapai!';
    world.messageKind = 'good';
    screen = 'end';
  }
}

if (shot) applyShot(shot);

function frame(now) {
  const t = now / 1000;
  particles = particles.filter((p) => p.life > 0);
  for (const p of particles) {
    p.life -= 1 / 60;
    p.y += p.vy / 60;
  }
  drawGame(ctx, { ...state(), time: t });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Expose a little of the state for the screenshot driver and for debugging.
window.__tamanMusim = {
  get world() { return world; },
  get screen() { return screen; },
  setScreen(s) { screen = s; },
  applyToolToPlot,
  doEndDay,
  restart,
};
