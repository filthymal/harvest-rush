// rules.js — the whole game simulation as a plain module (no Phaser).
// Scenes read this state, draw it, and send input actions back, so the
// rules run headless under `node --test`. Every juicy consequence is
// reported through `state.events` as a feedback event
// { kind, tier, x, y, ... } for the scene's FX layer to play.
import { CROPS, CROP_KEYS, GRID, BIN, COOP, DAY_SECONDS, TOTAL_DAYS, START_GOLD, STAMINA_COST, COMBO_WINDOW, COMBO_CAP } from './config.js';

const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => v < a ? a : (v > b ? b : v);

export function newTiles() {
  const t = [];
  for (let r = 0; r < GRID.rows; r++) {
    const row = [];
    for (let c = 0; c < GRID.cols; c++)
      row.push({ tilled: false, watered: false, crop: null, sprinkler: false, sprayT: rand(0, 4) });
    t.push(row);
  }
  return t;
}

export function createRun() {
  const s = {
    day: 1, dayTime: DAY_SECONDS, dayEarned: 0, dayShipped: 0,
    gold: START_GOLD, totalEarned: 0, shippedTotal: 0, bestCombo: 0,
    stamina: 100, staminaMax: 100,
    deal: 'turnip', dealBannerT: 0,
    tool: 'hoe', specialMode: 'sprinkler',
    basket: [], tiles: newTiles(), eggs: [],
    combo: 0, comboTimer: 0, boostT: 0,
    upgrades: { boots: 0, scythe: false, coop: false },
    sprinklersOwned: 0, fertilizer: 0,
    player: { x: 480, y: 628, dir: 'down' },
    dog: { x: 900, y: 620, tx: 900, ty: 620, waitT: 2, barkT: 0, digT: 0, face: 1 },
    over: false, events: []
  };
  startDay(s);
  return s;
}

export function emit(s, kind, data = {}) { s.events.push({ kind, ...data }); }
export function drainEvents(s) { const e = s.events; s.events = []; return e; }

export function tileAt(s, x, y) {
  const c = Math.floor((x - GRID.x) / (GRID.tile + GRID.gap));
  const r = Math.floor((y - GRID.y) / (GRID.tile + GRID.gap));
  if (c < 0 || r < 0 || c >= GRID.cols || r >= GRID.rows) return null;
  const lx = (x - GRID.x) % (GRID.tile + GRID.gap), ly = (y - GRID.y) % (GRID.tile + GRID.gap);
  if (lx > GRID.tile || ly > GRID.tile) return null;
  return { c, r, tile: s.tiles[r][c] };
}
export function frontTile(s) {
  const d = 40, p = s.player;
  const fx = p.x + (p.dir === 'left' ? -d : p.dir === 'right' ? d : 0);
  const fy = p.y + (p.dir === 'up' ? -d : p.dir === 'down' ? d : 0);
  return tileAt(s, fx, fy) || tileAt(s, p.x, p.y);
}
export function cropStage(tile) {
  if (!tile.crop) return -1;
  const p = tile.crop.t / tile.crop.need;
  return p >= 1 ? 3 : p >= 0.62 ? 2 : p >= 0.28 ? 1 : 0;
}
export function speedMul(s) {
  let m = 1 + s.upgrades.boots * 0.25;
  if (s.boostT > 0) m *= 1.3;
  if (s.stamina <= 0) m *= 0.55;
  return m;
}
function spendStamina(s, n, x, y) {
  if (s.stamina < n) { emit(s, 'tired', { x, y }); return false; }
  s.stamina -= n; return true;
}
function hasPepperAura(s, c, r) {
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dc && !dr) continue;
    const cc = c + dc, rr = r + dr;
    if (cc < 0 || rr < 0 || cc >= GRID.cols || rr >= GRID.rows) continue;
    const cr = s.tiles[rr][cc].crop;
    if (cr && cr.type === 'pepper') return true;
  }
  return false;
}

// ---------- actions ----------
export function harvestTile(s, c, r) {
  const tile = s.tiles[r][c];
  if (!tile.crop || cropStage(tile) < 3) return false;
  const type = tile.crop.type, def = CROPS[type];
  s.combo = s.comboTimer > 0 ? s.combo + 1 : 1;
  s.comboTimer = COMBO_WINDOW;
  s.bestCombo = Math.max(s.bestCombo, s.combo);
  const mult = Math.min(s.combo, COMBO_CAP);
  let value = def.sell * mult;
  if (s.upgrades.scythe) value *= 1.2;
  if (type === s.deal) value *= 1.5;
  if (type === 'pumpkin' && tile.crop.sprinklerFed) value *= 1.5;
  value = Math.round(value);
  s.basket.push({ type, value });
  emit(s, 'harvest', { c, r, type, value, combo: s.combo, mult, tier: mult >= 5 ? 'large' : mult >= 2 ? 'medium' : 'small' });
  if (def.regrow && !tile.crop.regrown) {
    tile.crop = { type, t: 0, need: def.grow * 0.6, regrown: true, sprinklerFed: tile.crop.sprinklerFed };
  } else {
    tile.crop = null; tile.watered = false;
  }
  return true;
}

export function actOn(s, tt) {
  if (!tt || s.over) return;
  const { c, r, tile } = tt;
  const tool = s.tool;
  if (tool === 'hoe') {
    if (tile.sprinkler) { emit(s, 'denied', { c, r, msg: 'SPRINKLER HERE' }); return; }
    if (!tile.tilled && spendStamina(s, STAMINA_COST.till, c, r)) { tile.tilled = true; emit(s, 'till', { c, r, tier: 'small' }); }
  } else if (tool === 'can') {
    if (tile.tilled && !tile.watered && spendStamina(s, STAMINA_COST.water, c, r)) {
      tile.watered = true; emit(s, 'water', { c, r, tier: 'small' });
    }
  } else if (tool === 'scythe') {
    if (cropStage(tile) >= 3 && spendStamina(s, STAMINA_COST.harvest, c, r)) {
      if (s.upgrades.scythe) {
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          const cc = c + dc, rr = r + dr;
          if (cc >= 0 && rr >= 0 && cc < GRID.cols && rr < GRID.rows) harvestTile(s, cc, rr);
        }
      } else harvestTile(s, c, r);
    }
  } else if (CROPS[tool]) {
    if (!tile.tilled) {
      if (spendStamina(s, STAMINA_COST.till, c, r)) { tile.tilled = true; emit(s, 'till', { c, r, tier: 'small' }); }
      return;
    }
    if (!tile.crop && !tile.sprinkler) {
      if (s.gold < CROPS[tool].cost) { emit(s, 'denied', { c, r, msg: 'NEED ' + CROPS[tool].cost + 'g!' }); return; }
      if (spendStamina(s, STAMINA_COST.plant, c, r)) {
        s.gold -= CROPS[tool].cost;
        tile.crop = { type: tool, t: 0, need: CROPS[tool].grow, regrown: false, sprinklerFed: false };
        emit(s, 'plant', { c, r, type: tool, tier: 'small' });
      }
    } else if (tile.crop && !tile.watered && spendStamina(s, STAMINA_COST.water, c, r)) {
      tile.watered = true; emit(s, 'water', { c, r, tier: 'small' });
    }
  } else if (tool === 'special') {
    if (s.specialMode === 'sprinkler') {
      if (tile.sprinkler || tile.crop) { emit(s, 'denied', { c, r, msg: 'TILE BUSY' }); return; }
      if (s.sprinklersOwned <= 0) { emit(s, 'denied', { c, r, msg: "BUY AT ZACK'S [TAB]" }); return; }
      s.sprinklersOwned--; tile.sprinkler = true; tile.tilled = true; tile.watered = true; tile.sprayT = 0;
      emit(s, 'place', { c, r, tier: 'medium' });
    } else {
      if (!tile.crop) { emit(s, 'denied', { c, r, msg: 'NO CROP' }); return; }
      if (s.fertilizer <= 0) { emit(s, 'denied', { c, r, msg: "BUY AT ZACK'S [TAB]" }); return; }
      s.fertilizer--; tile.crop.t += tile.crop.need * 0.5;
      emit(s, 'fertilize', { c, r, tier: 'medium' });
    }
  }
}

export function quickHarvest(s, tt) {
  if (tt && cropStage(tt.tile) >= 3 && spendStamina(s, STAMINA_COST.harvest, tt.c, tt.r))
    harvestTile(s, tt.c, tt.r);
}

export function shipBasket(s) {
  if (!s.basket.length) return null;
  const items = s.basket; s.basket = [];
  const total = items.reduce((sum, b) => sum + b.value, 0);
  emit(s, 'ship', { items, total, tier: total >= 1000 ? 'large' : 'medium' });
  return { items, total };
}
export function creditShipped(s, item) {
  s.gold += item.value; s.totalEarned += item.value; s.dayEarned += item.value;
  s.shippedTotal++; s.dayShipped++;
}

// ---------- shop ----------
export function buyItem(s, item) {
  const fail = () => { emit(s, 'denied', { msg: 'CANNOT BUY' }); return false; };
  if (item.id === 'boots') {
    const lv = s.upgrades.boots;
    if (lv >= item.prices.length || s.gold < item.prices[lv]) return fail();
    s.gold -= item.prices[lv]; s.upgrades.boots++;
  } else if (item.id === 'sprinkler') {
    if (s.gold < 450) return fail();
    s.gold -= 450; s.sprinklersOwned++;
  } else if (item.id === 'scythe') {
    if (s.upgrades.scythe || s.gold < 600) return fail();
    s.gold -= 600; s.upgrades.scythe = true;
  } else if (item.id === 'fertilizer') {
    if (s.gold < 200) return fail();
    s.gold -= 200; s.fertilizer += 5;
  } else if (item.id === 'coop') {
    if (s.upgrades.coop || s.gold < 500) return fail();
    s.gold -= 500; s.upgrades.coop = true;
  } else if (item.id === 'espresso') {
    if (s.gold < 150) return fail();
    s.gold -= 150; s.stamina = Math.min(s.staminaMax, s.stamina + 60); s.boostT = 10;
    emit(s, 'espresso', { tier: 'medium' });
  } else return fail();
  emit(s, 'buy', { id: item.id, tier: 'medium' });
  return true;
}

// ---------- day cycle ----------
export function startDay(s) {
  s.dayTime = DAY_SECONDS; s.dayEarned = 0; s.dayShipped = 0;
  s.stamina = s.staminaMax; s.combo = 0; s.comboTimer = 0;
  const choices = CROP_KEYS.filter(k => k !== s.deal);
  s.deal = choices[randi(0, choices.length - 1)];
  s.dealBannerT = 3.2;
  s.eggs = [];
  const spots = [[COOP.x + 40, COOP.y + COOP.h + 26], [COOP.x + 110, COOP.y + COOP.h + 34], [COOP.x + 200, COOP.y + COOP.h + 24]];
  s.eggs.push({ id: 'e' + s.day + 'a', x: spots[0][0], y: spots[0][1], golden: false });
  s.eggs.push({ id: 'e' + s.day + 'b', x: spots[1][0], y: spots[1][1], golden: false });
  if (s.upgrades.coop) spots.forEach((sp, i) => s.eggs.push({ id: 'e' + s.day + 'g' + i, x: sp[0] + 16, y: sp[1] - 12, golden: true }));
  emit(s, 'morning', { day: s.day, deal: s.deal, tier: 'medium' });
}
export function endDay(s) {
  s.over = true;
  emit(s, 'dayEnd', { day: s.day, earned: s.dayEarned, shipped: s.dayShipped, last: s.day >= TOTAL_DAYS, tier: 'large' });
}
export function nextDay(s) { s.day++; s.over = false; startDay(s); }

// ---------- per-frame step ----------
function stepDog(s, dt) {
  const dog = s.dog;
  dog.barkT -= dt; dog.waitT -= dt;
  const dx = dog.tx - dog.x, dy = dog.ty - dog.y, dist = Math.hypot(dx, dy);
  if (dog.digT > 0) {
    dog.digT -= dt;
    if (dog.digT <= 0) {
      const v = randi(50, 150);
      s.gold += v; s.totalEarned += v; s.dayEarned += v;
      emit(s, 'treasure', { x: dog.x, y: dog.y, value: v, tier: 'medium' });
    }
  } else if (dist > 8) {
    dog.x += dx / dist * 128 * dt; dog.y += dy / dist * 128 * dt;
    dog.face = dx < 0 ? -1 : 1;
  } else if (dog.waitT <= 0) {
    if (Math.random() < 0.4 && dog.barkT <= 0) {
      dog.barkT = rand(8, 13); dog.digT = 0.7;
      emit(s, 'bark', { x: dog.x, y: dog.y, tier: 'small' });
    } else {
      dog.tx = rand(90, 1190); dog.ty = rand(300, 610); dog.waitT = rand(1.5, 4);
    }
  }
}
function stepFarm(s, dt) {
  for (let r = 0; r < GRID.rows; r++) for (let c = 0; c < GRID.cols; c++) {
    const tile = s.tiles[r][c];
    if (tile.crop && tile.watered) {
      const rate = hasPepperAura(s, c, r) ? 1.3 : 1;
      const was = cropStage(tile);
      tile.crop.t = Math.min(tile.crop.need, tile.crop.t + dt * rate);
      if (was < 3 && cropStage(tile) >= 3) emit(s, 'ripe', { c, r, type: tile.crop.type, tier: 'small' });
    }
    if (tile.sprinkler) {
      tile.sprayT -= dt;
      if (tile.sprayT <= 0) {
        tile.sprayT = 4;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          const cc = c + dc, rr = r + dr;
          if (cc < 0 || rr < 0 || cc >= GRID.cols || rr >= GRID.rows) continue;
          const t2 = s.tiles[rr][cc];
          if (t2.tilled) t2.watered = true;
          if (t2.crop) t2.crop.sprinklerFed = true;
        }
        emit(s, 'spray', { c, r, tier: 'small' });
      }
    }
  }
}
export function nearBin(s) {
  return Math.abs(s.player.x - (BIN.x + BIN.w / 2)) < 110 && Math.abs(s.player.y - (BIN.y + BIN.h / 2)) < 100;
}
export function step(s, dt) {
  if (s.over) return;
  s.dayTime -= dt;
  s.dealBannerT = Math.max(0, s.dealBannerT - dt);
  s.boostT = Math.max(0, s.boostT - dt);
  s.comboTimer = Math.max(0, s.comboTimer - dt);
  if (s.comboTimer <= 0) s.combo = 0;
  stepDog(s, dt);
  stepFarm(s, dt);
  // walk-past shipping + egg pickup, driven by the scene's player position
  if (nearBin(s) && s.basket.length) shipBasket(s);
  for (let i = s.eggs.length - 1; i >= 0; i--) {
    const e = s.eggs[i];
    if (Math.hypot(e.x - s.player.x, e.y - s.player.y) < 30) {
      const v = e.golden ? 120 : 40;
      s.gold += v; s.totalEarned += v; s.dayEarned += v;
      emit(s, 'egg', { x: e.x, y: e.y, value: v, golden: e.golden, tier: 'small' });
      s.eggs.splice(i, 1);
    }
  }
  if (s.dayTime <= 0) { s.dayTime = 0; endDay(s); }
}
export { clamp };
