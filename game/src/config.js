// config.js — every tuning number for HARVEST RUSH in one place.
// No Phaser import: the rules and the scenes both read from here.
export const VIEW = { w: 1280, h: 720 };
export const DAY_SECONDS = 60;
export const TOTAL_DAYS = 7;
export const BOUNTY_GOAL = 15000;
export const START_GOLD = 150;

export const CROPS = {
  turnip:  { name: 'Turnip',         cost: 20,  grow: 8,  sell: 65,  color: 0xf3e9f5, accent: 0x9b59b6 },
  corn:    { name: 'Sweet Corn',     cost: 50,  grow: 12, sell: 140, color: 0xf7d038, accent: 0xe67e22, regrow: true },
  pepper:  { name: 'Glow Pepper',    cost: 80,  grow: 13, sell: 210, color: 0xff5e57, accent: 0x2ecc71, aura: true },
  pumpkin: { name: 'Golden Pumpkin', cost: 150, grow: 18, sell: 480, color: 0xf39c12, accent: 0xd97724 }
};
export const CROP_KEYS = Object.keys(CROPS);

export const GRID = { cols: 6, rows: 5, tile: 62, gap: 6, x: 292, y: 232 };
export const tileCX = c => GRID.x + c * (GRID.tile + GRID.gap) + GRID.tile / 2;
export const tileCY = r => GRID.y + r * (GRID.tile + GRID.gap) + GRID.tile / 2;

export const HOUSE = { x: 44, y: 52, w: 252, h: 158 };
export const STALL = { x: 976, y: 52, w: 260, h: 148 };
export const BIN   = { x: 748, y: 268, w: 128, h: 104 };
export const COOP  = { x: 952, y: 452, w: 268, h: 138 };

export const STAMINA_COST = { till: 3, plant: 1, water: 2, harvest: 1 };
export const COMBO_WINDOW = 1.8;
export const COMBO_CAP = 10;

export const SHOP_ITEMS = [
  { id: 'boots',      name: 'Speed Boots',        desc: '+25% speed, -30% dash cooldown', prices: [300, 700] },
  { id: 'sprinkler',  name: 'Auto-Sprinkler',     desc: 'Waters a 3x3 area every 4s. Place with [8]', prices: [450] },
  { id: 'scythe',     name: 'Golden Scythe',      desc: 'Harvest 3x3 at once, +20% gold', prices: [600] },
  { id: 'fertilizer', name: 'Fertilizer Pack x5', desc: '+5 fertilizer: crops mature 50% instantly', prices: [200] },
  { id: 'coop',       name: 'Coop Expansion',     desc: '3 golden eggs (120g) every morning', prices: [500] },
  { id: 'espresso',   name: 'Stamina Espresso',   desc: '+60 stamina now, 10s speed boost', prices: [150] }
];

export const HOTBAR = [
  { tool: 'hoe', label: 'Hoe', key: '1' }, { tool: 'can', label: 'Water Can', key: '2' },
  { tool: 'scythe', label: 'Scythe', key: '3' }, { tool: 'turnip', label: 'Turnip', key: '4' },
  { tool: 'corn', label: 'Corn', key: '5' }, { tool: 'pepper', label: 'Pepper', key: '6' },
  { tool: 'pumpkin', label: 'Pumpkin', key: '7' }, { tool: 'special', label: 'Special', key: '8' }
];

export function rankFor(total) {
  if (total >= 25000) return { label: 'GOLD RANCHER', medal: '🥇', color: '#f5b921', bounty: true };
  if (total >= 15000) return { label: 'SILVER — BOUNTY COMPLETE!', medal: '🥈', color: '#9fb6c9', bounty: true };
  if (total >= 10000) return { label: 'BRONZE RANCHER', medal: '🥉', color: '#cd7f32', bounty: false };
  return { label: 'KEEP GROWING', medal: '🌱', color: '#7ed957', bounty: false };
}
