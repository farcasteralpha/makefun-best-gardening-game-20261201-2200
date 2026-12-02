// Taman Musim — render: everything the player sees, drawn on one canvas.
// Beds are the hero; the interface stays tidy around them. All text is
// Indonesian, all art is drawn here — no image files, no network.
import {
  CANVAS_W, CANVAS_H, GARDEN, PLOT_COLS, PLOT_ROWS, PLOT_W, PLOT_H,
  TOP_BAR, SIDE_PANEL, BOTTOM_BAR, CROPS, CROP_ORDER, SEASONS, WEATHER,
  TOOLS, TOTAL_DAYS, TARGET_COINS, DAYS_PER_SEASON, MOISTURE_MIN_FOR_GROWTH,
} from './config.js';
import { seasonOf, dayInSeason, isMature, stageOf } from './world.js';
import { toolRects, seedRects, END_DAY_RECT, SOUND_RECT, START_RECT, RESTART_RECT } from './input.js';

export function plotRect(index) {
  const col = index % PLOT_COLS;
  const row = Math.floor(index / PLOT_COLS);
  return {
    x: GARDEN.x + col * (PLOT_W + GARDEN.gap),
    y: GARDEN.y + row * (PLOT_H + GARDEN.gap),
    w: PLOT_W,
    h: PLOT_H,
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '600') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function soilColor(moisture) {
  // Wet soil is dark, dry soil is pale.
  const t = moisture / 100;
  const r = Math.round(150 - 55 * t);
  const g = Math.round(104 - 38 * t);
  const b = Math.round(62 - 22 * t);
  return `rgb(${r},${g},${b})`;
}

// One plant, drawn by crop and growth stage (0 seed, 1 sprout, 2 young, 3 ripe).
export function drawPlant(ctx, cropId, stage, cx, cy, scale, withered) {
  const crop = CROPS[cropId];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  if (withered) {
    ctx.strokeStyle = '#7a5a33';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(-6, -14); ctx.moveTo(0, 8); ctx.lineTo(5, -10); ctx.moveTo(0, 8); ctx.lineTo(10, -4); ctx.stroke();
    ctx.fillStyle = '#8a6d3b';
    ctx.font = '20px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('🥀', 0, -16);
    ctx.restore();
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#5d4037';
    ctx.beginPath(); ctx.ellipse(0, 6, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath(); ctx.arc(-3, 5, 2, 0, Math.PI * 2); ctx.arc(3, 6, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  // Stem + leaves, bigger every stage.
  const h = stage === 1 ? 14 : stage === 2 ? 24 : 30;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 10); ctx.quadraticCurveTo(2, 0, 0, 10 - h); ctx.stroke();
  ctx.fillStyle = crop.leaf;
  for (const [dx, dy, rot] of [[-10, -4, -0.7], [10, -6, 0.7], [-7, -14, -0.9], [8, -16, 0.9]]) {
    ctx.save();
    ctx.translate(dx * (stage / 3 + 0.4), 10 - h + dy);
    ctx.rotate(rot);
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (stage >= 2) {
    ctx.fillStyle = crop.fruit;
    const fruits = cropId === 'labu' ? [[0, 2, 13]] : cropId === 'wortel' ? [] : [[-8, 2, 6], [8, 0, 6], [0, 6, 6]];
    if (cropId === 'wortel') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.moveTo(-6, 8); ctx.lineTo(6, 8); ctx.lineTo(0, 26); ctx.closePath(); ctx.fill();
    } else if (cropId === 'cabai') {
      ctx.fillStyle = crop.fruit;
      for (const [fx, fy] of [[-9, 4], [7, 2], [0, 8]]) {
        ctx.beginPath(); ctx.ellipse(fx, fy, 3.5, 8, 0.5, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      for (const [fx, fy, fr] of fruits) {
        ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.arc(fx - 2, fy - 2, fr * 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = crop.fruit;
      }
    }
    if (stage === 3) {
      ctx.fillStyle = '#fff8c4';
      ctx.font = '13px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('✦', -14, -18);
      ctx.fillText('✦', 14, -22);
    }
  }
  ctx.restore();
}

function drawWateringCan(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#4a90d9';
  rr(ctx, -16, -12, 30, 24, 6); ctx.fill();
  ctx.fillStyle = '#3574b8';
  ctx.fillRect(-16, 8, 30, 6);
  ctx.strokeStyle = '#3574b8';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(14, -6); ctx.lineTo(30, -16); ctx.stroke();
  ctx.fillStyle = '#7fb3e8';
  ctx.beginPath(); ctx.arc(31, -17, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9ecfff';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(34 + i * 2, -8 + i * 7, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#2c5f8f';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(-18, 0, 9, Math.PI * 0.6, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
}

function drawSnail(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#c98f5f';
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 1.6); ctx.stroke();
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath(); ctx.ellipse(6, 9, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(12, 6); ctx.lineTo(15, -4); ctx.moveTo(15, 6); ctx.lineTo(18, -3); ctx.stroke();
  ctx.restore();
}

export function drawGame(ctx, state) {
  const { world, screen, mouse, time, particles, summary } = state;
  const season = seasonOf(world.day);
  const weather = WEATHER[world.weather];

  // Sky + grass.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 76, CANVAS_W, CANVAS_H - 76);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 3; i++) {
    const cx = ((time * 12 + i * 430) % 1400) - 60;
    ctx.beginPath(); ctx.ellipse(cx, 40 + i * 18, 46, 14, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Sun / moon corner + butterflies.
  ctx.fillStyle = weather.id === 'hujan' ? '#f5d76e' : '#ffd94a';
  ctx.beginPath(); ctx.arc(1240, 40, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff8fb3';
  for (let i = 0; i < 2; i++) {
    const bx = 300 + i * 260 + Math.sin(time * 1.4 + i * 2) * 26;
    const by = 120 + Math.cos(time * 1.1 + i) * 12;
    ctx.beginPath(); ctx.ellipse(bx - 4, by, 5, 3.5, -0.5, 0, Math.PI * 2); ctx.ellipse(bx + 4, by, 5, 3.5, 0.5, 0, Math.PI * 2); ctx.fill();
  }

  drawTopBar(ctx, world, season, weather, state.muted);
  drawGarden(ctx, world, mouse, screen);
  drawSidePanel(ctx, world, season, weather);
  drawBottomBar(ctx, world, state);
  drawParticles(ctx, particles);

  if (screen === 'menu') drawMenu(ctx);
  if (screen === 'end') drawEndScreen(ctx, world);
  if (summary && time < summary.until) drawSummary(ctx, summary, world);
  if (screen === 'play' && state.paused) {
    ctx.fillStyle = 'rgba(20,30,20,0.55)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    text(ctx, '⏸ Jeda — tekan P untuk lanjut', CANVAS_W / 2, CANVAS_H / 2, 34, '#fff', 'center', '800');
  }
  // Cursor tool: the watering can in hand, or the tool badge.
  if (screen === 'play' && !state.paused && mouse.x > 0) {
    if (state.tool === 'water') drawWateringCan(ctx, mouse.x + 8, mouse.y - 6, 1.1);
    else if (state.tool === 'plant') { ctx.font = '30px system-ui'; ctx.textAlign = 'left'; ctx.fillText(CROPS[state.seed].emoji, mouse.x + 6, mouse.y - 4); }
    else {
      const tool = TOOLS.find((t) => t.id === state.tool);
      ctx.font = '26px system-ui';
      ctx.textAlign = 'left';
      ctx.fillText(tool ? tool.emoji : '', mouse.x + 6, mouse.y - 4);
    }
  }
}

function drawTopBar(ctx, world, season, weather, muted) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillRect(0, 0, CANVAS_W, TOP_BAR.h);
  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(0, TOP_BAR.h - 3, CANVAS_W, 3);
  text(ctx, '🌻 TAMAN MUSIM', 20, 30, 28, '#2e7d32', 'left', '800');
  text(ctx, 'Berkebun 20 hari • raih 500 🪙', 20, 58, 13, '#5d7a5d');
  // Calendar: 20 day dots, grouped by season colour.
  const calX = 330;
  text(ctx, 'Kalender Musim', calX, 18, 12, '#6b7c6b', 'left', '700');
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const s = SEASONS[Math.floor((d - 1) / DAYS_PER_SEASON)];
    const x = calX + (d - 1) * 26;
    ctx.fillStyle = d === world.day ? '#2e7d32' : s.id === season.id ? '#a5d6a7' : '#e0e0d8';
    ctx.beginPath(); ctx.arc(x + 9, 44, d === world.day ? 11 : 8, 0, Math.PI * 2); ctx.fill();
    if (d === world.day) { ctx.strokeStyle = '#1b5e20'; ctx.lineWidth = 2; ctx.stroke(); }
    text(ctx, String(d), x + 9, 44, d === world.day ? 11 : 9, d === world.day ? '#fff' : '#4a5a4a', 'center', '700');
  }
  text(ctx, `${season.emoji} ${season.name} • Hari ${dayInSeason(world.day)}/5`, calX, 66, 12, '#4a5a4a');
  // Weather + coins + target.
  text(ctx, `${weather.emoji} ${weather.name}`, 880, 26, 16, '#37474f', 'left', '700');
  text(ctx, `Besok: ${WEATHER[world.forecast].emoji} ${WEATHER[world.forecast].name}`, 880, 50, 12, '#6b7c6b');
  text(ctx, `🪙 ${world.coins}`, 1050, 30, 24, '#b8860b', 'left', '800');
  const frac = Math.min(1, world.coins / TARGET_COINS);
  ctx.fillStyle = '#e8e2d0';
  rr(ctx, 1050, 46, 130, 12, 6); ctx.fill();
  ctx.fillStyle = frac >= 1 ? '#43a047' : '#ffb300';
  rr(ctx, 1050, 46, Math.max(12, 130 * frac), 12, 6); ctx.fill();
  text(ctx, `Target ${TARGET_COINS} 🪙`, 1050, 70, 11, '#6b7c6b');
  ctx.fillStyle = '#eceff1';
  rr(ctx, SOUND_RECT.x, SOUND_RECT.y, SOUND_RECT.w, SOUND_RECT.h, 10); ctx.fill();
  text(ctx, muted ? '🔇' : '🔊', SOUND_RECT.x + 26, SOUND_RECT.y + 25, 22, '#37474f', 'center');
}

function drawGarden(ctx, world, mouse, screen) {
  // Fence + lawn label.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, GARDEN.x - 8, GARDEN.y - 8, GARDEN.w + 16, GARDEN.h + 16, 14); ctx.fill();
  const hover = screen === 'play' ? (() => {
    const px = mouse.x, py = mouse.y;
    if (px < GARDEN.x || py < GARDEN.y) return -1;
    const col = Math.floor((px - GARDEN.x) / (PLOT_W + GARDEN.gap));
    const row = Math.floor((py - GARDEN.y) / (PLOT_H + GARDEN.gap));
    if (col < 0 || col >= PLOT_COLS || row < 0 || row >= PLOT_ROWS) return -1;
    return row * PLOT_COLS + col;
  })() : -1;
  world.plots.forEach((plot, i) => {
    const r = plotRect(i);
    ctx.fillStyle = soilColor(plot.moisture);
    rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
    ctx.strokeStyle = i === hover ? '#fff176' : 'rgba(0,0,0,0.18)';
    ctx.lineWidth = i === hover ? 3 : 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke();
    // Soil furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 2;
    for (let f = 1; f <= 2; f++) {
      ctx.beginPath(); ctx.moveTo(r.x + 10, r.y + (r.h / 3) * f); ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 3) * f); ctx.stroke();
    }
    if (plot.crop) {
      drawPlant(ctx, plot.crop, stageOf(plot), r.x + r.w / 2, r.y + r.h / 2 + 6, 1.15, plot.withered);
      if (isMature(plot) && !plot.withered) {
        text(ctx, 'SIAP PANEN', r.x + r.w / 2, r.y + 16, 11, '#fff176', 'center', '800');
      }
      if (plot.withered) text(ctx, 'LAYU — CANGKUL', r.x + r.w / 2, r.y + 16, 10, '#ffccbc', 'center', '800');
    } else {
      text(ctx, '＋', r.x + r.w / 2, r.y + r.h / 2, 26, 'rgba(255,255,255,0.5)', 'center', '700');
    }
    // Moisture droplet + thirst warning.
    if (plot.moisture < MOISTURE_MIN_FOR_GROWTH && plot.crop) {
      text(ctx, '💧?', r.x + r.w - 16, r.y + 18, 15, '#fff', 'center');
    }
    ctx.fillStyle = plot.moisture >= 60 ? '#4fc3f7' : plot.moisture >= 30 ? '#81d4fa' : '#bcaaa4';
    ctx.beginPath(); ctx.arc(r.x + 16, r.y + r.h - 14, 5, 0, Math.PI * 2); ctx.fill();
    if (plot.pest) drawSnail(ctx, r.x + r.w - 22, r.y + r.h - 26);
  });
}

function drawSidePanel(ctx, world, season, weather) {
  const p = SIDE_PANEL;
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  rr(ctx, p.x, p.y, p.w, p.h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(46,125,50,0.35)';
  ctx.lineWidth = 2;
  rr(ctx, p.x, p.y, p.w, p.h, 16); ctx.stroke();
  let y = p.y + 22;
  text(ctx, '📅 Kalender Musim', p.x + 18, y, 17, '#2e7d32', 'left', '800');
  y += 26;
  SEASONS.forEach((s, si) => {
    const rowY = y + si * 30;
    text(ctx, `${s.emoji} ${s.name}`, p.x + 18, rowY, 14, s.id === season.id ? '#1b5e20' : '#6b7c6b', 'left', s.id === season.id ? '800' : '600');
    for (let d = 1; d <= DAYS_PER_SEASON; d++) {
      const day = si * DAYS_PER_SEASON + d;
      const x = p.x + 130 + (d - 1) * 44;
      ctx.fillStyle = day === world.day ? '#2e7d32' : day < world.day ? '#c8e6c9' : '#f0f0e8';
      rr(ctx, x, rowY - 12, 38, 24, 6); ctx.fill();
      text(ctx, `H${day}`, x + 19, rowY, 11, day === world.day ? '#fff' : '#4a5a4a', 'center', '700');
    }
  });
  y += SEASONS.length * 30 + 14;
  ctx.strokeStyle = '#e0e0d8';
  ctx.beginPath(); ctx.moveTo(p.x + 18, y); ctx.lineTo(p.x + p.w - 18, y); ctx.stroke();
  y += 22;
  text(ctx, '🧺 Keranjang Panen', p.x + 18, y, 17, '#2e7d32', 'left', '800');
  y += 28;
  text(ctx, `Panen: ${world.harvested} tanaman`, p.x + 18, y, 15, '#37474f');
  text(ctx, `Total didapat: ${world.earned} 🪙`, p.x + 200, y, 15, '#37474f');
  y += 26;
  text(ctx, `Kombo hari ini: x${Math.max(1, world.combo)}  •  Terbaik: x${Math.max(1, world.bestCombo)}`, p.x + 18, y, 14, '#6b7c6b');
  if (world.combo >= 2) {
    ctx.fillStyle = '#fff3e0';
    rr(ctx, p.x + 18, y + 12, 180, 26, 8); ctx.fill();
    text(ctx, `🔥 Kombo x${world.combo} — harga naik!`, p.x + 28, y + 25, 13, '#e65100', 'left', '800');
  }
  y += 58;
  text(ctx, '🌦️ Cuaca', p.x + 18, y, 17, '#2e7d32', 'left', '800');
  y += 26;
  text(ctx, `Hari ini: ${weather.emoji} ${weather.name}`, p.x + 18, y, 15, '#37474f');
  y += 24;
  text(ctx, `Besok: ${WEATHER[world.forecast].emoji} ${WEATHER[world.forecast].name}`, p.x + 18, y, 15, '#37474f');
  y += 24;
  text(ctx, weather.id === 'hujan' ? 'Hujan menyiram semua bedengan gratis!' : weather.id === 'panas' ? 'Panas terik: tanah cepat kering, siram lebih sering.' : 'Tanaman tumbuh kalau tanah cukup lembap (💧 biru).', p.x + 18, y, 12, '#6b7c6b');
  y += 30;
  text(ctx, `💡 ${season.note}.`, p.x + 18, y, 12, '#6b7c6b');
  text(ctx, season.id === 'Dingin' ? 'Tumbuh ½ kecepatan di musim dingin.' : 'Tanaman favorit musim ini bayar 1,5x.', p.x + 18, y + 18, 12, '#6b7c6b');
}

function drawBottomBar(ctx, world, state) {
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.fillRect(0, BOTTOM_BAR.y, BOTTOM_BAR.w, BOTTOM_BAR.h);
  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(0, BOTTOM_BAR.y, BOTTOM_BAR.w, 3);
  // Message toast.
  const colors = { good: '#2e7d32', bad: '#c62828', info: '#37474f' };
  text(ctx, world.message, 24, BOTTOM_BAR.y + 20, 15, colors[world.messageKind] || '#37474f', 'left', '700');
  // Tool belt.
  text(ctx, 'ALAT  (1–5)', 24, BOTTOM_BAR.y + 48, 12, '#6b7c6b', 'left', '800');
  for (const t of toolRects()) {
    const tool = TOOLS.find((x) => x.id === t.id);
    const active = state.tool === t.id;
    ctx.fillStyle = active ? '#2e7d32' : '#eef3ee';
    rr(ctx, t.x, t.y, t.w, t.h, 10); ctx.fill();
    if (active) { ctx.strokeStyle = '#fff176'; ctx.lineWidth = 2.5; rr(ctx, t.x, t.y, t.w, t.h, 10); ctx.stroke(); }
    text(ctx, `${tool.emoji} ${tool.name}`, t.x + t.w / 2, t.y + 15, 13, active ? '#fff' : '#37474f', 'center', '700');
    text(ctx, `[${tool.key}]`, t.x + t.w / 2, t.y + 32, 10, active ? '#c8e6c9' : '#8a9a8a', 'center');
  }
  // Seed shop.
  text(ctx, 'TOKO BENIH — klik untuk beli (Q–T pilih, klik bedengan untuk tanam)', 580, BOTTOM_BAR.y + 48, 12, '#6b7c6b', 'left', '800');
  for (const s of seedRects()) {
    const crop = CROPS[s.id];
    const owned = world.seeds[s.id] || 0;
    const active = state.seed === s.id;
    const fav = crop.fav === seasonOf(world.day).id;
    ctx.fillStyle = active ? '#fff8e1' : '#f7f5ee';
    rr(ctx, s.x, s.y, s.w, s.h, 10); ctx.fill();
    ctx.strokeStyle = active ? '#ffb300' : '#d8d2bd';
    ctx.lineWidth = active ? 2.5 : 1.5;
    rr(ctx, s.x, s.y, s.w, s.h, 10); ctx.stroke();
    text(ctx, `${crop.emoji} ${crop.name}${fav ? ' ★' : ''}`, s.x + s.w / 2, s.y + 14, 12, '#37474f', 'center', '700');
    text(ctx, `${crop.seedCost}🪙 • punya ${owned}`, s.x + s.w / 2, s.y + 31, 10, owned > 0 ? '#2e7d32' : '#c62828', 'center');
  }
  // End day button.
  ctx.fillStyle = world.over ? '#9e9e9e' : '#ef6c00';
  rr(ctx, END_DAY_RECT.x, END_DAY_RECT.y, END_DAY_RECT.w, END_DAY_RECT.h, 12); ctx.fill();
  text(ctx, '⏭ Akhiri Hari', END_DAY_RECT.x + END_DAY_RECT.w / 2, END_DAY_RECT.y + 22, 14, '#fff', 'center', '800');
  text(ctx, '[Enter]', END_DAY_RECT.x + END_DAY_RECT.w / 2, END_DAY_RECT.y + 42, 11, '#ffe0b2', 'center');
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.font = `${p.size}px system-ui`;
    ctx.textAlign = 'center';
    ctx.fillText(p.char, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function drawMenu(ctx) {
  ctx.fillStyle = 'rgba(24,48,28,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#fffde7';
  rr(ctx, 290, 90, 700, 460, 24); ctx.fill();
  text(ctx, '🌻 TAMAN MUSIM', CANVAS_W / 2, 150, 46, '#2e7d32', 'center', '800');
  text(ctx, 'Simulasi berkebun 20 hari — tanam, siram, panen, raih 500 🪙!', CANVAS_W / 2, 196, 17, '#5d7a5d', 'center');
  const lines = [
    '🌱 Pilih benih di toko, klik bedengan untuk menanam (Q–T pilih benih).',
    '💧 Siram tiap hari — tanaman hanya tumbuh kalau tanah lembap.',
    '🧺 Panen saat matang. Panen beruntun menaikkan kombo & harga jual.',
    '🍂 Tiap musim punya tanaman favorit: jual 1,5x di musimnya.',
    '🐌 Usir hama dengan sarung tangan, cangkul tanaman yang layu.',
    '🌧️ Hujan menyiram gratis. Musim Dingin tumbuh setengah cepat.',
  ];
  lines.forEach((l, i) => text(ctx, l, CANVAS_W / 2, 240 + i * 30, 16, '#37474f', 'center'));
  ctx.fillStyle = '#2e7d32';
  rr(ctx, START_RECT.x, START_RECT.y, START_RECT.w, START_RECT.h, 14); ctx.fill();
  text(ctx, '▶  MULAI BERKEBUN', START_RECT.x + START_RECT.w / 2, START_RECT.y + 32, 20, '#fff', 'center', '800');
  text(ctx, 'Mouse + keyboard  •  Suara: M  •  Jeda: P', CANVAS_W / 2, 556, 13, '#8a9a8a', 'center');
}

function drawEndScreen(ctx, world) {
  ctx.fillStyle = 'rgba(24,48,28,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#fffde7';
  rr(ctx, 340, 110, 600, 470, 24); ctx.fill();
  if (world.won) {
    text(ctx, '🎉 PANEN RAYA!', CANVAS_W / 2, 170, 44, '#2e7d32', 'center', '800');
    text(ctx, 'Target 500 🪙 tercapai — kebunmu juara musim ini!', CANVAS_W / 2, 216, 17, '#5d7a5d', 'center');
  } else {
    text(ctx, '🥀 MUSIM BERAKHIR', CANVAS_W / 2, 170, 40, '#c62828', 'center', '800');
    text(ctx, `Target 500 🪙 belum tercapai (${world.coins} 🪙). Musim depan pasti bisa!`, CANVAS_W / 2, 216, 16, '#5d7a5d', 'center');
  }
  const rows = [
    [`Koin akhir`, `${world.coins} 🪙`],
    [`Total panen`, `${world.harvested} tanaman`],
    [`Total didapat`, `${world.earned} 🪙`],
    [`Kombo terbaik`, `x${Math.max(1, world.bestCombo)}`],
    [`Hari dimainkan`, `${TOTAL_DAYS} hari • 4 musim`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 268 + i * 34;
    text(ctx, k, 420, y, 17, '#37474f', 'left');
    text(ctx, v, 860, y, 17, '#2e7d32', 'right', '800');
  });
  ctx.fillStyle = '#2e7d32';
  rr(ctx, RESTART_RECT.x, RESTART_RECT.y, RESTART_RECT.w, RESTART_RECT.h, 14); ctx.fill();
  text(ctx, '↻  MAIN LAGI  [R]', RESTART_RECT.x + RESTART_RECT.w / 2, RESTART_RECT.y + 32, 19, '#fff', 'center', '800');
}

function drawSummary(ctx, summary, world) {
  const s = summary.data;
  ctx.fillStyle = 'rgba(255,253,231,0.97)';
  rr(ctx, 390, 250, 500, 150, 16); ctx.fill();
  ctx.strokeStyle = '#2e7d32';
  ctx.lineWidth = 2;
  rr(ctx, 390, 250, 500, 150, 16); ctx.stroke();
  text(ctx, `☀️ Hari ${s.day} selesai — ${s.season}`, CANVAS_W / 2, 282, 20, '#2e7d32', 'center', '800');
  const bits = [];
  if (s.grown > 0) bits.push(`${s.grown} tanaman tumbuh`);
  if (s.thirsty > 0) bits.push(`${s.thirsty} kehausan`);
  if (s.withered > 0) bits.push(`${s.withered} layu`);
  text(ctx, bits.length ? bits.join('  •  ') : 'Kebun tenang hari ini.', CANVAS_W / 2, 318, 15, '#37474f', 'center');
  text(ctx, `Cuaca: ${s.weather}  •  Koin: ${world.coins} 🪙`, CANVAS_W / 2, 348, 15, '#6b7c6b', 'center');
  text(ctx, `Lanjut ke Hari ${Math.min(TOTAL_DAYS, s.day + 1)}…`, CANVAS_W / 2, 376, 13, '#8a9a8a', 'center');
}
