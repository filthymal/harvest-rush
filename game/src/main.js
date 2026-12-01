// main.js — one Phaser.Game owns the renderer, loop and scene stack.
// Scene order is draw order: boot bakes textures, title is the menu,
// game is the farm + HUD, shop overlays a paused game, end closes days.
import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { GameScene } from './scenes/GameScene.js';
import { ShopScene } from './scenes/ShopScene.js';
import { EndScene } from './scenes/EndScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 1280,
  height: 720,
  backgroundColor: '#8ba848',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 0 }, debug: false } // top-down: no gravity
  },
  scene: [BootScene, TitleScene, GameScene, ShopScene, EndScene]
};

const game = new Phaser.Game(config);
Object.assign(window, { game }); // smoke checks and console debugging
