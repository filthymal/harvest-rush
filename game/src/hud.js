// hud.js — every readout lives here, anchored to the screen edges
// (game-ui-ux: one scaling policy, corners anchored, critical UI inside
// the safe area). The HUD is refreshed by diffing the rules state, so
// text and bars only change when their value does.
import { CROPS, HOTBAR, DAY_SECONDS, TOTAL_DAYS, BOUNTY_GOAL } from './config.js';
import { AudioSynth } from './audio.js';

const FONT = 'Georgia, serif';
const PANEL = 0x2e1a08;
const GOLD = '#ffe66d';

export class HUD {
  constructor(scene) {
    this.scene = scene;
    this.cache = {};
    const s = scene, D = 60;
    const panel = (x, y, w, h) => s.add.rectangle(x, y, w, h, PANEL, 0.82).setOrigin(0).setDepth(D);
    // left: day + season calendar + clock + stamina
    panel(14, 14, 252, 84);
    this.clockGfx = s.add.graphics().setDepth(D + 1);
    this.dayText = s.add.text(92, 36, '', { fontFamily: FONT, fontSize: '19px', fontStyle: 'bold', color: '#ffffff' }).setDepth(D + 1).setOrigin(0, 0.5);
    s.add.text(92, 58, '🍂 AUTUMN RUSH', { fontFamily: FONT, fontSize: '12px', color: '#ffd9a0' }).setDepth(D + 1).setOrigin(0, 0.5);
    s.add.rectangle(92, 70, 160, 12, 0x000000, 0.5).setOrigin(0).setDepth(D + 1);
    this.staminaBar = s.add.rectangle(92, 70, 160, 12, 0x7ed957, 1).setOrigin(0).setDepth(D + 2);
    this.staminaText = s.add.text(256, 77, '', { fontFamily: FONT, fontSize: '11px', fontStyle: 'bold', color: '#ffffff', stroke: 'rgba(0,0,0,0.45)', strokeThickness: 2 }).setDepth(D + 3).setOrigin(1, 0.5);
    // center: bounty progress
    panel(386, 14, 508, 80);
    this.bountyText = s.add.text(640, 34, '', { fontFamily: FONT, fontSize: '15.5px', fontStyle: 'bold', color: GOLD }).setDepth(D + 1).setOrigin(0.5);
    s.add.rectangle(406, 48, 468, 14, 0x000000, 0.5).setOrigin(0).setDepth(D + 1);
    this.bountyBar = s.add.rectangle(406, 48, 0, 14, 0xf5b921, 1).setOrigin(0).setDepth(D + 2);
    this.markers = [[10000, '🥉 10k'], [15000, '🥈 15k'], [25000, '🥇 25k']].map(([v, label]) => {
      const mx = 406 + 468 * v / 25000;
      s.add.rectangle(mx, 55, 2, 20, 0xffffff, 1).setDepth(D + 2);
      return { v, text: s.add.text(mx, 76, label, { fontFamily: FONT, fontSize: '11.5px', color: '#d9c9a8' }).setDepth(D + 1).setOrigin(0.5) };
    });
    // right: gold + deal + mute
    panel(1010, 14, 256, 40);
    this.goldText = s.add.text(1252, 35, '', { fontFamily: FONT, fontSize: '20px', fontStyle: 'bold', color: GOLD }).setDepth(D + 1).setOrigin(1, 0.5);
    panel(1010, 60, 256, 32);
    this.dealText = s.add.text(1138, 77, '', { fontFamily: FONT, fontSize: '13.5px', fontStyle: 'bold', color: '#aee9ff' }).setDepth(D + 1).setOrigin(0.5);
    this.muteBtn = s.add.rectangle(1228, 96, 38, 30, PANEL, 0.82).setOrigin(0).setDepth(D).setInteractive({ useHandCursor: true });
    this.muteText = s.add.text(1247, 112, '🔊', { fontSize: '16px' }).setDepth(D + 1).setOrigin(0.5);
    this.muteBtn.on('pointerdown', () => { AudioSynth.muted = !AudioSynth.muted; this.muteText.setText(AudioSynth.muted ? '🔇' : '🔊'); });
    // combo meter
    this.comboText = s.add.text(640, 116, '', { fontFamily: FONT, fontSize: '25px', fontStyle: 'bold', color: GOLD }).setDepth(D + 1).setOrigin(0.5).setVisible(false);
    s.add.rectangle(578, 132, 124, 7, 0x000000, 0.45).setOrigin(0).setDepth(D).setVisible(false);
    this.comboBarBg = this.scene.children.list[this.scene.children.list.length - 1];
    this.comboBar = s.add.rectangle(578, 132, 0, 7, 0xff9f43, 1).setOrigin(0).setDepth(D + 1).setVisible(false);
    // deal banner
    this.banner = s.add.container(640, 186).setDepth(85).setVisible(false);
    const bb = s.add.rectangle(0, 0, 600, 76, 0xf5e6c8, 1).setStrokeStyle(3, 0x8a5a2b, 1);
    this.bannerTitle = s.add.text(0, -12, '', { fontFamily: FONT, fontSize: '20px', fontStyle: 'bold', color: '#5c3a21' }).setOrigin(0.5);
    this.bannerSub = s.add.text(0, 16, '', { fontFamily: FONT, fontSize: '16.5px', color: '#a03d2a' }).setOrigin(0.5);
    this.banner.add([bb, this.bannerTitle, this.bannerSub]);
    // hotbar
    this.buildHotbar();
    // basket chip
    panel(986, 654, 158, 56);
    this.basketText = s.add.text(1000, 673, '', { fontFamily: FONT, fontSize: '15px', fontStyle: 'bold', color: '#ffffff' }).setDepth(D + 1).setOrigin(0, 0.5);
    this.basketVal = s.add.text(1132, 673, '', { fontFamily: FONT, fontSize: '14px', fontStyle: 'bold', color: GOLD }).setDepth(D + 1).setOrigin(1, 0.5);
    s.add.text(1065, 698, 'walk to bin to ship', { fontFamily: FONT, fontSize: '10px', color: '#d9c9a8' }).setDepth(D + 1).setOrigin(0.5);
  }
  buildHotbar() {
    const s = this.scene, D = 60;
    const sw = 74, gap = 8, total = HOTBAR.length * sw + (HOTBAR.length - 1) * gap;
    const x0 = (1280 - total) / 2;
    s.add.rectangle(x0 - 10, 646, total + 20, 68, 0x462a0e, 0.92).setOrigin(0).setDepth(D);
    this.slots = HOTBAR.map((slot, i) => {
      const x = x0 + i * (sw + gap), y = 654;
      const bg = s.add.rectangle(x, y, sw, 56, 0x6d4c1e, 1).setOrigin(0).setDepth(D + 1).setInteractive({ useHandCursor: true });
      const key = s.add.text(x + 11, y + 11, slot.key, { fontFamily: FONT, fontSize: '11px', color: '#ffffff', backgroundColor: 'rgba(0,0,0,0.45)', padding: { x: 3, y: 1 } }).setDepth(D + 2).setOrigin(0.5);
      const iconKey = slot.tool === 'special' ? 'tool-sprinkler' : (slot.tool === 'hoe' || slot.tool === 'can' || slot.tool === 'scythe') ? 'tool-' + slot.tool : 'tool-bag-' + slot.tool;
      const icon = s.add.image(x + sw / 2, y + 21, iconKey).setDepth(D + 2).setScale(0.95);
      const sub = s.add.text(x + sw / 2, y + 45, '', { fontFamily: FONT, fontSize: '10.5px', color: '#ffe9b0' }).setDepth(D + 2).setOrigin(0.5);
      bg.on('pointerdown', () => this.scene.onHotbar(i));
      return { slot, bg, icon, sub, x, y, sw };
    });
  }
  toolIconKey(state, slot) {
    if (slot.tool === 'special') return state.specialMode === 'sprinkler' ? 'tool-sprinkler' : 'tool-fertilizer';
    if (slot.tool === 'scythe' && state.upgrades.scythe) return 'tool-scythe-gold';
    if (slot.tool === 'hoe' || slot.tool === 'can' || slot.tool === 'scythe') return 'tool-' + slot.tool;
    return 'tool-bag-' + slot.tool;
  }
  showDealBanner(state) {
    this.bannerTitle.setText('🌅 DAY ' + state.day + " — ZACK'S DAILY DEAL");
    this.bannerSub.setText(CROPS[state.deal].name + ' sells for 1.5x gold today!');
    this.banner.setVisible(true).setAlpha(0).setScale(0.92);
    this.scene.tweens.add({ targets: this.banner, alpha: 1, scale: 1, duration: 220, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: this.banner, alpha: 0, delay: 2700, duration: 450, onComplete: () => this.banner.setVisible(false) });
  }
  refresh(state) {
    const c = this.cache;
    const set = (k, v, fn) => { if (c[k] !== v) { c[k] = v; fn(v); } };
    set('day', state.day, v => this.dayText.setText('DAY ' + v + ' / ' + TOTAL_DAYS));
    set('gold', state.gold, v => this.goldText.setText('🪙 ' + Math.floor(v).toLocaleString('en-US') + 'g'));
    set('deal', state.deal, v => this.dealText.setText('⭐ DEAL: ' + CROPS[v].name.toUpperCase() + ' 1.5x'));
    set('earned', state.totalEarned, v => {
      this.bountyText.setText('🎯 BOUNTY GOAL: ' + BOUNTY_GOAL.toLocaleString('en-US') + 'g   •   earned ' + Math.floor(v).toLocaleString('en-US') + 'g');
      this.bountyBar.width = 468 * Math.min(1, v / 25000);
      this.markers.forEach(m => m.text.setColor(v >= m.v ? '#ffe66d' : '#d9c9a8'));
    });
    const sp = Math.ceil(state.stamina);
    set('stam', sp, v => {
      this.staminaText.setText(v + '');
      this.staminaBar.width = 160 * Math.max(0, v / state.staminaMax);
      this.staminaBar.fillColor = v > 35 ? 0x7ed957 : v > 15 ? 0xf7d038 : 0xff5e57;
    });
    const basketVal = state.basket.reduce((sum, b) => sum + b.value, 0);
    set('basket', state.basket.length + ':' + basketVal, () => {
      this.basketText.setText('🧺 x' + state.basket.length);
      this.basketVal.setText(basketVal.toLocaleString('en-US') + 'g');
    });
    set('tool', state.tool + state.specialMode + (state.upgrades.scythe ? 'g' : ''), () => {
      this.slots.forEach(({ slot, bg, icon, sub }) => {
        const sel = state.tool === slot.tool;
        bg.fillColor = sel ? 0x9c6b30 : 0x6d4c1e;
        bg.setStrokeStyle(sel ? 3 : 1.5, sel ? 0xffe66d : 0x000000, sel ? 1 : 0.4);
        icon.setTexture(this.toolIconKey(state, slot));
        sub.setText(CROPS[slot.tool] ? CROPS[slot.tool].cost + 'g'
          : slot.tool === 'special' ? (state.specialMode === 'sprinkler' ? 'Spr x' + state.sprinklersOwned : 'Fert x' + state.fertilizer)
          : slot.tool === 'scythe' && state.upgrades.scythe ? 'GOLD 3x3' : slot.label);
      });
    });
    // combo meter (per-frame values, cheap sets)
    const showCombo = state.combo >= 2 && state.comboTimer > 0;
    this.comboText.setVisible(showCombo);
    this.comboBar.setVisible(showCombo); this.comboBarBg.setVisible(showCombo);
    if (showCombo) {
      this.comboText.setText('🔥 COMBO x' + Math.min(state.combo, 10));
      this.comboBar.width = 124 * state.comboTimer / 1.8;
    }
    // clock dial: redrawn only when the second changes
    const sec = Math.ceil(state.dayTime);
    if (c.clockSec !== sec) {
      c.clockSec = sec;
      const g = this.clockGfx; g.clear();
      const frac = 1 - state.dayTime / DAY_SECONDS;
      g.fillStyle(0x87b5d9, 1); g.fillCircle(54, 56, 27);
      g.fillStyle(0x2c3e70, 1); g.slice(54, 56, 27, Math.PI * 0.5, Math.PI * 1.5, false); g.fillPath();
      g.lineStyle(3, state.dayTime < 10 ? 0xff5e57 : 0xffe66d, 1);
      g.beginPath(); g.arc(54, 56, 27, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2); g.strokePath();
      const a = -Math.PI / 2 + frac * Math.PI * 2;
      g.fillStyle(frac < 0.55 ? 0xffd94d : 0xe8ecf5, 1);
      g.fillCircle(54 + Math.cos(a) * 19, 56 + Math.sin(a) * 19, 6.4);
    }
  }
}
