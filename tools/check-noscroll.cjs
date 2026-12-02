/**
 * Every screen of the game must fit the window: no page scroll, no scrolling
 * panel, nothing pushed off the bottom or the side. This walks each screen and
 * game state at common desktop, tablet and phone sizes and reports anything
 * that overflows. Run `npm run build` first; it serves dist/ itself, or checks
 * BASE=https://... if given.
 *
 *   node tools/check-noscroll.cjs            (SHOTS=dir to save screenshots)
 */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PORT = 4197;
const URL = process.env.BASE || `http://127.0.0.1:${PORT}/`;
const SHOTS = process.env.SHOTS || '';
const KEY = 'math-market-progress-v1';

// Phone sizes are the visible area with the browser's bars showing.
const VIEWPORTS = [
  ['desktop-1280x720', { width: 1280, height: 720 }],
  ['desktop-1366x768', { width: 1366, height: 768 }],
  ['desktop-1920x1080', { width: 1920, height: 1080 }],
  ['tablet-1024x768', { width: 1024, height: 768, hasTouch: true }],
  ['tablet-768x1024', { width: 768, height: 1024, hasTouch: true }],
  ['phone-390x664', { width: 390, height: 664, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ['phone-360x640', { width: 360, height: 640, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
  ['phone-414x715', { width: 414, height: 715, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }],
];

const EQUIP = { awning: 'awning_red', sign: 'sign_gold', mascot: 'mascot_parrot', plant: 'plant_flower', decor: 'lamp_festive' };
const ALL_UP = ['plant_flower', 'awning_red', 'awning_mint', 'sign_gold', 'mascot_parrot', 'lamp_festive'];
const badgeCounts = Object.fromEntries(['explorer', 'manager', 'planner'].flatMap((t) => [1, 2, 3, 4, 5, 6].map((l) => [`${t}-${l}`, (l * 3) % 14 + 1])));

// [name, saved state, steps to reach the screen]
const SCREENS = [
  ['home', {}, async () => {}],
  ['order', { track: 'explorer', level: 4, storyStep: 'order' }, 'start'],
  ['order-hints', { track: 'manager', level: 6, storyStep: 'order', hintLevel: 3 }, 'start'],
  ['shelves', { track: 'explorer', level: 1, storyStep: 'shelves', basketIds: Array(9).fill('kurumba') }, 'start'],
  ['checkout-count', { track: 'explorer', level: 1, storyStep: 'payment', basketIds: Array(9).fill('kurumba') }, 'start'],
  ['pay-drawer', { track: 'explorer', level: 4, storyStep: 'payment' }, 'start'],
  ['pay-drawer-ks2', { track: 'manager', level: 4, storyStep: 'payment' }, 'start'],
  ['pay-scale', { track: 'planner', level: 2, storyStep: 'payment' }, 'start'],
  ['pay-slices', { track: 'manager', level: 5, storyStep: 'payment' }, 'start'],
  ['pay-trays-fill', { track: 'manager', level: 2, storyStep: 'payment' }, 'start'],
  ['pay-trays-share', { track: 'manager', level: 3, storyStep: 'payment' }, 'start'],
  ['pay-keypad', { track: 'planner', level: 1, storyStep: 'payment' }, 'start'],
  // the same screens after playing: a drawer full of every coin, dealt trays, a full scale, a solved order
  ['pay-drawer-full', { track: 'manager', level: 4, storyStep: 'payment' }, 'start', async (page) => { for (let k = 0; k < 3; k++) for (const b of await page.locator('.drawer-bin').all()) await b.click(); }],
  ['pay-scale-full', { track: 'planner', level: 2, storyStep: 'payment' }, 'start', async (page) => { for (let k = 0; k < 10; k++) await page.getByRole('button', { name: 'Add 1 kg' }).click(); }],
  ['pay-trays-filled', { track: 'manager', level: 2, storyStep: 'payment' }, 'start', async (page) => { for (let k = 0; k < 12; k++) await page.getByRole('button', { name: 'Add one to every tray' }).click(); }],
  ['pay-solved', { track: 'manager', level: 3, storyStep: 'payment' }, 'start', async (page) => {
    for (let k = 0; k < 20; k++) { const b = page.getByRole('button', { name: 'Share one round' }); if (await b.isDisabled()) break; await b.click(); }
    await page.getByRole('button', { name: 'Use this answer' }).click();
    await page.getByRole('button', { name: /Check answer/ }).click();
  }],
  ['picnic', { storyStep: 'order' }, 'picnic'],
  ['decorator', { storyStep: 'order', inventory: ALL_UP }, 'decorator'],
  ['dashboard', { storyStep: 'order', stats: { completedOrders: 40, independentSuccess: 30, hintsRequested: 12, skillsPracticed: [], badgeCounts }, earnedBadges: [] }, 'dashboard'],
  ['dhivehi-order', { language: 'dv', track: 'manager', level: 5, storyStep: 'order' }, 'start'],
  ['dhivehi-pay', { language: 'dv', track: 'explorer', level: 4, storyStep: 'payment' }, 'start'],
];

async function reach(page, how) {
  if (typeof how === 'function') return how();
  await page.locator('.home-start').click();
  await page.waitForTimeout(300);
  if (how === 'picnic') await page.locator('.game-nav-tabs button').nth(1).click();
  if (how === 'decorator') await page.locator('.game-nav-tabs button').nth(2).click();
  if (how === 'dashboard') await page.locator('.game-nav-tabs button').nth(3).click();
}

/** Everything that scrolls, or sticks out of the window, on the current screen. */
const measure = () => {
  const vw = innerWidth;
  const vh = innerHeight;
  const out = [];
  const se = document.scrollingElement;
  if (se.scrollHeight > vh + 1) out.push(`page scrolls ${se.scrollHeight - vh}px down`);
  if (se.scrollWidth > vw + 1) out.push(`page scrolls ${se.scrollWidth - vw}px sideways`);
  const name = (el) => (el.id ? `#${el.id}` : '') + (typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '') || el.tagName.toLowerCase();
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (el.closest('.sr-only, [aria-hidden="true"], .coin-burst, .dhoni-sail, .game-backdrop, .scale-needle')) continue; // the needle's transparent frame swings past the dial; the needle itself doesn't
    const scrollY = /(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2;
    const scrollX = /(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 2;
    if (scrollY) out.push(`${name(el)} scrolls ${el.scrollHeight - el.clientHeight}px`);
    if (scrollX) out.push(`${name(el)} scrolls ${el.scrollWidth - el.clientWidth}px sideways`);
    // something interactive or textual hanging off the window
    const leaf = el.children.length === 0 || el.matches('button, img, picture, input, select');
    if (leaf && (r.bottom > vh + 1 || r.right > vw + 1 || r.left < -1)) out.push(`${name(el)} off-screen (bottom ${Math.round(r.bottom)} / ${vh})`);
    // ...or cut off inside a box that hides its overflow (a button half under the edge)
    const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (el.matches('button, input, select') || (ownText && !el.closest('button'))) {
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
        const acs = getComputedStyle(a);
        if (!/(hidden|clip)/.test(acs.overflowY + acs.overflowX)) continue;
        if (a.matches('.question-pill, .order-story, .upgrade-name, .badge-name, .product-name, .skill span, .order-meta')) break; // clamped on purpose, full text on tap or in the title
        const ar = a.getBoundingClientRect();
        if (r.bottom > ar.bottom + 2 || r.top < ar.top - 2 || r.right > ar.right + 2 || r.left < ar.left - 2) { out.push(`${name(el)} clipped by ${name(a)}`); }
        break;
      }
    }
  }
  return [...new Set(out)].slice(0, 6);
};

(async () => {
  const server = process.env.BASE ? null : spawn(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  if (server) await new Promise((r) => setTimeout(r, 1500));
  const browser = await chromium.launch();
  const only = (process.env.ONLY || '').split(',').filter(Boolean);
  let bad = 0;
  let total = 0;
  try {
    for (const [vname, vp] of VIEWPORTS) {
      if (only.length && !only.some((o) => vname.includes(o))) continue;
      const { width, height, ...rest } = vp;
      const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', ...rest });
      const page = await ctx.newPage();
      await page.goto(URL, { waitUntil: 'networkidle' });
      for (const [sname, save, how, after] of SCREENS) {
        await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, {
          soundOff: true, language: 'en', uiTheme: 'sunny', currentShopId: 'fruit', avatarId: 'aminath', customerIndex: 2,
          equipped: EQUIP, inventory: ALL_UP, coins: 480, ...save,
        }]);
        await page.reload({ waitUntil: 'networkidle' });
        await reach(page, how);
        await page.waitForTimeout(300);
        if (after) await after(page);
        await page.waitForTimeout(500);
        const issues = await page.evaluate(measure);
        total++;
        if (issues.length) { bad++; console.log(`FAIL ${vname} ${sname}: ${issues.join('; ')}`); }
        else console.log(`PASS ${vname} ${sname}`);
        if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${vname}-${sname}.png`) });
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    server?.kill();
  }
  console.log(bad ? `${bad} of ${total} screens overflow` : `ALL ${total} SCREENS FIT`);
  process.exit(bad ? 1 : 0);
})();
