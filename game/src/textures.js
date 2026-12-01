// textures.js — all art is baked once from Phaser Graphics into
// textures (create-game-assets pattern: approve the family, bake it,
// then only ever draw sprites). Zero external image files.
import { CROPS, GRID, HOUSE, STALL, BIN, COOP } from './config.js';

function bake(scene, key, w, h, draw) {
  const g = scene.add.graphics();
  draw(g);
  g.generateTexture(key, w, h);
  g.destroy();
}
const ellipse = (g, x, y, w, h) => g.fillEllipse(x, y, w, h);
const circle = (g, x, y, r) => g.fillCircle(x, y, r);

function drawCropArt(g, type, stage, cx, cy) {
  const def = CROPS[type];
  if (stage === 0) {
    g.fillStyle(0x3a2a16, 1);
    [[-12, 4], [2, 9], [13, 2]].forEach(o => ellipse(g, cx + o[0], cy + o[1], 9, 6));
  } else if (stage === 1) {
    g.lineStyle(3, 0x4e7d32, 1); g.lineBetween(cx, cy + 10, cx, cy - 2);
    g.fillStyle(0x6aa84f, 1);
    ellipse(g, cx - 6, cy - 4, 14, 7); ellipse(g, cx + 6, cy - 4, 14, 7);
  } else if (stage === 2) {
    g.fillStyle(0x55803a, 1);
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.5;
      ellipse(g, cx + Math.cos(a) * 10, cy + 4 + Math.sin(a) * 7, 20, 9);
    }
    if (type === 'corn') {
      g.fillStyle(0x6aa84f, 1); g.fillRect(cx - 2.5, cy - 26, 5, 30);
      ellipse(g, cx - 8, cy - 18, 18, 8); ellipse(g, cx + 8, cy - 22, 18, 8);
    }
    g.fillStyle(def.accent, 1); circle(g, cx, cy - 4, 4);
  } else {
    if (type === 'turnip') {
      g.fillStyle(0x6aa84f, 1);
      for (let i = -1; i <= 1; i++) ellipse(g, cx + i * 7, cy - 20, 10, 22);
      g.fillStyle(0xf3e9f5, 1); ellipse(g, cx, cy - 2, 28, 24);
      g.fillStyle(0x9b59b6, 1); ellipse(g, cx, cy - 11, 27, 12);
    } else if (type === 'corn') {
      g.fillStyle(0x55803a, 1); g.fillRect(cx - 3, cy - 30, 6, 42);
      g.fillStyle(0x6aa84f, 1); ellipse(g, cx - 10, cy - 12, 22, 9); ellipse(g, cx + 10, cy - 20, 22, 9);
      g.fillStyle(0xf7d038, 1); ellipse(g, cx + 7, cy - 18, 14, 26);
      g.lineStyle(1.4, 0xe0aa12, 1);
      for (let i = -1; i <= 1; i++) g.lineBetween(cx + 2, cy - 18 + i * 7, cx + 12, cy - 18 + i * 7);
    } else if (type === 'pepper') {
      g.fillStyle(0x3f7a2e, 1);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ellipse(g, cx + Math.cos(a) * 11, cy + Math.sin(a) * 6, 18, 9); }
      g.fillStyle(0xff5e57, 1);
      ellipse(g, cx - 7, cy - 8, 15, 19); ellipse(g, cx + 8, cy - 5, 15, 19);
      g.fillStyle(0x2ecc71, 1); g.fillRect(cx - 9, cy - 19, 4, 5); g.fillRect(cx + 6, cy - 16, 4, 5);
    } else if (type === 'pumpkin') {
      g.fillStyle(0x55803a, 1); ellipse(g, cx - 12, cy + 8, 20, 9); ellipse(g, cx + 13, cy + 8, 20, 9);
      g.fillStyle(0xf39c12, 1); ellipse(g, cx, cy - 2, 38, 30);
      g.lineStyle(2, 0xd97724, 1);
      [-9, 0, 9].forEach(o => g.strokeEllipse(cx + o, cy - 2, Math.abs(o) ? 16 : 10, 28));
      g.fillStyle(0x6d4c1e, 1); g.fillRect(cx - 2.6, cy - 21, 5.2, 7);
    }
  }
}

function drawFarmerArt(g, facing) {
  const x = 24; // texture 48 wide, feet at y 64
  g.fillStyle(0x2e4a7d, 1);
  g.fillRect(x - 9, 42, 7, 12); g.fillRect(x + 2, 42, 7, 12);
  g.fillStyle(0x5c3a21, 1);
  g.fillRect(x - 10, 52, 9, 4.4); g.fillRect(x + 1, 52, 9, 4.4);
  g.fillStyle(0xc0392b, 1); g.fillRoundedRect(x - 13, 22, 26, 14, 5);
  g.fillStyle(0x3366a3, 1); g.fillRoundedRect(x - 12, 32, 24, 14, 4);
  g.fillStyle(0xf7d038, 1); g.fillRect(x - 2, 32, 4, 4);
  g.fillStyle(0xc0392b, 1);
  g.fillRect(x - 17, 24, 5.4, 13); g.fillRect(x + 11.6, 24, 5.4, 13);
  g.fillStyle(0xf2c48d, 1); circle(g, x, 12, 10.6);
  if (facing === 'down') {
    g.fillStyle(0x2b1c10, 1); circle(g, x - 3.6, 13, 1.5); circle(g, x + 3.6, 13, 1.5);
    g.lineStyle(1.6, 0xb06a35, 1); g.beginPath(); g.arc(x, 17.4, 3.4, 0.25, Math.PI - 0.25); g.strokePath();
  } else if (facing === 'side') {
    g.fillStyle(0x2b1c10, 1); circle(g, x + 3.4, 13, 1.5);
  }
  g.fillStyle(0xe8c85a, 1); ellipse(g, x, 5, 34, 9.2);
  g.fillStyle(0xd9a441, 1); ellipse(g, x, 1.6, 18.8, 10.8);
  g.fillStyle(0xc0392b, 1); g.fillRect(x - 9.4, 2.6, 18.8, 3);
}

function drawToolArt(g, tool) {
  const x = 18, y = 18;
  if (tool === 'hoe') {
    g.lineStyle(4, 0x8a5a2b, 1); g.lineBetween(x - 8, y + 10, x + 6, y - 8);
    g.fillStyle(0xbdc3c7, 1); g.fillTriangle(x + 2, y - 12, x + 13, y - 6, x, y - 6);
  } else if (tool === 'can') {
    g.fillStyle(0x7f8c9b, 1); g.fillRoundedRect(x - 10, y - 4, 18, 14, 3);
    g.lineStyle(3.4, 0x7f8c9b, 1); g.lineBetween(x + 6, y, x + 14, y - 7);
    g.fillStyle(0x5d6d7e, 1); circle(g, x + 15, y - 8, 3.6);
  } else if (tool === 'scythe') {
    g.lineStyle(3.6, 0x8a5a2b, 1); g.lineBetween(x - 9, y + 11, x + 4, y - 9);
    g.lineStyle(3.4, 0xd5dbdb, 1); g.beginPath(); g.arc(x + 9, y - 6, 9, -0.4, 1.9); g.strokePath();
  } else if (tool === 'scythe-gold') {
    g.lineStyle(3.6, 0x8a5a2b, 1); g.lineBetween(x - 9, y + 11, x + 4, y - 9);
    g.lineStyle(3.4, 0xffd94d, 1); g.beginPath(); g.arc(x + 9, y - 6, 9, -0.4, 1.9); g.strokePath();
  }
}

export function bakeTextures(scene) {
  const T = GRID.tile;
  // tiles
  bake(scene, 'tile-grass-a', T, T, g => { g.fillStyle(0x93b452, 1); g.fillRoundedRect(0, 0, T, T, 7); g.fillStyle(0x000000, 0.07); g.fillRect(8, T - 12, 20, 3); });
  bake(scene, 'tile-grass-b', T, T, g => { g.fillStyle(0x8ba848, 1); g.fillRoundedRect(0, 0, T, T, 7); g.fillStyle(0x000000, 0.07); g.fillRect(8, T - 12, 20, 3); });
  const soil = wet => g => {
    g.fillStyle(wet ? 0x3b2212 : 0x5c3a21, 1); g.fillRoundedRect(0, 0, T, T, 7);
    g.lineStyle(2, 0x000000, 0.22);
    for (let i = 1; i <= 3; i++) g.lineBetween(6, i * 15, T - 6, i * 15);
    if (wet) { g.fillStyle(0x7ec8f7, 0.16); g.fillRoundedRect(0, 0, T, T, 7); }
  };
  bake(scene, 'tile-soil', T, T, soil(false));
  bake(scene, 'tile-soil-wet', T, T, soil(true));
  // crops: texture per type per stage
  for (const key of Object.keys(CROPS))
    for (let st = 0; st <= 3; st++)
      bake(scene, 'crop-' + key + '-' + st, T, T, g => drawCropArt(g, key, st, T / 2, T / 2 + 6));
  bake(scene, 'sprinkler', T, T, g => {
    g.fillStyle(0x7f8c9b, 1); g.fillRect(T / 2 - 3, T / 2 - 4, 6, 16);
    g.fillStyle(0xaee9ff, 1); circle(g, T / 2, T / 2 - 8, 6.4);
    g.fillStyle(0x4a90c2, 1); circle(g, T / 2, T / 2 - 8, 3);
  });
  // buildings (texture includes a little margin around the rect)
  bake(scene, 'house', HOUSE.w + 24, HOUSE.h + 60, g => {
    const ox = 12, oy = 52;
    g.fillStyle(0xf5e6c8, 1); g.fillRoundedRect(ox, oy + 34, HOUSE.w, HOUSE.h - 34, 8);
    g.fillStyle(0xa03d2a, 1); g.fillTriangle(ox - 12, oy + 44, ox + HOUSE.w / 2, oy - 8, ox + HOUSE.w + 12, oy + 44);
    g.fillStyle(0x7c2d1e, 1); g.fillRect(ox + HOUSE.w - 62, oy + 2, 20, 30);
    g.fillStyle(0x6d4c1e, 1); g.fillRoundedRect(ox + HOUSE.w / 2 - 21, oy + HOUSE.h - 62, 42, 62, 6);
    g.fillStyle(0xffd700, 1); circle(g, ox + HOUSE.w / 2 + 13, oy + HOUSE.h - 30, 3.4);
    g.fillStyle(0xbfe8ff, 1);
    g.fillRoundedRect(ox + 26, oy + 74, 40, 36, 4); g.fillRoundedRect(ox + HOUSE.w - 66, oy + 74, 40, 36, 4);
    g.lineStyle(3, 0x6d4c1e, 1);
    g.strokeRect(ox + 26, oy + 74, 40, 36); g.strokeRect(ox + HOUSE.w - 66, oy + 74, 40, 36);
  });
  bake(scene, 'stall', STALL.w + 16, STALL.h + 8, g => {
    const ox = 8, oy = 0;
    g.fillStyle(0x8a5a2b, 1); g.fillRoundedRect(ox, oy + 40, STALL.w, STALL.h - 40, 8);
    for (let i = 0; i < 6; i++) { g.fillStyle(i % 2 ? 0xf5e6c8 : 0xd97724, 1); g.fillRect(ox - 8 + i * (STALL.w + 16) / 6, oy + 8, (STALL.w + 16) / 6, 26); }
    g.fillStyle(0x6d4c1e, 1); g.fillRect(ox + 8, oy + 30, 8, 66); g.fillRect(ox + STALL.w - 16, oy + 30, 8, 66);
    g.fillStyle(0xa9713a, 1); g.fillRoundedRect(ox + 14, oy + 108, STALL.w - 28, 30, 5);
    [0xf7d038, 0xff5e57, 0xf39c12, 0x9b59b6].forEach((col, i) => { g.fillStyle(col, 1); circle(g, ox + 44 + i * 56, oy + 122, 10); });
  });
  bake(scene, 'bin', BIN.w + 12, BIN.h + 6, g => {
    const ox = 6, oy = 0;
    g.fillStyle(0x8a5a2b, 1); g.fillRoundedRect(ox, oy + 22, BIN.w, BIN.h - 22, 8);
    g.fillStyle(0xa9713a, 1); g.fillRoundedRect(ox - 6, oy + 6, BIN.w + 12, 24, 7);
    g.lineStyle(3, 0x5c3a21, 1);
    g.lineBetween(ox + 8, oy + 56, ox + BIN.w - 8, oy + 56);
    g.lineBetween(ox + 8, oy + 82, ox + BIN.w - 8, oy + 82);
  });
  bake(scene, 'coop', COOP.w + 16, COOP.h + 38, g => {
    const ox = 8, oy = 30;
    g.fillStyle(0xb5493a, 1); g.fillRoundedRect(ox, oy + 26, 120, COOP.h - 26, 8);
    g.fillStyle(0x7c2d1e, 1); g.fillTriangle(ox - 8, oy + 34, ox + 60, oy - 4, ox + 128, oy + 34);
    g.fillStyle(0x5c3a21, 1); g.fillRoundedRect(ox + 40, oy + 74, 40, 48, 6);
    g.lineStyle(1.6, 0x5a3c1e, 0.55);
    for (let i = 0; i < 5; i++) g.lineBetween(ox + 132, oy + 40 + i * 22, ox + COOP.w - 8, oy + 40 + i * 22);
    for (let i = 0; i < 6; i++) g.lineBetween(ox + 140 + i * 20, oy + 34, ox + 140 + i * 20, oy + COOP.h - 6);
  });
  // characters and small props
  bake(scene, 'farmer-down', 48, 68, g => drawFarmerArt(g, 'down'));
  bake(scene, 'farmer-up', 48, 68, g => drawFarmerArt(g, 'up'));
  bake(scene, 'farmer-side', 48, 68, g => drawFarmerArt(g, 'side'));
  bake(scene, 'tool-hoe', 36, 36, g => drawToolArt(g, 'hoe'));
  bake(scene, 'tool-can', 36, 36, g => drawToolArt(g, 'can'));
  bake(scene, 'tool-scythe', 36, 36, g => drawToolArt(g, 'scythe'));
  bake(scene, 'tool-scythe-gold', 36, 36, g => drawToolArt(g, 'scythe-gold'));
  for (const key of Object.keys(CROPS))
    bake(scene, 'tool-bag-' + key, 36, 36, g => {
      g.fillStyle(0xc9a876, 1); g.fillRoundedRect(9, 12, 18, 16, 5);
      g.lineStyle(2.4, 0x8a5a2b, 1); g.lineBetween(9, 12, 27, 12);
      g.fillStyle(CROPS[key].color, 1); circle(g, 18, 21, 5.4);
    });
  bake(scene, 'tool-sprinkler', 36, 36, g => {
    g.fillStyle(0x7f8c9b, 1); g.fillRect(15.6, 16, 4.8, 12);
    g.fillStyle(0x4a90c2, 1); circle(g, 18, 12, 5.6);
  });
  bake(scene, 'tool-fertilizer', 36, 36, g => {
    g.fillStyle(0x8a5a2b, 1); g.fillRoundedRect(9, 10, 18, 16, 4);
  });
  bake(scene, 'dog', 60, 44, g => {
    g.fillStyle(0xb07a3f, 1);
    ellipse(g, 28, 24, 32, 20.8);
    circle(g, 43, 18, 8.4);
    g.fillStyle(0x8a5a2b, 1); ellipse(g, 40, 11, 8, 12.8);
    g.lineStyle(4, 0xb07a3f, 1); g.lineBetween(13, 21, 6, 15);
    g.fillStyle(0x2b1c10, 1); circle(g, 49.6, 19, 2.4); circle(g, 44.6, 16.4, 1.4);
    g.fillStyle(0x8a5a2b, 1); g.fillRect(18, 31, 4.6, 6); g.fillRect(34, 31, 4.6, 6);
  });
  bake(scene, 'hen', 26, 22, g => {
    g.fillStyle(0xffffff, 1); ellipse(g, 11, 13, 20, 16); circle(g, 19, 7, 5);
    g.fillStyle(0xe74c3c, 1); circle(g, 19, 2, 2.6);
    g.fillStyle(0xf39c12, 1); g.fillTriangle(23, 6, 26, 8, 23, 10);
  });
  bake(scene, 'egg', 18, 22, g => { g.fillStyle(0xfff6e8, 1); ellipse(g, 9, 11, 16, 20); });
  bake(scene, 'egg-gold', 18, 22, g => { g.fillStyle(0xffd94d, 1); ellipse(g, 9, 11, 16, 20); });
  for (const key of Object.keys(CROPS))
    bake(scene, 'produce-' + key, 20, 20, g => {
      g.fillStyle(CROPS[key].color, 1); circle(g, 10, 10, 9);
      g.fillStyle(CROPS[key].accent, 1); circle(g, 10, 7, 4);
    });
  // particle textures
  bake(scene, 'dot', 10, 10, g => { g.fillStyle(0xffffff, 1); circle(g, 5, 5, 4.4); });
  bake(scene, 'spark', 12, 12, g => {
    g.fillStyle(0xffffff, 1); g.fillRect(5, 0, 2, 12); g.fillRect(0, 5, 12, 2);
  });
}
