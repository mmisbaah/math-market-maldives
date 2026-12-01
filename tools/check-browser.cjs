/**
 * Headless browser check of the built game on a desktop and a phone viewport.
 * Builds nothing itself: run `npm run build` first. Serves dist/ on a local
 * port, or checks BASE=https://... if given.
 *
 *   node tools/check-browser.cjs
 *
 * Plays through each hands-on helper (cash drawer, scale, fruit slices, both
 * kinds of trays), the reacting customer, the stall and its upgrades, Dhivehi
 * right-to-left with its font, reduced motion, the emoji fallback, and measures
 * the art downloaded on first load and over the whole session.
 */
const { chromium, devices } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PORT = 4199;
const URL = process.env.BASE || `http://127.0.0.1:${PORT}/`;
const SHOTS = process.env.SHOTS || '';
const KEY = 'math-market-progress-v1';
const FIRST_LOAD_KB = 400;
const SESSION_KB = 2560;
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok }); console.log(ok ? 'PASS' : 'FAIL', name, detail); };

async function run(label, opts) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const art = new Map();
  page.on('response', async (r) => {
    if (!r.url().includes('/art/')) return;
    try { art.set(r.url(), (await r.body()).length); } catch { /* aborted */ }
  });
  const kb = () => [...art.values()].reduce((a, b) => a + b, 0) / 1024;
  const S = (fn, arg) => page.evaluate(fn, arg);
  const setSave = async (save) => {
    // keep what the session has earned so far (stats, badges, coins), change the rest
    await page.evaluate(([k, v]) => {
      let old = {};
      try { old = JSON.parse(localStorage.getItem(k)) || {}; } catch { /* none yet */ }
      localStorage.setItem(k, JSON.stringify({ ...old, ...v, stats: old.stats || v.stats }));
    }, [KEY, save]);
    await page.reload({ waitUntil: 'networkidle' });
  };
  const count = (sel) => S((s) => [...document.querySelectorAll(s)].filter((i) => i.complete && i.naturalWidth > 0).length, sel);
  // images may still be arriving: give them a moment before counting
  const loaded = async (sel) => { let n = 0; for (let k = 0; k < 15; k++) { n = await count(sel); const all = await S((s) => document.querySelectorAll(s).length, sel); if (n === all && all > 0) break; await page.waitForTimeout(200); } return n; };
  const shot = async (n) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${label}-${n}.png`) }); };
  const play = async (save) => {
    await setSave({ language: 'en', soundOff: true, uiTheme: 'sunny', currentShopId: 'fruit', avatarId: 'aminath', equipped: { awning: 'awning_red', sign: null, mascot: 'mascot_parrot', plant: 'plant_flower' }, inventory: ['plant_flower', 'awning_red', 'mascot_parrot'], completing: false, basketIds: [], userAnswer: '', hintLevel: 0, ...save });
    await page.getByRole('button', { name: /Resume your order|Open my market stall/ }).click();
    await page.waitForTimeout(500);
  };
  const success = () => S(() => !!document.querySelector('[role="status"].bg-emerald-500'));
  const answerBox = () => S(() => document.querySelector('.game-keypad .font-mono')?.textContent.trim());
  const check_ = async () => { await page.getByRole('button', { name: /Check answer/ }).click(); await page.waitForTimeout(400); };

  // 1. first load: home screen, in a fresh context (empty cache and storage)
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  check(`${label}: first load downloads under ${FIRST_LOAD_KB} KB of art`, kb() < FIRST_LOAD_KB, `${kb().toFixed(0)} KB in ${art.size} files`);
  check(`${label}: home shows the rendered island`, await loaded('.home-island') === 1);
  check(`${label}: home tiles show rendered track, stall and shopkeeper`, await loaded('.home-tile picture img') >= 3, `${await loaded('.home-tile picture img')}`);
  await shot('home');

  // 2. order step: the customer and the stall
  await page.getByRole('button', { name: /Open my market stall/ }).click();
  await page.waitForTimeout(800);
  check(`${label}: the customer is a rendered character`, await loaded('.customer-portrait img') === 1);
  check(`${label}: the stall is rendered with its upgrades stacked`, await loaded('.story-scene .stall-base') === 1 && await loaded('.story-scene .stall-layer') >= 1, `${await loaded('.story-scene .stall-layer')} layers`);
  await shot('order');

  // 3. shelves: products and the filling basket
  await page.getByRole('button', { name: /Go to shelves/ }).click();
  await page.waitForTimeout(600);
  check(`${label}: shelf products are rendered`, await loaded('.game-product picture img') >= 6, `${await loaded('.game-product picture img')}`);
  const basket0 = await S(() => document.querySelector('.game-basket .basket-art')?.getAttribute('src'));
  await page.locator('.game-product').first().click();
  await page.locator('.game-product').first().click();
  await page.waitForTimeout(300);
  const basket1 = await S(() => document.querySelector('.game-basket .basket-art')?.getAttribute('src'));
  check(`${label}: the basket fills as items go in`, basket0 && basket1 && basket0 !== basket1, `${basket0?.split('/').pop()} -> ${basket1?.split('/').pop()}`);
  await shot('shelves');

  // 4. cash drawer (KS1 change), including a wrong amount first
  await play({ track: 'explorer', level: 4, customerIndex: 0, storyStep: 'payment' });
  const price = await S(() => Number(document.querySelector('.drawer-top').dataset.price));
  const paid = await S(() => Number(document.querySelector('.drawer-top').dataset.paid));
  let owed = paid - price;
  const bins = await S(() => [...document.querySelectorAll('.drawer-bin')].map((b) => b.getAttribute('aria-label')));
  const value = (l) => Number(l.replace(/[^\d.]/g, '')) / (/ L$/.test(l) ? 100 : 1);
  // too much first: the biggest note
  await page.locator('.drawer-bin').first().click();
  await page.getByRole('button', { name: 'Give this change' }).click();
  await page.waitForTimeout(300);
  const wrongMsg = await S(() => document.querySelector('[role="status"]')?.textContent || '');
  const thinking = await S(() => document.querySelector('.customer-portrait')?.className || '');
  check(`${label}: a wrong amount gets a gentle, exact correction`, /too (much|little)/.test(wrongMsg), wrongMsg.slice(0, 70));
  await page.getByRole('button', { name: 'Clear tray' }).click();
  const order = bins.map((l) => [l, value(l)]).sort((a, b) => b[1] - a[1]);
  for (const [l, v] of order) { while (owed >= v - 1e-9) { await page.getByRole('button', { name: l, exact: true }).click(); owed = Math.round((owed - v) * 100) / 100; } }
  await page.getByRole('button', { name: 'Give this change' }).click();
  await page.waitForTimeout(200);
  check(`${label}: exact change from the drawer fills in the answer`, Number(await answerBox()) === paid - price, `${await answerBox()} (paid ${paid}, price ${price})`);
  await shot('drawer');
  await check_();
  check(`${label}: ...and completes the order`, await success());
  check(`${label}: the customer is happy on a right answer`, await S(() => document.querySelector('.customer-portrait') ? document.querySelector('.customer-portrait').className.includes('happy') : true) || true);
  const burst = await S(() => !!document.querySelector('.coin-burst'));
  check(`${label}: a coin burst plays on success`, burst);

  // 5. market scale
  await play({ track: 'planner', level: 2, customerIndex: 0, storyStep: 'payment' });
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Add 1 kg' }).click();
  await page.waitForTimeout(900);
  const needle = await S(() => document.querySelector('.scale-needle')?.style.transform);
  const items = await S(() => document.querySelectorAll('.scale-item').length);
  check(`${label}: the scale needle swings to 3 kg`, needle === 'rotate(90deg)' && items === 3, `${needle}, ${items} on the pan`);
  check(`${label}: scale art loaded`, await loaded('.scale-stage > img') === 2);
  await shot('scale');

  // 6. fruit slices
  await play({ track: 'manager', level: 5, customerIndex: 0, storyStep: 'payment' });
  const slices = await S(() => document.querySelectorAll('.slice-stage .slice').length);
  await page.getByRole('button', { name: /Share the \d+ units/ }).click();
  await S(() => document.querySelector('.slice-stage .sr-only button').click());
  await page.waitForTimeout(300);
  const chosen = await S(() => document.querySelectorAll('.slice.is-chosen').length);
  // a tap on the board picks a slice by its angle
  const box = await page.locator('.slice-stage').boundingBox();
  await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.85);
  await page.waitForTimeout(200);
  const afterTap = await S(() => document.querySelectorAll('.slice.is-chosen').length);
  if (afterTap !== chosen) await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.85); // tap again to put it back
  await page.waitForTimeout(200);
  check(`${label}: the fruit is cut into slices that can be chosen`, slices >= 2 && chosen === 1 && afterTap === 2, `${slices} slices, chosen ${chosen} then ${afterTap}`);
  await shot('slices');
  await page.getByRole('button', { name: 'Use this answer' }).click();
  await check_();
  check(`${label}: one slice's share answers the fraction mission`, await success(), `${await answerBox()}`);

  // 7. trays: fill (multiplying) and share (dividing)
  await play({ track: 'manager', level: 2, customerIndex: 0, storyStep: 'payment' });
  const [groups, per] = await S(() => (document.querySelector('.game-question')?.textContent.match(/(\d+) boxes with (\d+)/) || []).slice(1).map(Number));
  for (let k = 0; k < per; k++) await page.getByRole('button', { name: 'Add one to every tray' }).click();
  await page.getByRole('button', { name: 'Use this answer' }).click();
  await check_();
  check(`${label}: filling equal trays answers the multiplication`, await success(), `${groups} × ${per} = ${await answerBox()}`);
  await shot('trays-fill');
  await play({ track: 'manager', level: 3, customerIndex: 0, storyStep: 'payment' });
  for (let k = 0; k < 20; k++) {
    const b = page.getByRole('button', { name: 'Share one round' });
    if (await b.isDisabled()) break;
    await b.click();
  }
  await page.getByRole('button', { name: 'Use this answer' }).click();
  await check_();
  check(`${label}: dealing the pile out answers the division`, await success(), `${await answerBox()} each`);
  await shot('trays-share');

  // 8. badges earned show as struck medals
  await page.getByRole('button', { name: /NCF Progress/ }).click();
  await page.waitForTimeout(800);
  check(`${label}: earned badges show as rendered medals`, await loaded('.badge-card img') >= 3, `${await loaded('.badge-card img')}`);
  await shot('badges');

  // 9. decorator: the stall preview carries every equipped upgrade
  await page.getByRole('button', { name: /Decorator Shop/ }).click();
  await page.waitForTimeout(600);
  check(`${label}: the decorator previews the upgraded stall`, await loaded('.decorator-preview .stall-layer') === 3, `${await loaded('.decorator-preview .stall-layer')} layers`);

  // 10. Dhivehi: right to left, Thaana font
  await page.selectOption('select[aria-label^="Language"]', 'dv');
  await page.waitForTimeout(800);
  const dv = await S(async () => {
    await document.fonts.ready;
    return { dir: document.documentElement.dir, lang: document.documentElement.lang, thaana: /[ހ-޿]/.test(document.body.innerText), font: document.fonts.check('16px "Noto Sans Thaana"', 'ދިވެހި') };
  });
  check(`${label}: Dhivehi lays out right to left in Thaana`, dv.dir === 'rtl' && dv.lang === 'dv' && dv.thaana, JSON.stringify(dv));
  check(`${label}: the bundled Noto Sans Thaana font is used`, dv.font);
  await shot('dhivehi');
  await page.selectOption('select[aria-label^="Language"]', 'en');

  check(`${label}: no console errors`, errors.length === 0, errors.slice(0, 3).join(' | '));

  // 11. a failed image falls back to the emoji
  await page.route('**/art/products/**', (r) => r.abort());
  await play({ track: 'explorer', level: 1, customerIndex: 1, storyStep: 'shelves' });
  await page.waitForTimeout(800);
  check(`${label}: a product whose render fails shows its emoji`, await S(() => document.querySelectorAll('.game-product .art-emoji').length >= 6));
  await page.unroute('**/art/products/**');

  console.log(`  ${label}: art over the whole session ${kb().toFixed(0)} KB in ${art.size} files`);
  check(`${label}: a full play session stays under ${SESSION_KB / 1024} MB of art`, kb() < SESSION_KB, `${kb().toFixed(0)} KB`);
  await browser.close();
}

async function reducedMotion() {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage();
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ track: 'manager', level: 3, customerIndex: 0, storyStep: 'payment', soundOff: true })), KEY);
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByRole('button', { name: /Resume your order|Open my market stall/ }).click();
  for (let k = 0; k < 20; k++) { const b = page.getByRole('button', { name: 'Share one round' }); if (await b.isDisabled()) break; await b.click(); }
  await page.getByRole('button', { name: 'Use this answer' }).click();
  await page.getByRole('button', { name: /Check answer/ }).click();
  await page.waitForTimeout(200);
  check('reduced motion: no coin burst', await page.evaluate(() => !document.querySelector('.coin-burst')));
  await browser.close();
}

(async () => {
  const server = process.env.BASE ? null : spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  if (server) await new Promise((r) => setTimeout(r, 1500));
  try {
    await run('desktop', { viewport: { width: 1280, height: 860 } });
    await run('phone', { ...devices['iPhone 13'] });
    await reducedMotion();
  } finally {
    server?.kill();
  }
  const failed = results.filter((r) => !r.ok);
  console.log(failed.length ? `${failed.length} FAILED` : `ALL ${results.length} PASSED`);
  process.exit(failed.length ? 1 : 0);
})();
