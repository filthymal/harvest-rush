// BootScene — bakes every texture from Graphics, then hands over to
// the title screen (or straight into a staged screenshot scene).
import { bakeTextures } from '../textures.js';

export class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }
  create() {
    bakeTextures(this);
    const shot = new URLSearchParams(location.search).get('shot');
    if (shot === 'play' || shot === 'shop' || shot === 'end') this.scene.start('game', { shot });
    else this.scene.start('title');
  }
}
