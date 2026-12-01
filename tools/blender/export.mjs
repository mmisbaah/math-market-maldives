/**
 * Writes tools/blender/items.json: everything the Blender scripts render, read
 * from the game's own data so the art can never drift from what the game sells.
 *
 *   node tools/blender/export.mjs
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHOPS, UI_THEMES, AVATARS, SHOP_UPGRADES } from '../../src/data.js';
import { generateUniqueMission } from '../../src/missions.js';
import { MONEY, FRACTION_FRUITS, FRACTION_DENOMINATORS, BADGE_SYMBOLS, EXPRESSIONS, TRACKS, SCALE_MAX_KG, BASKET_STATES } from '../../src/art-catalog.js';

const HERE = dirname(fileURLToPath(import.meta.url));

const products = Object.values(SHOPS).flatMap((shop) => shop.products.map((p) => ({
  id: p.id, shop: shop.id, name: p.name, emoji: p.icon, unit: p.unit,
})));

// The 18 skills, in track/level order, straight from the mission generator.
const badges = [];
for (const track of ['explorer', 'manager', 'planner']) {
  for (let level = 1; level <= 6; level++) {
    const m = generateUniqueMission(track, level, SHOPS.fruit, 0, new Set());
    const id = `${track}-${level}`;
    badges.push({ id, track, level, skill: m.skillName, badge: m.badgeName, symbol: BADGE_SYMBOLS[id] });
  }
}

const items = {
  products,
  shops: Object.values(SHOPS).map((s) => ({ id: s.id, name: s.name, products: s.products.map((p) => p.id) })),
  tracks: TRACKS,
  themes: Object.values(UI_THEMES).map((t) => ({ id: t.id, name: t.name })),
  characters: AVATARS.map((a) => ({ id: a.id, name: a.name, title: a.title })),
  expressions: EXPRESSIONS,
  upgrades: SHOP_UPGRADES.map((u) => ({ id: u.id, type: u.type, name: u.name })),
  money: MONEY,
  fractions: { fruits: FRACTION_FRUITS, denominators: FRACTION_DENOMINATORS },
  scaleMaxKg: SCALE_MAX_KG,
  basketStates: BASKET_STATES,
  badges,
  tiers: ['bronze', 'silver', 'gold'],
  sizes: { master: 512, icons: [64, 128, 256], backdrops: { wide: [1600, 900], tall: [900, 1600] } },
};

writeFileSync(join(HERE, 'items.json'), JSON.stringify(items, null, 1) + '\n');
console.log(`items.json: ${products.length} products, ${items.shops.length} stalls, ${items.characters.length} characters, ${badges.length} badges, ${MONEY.coins.length + MONEY.notes.length} denominations`);
