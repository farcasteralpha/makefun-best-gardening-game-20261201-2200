// Taman Musim — config: every tuning number, crop and season lives here.
// One place to balance the game: prices, grow times, seasons, weather, layout.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const TOTAL_DAYS = 20;
export const DAYS_PER_SEASON = 5;
export const START_COINS = 40;
export const TARGET_COINS = 500;
export const PLOT_COLS = 6;
export const PLOT_ROWS = 4;

// Garden grid geometry (shared by render + input so clicks land on beds).
export const GARDEN = { x: 24, y: 92, w: 832, h: 456, gap: 10 };
export const PLOT_W = (GARDEN.w - (PLOT_COLS - 1) * GARDEN.gap) / PLOT_COLS;
export const PLOT_H = (GARDEN.h - (PLOT_ROWS - 1) * GARDEN.gap) / PLOT_ROWS;

// Top bar, side panel and bottom bar geometry.
export const TOP_BAR = { x: 0, y: 0, w: CANVAS_W, h: 76 };
export const SIDE_PANEL = { x: 880, y: 92, w: 376, h: 456 };
export const BOTTOM_BAR = { x: 0, y: 564, w: CANVAS_W, h: 156 };

// Five crops. days = watered days to maturity. fav = season that pays 1.5x.
export const CROPS = {
  wortel: {
    id: 'wortel', name: 'Wortel', emoji: '🥕', key: 'Q',
    seedCost: 4, sell: 12, days: 2, fav: 'Semi',
    leaf: '#3f9e4d', fruit: '#e07b39', desc: 'Cepat panen, untung kecil',
  },
  stroberi: {
    id: 'stroberi', name: 'Stroberi', emoji: '🍓', key: 'W',
    seedCost: 6, sell: 20, days: 3, fav: 'Semi',
    leaf: '#2f8f3e', fruit: '#e33e5a', desc: 'Manis, panen 3 hari',
  },
  tomat: {
    id: 'tomat', name: 'Tomat', emoji: '🍅', key: 'E',
    seedCost: 8, sell: 28, days: 3, fav: 'Panas',
    leaf: '#2e7d32', fruit: '#e23b2e', desc: 'Rajin berbuah di panas',
  },
  cabai: {
    id: 'cabai', name: 'Cabai', emoji: '🌶️', key: 'R',
    seedCost: 10, sell: 40, days: 4, fav: 'Panas',
    leaf: '#2b7a2e', fruit: '#d7263d', desc: 'Pedas, harga tinggi',
  },
  labu: {
    id: 'labu', name: 'Labu', emoji: '🎃', key: 'T',
    seedCost: 12, sell: 55, days: 5, fav: 'Gugur',
    leaf: '#3a7d33', fruit: '#ef8f2a', desc: 'Raksasa musim gugur',
  },
};
export const CROP_ORDER = ['wortel', 'stroberi', 'tomat', 'cabai', 'labu'];

// Seasons in order. Winter slows growth (half a point per watered day).
export const SEASONS = [
  { id: 'Semi', name: 'Semi', emoji: '🌸', sky: '#bfe8c9', grass: '#7cc46a', growth: 1, note: 'Musim tanam terbaik' },
  { id: 'Panas', name: 'Panas', emoji: '☀️', sky: '#ffe9a8', grass: '#8fce5f', growth: 1, note: 'Tanah cepat kering' },
  { id: 'Gugur', name: 'Gugur', emoji: '🍂', sky: '#ffd9a0', grass: '#a8b45a', growth: 1, note: 'Labu berjaya' },
  { id: 'Dingin', name: 'Dingin', emoji: '❄️', sky: '#d6e9f5', grass: '#8fb8a0', growth: 0.5, note: 'Tumbuh setengah cepat' },
];

// Weather: rain waters every bed, heat dries soil twice as fast.
export const WEATHER = {
  cerah: { name: 'Cerah', emoji: '☀️', evap: 35, rain: 0, weight: 40 },
  berawan: { name: 'Berawan', emoji: '⛅', evap: 20, rain: 0, weight: 25 },
  hujan: { name: 'Hujan', emoji: '🌧️', evap: 0, rain: 70, weight: 20 },
  panas: { name: 'Panas Terik', emoji: '🔥', evap: 55, rain: 0, weight: 15 },
};
export const WEATHER_ORDER = ['cerah', 'berawan', 'hujan', 'panas'];

export const WATER_AMOUNT = 55;
export const MOISTURE_MIN_FOR_GROWTH = 25;
export const PEST_CHANCE_PER_DAY = 0.28;
export const WITHER_DAYS = 2;

export const TOOLS = [
  { id: 'plant', name: 'Tanam', emoji: '🌱', key: '1', desc: 'Tanam benih terpilih' },
  { id: 'water', name: 'Siram', emoji: '💧', key: '2', desc: 'Siram bedengan (+kelembapan)' },
  { id: 'harvest', name: 'Panen', emoji: '🧺', key: '3', desc: 'Panen tanaman matang' },
  { id: 'hoe', name: 'Cangkul', emoji: '⛏️', key: '4', desc: 'Bersihkan bedengan layu' },
  { id: 'net', name: 'Usir Hama', emoji: '🧤', key: '5', desc: 'Tangkap hama di bedengan' },
];
