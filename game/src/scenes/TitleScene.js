// TitleScene — the menu screen: banner, the 3-step pitch, the bounty
// board, and the START button. Pure presentation; starts 'game'.
import { BOUNTY_GOAL } from '../config.js';
import { AudioSynth } from '../audio.js';

const FONT = 'Georgia, serif';

export class TitleScene extends Phaser.Scene {
  constructor() { super('title'); }
  create() {
    const s = this;
    // mini farm backdrop
    s.add.rectangle(0, 0, 1280, 720, 0x8ba848, 1).setOrigin(0);
    s.add.image(120, 92, 'house').setOrigin(0);
    s.add.image(720, 228, 'bin').setOrigin(0);
    s.add.image(966, 48, 'stall').setOrigin(0);
    s.add.image(590, 560, 'crop-pumpkin-3').setScale(1.4);
    s.add.image(680, 580, 'crop-corn-3').setScale(1.3);
    s.add.image(520, 590, 'crop-turnip-3').setScale(1.25);
    // banner
    s.add.rectangle(640, 128, 880, 128, 0x462a0e, 0.95).setStrokeStyle(4, 0xf5b921, 1);
    s.add.text(640, 96, '🌾 HARVEST RUSH 🌾', { fontFamily: FONT, fontSize: '52px', fontStyle: 'bold', color: '#ffe66d', stroke: 'rgba(60,30,0,0.9)', strokeThickness: 6 }).setOrigin(0.5);
    s.add.text(640, 152, '7-DAY BOUNTY', { fontFamily: FONT, fontSize: '30px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
    // how it plays
    const steps = [
      ['1. PLANT', 'Till, sow & water fast crops — ripe in 8-18s'],
      ['2. COMBO', 'Chain harvests inside 1.8s for up to x10 gold'],
      ['3. SHIP IT', 'Fill the basket, walk to the bin, get paid']
    ];
    steps.forEach(([h, b], i) => {
      const x = 248 + i * 392;
      s.add.rectangle(x, 238, 352, 104, 0x2e1a08, 0.85);
      s.add.text(x, 212, h, { fontFamily: FONT, fontSize: '21px', fontStyle: 'bold', color: '#ffe66d' }).setOrigin(0.5);
      s.add.text(x, 252, b, { fontFamily: FONT, fontSize: '14.5px', color: '#ffffff', align: 'center', wordWrap: { width: 330 } }).setOrigin(0.5);
    });
    // bounty board
    s.add.rectangle(640, 384, 620, 132, 0xf5e6c8, 1).setStrokeStyle(3, 0x8a5a2b, 1);
    s.add.text(640, 336, '🎯 THE BOUNTY: earn ' + BOUNTY_GOAL.toLocaleString('en-US') + 'g before Night 7!', { fontFamily: FONT, fontSize: '20px', fontStyle: 'bold', color: '#5c3a21' }).setOrigin(0.5);
    s.add.text(640, 376, '🥉 Bronze 10,000g     🥈 Silver 15,000g     🥇 Gold 25,000g', { fontFamily: FONT, fontSize: '16.5px', color: '#7c4a12' }).setOrigin(0.5);
    s.add.text(640, 406, '7 days × 60 seconds — no waiting, just farming!', { fontFamily: FONT, fontSize: '14px', color: '#8a6a3a' }).setOrigin(0.5);
    // start button
    const btn = s.add.rectangle(640, 508, 330, 74, 0xd97724, 1).setStrokeStyle(3, 0xffffff, 0.85).setInteractive({ useHandCursor: true });
    const btnText = s.add.text(640, 508, '▶ START FARMING', { fontFamily: FONT, fontSize: '25px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
    s.tweens.add({ targets: [btn, btnText], scale: 1.045, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const go = () => { AudioSynth.init(); this.scene.start('game', {}); };
    btn.on('pointerdown', go);
    this.input.keyboard.once('keydown-SPACE', go);
    this.input.keyboard.once('keydown-ENTER', go);
    s.add.text(640, 566, 'Move WASD / Arrows · SHIFT dash · SPACE / Click act · R harvest · 1-8 tools · TAB shop', { fontFamily: FONT, fontSize: '14.5px', color: '#ffffff', backgroundColor: 'rgba(46,26,8,0.75)', padding: { x: 10, y: 4 } }).setOrigin(0.5);
  }
}
