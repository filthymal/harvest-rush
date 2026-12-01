// fx.js — the game-feel layer, bound to Phaser. Feedback sells the
// action: every rules event fires a small bundle (sound + particles +
// camera) from ONE place, scaled by tier (game-feel skill):
//   small  trauma 0.10-0.20, no hit-stop,   0-4 particles
//   medium trauma 0.30-0.50, 0.04-0.06s stop, 6-12 particles
//   large  trauma 0.70-1.00, 0.10-0.15s stop, 20-40 particles + pop
// Shake moves only the camera offset; hit-stop scales time and always
// restores in real time, newest call wins.
import { tileCX, tileCY, CROPS } from './config.js';

export class TraumaShake {
  constructor(camera, strength = 1) {
    this.camera = camera; this.trauma = 0; this.t = 0;
    this.decay = 1.4; this.maxOffset = 13; this.maxRoll = 0.012; this.strength = strength;
  }
  add(amount) { this.trauma = Math.min(1, this.trauma + amount); }
  update(dtReal) {
    if (this.trauma <= 0) { this.camera.setScroll(0, 0); return; }
    this.trauma = Math.max(0, this.trauma - this.decay * dtReal);
    const shake = this.trauma * this.trauma * this.strength;
    this.t += dtReal * 30;
    const x = this.maxOffset * shake * Math.sin(this.t * 1.7);
    const y = this.maxOffset * 0.7 * shake * Math.sin(this.t * 2.3);
    this.camera.setScroll(x, y);
    if (this.trauma === 0) this.camera.setScroll(0, 0);
  }
}

// Hit-stop measured in real time: the scene skips its simulation step
// while `active`, so the freeze can never leak into timers or tweens,
// and a newer trigger simply extends the deadline (newest call wins).
export class HitStop {
  constructor() { this.until = 0; }
  trigger(seconds) { this.until = Math.max(this.until, performance.now() + seconds * 1000); }
  get active() { return performance.now() < this.until; }
}

export class Floaters {
  constructor(scene) { this.scene = scene; this.pool = []; }
  spawn(x, y, msg, color = '#ffffff', size = 18) {
    let t = this.pool.find(o => !o.active);
    if (!t) {
      if (this.pool.length >= 14) return;
      t = this.scene.add.text(0, 0, '', { fontFamily: 'Georgia, serif', fontStyle: 'bold', stroke: 'rgba(40,20,0,0.8)', strokeThickness: 4 }).setOrigin(0.5).setDepth(90);
      this.pool.push(t);
    }
    t.setText(msg).setFontSize(size).setColor(color).setPosition(x, y).setAlpha(1).setScale(0.6).setActive(true).setVisible(true);
    this.scene.tweens.add({ targets: t, scale: 1, duration: 140, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: t, y: y - 48, alpha: 0, duration: 1050, ease: 'Cubic.easeOut', onComplete: () => t.setActive(false).setVisible(false) });
  }
}

export class Feedback {
  constructor(scene, audio, emitters, floaters) {
    this.scene = scene; this.audio = audio; this.emitters = emitters; this.floaters = floaters;
    this.shake = new TraumaShake(scene.cameras.main);
    this.hitStop = new HitStop();
  }
  burst(name, n, x, y) { const e = this.emitters[name]; if (e) e.explode(n, x, y); }
  handle(ev, hooks = {}) {
    const cx = ev.c !== undefined ? tileCX(ev.c) : ev.x || 0;
    const cy = ev.r !== undefined ? tileCY(ev.r) : ev.y || 0;
    switch (ev.kind) {
      case 'till':
        this.audio.thud(); this.burst('dust', 6, cx, cy + 14); break;
      case 'plant':
        this.audio.pop(); this.burst('spark', 4, cx, cy); break;
      case 'water':
        this.audio.splash(); this.burst('drop', 10, cx, cy); break;
      case 'spray':
        this.burst('drop', 7, cx, cy - 8); break;
      case 'ripe':
        this.audio.ripe(); this.burst('spark', 5, cx, cy - 6); break;
      case 'harvest': {
        this.audio.harvest(ev.combo);
        this.burst('spark', ev.tier === 'large' ? 16 : ev.tier === 'medium' ? 10 : 5, cx, cy);
        const label = '+' + ev.value + 'g' + (ev.mult > 1 ? ' COMBO x' + ev.mult + '!' : '');
        this.floaters.spawn(cx, cy - 28, label, ev.mult > 1 ? '#ffe66d' : '#ffffff', ev.mult > 1 ? 21 : 16);
        this.shake.add(ev.tier === 'large' ? 0.34 : ev.tier === 'medium' ? 0.2 : 0.08);
        if (ev.tier === 'large') this.hitStop.trigger(0.05);
        if (hooks.onHarvest) hooks.onHarvest(ev);
        break;
      }
      case 'ship':
        this.audio.whoosh(); if (hooks.onShip) hooks.onShip(ev); break;
      case 'egg':
        this.audio.coin(); this.burst('spark', 5, ev.x, ev.y);
        this.floaters.spawn(ev.x, ev.y - 20, '+' + ev.value + 'g EGG', ev.golden ? '#ffd700' : '#ffffff', 15);
        break;
      case 'treasure':
        this.audio.coin(); this.burst('spark', 12, ev.x, ev.y);
        this.floaters.spawn(ev.x, ev.y - 30, 'TREASURE +' + ev.value + 'g!', '#ffd700', 17);
        this.shake.add(0.15);
        break;
      case 'bark':
        this.audio.bark(); this.burst('dust', 6, ev.x, ev.y + 10);
        if (hooks.onBark) hooks.onBark(ev);
        break;
      case 'buy': this.audio.buy(); break;
      case 'espresso': this.audio.buy(); break;
      case 'place': this.audio.pop(); this.burst('drop', 8, cx, cy); break;
      case 'fertilize':
        this.audio.pop(); this.burst('spark', 12, cx, cy);
        this.floaters.spawn(cx, cy - 24, 'FERTILIZED!', '#ffd700', 15);
        break;
      case 'denied':
        this.audio.error();
        if (ev.msg) this.floaters.spawn(cx || this.scene.scale.width / 2, cy ? cy - 22 : 120, ev.msg, '#ff9d9d', 14);
        break;
      case 'tired':
        this.audio.error();
        this.floaters.spawn(this.scene.registry.get('playerX') || 480, (this.scene.registry.get('playerY') || 600) - 46, 'TOO TIRED!', '#ff9d9d', 16);
        break;
      case 'morning': this.audio.rooster(); break;
      case 'dayEnd': this.audio.register(); this.shake.add(0.2); break;
    }
  }
  shipped(total, x, y) {
    this.audio.register();
    this.floaters.spawn(x, y, '+' + total + 'g SHIPPED!', '#ffe66d', 24);
    this.shake.add(0.4);
    this.hitStop.trigger(0.06);
  }
}
export { CROPS };
