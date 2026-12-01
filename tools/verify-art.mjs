/**
 * Checks the shipped art against what the game needs and what finalize.py
 * measured. Exits non-zero on any failure.
 *
 *   node tools/verify-art.mjs
 *
 * - Completeness: every product, stall, upgrade, character expression, coin,
 *   note, slice, badge tier and effect the game can ask for has its files.
 * - Integrity: every file in the report exists with the hash recorded, so the
 *   report can't quietly go stale; every manifest entry points at real files.
 * - Halos: no shipped image whitens its edges over a correct downscale.
 * - Squint test: no two product or stall icons blur into the same blob.
 * - Size: per-image caps (128 px products average <= 8 KB, characters, stalls,
 *   backdrops) so the play-session budget in check-browser.cjs holds.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ART = join(ROOT, 'public', 'art');
const items = JSON.parse(readFileSync(join(ROOT, 'tools/blender/items.json'), 'utf8'));
const report = JSON.parse(readFileSync(join(ROOT, 'tools/blender/art-report.json'), 'utf8'));
const manifest = JSON.parse(readFileSync(join(ROOT, 'src/art-manifest.json'), 'utf8'));

const fails = [];
const notes = [];
const fail = (m) => fails.push(m);
const has = (rel) => existsSync(join(ART, rel));

// ---- completeness: the plan, built from items.json
const plan = [];
for (const p of items.products) plan.push(...[64, 128, 256].map((s) => `products/${p.id}-${s}.webp`), `products/${p.id}-128.png`);
for (const s of items.shops) plan.push(`icons/stall-${s.id}-64.webp`, `icons/stall-${s.id}-128.webp`, `icons/stall-${s.id}-128.png`, `stalls/${s.id}-480.webp`, `stalls/${s.id}-960.webp`);
for (const t of items.tracks) plan.push(`icons/track-${t.id}-64.webp`, `icons/track-${t.id}-128.webp`);
for (const u of items.upgrades) plan.push(`layers/${u.id}-480.webp`, `layers/${u.id}-960.webp`);
for (const t of items.themes) plan.push(`backdrops/${t.id}-wide.webp`, `backdrops/${t.id}-tall.webp`);
plan.push('home/island-800.webp', 'home/island-1600.webp');
for (const c of items.characters) for (const e of items.expressions) plan.push(`characters/${c.id}-${e}-128.webp`, `characters/${c.id}-${e}-256.webp`);
for (const c of items.money.coins) plan.push(`money/${c.id}-96.webp`, `money/${c.id}-192.webp`);
for (const n of items.money.notes) plan.push(`money/${n.id}-192.webp`, `money/${n.id}-384.webp`);
plan.push('scale/body-384.webp', 'scale/body-768.webp', 'scale/needle-384.webp', 'scale/needle-768.webp');
for (const f of items.fractions.fruits) for (const n of items.fractions.denominators) for (let i = 0; i < n; i++) plan.push(`slices/${f}-${n}-${i}.webp`);
plan.push('slices/board.webp', 'trays/tray-128.webp', 'trays/tray-256.webp');
for (let f = 0; f < items.basketStates; f++) plan.push(`basket/${f}-128.webp`, `basket/${f}-256.webp`);
plan.push('effects/coins.webp', 'effects/dhoni.webp');
for (const b of items.badges) for (const t of items.tiers) plan.push(`badges/${b.id}-${t}-64.webp`, `badges/${b.id}-${t}-128.webp`);
plan.push('promo/share.jpg', ...[512, 192, 180, 64, 32].map((s) => `promo/icon-${s}.png`));
const missing = plan.filter((rel) => !has(rel));
if (missing.length) fail(`${missing.length} planned files missing, e.g. ${missing.slice(0, 6).join(', ')}`);
notes.push(`plan: ${plan.length} files, ${plan.length - missing.length} present`);

// ---- integrity
for (const [rel, e] of Object.entries(report.files)) {
  const p = join(ART, rel);
  if (!existsSync(p)) { fail(`report lists missing ${rel}`); continue; }
  const sha = createHash('sha1').update(readFileSync(p)).digest('hex');
  if (sha !== e.sha1) fail(`${rel} changed since finalize.py measured it`);
}
const unreported = plan.filter((rel) => has(rel) && !report.files[rel]);
if (unreported.length) fail(`${unreported.length} files not in the report (re-run finalize.py), e.g. ${unreported[0]}`);
for (const id of manifest.products) if (!has(`products/${id}-128.webp`)) fail(`manifest product ${id} has no file`);
for (const id of manifest.characters) for (const e of manifest.expressions) if (!has(`characters/${id}-${e}-256.webp`)) fail(`manifest character ${id}/${e} has no file`);
if (manifest.products.length !== items.products.length) fail(`manifest lists ${manifest.products.length}/${items.products.length} products`);

// ---- halos
const halos = Object.entries(report.files).filter(([, e]) => typeof e.halo === 'number');
const worst = halos.reduce((a, [rel, e]) => (e.halo > a[1] ? [rel, e.halo] : a), ['', -1]);
for (const [rel, e] of halos) if (e.halo > 0.05) fail(`halo on ${rel}: edges ${Math.round(e.halo * 100)} points whiter than a correct shrink`);
notes.push(`halo: ${halos.length} images measured, worst ${worst[0]} at ${worst[1]}`);

// ---- squint
const top = report.squintTop || [];
for (const [sim, a, b] of top) if (sim >= 0.93) fail(`squint: ${a} and ${b} look alike at a glance (${(sim * 100).toFixed(1)}%)`);
if (top[0]) notes.push(`squint: closest pair ${top[0][1]} / ${top[0][2]} at ${(top[0][0] * 100).toFixed(1)}%`);

// ---- sizes
const bytes = (rel) => (has(rel) ? statSync(join(ART, rel)).size : 0);
const avg = (list) => list.reduce((a, r) => a + bytes(r), 0) / Math.max(1, list.length);
const prod128 = avg(items.products.map((p) => `products/${p.id}-128.webp`));
if (prod128 > 8 * 1024) fail(`128 px products average ${(prod128 / 1024).toFixed(1)} KB (budget 8 KB)`);
notes.push(`products: 128 px average ${(prod128 / 1024).toFixed(1)} KB`);
const caps = [
  ['characters/*-256', items.characters.flatMap((c) => items.expressions.map((e) => `characters/${c.id}-${e}-256.webp`)), 30],
  ['stalls/*-960', items.shops.map((s) => `stalls/${s.id}-960.webp`), 110],
  ['layers/*-960', items.upgrades.map((u) => `layers/${u.id}-960.webp`), 60],
  ['backdrops', items.themes.flatMap((t) => [`backdrops/${t.id}-wide.webp`, `backdrops/${t.id}-tall.webp`]), 160],
  ['home/island-1600', ['home/island-1600.webp'], 220],
  ['slices', plan.filter((r) => r.startsWith('slices/')), 25],
];
for (const [name, list, kb] of caps) {
  const big = list.filter((r) => bytes(r) > kb * 1024);
  if (big.length) fail(`${name}: ${big.length} over ${kb} KB, e.g. ${big[0]} at ${(bytes(big[0]) / 1024).toFixed(0)} KB`);
}
const total = plan.reduce((a, r) => a + bytes(r), 0);
notes.push(`on disk: ${(total / 1024).toFixed(0)} KB across ${plan.length} files (a play session loads a small part: see check-browser.cjs)`);

for (const n of notes) console.log('  ' + n);
if (fails.length) {
  for (const f of fails) console.log('FAIL ' + f);
  console.log(`${fails.length} art check(s) failed`);
  process.exit(1);
}
console.log('Art verified.');
