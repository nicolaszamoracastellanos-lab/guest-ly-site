/* Nav fit. The desktop row starts at 1001px, so the ES row (longest labels)
   must fit at every width from there up; below it the row is the logo, the
   language and the menu button, down to 320. Fails when any nav child passes
   the row's content box or the page scrolls sideways.
   --reviews: for a build with REVIEWS_ENABLED on. The reviews read is
   answered inside the browser (scripts/lib/reviews-stub.mjs, never the real
   API) and every view waits for the "Reviews" / "Reseñas" link (phone menu
   only since review round 1, Nov 7), then checks the desktop row holds no
   Reviews link.
   Phone menu on short screens (review round 2 of the Reviews tab, Nov 7):
   the menu opened at 390x664, 375x667, 360x640 and 375x548, EN and ES
   (scripts/lib/menu-fit.mjs): no item under the bar, and the order button
   inside the screen or reachable by scrolling the menu; with --reviews the
   menu holds the seventh link.
   Usage: node scripts/check-nav-fit.mjs [baseUrl] [--reviews]   (default http://localhost:5199) */

import { chromium } from 'playwright';
import { reviewsBody } from './lib/reviews-stub.mjs';
import { FOCUS_VIEWS, MENU_VIEWS, menuFocusProblems, menuProblems } from './lib/menu-fit.mjs';

const base = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'http://localhost:5199';
const reviews = process.argv.includes('--reviews');
const WIDTHS = [320, 390, 1000, 1001, 1100, 1280, 1440];
const browser = await chromium.launch();
const problems = [];
let checked = 0;

for (const lang of ['en', 'es']) {
  for (const width of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.addInitScript((l) => localStorage.setItem('guestly-lang', l), lang);
    if (reviews)
      await ctx.route('**/api/public/reviews**', (route) =>
        route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, json: reviewsBody('open') }),
      );
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    if (reviews) {
      const link = await page.waitForFunction(() => document.querySelector('a[href="#reviews"]'), null, { timeout: 8000 }).catch(() => null);
      if (!link) problems.push(`${lang} ${width}: the Reviews link never showed`);
      if (await page.locator('.nav__links a[href="#reviews"]').count()) problems.push(`${lang} ${width}: a Reviews link in the desktop row`);
    }
    const r = await page.evaluate(() => {
      const inner = document.querySelector('.nav__inner');
      const box = inner.getBoundingClientRect();
      const contentRight = box.right - parseFloat(getComputedStyle(inner).paddingRight);
      const kids = [...inner.children].filter((c) => getComputedStyle(c).display !== 'none').map((c) => c.querySelector('svg') ?? c); /* the menu button's lines, not its tap area */
      const maxRight = Math.max(...kids.map((c) => c.getBoundingClientRect().right));
      return {
        over: Math.round(maxRight - contentRight),
        docW: document.documentElement.scrollWidth,
      };
    });
    const where = `${lang} ${width}`;
    if (r.over > 0) problems.push(`${where}: nav row passes its box by ${r.over}px`);
    if (r.docW > width) problems.push(`${where}: page scrolls sideways (${r.docW}px)`);
    checked++;
    await ctx.close();
  }
}
let menus = 0;
let keys = 0;
for (const lang of ['en', 'es']) {
  for (const [width, height] of MENU_VIEWS) {
    const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.addInitScript((l) => localStorage.setItem('guestly-lang', l), lang);
    if (reviews)
      await ctx.route('**/api/public/reviews**', (route) =>
        route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, json: reviewsBody('open') }),
      );
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const where = `menu ${lang} ${width}x${height}`;
    if (reviews && !(await page.waitForSelector('.nav__menu-links a[href="#reviews"]', { state: 'attached', timeout: 8000 }).catch(() => null)))
      problems.push(`${where}: the Reviews link never showed`);
    await page.locator('.nav__burger').click();
    await page.waitForTimeout(300);
    for (const p of await menuProblems(page)) problems.push(`${where}: ${p}`);
    menus++;
    await ctx.close();
  }
  /* Keyboard through a menu that scrolls: every focused item clear of the bar. */
  for (const [width, height] of FOCUS_VIEWS) {
    const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.addInitScript((l) => localStorage.setItem('guestly-lang', l), lang);
    if (reviews)
      await ctx.route('**/api/public/reviews**', (route) =>
        route.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, json: reviewsBody('open') }),
      );
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const where = `menu keys ${lang} ${width}x${height}`;
    if (reviews && !(await page.waitForSelector('.nav__menu-links a[href="#reviews"]', { state: 'attached', timeout: 8000 }).catch(() => null)))
      problems.push(`${where}: the Reviews link never showed`);
    await page.locator('.nav__burger').click();
    await page.waitForTimeout(300);
    const f = await menuFocusProblems(page);
    if (!f.scrolled) problems.push(`${where}: the menu does not scroll here, so the check proves nothing`);
    for (const p of f.problems) problems.push(`${where}: ${p}`);
    keys++;
    await ctx.close();
  }
}
await browser.close();

if (problems.length) {
  for (const p of problems) console.error(`check-nav-fit: ${p}`);
  console.error(`\ncheck-nav-fit FAILED: ${problems.length} problem(s)`);
  process.exit(1);
}
console.log(`check-nav-fit clean${reviews ? ' with the Reviews link (menu only)' : ''}: ${checked} views (EN, ES; ${WIDTHS.join(', ')}), every nav item inside its row; ${menus} phone menus (${MENU_VIEWS.map((v) => v.join('x')).join(', ')}, EN and ES) clear of the bar with the order button reachable; ${keys} keyboard walks (Tab down, Shift+Tab back) at ${FOCUS_VIEWS.map((v) => v.join('x')).join(', ')}, EN and ES, every focused item clear of the bar`);
