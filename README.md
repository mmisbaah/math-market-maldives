# Math Market Maldives

A shopkeeping maths game for Key Stages 1 and 2, set in an island market. It plays in English, Dhivehi (right to left, in Thaana) and Spanish; the language choice and progress are saved in the browser. Everything it needs is bundled: fonts, art and sounds.

The Dhivehi is a draft waiting for a fluent reader: see [docs/dhivehi-review.md](docs/dhivehi-review.md).

Play online: <https://mathmarket.atollingo.com/>

## Run locally

```powershell
npm install
npm run build
npm run serve
```

Open <http://127.0.0.1:4180/>. For live editing, use `npm run dev` and open <http://127.0.0.1:4181/>.

## Files

- `src/App.jsx`: game screens, state, and interactions
- `src/HomeSetup.jsx`: illustrated home screen and choice dialogs
- `src/data.js`: shops, products, themes, avatars, and decorations
- `src/art-catalog.js`: play money, fraction fruit, badge symbols and tiers (shared with the art pipeline)
- `src/art.js`, `src/art-manifest.json`: which renders exist and their URLs
- `src/components/Art.jsx`: one image with the fallback chain WebP → PNG → emoji
- `src/components/Stall.jsx`: the stall with its upgrades stacked, and the shopkeeper
- `src/components/Manipulatives.jsx`, `src/manipulatives.js`: cash drawer, market scale, fruit slices and sharing trays
- `src/missions.js`: 18 mission types with English and Spanish prompts
- `src/i18n.js`: UI, product, stall, and curriculum translations (English, Dhivehi, Spanish)
- `src/audio.js`: short sound effects
- `src/styles.css`: responsive styling and generated Tailwind input
- `public/market-island.svg`: original vector illustration
- `server.cjs`: local production server for `dist/`

`npm test` checks the generated prompts across every track, level and stall, and the arithmetic behind the hands-on helpers (exact change for every change mission, scale readings, slice picking, equal sharing). `npm run build` creates the deployable `dist/` directory. No browser-side JSX transformation or CDN scripts are used.

Progress is stored in this browser's localStorage. Changing language keeps the active choices and progress.

## Fits the screen

The game never scrolls. The shell is exactly the window's height and every
screen is laid out to fit it: the pictures (stall, scale, fruit, trays) take
whatever height is left and shrink to it, the hands-on helper and the keypad
sit side by side on wide screens and take turns behind a Hands-on / Keypad
switch on narrow ones, messages float over the screen, and repeated coins in
the drawer stack with a count. `npm run check:fit` walks 21 screens and game
states at eight desktop, tablet and phone sizes and fails on any page scroll,
scrolling panel, or control that is off-screen or cut off.

## Hands-on helpers

Six of the 18 mission types get something to handle before typing an answer:

| Mission | Helper |
| --- | --- |
| KS1 change, KS2 exact change | **Cash drawer**: tap stylised rufiyaa notes and coins into a tray; it totals as you go and says by how much a wrong amount is off |
| KS2 equal groups | **Sharing trays**: fill every tray, one round at a time |
| KS2 fair sharing | **Sharing trays**: deal the pile out until it's gone |
| KS2 fractions | **Fruit slices**: a watermelon or papaya cut into halves to fifths; tap the slices, share the units onto them |
| KS2 Upper weight & rates | **Market scale**: add produce a kilo at a time and the needle swings to the reading |

The customer reacts too: happy on a right answer, thinking (with the hint) on a wrong one.

## Art pipeline

All the pictures are rendered in Blender from code: no image textures, no
downloaded models, nothing to license. The play money keeps the real
denominations and colour families but carries no state imagery.

```bash
npm run art:export      # src/data.js -> tools/blender/items.json
npm run art:render      # Blender (bpy 5) -> tools/blender/out/raw/, about 90 minutes on 4 cores
npm run art:finalize    # scale, WebP + PNG, halo and squint checks -> public/art/, src/art-manifest.json
npm run verify:art      # completeness, integrity, halos, look-alikes, size caps
npm run build && npm run check:browser   # plays every helper on desktop and phone
```

`build.py <job> --only <ids>` renders part of the set (jobs: products, icons,
stalls, layers, backdrops, home, characters, money, scale, slices, trays,
basket, effects, badges). Stalls and upgrade layers share one locked camera;
each layer is rendered over the stall as a holdout, so any combination of
upgrades stacks exactly. Below 32 px the game keeps the emoji, which stays
crisper than a shrunk render. Budgets: under 400 KB of art on first load and
under 2.5 MB over a full play session (checked by `check:browser`).

`npm run review:dhivehi` regenerates the review sheet after editing translations.

## Deploy to Cloudflare Pages

The production site is a Cloudflare Pages project named `math-market-atollingo`. After pushing changes to GitHub, publish a new build with:

```powershell
npm ci
npm run build
wrangler pages deploy dist --project-name math-market-atollingo --branch main
```

This Pages project uses direct uploads. A GitHub push alone does not update the live site.

If Wrangler's asset upload is blocked (some proxied environments replace its
short-lived upload token), `tools/pages-kv-deploy.mjs` deploys the same `dist/`
by storing the files in a KV namespace and serving them from a small Pages
worker. It only needs an ordinary API token, reuses files earlier deploys
already stored, and `--dry-run` writes the bundle listing to `dist-kv/` without
uploading anything:

```bash
npm run build
node tools/pages-kv-deploy.mjs --dry-run
NODE_USE_ENV_PROXY=1 node tools/pages-kv-deploy.mjs preview
NODE_USE_ENV_PROXY=1 node tools/pages-kv-deploy.mjs main
```


KV's free plan allows only 1,000 writes a day across the whole account. When
that's used up, `tools/pages-d1-deploy.mjs` does the same job with a D1
database (100,000 free row writes a day): files are stored once per content
hash, so a redeploy only uploads what changed. The live site is currently
served this way.

```bash
npm run build
NODE_USE_ENV_PROXY=1 node tools/pages-d1-deploy.mjs preview   # preview.math-market-atollingo.pages.dev
NODE_USE_ENV_PROXY=1 node tools/pages-d1-deploy.mjs main      # mathmarket.atollingo.com
BASE=https://mathmarket.atollingo.com/ npm run check:browser
```
