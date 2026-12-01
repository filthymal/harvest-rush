// ShopScene — Zack's upgrade overlay. Launched over a paused
// GameScene (screen stack: push overlay, pop to close), so the day
// timer stops while shopping. Buying goes through rules.buyItem;
// this scene only renders prices and ownership.
import { SHOP_ITEMS } from '../config.js';
import * as R from '../rules.js';
import { AudioSynth } from '../audio.js';

const FONT = 'Georgia, serif';

export class ShopScene extends Phaser.Scene {
  constructor() { super('shop'); }
  init(data) { this.run = data.run; }

  priceLabel(item) {
    const run = this.run;
    switch (item.id) {
      case 'boots': return run.upgrades.boots >= item.prices.length ? 'MAX' : item.prices[run.upgrades.boots] + 'g';
      case 'sprinkler': return '450g · own x' + run.sprinklersOwned;
      case 'scythe': return run.upgrades.scythe ? 'OWNED' : '600g';
      case 'fertilizer': return '200g · have x' + run.fertilizer;
      case 'coop': return run.upgrades.coop ? 'OWNED' : '500g';
      case 'espresso': return '150g';
      default: return '';
    }
  }

  create() {
    const s = this, run = this.run;
    s.add.rectangle(0, 0, 1280, 720, 0x1d0f02, 0.62).setOrigin(0);
    s.add.rectangle(640, 360, 780, 560, 0xf5e6c8, 1).setStrokeStyle(4, 0x8a5a2b, 1);
    s.add.text(640, 108, "🛒 ZACK'S EXPRESS — UPGRADE SHOP", { fontFamily: FONT, fontSize: '26px', fontStyle: 'bold', color: '#5c3a21' }).setOrigin(0.5);
    this.goldText = s.add.text(640, 142, '', { fontFamily: FONT, fontSize: '17px', fontStyle: 'bold', color: '#a03d2a' }).setOrigin(0.5);
    s.add.text(640, 606, '⏸ Timer paused while you shop · [TAB] or ✕ to close', { fontFamily: FONT, fontSize: '13.5px', color: '#8a6a3a' }).setOrigin(0.5);
    const closeBtn = s.add.text(1010, 104, '✕', { fontFamily: FONT, fontSize: '24px', fontStyle: 'bold', color: '#a03d2a' }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerdown', () => this.close());
    this.rows = SHOP_ITEMS.map((item, i) => {
      const y = 190 + i * 66;
      s.add.rectangle(640, y, 716, 56, 0xe8d3a8, 1).setStrokeStyle(1.5, 0x8a5a2b, 0.7);
      s.add.text(300, y - 11, item.name, { fontFamily: FONT, fontSize: '17px', fontStyle: 'bold', color: '#5c3a21' }).setOrigin(0, 0.5);
      s.add.text(300, y + 13, item.desc, { fontFamily: FONT, fontSize: '12.5px', color: '#7c5a2a' }).setOrigin(0, 0.5);
      const btnBg = s.add.rectangle(922, y, 118, 40, 0xd97724, 1).setInteractive({ useHandCursor: true });
      const btnTx = s.add.text(922, y, '', { fontFamily: FONT, fontSize: '15px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
      btnBg.on('pointerdown', () => {
        AudioSynth.init();
        R.buyItem(run, item);
        const evs = R.drainEvents(run);
        if (evs.some(e => e.kind === 'buy' || e.kind === 'espresso')) AudioSynth.buy();
        else AudioSynth.error();
        this.refresh();
      });
      return { item, btnBg, btnTx };
    });
    this.refresh();
    this.input.keyboard.on('keydown', e => { if (e.code === 'Tab' || e.code === 'Escape') { e.preventDefault(); this.close(); } });
  }

  refresh() {
    this.goldText.setText('Your gold: 🪙 ' + Math.floor(this.run.gold).toLocaleString('en-US') + 'g');
    for (const row of this.rows) {
      const label = this.priceLabel(row.item);
      row.btnTx.setText(label === 'MAX' || label === 'OWNED' ? label : 'BUY ' + label.split(' ')[0]);
      const price = parseInt(label, 10);
      const afford = !isNaN(price) && this.run.gold >= price;
      row.btnBg.fillColor = (label === 'MAX' || label === 'OWNED') ? 0x9a9a9a : afford ? 0xd97724 : 0xb08a5a;
    }
  }

  close() {
    this.scene.resume('game');
    this.scene.stop();
  }
}
