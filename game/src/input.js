// Taman Musim — input: mouse + keyboard, and the hit-test for every button
// and bed on the canvas. It never draws; it only tells main.js what the
// player clicked, hovered or pressed.
import { CANVAS_W, CANVAS_H, GARDEN, PLOT_COLS, PLOT_ROWS, PLOT_W, PLOT_H, CROP_ORDER, TOOLS } from './config.js';

// Rectangles the renderer uses for the clickable chrome. Keep them in one
// place so input and render can never drift apart.
export function toolRects() {
  return TOOLS.map((t, i) => ({ id: t.id, x: 24 + i * 108, y: 660, w: 100, h: 44 }));
}
export function seedRects() {
  return CROP_ORDER.map((id, i) => ({ id, x: 580 + i * 108, y: 660, w: 100, h: 44 }));
}
export const END_DAY_RECT = { x: 1130, y: 648, w: 126, h: 56 };
export const SOUND_RECT = { x: 1212, y: 14, w: 52, h: 48 };
export const START_RECT = { x: 490, y: 470, w: 300, h: 64 };
export const RESTART_RECT = { x: 490, y: 520, w: 300, h: 64 };

export function plotIndexAt(px, py) {
  if (px < GARDEN.x || py < GARDEN.y || px > GARDEN.x + GARDEN.w || py > GARDEN.y + GARDEN.h) return -1;
  const col = Math.floor((px - GARDEN.x) / (PLOT_W + GARDEN.gap));
  const row = Math.floor((py - GARDEN.y) / (PLOT_H + GARDEN.gap));
  if (col < 0 || col >= PLOT_COLS || row < 0 || row >= PLOT_ROWS) return -1;
  const localX = (px - GARDEN.x) - col * (PLOT_W + GARDEN.gap);
  const localY = (py - GARDEN.y) - row * (PLOT_H + GARDEN.gap);
  if (localX > PLOT_W || localY > PLOT_H) return -1;
  return row * PLOT_COLS + col;
}

export function inRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

export class GardenInput {
  constructor(canvas, hooks) {
    this.canvas = canvas;
    this.hooks = hooks; // { onPlot, onTool, onSeed, onBuy, onEndDay, onKey, onStart, onRestart, onSound, onMove }
    this.mouse = { x: -100, y: -100, down: false };
    this._bind();
  }

  toGame(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  }

  _bind() {
    this.canvas.addEventListener('pointermove', (e) => {
      const p = this.toGame(e);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.hooks.onMove?.(p.x, p.y);
    });
    this.canvas.addEventListener('pointerdown', (e) => {
      const p = this.toGame(e);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.mouse.down = true;
      this.hooks.onPointer?.(p.x, p.y);
    });
    this.canvas.addEventListener('pointerup', () => { this.mouse.down = false; });
    this.canvas.addEventListener('pointerleave', () => { this.mouse.x = -100; this.mouse.y = -100; });
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.hooks.onKey?.(e.key);
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}
