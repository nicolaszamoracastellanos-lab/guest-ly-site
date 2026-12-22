/* WCAG AA contrast of every word on the built pages, as painted: each text
   node's color against the nearest solid background behind it, EN and ES,
   390 and 1440, with every question open and the order form up. 4.5:1, or
   3:1 for large text (24px, or 18.66px bold).
   Usage: node scripts/contrast.mjs [baseUrl]   (default http://localhost:5199) */

import { chromium } from 'playwright';

const base = process.argv[2] || 'http://localhost:5199';
const browser = await chromium.launch();
const bad = new Set();
let count = 0;

function audit() {
  const parse = (s) => {
    const [r, g, b, a = 1] = s.match(/[\d.]+/g).map(Number);
    return { r, g, b, a };
  };
  const lum = ({ r, g, b }) => {
    const [x, y, z] = [r, g, b].map((c) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * x + 0.7152 * y + 0.0722 * z;
  };
  const out = [];
  let n = 0;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement;
    if (!walker.currentNode.textContent.trim() || !el.getClientRects().length || el.closest('script, style, .visually-hidden')) continue;
    const cs = getComputedStyle(el);
    let up = el;
    while (up && parse(getComputedStyle(up).backgroundColor).a < 1) up = up.parentElement;
    const svg = el.closest('svg');
    const [a, b] = [lum(parse(svg ? cs.fill : cs.color)), lum(svg ? { r: 255, g: 255, b: 255 } : parse(getComputedStyle(up ?? document.body).backgroundColor))].sort((x, y) => y - x);
    const ratio = (a + 0.05) / (b + 0.05);
    const px = parseFloat(cs.fontSize);
    n += 1;
    if (ratio < (px >= 24 || (px >= 18.66 && cs.fontWeight >= 700) ? 3 : 4.5)) out.push(`${ratio.toFixed(2)}:1 "${walker.currentNode.textContent.trim().slice(0, 40)}" (${el.className || el.tagName})`);
  }
  return { out, n };
}

for (const lang of ['en', 'es'])
  for (const width of [390, 1440])
    for (const path of ['/', '/privacy/']) {
      const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      await page.addInitScript((l) => localStorage.setItem('guestly-lang', l), lang);
      await page.goto(base + path, { waitUntil: 'networkidle' });
      const look = async () => {
        const r = await page.evaluate(audit);
        count += r.n;
        for (const p of r.out) bad.add(`${path} ${p}`);
      };
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
      await look();
      if (path === '/') {
        for (const id of ['rsvp', 'coordinator', 'seating', 'budget', 'door']) {
          await page.locator(`#tab-${id}`).click();
          await look();
        }
        await page.locator('[data-track="plan-essentials-start"]').click();
        await page.locator('.wiz button[type="submit"]').click();
        await look();
      }
      await ctx.close();
    }
await browser.close();
for (const p of bad) console.error(`contrast: ${p}`);
console.log(bad.size ? `contrast FAILED: ${bad.size} of ${count} texts` : `contrast clean: ${count} texts at AA`);
process.exit(bad.size ? 1 : 0);
