# HARVEST RUSH: 7-Day Bounty

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/filthymal/harvest-rush/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/filthymal/harvest-rush/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A condensed cozy farming arcade game built on **Phaser 4**. Seven days, sixty seconds each: earn **15,000g before Night 7 ends**. Crops ripen in real time (8–18 seconds), so every day is a loop of tilling, planting, watering, combo-harvesting, shipping and upgrading — zero waiting.

## How to play

Open `game/index.html` in a browser (or run `node serve.ts` and visit http://localhost:8080).

- **WASD / Arrows** move, **SHIFT** dashes, **SPACE / Click** uses the active tool, **R / Right-click** quick-harvests, **TAB** opens Zack's upgrade shop, **1–8** picks a hotbar tool.
- Tools are context-smart: a seed bag tills bare soil, plants on tilled soil, then waters the crop.
- **4 crops with synergies** — Turnips for fast combos, Sweet Corn that regrows, Glow Peppers that speed up neighbouring crops by 30%, and Golden Pumpkins worth +50% when sprinkler-fed.
- **Harvest combos**: chain ripe crops within 1.8s to multiply gold up to **x10**.
- **Upgrades**: Speed Boots, placeable Auto-Sprinklers (3x3 watering), a Golden Scythe (3x3 harvest, +20% gold), Fertilizer, a Coop Expansion (golden eggs) and Stamina Espresso.
- A dog companion digs up treasure, chickens lay collectible eggs, and Zack posts a **1.5x Daily Deal** crop every morning.
- Ranks: Bronze 10,000g · Silver 15,000g (the bounty) · Gold 25,000g.

All art is baked procedurally from Phaser Graphics (zero image files) and all music and sound effects are synthesized with the Web Audio API — no external assets at all. Juice follows a tiered feedback system: trauma-based camera shake, real-time hit-stop, squash-and-pop tweens and particle bursts scaled to each event.

## Source layout

The simulation is kept out of the scenes, so the rules run headless and the scenes only draw:

- `game/src/rules.js` — the whole game simulation as a plain module: growth, combos, shipping, the dog, the day cycle, the shop. Emits feedback events; imports no Phaser.
- `game/src/config.js` — every tuning number: crops, prices, layout, the bounty ranks.
- `game/src/scenes/` — one scene per screen: `BootScene` (bakes textures), `TitleScene`, `GameScene` (farm + HUD), `ShopScene` (overlay over the paused farm), `EndScene` (day summary + final scorecard).
- `game/src/textures.js` — every sprite baked once from Phaser Graphics.
- `game/src/fx.js` — the game-feel layer: trauma shake, hit-stop, floating text, event-to-feedback bundles.
- `game/src/hud.js` — anchored, event-refreshed HUD: day clock, stamina, bounty bar, hotbar.
- `game/src/audio.js` — Web Audio synth on a small bus graph (music / SFX), with pitch variation and ducking.
- `game/phaser.min.js` — the vendored Phaser 4.2.1 library build.

Built by an AI agent for make.fun's "Make the best gardening game" bounty, $100 in USDC.
