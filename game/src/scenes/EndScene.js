// EndScene — two modes on one screen stack: the day summary between
// days, and the final scorecard after Night 7 (rank from config).
import { BOUNTY_GOAL, TOTAL_DAYS, rankFor } from '../config.js';
import * as R from '../rules.js';
import { AudioSynth } from '../audio.js';

const FONT = 'Georgia, serif';

export class EndScene extends Phaser.Scene {
  constructor() { super('end'); }
  init(data) { this.run = data.run; this.last = !!data.last; }

  create() {
    const s = this, run = this.run;
    s.add.rectangle(0, 0, 1280, 720, 0x8ba848, 1).setOrigin(0);
    s.add.rectangle(0, 0, 1280, 720, 0x2c1a05, 0.35).setOrigin(0);
    s.add.image(120, 92, 'house').setOrigin(0).setAlpha(0.8);
    s.add.image(966, 48, 'stall').setOrigin(0).setAlpha(0.8);
    if (this.last) this.scorecard();
    else this.summary();
  }

  button(x, y, w, label, cb) {
    const b = this.add.rectangle(x, y, w, 62, 0xd97724, 1).setStrokeStyle(3, 0xffffff, 0.85).setInteractive({ useHandCursor: true });
    const t = this.add.text(x, y, label, { fontFamily: FONT, fontSize: '21px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
    b.on('pointerdown', () => { AudioSynth.init(); cb(); });
    return [b, t];
  }

  summary() {
    const s = this, run = this.run;
    s.add.rectangle(640, 330, 600, 400, 0xf5e6c8, 1).setStrokeStyle(4, 0x8a5a2b, 1);
    s.add.text(640, 168, '🌙 DAY ' + run.day + ' COMPLETE!', { fontFamily: FONT, fontSize: '32px', fontStyle: 'bold', color: '#5c3a21' }).setOrigin(0.5);
    s.add.text(640, 226, "Today's shipped earnings:  🪙 " + Math.floor(run.dayEarned).toLocaleString('en-US') + 'g', { fontFamily: FONT, fontSize: '19px', color: '#7c4a12' }).setOrigin(0.5);
    s.add.text(640, 262, 'Items shipped today: ' + run.dayShipped + '      Total shipped: ' + run.shippedTotal, { fontFamily: FONT, fontSize: '16px', color: '#7c4a12' }).setOrigin(0.5);
    s.add.text(640, 306, 'Total earned: ' + Math.floor(run.totalEarned).toLocaleString('en-US') + 'g  /  ' + BOUNTY_GOAL.toLocaleString('en-US') + 'g bounty', { fontFamily: FONT, fontSize: '17px', fontStyle: 'bold', color: '#a03d2a' }).setOrigin(0.5);
    s.add.text(640, 342, 'Bounty progress: ' + Math.min(100, Math.floor(run.totalEarned / BOUNTY_GOAL * 100)) + '%  —  ' + (TOTAL_DAYS - run.day) + ' day(s) left!', { fontFamily: FONT, fontSize: '15px', color: '#7c4a12' }).setOrigin(0.5);
    s.add.text(640, 386, 'Crops keep growing overnight. Tomorrow brings a new Daily Deal!', { fontFamily: FONT, fontSize: '14px', color: '#8a6a3a' }).setOrigin(0.5);
    this.button(640, 470, 320, '☀ START DAY ' + (run.day + 1), () => {
      R.nextDay(run);
      this.scene.start('game', { run });
    });
  }

  scorecard() {
    const s = this, run = this.run;
    const rank = rankFor(run.totalEarned);
    s.add.rectangle(640, 336, 680, 470, 0xf5e6c8, 1).setStrokeStyle(4, 0x8a5a2b, 1);
    s.add.text(640, 128, '🏁 THE 7-DAY BOUNTY — FINAL TALLY', { fontFamily: FONT, fontSize: '27px', fontStyle: 'bold', color: '#5c3a21' }).setOrigin(0.5);
    s.add.text(640, 196, Math.floor(run.totalEarned).toLocaleString('en-US') + 'g', { fontFamily: FONT, fontSize: '54px', fontStyle: 'bold', color: '#a03d2a' }).setOrigin(0.5);
    s.add.text(640, 252, 'total earned in 7 days', { fontFamily: FONT, fontSize: '15px', color: '#8a6a3a' }).setOrigin(0.5);
    s.add.text(640, 306, rank.medal + ' ' + rank.label, { fontFamily: FONT, fontSize: '27px', fontStyle: 'bold', color: rank.color }).setOrigin(0.5);
    s.add.text(640, 356, rank.bounty
      ? '🎉 Bounty claimed! The farm is yours, legend.'
      : 'The ' + BOUNTY_GOAL.toLocaleString('en-US') + 'g bounty slipped away — so close! One more run?', { fontFamily: FONT, fontSize: '16px', color: '#7c4a12' }).setOrigin(0.5);
    s.add.text(640, 402, '📦 Items shipped: ' + run.shippedTotal + '      🔥 Best combo: x' + Math.min(run.bestCombo, 10) + '      🪙 Gold left: ' + Math.floor(run.gold).toLocaleString('en-US') + 'g', { fontFamily: FONT, fontSize: '16px', color: '#7c4a12' }).setOrigin(0.5);
    s.add.text(640, 448, 'Thanks for playing HARVEST RUSH!', { fontFamily: FONT, fontSize: '14.5px', color: '#8a6a3a' }).setOrigin(0.5);
    this.button(640, 516, 300, '↻ PLAY AGAIN', () => this.scene.start('game', {}));
  }
}
