// GameScene — the farm itself. Owns the Arcade body for the farmer,
// draws the rules state, routes input into rules actions, and plays
// every rules event through the Feedback layer. Rules live in
// rules.js; this scene never decides a price or a growth rate.
import { CROPS, GRID, HOUSE, STALL, BIN, COOP, HOTBAR, tileCX, tileCY } from '../config.js';
import * as R from '../rules.js';
import { AudioSynth } from '../audio.js';
import { HUD } from '../hud.js';
import { Feedback, Floaters } from '../fx.js';

const clamp = (v, a, b) => v < a ? a : (v > b ? b : v);

export class GameScene extends Phaser.Scene {
  constructor() { super('game'); }

  init(data) {
    this.shotMode = data && data.shot ? data.shot : null;
    this.incomingRun = data && data.run ? data.run : null;
  }

  create() {
    const s = this;
    this.run = this.incomingRun || R.createRun();
    this.incomingRun = null;
    this.frozen = false;
    this.dashT = 0; this.dashCd = 0; this.swingT = 0;
    this.flyers = [];
    this.drawWorld();
    this.buildTiles();
    this.buildActors();
    // particle emitters (manual bursts only)
    const mk = cfg => s.add.particles(0, 0, cfg.tex, { emitting: false, ...cfg.opts }).setDepth(40);
    const dust = mk({ tex: 'dot', opts: { speed: { min: 15, max: 55 }, lifespan: 420, scale: { start: 0.9, end: 0 }, tint: 0xd9c9a8, alpha: { start: 0.8, end: 0 } } });
    const spark = mk({ tex: 'spark', opts: { speed: { min: 30, max: 90 }, lifespan: 520, scale: { start: 0.9, end: 0.2 }, tint: 0xffe66d } });
    const drop = mk({ tex: 'dot', opts: { speed: { min: 40, max: 120 }, angle: { min: 230, max: 310 }, gravityY: 320, lifespan: 460, scale: { start: 0.62, end: 0.2 }, tint: 0x7ec8f7 } });
    this.hud = new HUD(s);
    this.feedback = new Feedback(s, AudioSynth, { dust, spark, drop }, new Floaters(s));
    this.buildInput();
    this.buildButtons();
    window.__HR = { run: this.run, scene: this, R };
    if (this.shotMode) this.stageShot(this.shotMode);
    else this.hud.showDealBanner(this.run);
    R.drainEvents(this.run); // swallow the initial morning event
  }

  drawWorld() {
    const s = this;
    s.add.rectangle(0, 0, 1280, 720, 0x8ba848, 1).setOrigin(0);
    // dirt paths
    s.add.rectangle(0, 196, 1280, 40, 0xe6b87d, 1).setOrigin(0);
    s.add.rectangle(700, 196, 44, 524, 0xe6b87d, 1).setOrigin(0);
    s.add.rectangle(0, 640, 1280, 80, 0xe6b87d, 1).setOrigin(0);
    // autumn foliage border
    const g = s.add.graphics();
    const cols = [0xd97724, 0xc0392b, 0xe67e22, 0xb3541e];
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const tree = (x, y, r) => {
      g.fillStyle(0x6d4c1e, 1); g.fillRect(x - 3, y, 6, 12);
      g.fillStyle(cols[Math.floor(rnd() * 4)], 1); g.fillCircle(x, y - r * 0.4, r);
      g.fillStyle(cols[Math.floor(rnd() * 4)], 0.85); g.fillCircle(x - r * 0.55, y, r * 0.62); g.fillCircle(x + r * 0.55, y, r * 0.62);
    };
    for (let x = 26; x < 1280; x += 52) if (x < 330 || x > 950) tree(x, 716, 15 + rnd() * 8);
    for (let x = 14; x < 1280; x += 64) if (rnd() > 0.4) tree(x, 14, 10 + rnd() * 6);
    // buildings (textures carry their own margins)
    s.add.image(HOUSE.x - 12, HOUSE.y - 52, 'house').setOrigin(0).setDepth(3);
    s.add.image(STALL.x - 8, STALL.y, 'stall').setOrigin(0).setDepth(3);
    s.add.image(BIN.x - 6, BIN.y, 'bin').setOrigin(0).setDepth(3);
    s.add.image(COOP.x - 8, COOP.y - 30, 'coop').setOrigin(0).setDepth(3);
    s.add.image(COOP.x + 42, COOP.y + 60, 'hen').setDepth(4);
    s.add.image(COOP.x + 96, COOP.y + 86, 'hen').setDepth(4);
    this.binTally = s.add.text(BIN.x + BIN.w / 2, BIN.y - 16, '', { fontFamily: 'Georgia, serif', fontSize: '15px', fontStyle: 'bold', color: '#ffe66d', stroke: 'rgba(40,20,0,0.85)', strokeThickness: 4 }).setOrigin(0.5).setDepth(20);
  }

  buildTiles() {
    this.tileViews = [];
    for (let r = 0; r < GRID.rows; r++) {
      const row = [];
      for (let c = 0; c < GRID.cols; c++) {
        const x = GRID.x + c * (GRID.tile + GRID.gap), y = GRID.y + r * (GRID.tile + GRID.gap);
        const soil = this.add.image(x, y, 'tile-grass-a').setOrigin(0).setDepth(2);
        const crop = this.add.image(tileCX(c), tileCY(r) + 6, 'crop-turnip-0').setDepth(5).setVisible(false);
        const spr = this.add.image(tileCX(c), tileCY(r), 'sprinkler').setDepth(6).setVisible(false);
        row.push({ soil, crop, spr, stage: -2, base: '' });
      }
      this.tileViews.push(row);
    }
    this.selector = this.add.rectangle(0, 0, GRID.tile + 6, GRID.tile + 6, 0xffffff, 0)
      .setStrokeStyle(3, 0xffe66d, 1).setDepth(15);
  }

  buildActors() {
    const s = this;
    this.farmer = s.physics.add.sprite(this.run.player.x, this.run.player.y, 'farmer-down').setDepth(10);
    this.farmer.body.setSize(26, 20); this.farmer.body.setOffset(11, 46);
    this.farmer.setCollideWorldBounds(true);
    this.toolImg = s.add.image(0, 0, 'tool-hoe').setDepth(11);
    this.dogImg = s.add.image(this.run.dog.x, this.run.dog.y, 'dog').setDepth(9);
    this.bubble = s.add.container(0, 0).setDepth(30).setVisible(false);
    const bb = s.add.rectangle(0, 0, 64, 26, 0xffffff, 0.95);
    const bt = s.add.text(0, 0, 'Woof!', { fontFamily: 'Georgia, serif', fontSize: '13px', fontStyle: 'bold', color: '#5c3a21' }).setOrigin(0.5);
    this.bubble.add([bb, bt]);
    this.bubbleT = 0;
    this.eggSprites = new Map();
  }

  buildButtons() {
    const s = this;
    const mkBtn = (x, y, w, label, cb) => {
      const b = s.add.rectangle(x, y, w, 34, 0x462a0e, 0.92).setDepth(45).setInteractive({ useHandCursor: true });
      const t = s.add.text(x, y, label, { fontFamily: 'Georgia, serif', fontSize: '14.5px', fontStyle: 'bold', color: '#ffe66d' }).setOrigin(0.5).setDepth(46);
      b.on('pointerdown', (p, lx, ly, ev) => { ev.stopPropagation(); cb(); });
      return [b, t];
    };
    mkBtn(HOUSE.x + HOUSE.w / 2, HOUSE.y + HOUSE.h + 20, 168, '💤 SLEEP — END DAY', () => this.sleep());
    mkBtn(STALL.x + STALL.w / 2, STALL.y + STALL.h + 22, 252, "🛒 ZACK'S UPGRADES [TAB]", () => this.openShop());
  }

  buildInput() {
    const s = this;
    s.input.keyboard.addCapture(['TAB', 'SPACE', 'UP', 'DOWN', 'LEFT', 'RIGHT', 'W', 'A', 'S', 'D', 'R']);
    this.keys = s.input.keyboard.addKeys({
      up: 'W', down: 'S', left: 'A', right: 'D',
      up2: 'UP', down2: 'DOWN', left2: 'LEFT', right2: 'RIGHT',
      shift: 'SHIFT', space: 'SPACE'
    });
    s.input.keyboard.on('keydown', e => {
      AudioSynth.init();
      if (e.code.startsWith('Digit')) {
        const n = +e.code.slice(5);
        if (n >= 1 && n <= HOTBAR.length) this.onHotbar(n - 1);
      } else if (e.code === 'KeyR') this.quickHarvest();
      else if (e.code === 'Tab') { e.preventDefault(); this.openShop(); }
      else if (e.code === 'KeyM') AudioSynth.muted = !AudioSynth.muted;
    });
    s.input.on('pointerdown', p => {
      AudioSynth.init();
      if (this.frozen) return;
      const tt = R.tileAt(this.run, p.worldX, p.worldY);
      if (tt) { this.faceTile(tt); this.doAction(tt); }
    });
  }

  onHotbar(i) {
    const slot = HOTBAR[i];
    if (slot.tool === 'special' && this.run.tool === 'special') {
      this.run.specialMode = this.run.specialMode === 'sprinkler' ? 'fertilizer' : 'sprinkler';
      AudioSynth.pop();
    } else this.run.tool = slot.tool;
    this.hud.cache.tool = null; // force hotbar refresh
  }

  faceTile(tt) {
    const p = this.run.player, dx = tileCX(tt.c) - p.x, dy = tileCY(tt.r) - p.y;
    if (Math.abs(dx) > Math.abs(dy)) p.dir = dx < 0 ? 'left' : 'right';
    else p.dir = dy < 0 ? 'up' : 'down';
  }

  doAction(tt) {
    if (this.frozen || !tt) return;
    R.actOn(this.run, tt);
    this.swingT = 0.18;
    this.drainFx();
  }

  quickHarvest() {
    if (this.frozen) return;
    R.quickHarvest(this.run, R.frontTile(this.run));
    this.swingT = 0.18;
    this.drainFx();
  }

  openShop() {
    if (this.frozen || this.run.over) return;
    AudioSynth.init();
    this.scene.launch('shop', { run: this.run });
    this.scene.pause();
  }

  sleep() {
    if (this.frozen || this.run.over) return;
    if (this.run.basket.length) {
      this.feedback.floaters.spawn(this.run.player.x, this.run.player.y - 50, 'SHIP YOUR BASKET FIRST!', '#ff9d9d', 16);
      AudioSynth.error();
      return;
    }
    R.endDay(this.run);
    this.drainFx();
  }

  drainFx() {
    const hooks = {
      onShip: ev => this.startShip(ev),
      onBark: () => { this.bubbleT = 1.15; },
      onHarvest: () => {}
    };
    for (const ev of R.drainEvents(this.run)) {
      this.feedback.handle(ev, hooks);
      if (ev.kind === 'morning') this.hud.showDealBanner(this.run);
      if (ev.kind === 'dayEnd') {
        this.time.delayedCall(950, () => this.scene.start('end', { run: this.run, last: ev.last }));
      }
    }
  }

  startShip(ev) {
    const bx = BIN.x + BIN.w / 2, by = BIN.y + 10;
    ev.items.forEach((item, i) => {
      const img = this.add.image(bx, by, 'produce-' + item.type).setDepth(35).setScale(0.6);
      this.flyers.push({ img, item, t: -i * 0.09, dur: 0.55 + i * 0.02 });
    });
    this.shipPending = { total: ev.total, left: ev.items.length };
  }

  updateShip(dt) {
    if (!this.flyers.length) return;
    const tx = 1218, ty = 40;
    for (let i = this.flyers.length - 1; i >= 0; i--) {
      const f = this.flyers[i];
      f.t += dt / f.dur;
      if (f.t < 0) continue;
      const t = Math.min(1, f.t), e = 1 - Math.pow(1 - t, 3);
      const sx = BIN.x + BIN.w / 2, sy = BIN.y + 10;
      f.img.x = sx + (tx - sx) * e;
      f.img.y = sy + (ty - sy) * e - Math.sin(t * Math.PI) * 90;
      f.img.setScale(0.6 + 0.5 * t);
      if (t >= 1) {
        R.creditShipped(this.run, f.item);
        AudioSynth.coin();
        f.img.destroy();
        this.flyers.splice(i, 1);
        if (this.shipPending && --this.shipPending.left <= 0) {
          this.feedback.shipped(this.shipPending.total, tx, ty + 26);
          this.shipPending = null;
        }
      }
    }
  }

  syncTiles(time) {
    for (let r = 0; r < GRID.rows; r++) for (let c = 0; c < GRID.cols; c++) {
      const tile = this.run.tiles[r][c], v = this.tileViews[r][c];
      const base = tile.sprinkler ? 'tile-soil-wet' : !tile.tilled ? ((c + r) % 2 ? 'tile-grass-b' : 'tile-grass-a') : tile.watered ? 'tile-soil-wet' : 'tile-soil';
      if (v.base !== base) { v.base = base; v.soil.setTexture(base); }
      v.spr.setVisible(tile.sprinkler);
      const st = tile.crop ? R.cropStage(tile) : -1;
      if (st !== v.stage) {
        const wasRipe = v.stage === 3;
        v.stage = st;
        if (st < 0) v.crop.setVisible(false);
        else v.crop.setVisible(true).setTexture('crop-' + tile.crop.type + '-' + st);
      }
      if (st === 3) v.crop.setScale(1 + Math.sin(time / 300 + (c * 7 + r * 13)) * 0.05);
      else if (st >= 0 && v.stage === st) v.crop.setScale(1);
    }
  }

  syncEggs() {
    const seen = new Set();
    for (const e of this.run.eggs) {
      seen.add(e.id);
      if (!this.eggSprites.has(e.id)) {
        const img = this.add.image(e.x, e.y, e.golden ? 'egg-gold' : 'egg').setDepth(6);
        this.tweens.add({ targets: img, y: e.y - 4, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.eggSprites.set(e.id, img);
      }
    }
    for (const [id, img] of this.eggSprites) if (!seen.has(id)) { img.destroy(); this.eggSprites.delete(id); }
  }

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    this.feedback.shake.update(dt);
    if (this.frozen) {
      this.syncTiles(time); this.hud.refresh(this.run);
      const ft = R.frontTile(this.run);
      if (ft) this.selector.setPosition(tileCX(ft.c), tileCY(ft.r));
      return;
    }
    const run = this.run, body = this.farmer.body;
    // --- movement through the Arcade body (velocity, never teleports)
    let dx = 0, dy = 0;
    if (!this.feedback.hitStop.active) {
      if (this.keys.left.isDown || this.keys.left2.isDown) dx -= 1;
      if (this.keys.right.isDown || this.keys.right2.isDown) dx += 1;
      if (this.keys.up.isDown || this.keys.up2.isDown) dy -= 1;
      if (this.keys.down.isDown || this.keys.down2.isDown) dy += 1;
    }
    this.dashCd -= dt;
    if (this.keys.shift.isDown && this.dashCd <= 0 && (dx || dy)) { this.dashT = 0.22; this.dashCd = this.run.upgrades.boots >= 2 ? 0.84 : 1.2; AudioSynth.whoosh(); }
    this.dashT -= dt;
    const speed = 208 * R.speedMul(run) * (this.dashT > 0 ? 1.9 : 1);
    const len = Math.hypot(dx, dy) || 1;
    body.setVelocity(dx / len * speed * (dx || dy ? 1 : 0), dy / len * speed * (dx || dy ? 1 : 0));
    if (dx || dy) {
      run.player.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      if (this.dashT > 0) this.feedback.burst('dust', 1, this.farmer.x, this.farmer.y + 22);
    }
    run.player.x = clamp(this.farmer.x, 26, 1254);
    run.player.y = clamp(this.farmer.y, 148, 692);
    this.farmer.x = run.player.x; this.farmer.y = run.player.y;
    this.registry.set('playerX', run.player.x); this.registry.set('playerY', run.player.y);
    // facing + bob + tool
    const moving = !!(dx || dy);
    this.farmer.setTexture(run.player.dir === 'up' ? 'farmer-up' : run.player.dir === 'down' ? 'farmer-down' : 'farmer-side');
    this.farmer.setFlipX(run.player.dir === 'left');
    this.farmer.setScale(1, moving ? 1 + Math.sin(time / 90) * 0.022 : 1);
    this.swingT = Math.max(0, this.swingT - dt);
    const swing = this.swingT > 0 ? Math.sin((0.18 - this.swingT) / 0.18 * Math.PI) : 0;
    const dirOff = { down: [16, 16], up: [-16, 10], left: [-20, 14], right: [20, 14] }[run.player.dir];
    this.toolImg.setTexture(this.hud.toolIconKey(run, { tool: run.tool }));
    this.toolImg.setPosition(this.farmer.x + dirOff[0], this.farmer.y + dirOff[1] - swing * 7);
    this.toolImg.setRotation(-0.5 + swing * 1.15);
    this.toolImg.setFlipX(run.player.dir === 'left');
    // --- simulation
    if (!this.feedback.hitStop.active) R.step(run, dt);
    this.drainFx();
    this.updateShip(dt);
    // dog + bark bubble
    this.dogImg.setPosition(run.dog.x, run.dog.y + Math.sin(time / 160) * 1.4);
    this.dogImg.setFlipX(run.dog.face < 0);
    this.bubbleT = Math.max(0, this.bubbleT - dt);
    this.bubble.setVisible(this.bubbleT > 0);
    if (this.bubbleT > 0) this.bubble.setPosition(run.dog.x + 6, run.dog.y - 36);
    // selector + bin tally
    const ft = R.frontTile(run);
    if (ft) { this.selector.setVisible(true); this.selector.setPosition(tileCX(ft.c), tileCY(ft.r)); }
    else this.selector.setVisible(false);
    const basketVal = run.basket.reduce((sum, b) => sum + b.value, 0);
    this.binTally.setText(run.basket.length ? '🧺 ' + run.basket.length + ' = ' + basketVal.toLocaleString('en-US') + 'g' : '');
    if (this.keys.space.isDown && !this.spaceHeld) { this.spaceHeld = true; this.doAction(R.frontTile(run)); }
    if (!this.keys.space.isDown) this.spaceHeld = false;
    this.syncTiles(time);
    this.syncEggs();
    this.hud.refresh(run);
  }

  // ---------- screenshot staging ----------
  stageShot(mode) {
    const run = this.run;
    if (mode === 'end') {
      run.day = 7; run.totalEarned = 17480; run.gold = 17630; run.shippedTotal = 64; run.bestCombo = 9;
      this.scene.start('end', { run, last: true });
      return;
    }
    // 'play' and 'shop' share the Day-3 tableau
    run.day = 3; run.deal = 'corn'; run.gold = 1280; run.totalEarned = 4210;
    run.dayTime = 34; run.combo = 4; run.comboTimer = 1.2;
    const put = (c, r, type, frac, watered = true) => {
      const t = run.tiles[r][c];
      t.tilled = true; t.watered = watered;
      t.crop = { type, t: CROPS[type].grow * frac, need: CROPS[type].grow, regrown: false, sprinklerFed: false };
    };
    put(0, 0, 'turnip', 1); put(1, 0, 'turnip', 0.45); put(2, 0, 'corn', 1); put(3, 0, 'pepper', 0.7);
    put(0, 1, 'corn', 0.15); put(1, 1, 'pumpkin', 1); put(4, 1, 'turnip', 0.1);
    put(2, 2, 'pepper', 1); put(3, 2, 'corn', 0.5);
    run.tiles[4][5].sprinkler = true; run.tiles[4][5].tilled = true; run.tiles[4][5].watered = true;
    run.tiles[3][5].tilled = true; run.tiles[3][5].watered = true;
    run.basket = [
      { type: 'corn', value: 210 }, { type: 'corn', value: 210 }, { type: 'turnip', value: 130 },
      { type: 'pepper', value: 315 }, { type: 'turnip', value: 125 }
    ];
    run.tool = 'can';
    run.player.x = tileCX(1); run.player.y = tileCY(0) + 55; run.player.dir = 'up';
    this.farmer.setPosition(run.player.x, run.player.y);
    this.farmer.setTexture('farmer-up');
    this.toolImg.setTexture('tool-can');
    this.toolImg.setPosition(run.player.x - 16, run.player.y + 3);
    this.toolImg.setRotation(0.35);
    this.bubble.setVisible(true);
    this.bubble.setPosition(run.dog.x + 6, run.dog.y - 36);
    run.dog.x = 1060; run.dog.y = 380; run.dog.face = -1;
    this.dogImg.setPosition(run.dog.x, run.dog.y);
    this.bubbleT = 99;
    run.upgrades.coop = true;
    run.eggs = [
      { id: 's1', x: COOP.x + 40, y: COOP.y + COOP.h + 26, golden: false },
      { id: 's2', x: COOP.x + 110, y: COOP.y + COOP.h + 34, golden: false },
      { id: 's3', x: COOP.x + 126, y: COOP.y + COOP.h + 22, golden: true }
    ];
    this.swingT = 0.09;
    this.bubble.setVisible(true);
    this.bubble.setPosition(run.dog.x + 6, run.dog.y - 36);
    this.binTally.setText('🧺 5 = 990g');
    this.syncTiles(0); this.syncEggs(); this.hud.refresh(run);
    if (mode === 'shop') {
      this.frozen = true;
      this.scene.launch('shop', { run });
      this.scene.pause();
    } else this.frozen = true;
  }
}
