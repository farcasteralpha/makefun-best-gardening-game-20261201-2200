// Taman Musim — world: the garden state and every rule that changes it.
// Plots hold a crop, growth points, moisture, a pest and a wither timer.
// A day ends cleanly: growth, evaporation, rain, pests and withering all
// resolve in one place (endDay), so the screen after it is never half-done.
import {
  CROPS, CROP_ORDER, SEASONS, WEATHER, WEATHER_ORDER, TOTAL_DAYS,
  DAYS_PER_SEASON, START_COINS, TARGET_COINS, PLOT_COLS, PLOT_ROWS,
  WATER_AMOUNT, MOISTURE_MIN_FOR_GROWTH, PEST_CHANCE_PER_DAY, WITHER_DAYS,
} from './config.js';
import { makeRng, weightedPick } from './random.js';

export function seasonOf(day) {
  const idx = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[idx];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 45, pest: false, matureDays: 0, thirsty: false, withered: false };
}

export function newWorld(seed) {
  const rng = makeRng(seed);
  const weights = {};
  for (const id of WEATHER_ORDER) weights[id] = WEATHER[id].weight;
  const world = {
    seed,
    rng,
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    bestCombo: 0,
    combo: 0,
    plots: Array.from({ length: PLOT_COLS * PLOT_ROWS }, () => emptyPlot()),
    seeds: { wortel: 2, stroberi: 1, tomat: 0, cabai: 0, labu: 0 },
    weather: weightedPick(rng, weights),
    forecast: weightedPick(rng, weights),
    message: 'Selamat datang di Taman Musim! Pilih benih, tanam, lalu siram.',
    messageKind: 'info',
    over: false,
    won: false,
    lastDay: null,
  };
  return world;
}

export function plotAt(world, col, row) {
  return world.plots[row * PLOT_COLS + col];
}

export function isMature(plot) {
  if (!plot.crop) return false;
  return plot.growth >= CROPS[plot.crop].days;
}

export function stageOf(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= CROPS[plot.crop].days) return 3;
  const frac = plot.growth / CROPS[plot.crop].days;
  if (frac < 0.34) return 0;
  if (frac < 0.67) return 1;
  return 2;
}

export function sellPrice(world, cropId) {
  const crop = CROPS[cropId];
  let price = crop.sell;
  if (crop.fav === seasonOf(world.day).id) price = Math.round(price * 1.5);
  const comboBoost = 1 + 0.1 * Math.max(0, world.combo);
  return Math.max(1, Math.round(price * Math.min(comboBoost, 2)));
}

export function buySeed(world, cropId) {
  const crop = CROPS[cropId];
  if (world.over) return false;
  if (world.coins < crop.seedCost) {
    world.message = `Koin kurang! Benih ${crop.name} butuh ${crop.seedCost} 🪙.`;
    world.messageKind = 'bad';
    return false;
  }
  world.coins -= crop.seedCost;
  world.seeds[cropId] = (world.seeds[cropId] || 0) + 1;
  world.message = `Beli 1 benih ${crop.name} (${crop.seedCost} 🪙). Sisa benih: ${world.seeds[cropId]}.`;
  world.messageKind = 'good';
  return true;
}

export function plantSeed(world, index, cropId) {
  const plot = world.plots[index];
  if (world.over || !plot) return false;
  if (plot.crop) {
    world.message = 'Bedengan ini sudah ditanami. Panen atau cangkul dulu.';
    world.messageKind = 'bad';
    return false;
  }
  if ((world.seeds[cropId] || 0) <= 0) {
    world.message = `Benih ${CROPS[cropId].name} habis — beli dulu di toko benih.`;
    world.messageKind = 'bad';
    return false;
  }
  world.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.pest = false;
  plot.matureDays = 0;
  plot.withered = false;
  world.message = `${CROPS[cropId].emoji} ${CROPS[cropId].name} ditanam. Siram supaya tumbuh!`;
  world.messageKind = 'good';
  return true;
}

export function waterPlot(world, index) {
  const plot = world.plots[index];
  if (world.over || !plot) return false;
  plot.moisture = Math.min(100, plot.moisture + WATER_AMOUNT);
  plot.thirsty = false;
  if (plot.crop && !isMature(plot)) {
    world.message = 'Bedengan disiram 💧 — tanaman siap tumbuh besok.';
  } else if (plot.crop) {
    world.message = 'Tanaman matang sudah cukup air — saatnya panen! 🧺';
  } else {
    world.message = 'Tanah disiram. Tanam benih di sini supaya tumbuh.';
  }
  world.messageKind = 'info';
  return true;
}

export function harvestPlot(world, index) {
  const plot = world.plots[index];
  if (world.over || !plot || !plot.crop) return 0;
  if (plot.pest) {
    world.message = 'Ada hama di bedengan ini! Usir dulu dengan sarung tangan 🧤.';
    world.messageKind = 'bad';
    return 0;
  }
  if (plot.withered) {
    world.message = `${CROPS[plot.crop].name} sudah layu 🥀 — cangkul bedengannya dulu.`;
    world.messageKind = 'bad';
    return 0;
  }
  if (!isMature(plot)) {
    world.message = `${CROPS[plot.crop].name} belum matang — tunggu sampai berbuah penuh.`;
    world.messageKind = 'bad';
    return 0;
  }
  const price = sellPrice(world, plot.crop);
  const cropName = CROPS[plot.crop].name;
  world.coins += price;
  world.earned += price;
  world.harvested += 1;
  world.combo += 1;
  world.bestCombo = Math.max(world.bestCombo, world.combo);
  world.plots[index] = emptyPlot();
  world.plots[index].moisture = 55;
  world.message = `Panen ${cropName} +${price} 🪙${world.combo > 1 ? ` — kombo x${world.combo}!` : ''}`;
  world.messageKind = 'good';
  return price;
}

export function hoePlot(world, index) {
  const plot = world.plots[index];
  if (world.over || !plot) return false;
  if (!plot.crop) {
    world.message = 'Bedengan ini sudah kosong.';
    world.messageKind = 'bad';
    return false;
  }
  if (plot.withered) {
    world.plots[index] = emptyPlot();
    world.message = 'Tanaman layu dicangkul. Bedengan siap ditanami lagi.';
    world.messageKind = 'info';
    return true;
  }
  if (!isMature(plot) && plot.growth > 0) {
    world.message = 'Tanaman masih tumbuh — cangkul hanya untuk tanaman layu.';
    world.messageKind = 'bad';
    return false;
  }
  const wasMature = isMature(plot);
  world.plots[index] = emptyPlot();
  world.message = wasMature
    ? 'Tanaman matang dibersihkan. Bedengan siap ditanami lagi.'
    : 'Bedengan dibersihkan. Siap ditanami lagi.';
  world.messageKind = 'info';
  return true;
}

export function removePest(world, index) {
  const plot = world.plots[index];
  if (world.over || !plot) return false;
  if (!plot.pest) {
    world.message = 'Tidak ada hama di bedengan ini.';
    world.messageKind = 'bad';
    return false;
  }
  plot.pest = false;
  world.coins += 2;
  world.earned += 2;
  world.message = 'Hama ditangkap! +2 🪙. Tanaman bisa tumbuh lagi.';
  world.messageKind = 'good';
  return true;
}

// One clean day-end: grow watered crops, dry or rain the soil, roll a pest,
// wither neglected harvests, then roll tomorrow's weather. Day 20 ends the game.
export function endDay(world) {
  if (world.over) return null;
  const season = seasonOf(world.day);
  const weather = WEATHER[world.weather];
  let grown = 0;
  let withered = 0;
  let thirsty = 0;
  for (const plot of world.plots) {
    if (weather.rain > 0) plot.moisture = Math.min(100, plot.moisture + weather.rain);
    else plot.moisture = Math.max(0, plot.moisture - weather.evap);
    if (!plot.crop) continue;
    if (plot.pest) { plot.thirsty = false; continue; }
    if (plot.withered) continue;
    if (isMature(plot)) {
      plot.matureDays += 1;
      if (plot.matureDays >= WITHER_DAYS) {
        plot.withered = true;
        withered += 1;
      }
      continue;
    }
    if (plot.moisture >= MOISTURE_MIN_FOR_GROWTH) {
      plot.growth = Math.min(CROPS[plot.crop].days, plot.growth + season.growth);
      grown += 1;
      plot.thirsty = false;
    } else {
      plot.thirsty = true;
      thirsty += 1;
    }
  }
  const summary = {
    day: world.day,
    season: season.name,
    weather: weather.name,
    grown,
    withered,
    thirsty,
    earnedToday: 0,
  };
  world.lastDay = summary;
  world.combo = 0;
  if (world.day >= TOTAL_DAYS) {
    world.over = true;
    world.won = world.coins >= TARGET_COINS;
    world.message = world.won
      ? `🎉 PANEN RAYA! ${world.coins} 🪙 — target ${TARGET_COINS} 🪙 tercapai!`
      : `Musim berakhir. ${world.coins} 🪙 dari target ${TARGET_COINS} 🪙 — coba lagi!`;
    world.messageKind = world.won ? 'good' : 'bad';
    return summary;
  }
  world.day += 1;
  const weights = {};
  for (const id of WEATHER_ORDER) weights[id] = WEATHER[id].weight;
  world.weather = world.forecast;
  world.forecast = weightedPick(world.rng, weights);
  if (world.rng.chance(PEST_CHANCE_PER_DAY)) {
    const growing = world.plots.map((p, i) => (p.crop && !isMature(p) ? i : -1)).filter((i) => i >= 0);
    if (growing.length > 0) {
      const target = growing[Math.floor(world.rng.next() * growing.length)];
      world.plots[target].pest = true;
      world.message = `🐌 Hama muncul di bedengan! Usir dengan sarung tangan sebelum tanaman rusak.`;
      world.messageKind = 'bad';
      return summary;
    }
  }
  const bits = [];
  if (grown > 0) bits.push(`${grown} tanaman tumbuh`);
  if (thirsty > 0) bits.push(`${thirsty} tanaman kehausan 💧`);
  if (withered > 0) bits.push(`${withered} tanaman layu 🥀`);
  world.message = bits.length > 0
    ? `Hari ${world.day} — ${seasonOf(world.day).name} ${seasonOf(world.day).emoji}. ${bits.join(', ')}.`
    : `Hari ${world.day} — ${seasonOf(world.day).name} ${seasonOf(world.day).emoji}. Cuaca besok: ${WEATHER[world.forecast].emoji} ${WEATHER[world.forecast].name}.`;
  world.messageKind = 'info';
  return summary;
}

export { CROPS, CROP_ORDER, SEASONS, TOTAL_DAYS, TARGET_COINS, START_COINS };
