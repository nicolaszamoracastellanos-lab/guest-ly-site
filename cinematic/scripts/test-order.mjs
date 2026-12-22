/* The home page in use (Playwright): the hero chat, the tool tabs, the
   guest slider and the order form up to Stripe, at 390x844 in English and
   1440x900 in Spanish. The order email, Stripe and the demo concierge are
   answered inside the browser: nothing leaves this machine. Builds the page
   with every switch off into a temp folder (never cinematic/dist). Proves:
   A. chat: a tapped question answers from the page itself with no request,
      the unknown one is flagged to the couple; a typed one posts exactly
      {message} to the sandbox demo and shows its reply; a second within
      three seconds waits; no answer says so; the sixth is the last.
   B. tools: each tab's button changes its figures, arrow keys move between
      tabs, old links (#coordinator, #platform=checkin, #compare) land on
      what took their place.
   C. prices: 160, 170, 300 and 310 guests pick the right plan; the
      Coordinator changes the totals, once and monthly, never on Grande.
   D. order form: wrong fields say so and take focus with nothing sent; each
      of the seven plan and Coordinator choices emails the order once and
      opens its own Stripe link with the email and a reference; a failed or
      slow email still opens Stripe; too small a plan warns; Tab stays in,
      Escape closes and focus returns.
   No sideways scroll from 320 to 1920. No console or page error.
   Usage: node scripts/test-order.mjs */

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { ORDER_INBOX, PAY_LINKS, SANDBOX_BOT_ENDPOINT } from '../src/config.ts';
import { copy } from '../src/copy.ts';
import { COORDINATOR_MONTHLY, COORDINATOR_ONCE, PLANS } from '../src/pricing.ts';
import { buildSite, serveDir } from './lib/temp-site.mjs';

const failures = [];
let checks = 0;
const check = (cond, msg) => {
  checks += 1;
  if (!cond) failures.push(msg);
};

const work = mkdtempSync(join(tmpdir(), 'gl-order-'));
buildSite(work, { GL_BOOKING_ENABLED: '0', GL_GUIDES_ENABLED: '0', GL_REVIEWS_ENABLED: '0' });
const { server, url } = await serveDir(work);
const browser = await chromium.launch();
const errors = [];

async function open({ lang = 'en', width = 390, path = '/', mail = 'ok' } = {}) {
  const phone = width < 600;
  const ctx = await browser.newContext({ viewport: { width, height: phone ? 844 : 900 }, isMobile: phone, hasTouch: phone, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errors.push(`${lang} ${width}: ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`${lang} ${width}: ${e.message}`));
  await page.addInitScript((l) => localStorage.setItem('guestly-lang', l), lang);
  const seen = { mail: [], stripe: [], chat: [], reply: 'ok', mailMode: mail };
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
  await ctx.route('https://formsubmit.co/**', async (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    seen.mail.push({ url: route.request().url(), body: JSON.parse(route.request().postData()) });
    if (seen.mailMode === 'fail') return route.abort();
    if (seen.mailMode === 'slow') await new Promise((r) => setTimeout(r, 5000));
    return route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: '{"success":"true"}' }).catch(() => {});
  });
  /* A 204 keeps the page, as when a couple comes back from Stripe. */
  await ctx.route('https://buy.stripe.com/**', (route) => {
    seen.stripe.push(new URL(route.request().url()));
    return route.fulfill({ status: 204 });
  });
  await ctx.route(SANDBOX_BOT_ENDPOINT, (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    seen.chat.push(JSON.parse(route.request().postData()));
    return seen.reply === 'ok'
      ? route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: '{"reply":"Here is the answer."}' })
      : route.fulfill({ status: 500, headers: cors, body: '{}' });
  });
  await page.goto(url + path, { waitUntil: 'networkidle' });
  return { ctx, page, seen, t: copy[lang] };
}
const guests = (page, n) =>
  page.locator('#guests').evaluate((el, v) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, String(v));
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, n);
const totals = async (page) => (await page.locator('.plan__num').allInnerTexts()).map(Number);
const until = async (fn, ms = 4000) => {
  const end = Date.now() + ms;
  while (!fn() && Date.now() < end) await new Promise((r) => setTimeout(r, 40));
  return fn();
};

for (const [lang, width] of [['en', 390], ['es', 1440]]) {
  const { ctx, page, seen, t } = await open({ lang, width });
  const tag = `${lang} ${width}`;

  /* A. chat */
  const log = page.locator('.chat');
  await page.locator('.asks__chips button').nth(2).click();
  await log.getByText('A cerimônia começa às 16h').waitFor();
  await page.locator('.asks__chips button').nth(4).click();
  await log.getByText(t.chat.flagged).waitFor();
  check(seen.chat.length === 0, `A ${tag}: a tapped question went to the demo`);
  const ask = page.locator('.asks__form input');
  const send = async (text) => {
    await ask.fill(text);
    await ask.press('Enter');
  };
  await send('  Is there parking?  ');
  await log.getByText('Here is the answer.').waitFor();
  check(JSON.stringify(seen.chat) === '[{"message":"Is there parking?"}]', `A ${tag}: posted ${JSON.stringify(seen.chat)}`);
  await send('And a bus?');
  check((await page.locator('.asks__note').innerText()) === t.chat.rateNote && seen.chat.length === 1, `A ${tag}: a quick second question`);
  check((await ask.inputValue()) === 'And a bus?', `A ${tag}: the waiting question was lost`);
  seen.reply = 'down';
  await page.waitForTimeout(3000);
  await ask.press('Enter');
  await page.getByText(t.chat.errorNote).waitFor();
  check((await page.locator('.bubble--typing').count()) === 0, `A ${tag}: still "typing" after no answer`);
  if (lang === 'en') {
    seen.reply = 'ok';
    for (let i = 3; i <= 6; i++) {
      await page.waitForTimeout(3000);
      await send(`Question ${i}`);
    }
    await page.waitForTimeout(3000);
    await send('One more');
    check((await page.locator('.asks__note').innerText()) === t.chat.limitNote && seen.chat.length === 6, `A ${tag}: ${seen.chat.length} questions reached the demo`);
  }

  /* B. tools */
  const head = page.locator('.tool__head');
  await page.locator('.tool__night .btn--gold').click();
  check((await page.locator('#tab-rsvp').getAttribute('aria-selected')) === 'true', `B ${tag}: RSVP on the site did not open the RSVPs`);
  await page.locator('.guest button[aria-pressed="false"]').first().click();
  check((await head.innerText()).includes('120'), `B ${tag}: RSVP count ${await head.innerText()}`);
  await page.keyboard.press('Shift+Tab');
  await page.locator('#tab-rsvp').press('ArrowRight');
  check(await page.locator('#tab-coordinator').evaluate((e) => e === document.activeElement && e.ariaSelected === 'true'), `B ${tag}: ArrowRight`);
  await page.locator('.change .do').first().click();
  check((await head.innerText()).includes('121'), `B ${tag}: Coordinator ${await head.innerText()}`);
  for (const [id, want] of [['seating', '40'], ['budget', '$2,375'], ['door', null]]) {
    await page.locator(`#tab-${id}`).click();
    await page.locator('.tool .do, .tool__night .btn--gold').first().click();
    const text = await page.locator('.tool').innerText();
    check(text.includes(want ?? '87'), `B ${tag}: ${id} does not show ${want ?? '87'}`);
  }

  /* C. prices */
  for (const [n, name] of [[160, 'Essentials'], [170, 'Signature'], [300, 'Signature'], [310, 'Grande']]) {
    await guests(page, n);
    check((await page.locator('.plan--on .plan__name').innerText()) === name, `C ${tag}: ${n} guests`);
  }
  await guests(page, 520);
  check((await page.locator('.count output').innerText()) === '500+' && (await page.locator('.pricing__over').count()) === 1, `C ${tag}: over 500`);
  await guests(page, 140);
  const base = Object.values(PLANS).map((p) => p.price);
  const plus = (n) => [base[0] + n, base[1] + n, base[2]];
  check(String(await totals(page)) === String(base), `C ${tag}: totals ${await totals(page)}`);
  await page.locator('.addon input').check();
  check(String(await totals(page)) === String(plus(COORDINATOR_ONCE)), `C ${tag}: with the Coordinator once ${await totals(page)}`);
  await page.locator('.addon__pay input[value="monthly"]').check();
  check(String(await totals(page)) === String(plus(COORDINATOR_MONTHLY)), `C ${tag}: with the Coordinator monthly ${await totals(page)}`);
  await page.locator('.addon input').uncheck();

  /* D. order form: checks before anything is sent */
  await guests(page, 180);
  const start = page.locator('[data-track="plan-essentials-start"]');
  await start.click();
  check((await page.locator('.wiz__sub--warn').innerText()).includes('Signature'), `D ${tag}: no warning for 180 guests on Essentials`);
  const submit = page.locator('.wiz button[type="submit"]');
  await submit.click();
  check((await page.locator('.wiz__error').innerText()) === t.order.namesError && (await page.evaluate(() => document.activeElement.name)) === 'names', `D ${tag}: empty names`);
  await page.locator('.wiz input[name="names"]').fill('Ana & Luís');
  await page.locator('.wiz input[name="email"]').fill('ana@');
  await submit.click();
  check((await page.locator('.wiz__error').innerText()) === t.order.emailError && (await page.evaluate(() => document.activeElement.name)) === 'email', `D ${tag}: bad email`);
  check(seen.mail.length + seen.stripe.length === 0, `D ${tag}: something was sent with wrong fields`);
  for (let i = 0; i < 12; i++) await page.keyboard.press('Tab');
  check(await page.evaluate(() => Boolean(document.activeElement.closest('.wiz'))), `D ${tag}: Tab left the form`);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `D ${tag}: sideways scroll with the form open`);
  await page.keyboard.press('Escape');
  check((await page.locator('.wiz').count()) === 0 && (await start.evaluate((e) => e === document.activeElement)), `D ${tag}: Escape did not close, or focus was lost`);

  /* D. each plan and Coordinator choice opens its own link */
  for (const key of Object.keys(PAY_LINKS)) {
    const [plan, ...rest] = key.split('-');
    const addon = rest.at(-1) === 'monthly' ? 'monthly' : rest.length ? 'once' : 'none';
    await page.locator('.addon input').setChecked(addon !== 'none');
    if (addon !== 'none') await page.locator(`.addon__pay input[value="${addon}"]`).check();
    seen.mail.length = 0;
    seen.stripe.length = 0;
    await page.locator(`[data-track="plan-${plan}-start"]`).click();
    await page.locator('.wiz input[name="names"]').fill('Ana & Luís');
    await page.locator('.wiz input[name="email"]').fill('ana@example.com');
    await page.locator('.wiz input[name="date"]').fill('2027-05-15');
    await page.locator('.wiz input[name="city"]').fill('La Paz, Bolivia');
    await submit.click();
    await until(() => seen.stripe.length > 0);
    const total = PLANS[plan].price + { none: 0, once: COORDINATOR_ONCE, monthly: COORDINATOR_MONTHLY }[addon];
    const [s, m] = [seen.stripe[0], seen.mail[0]];
    check(seen.stripe.length === 1 && s.origin + s.pathname === PAY_LINKS[key], `D ${tag} ${key}: opened ${s}`);
    check(s?.searchParams.get('prefilled_email') === 'ana@example.com' && s.searchParams.get('client_reference_id') === 'ana-luis-2027-05-15', `D ${tag} ${key}: ${s?.search}`);
    check(seen.mail.length === 1 && m.url === `https://formsubmit.co/ajax/${ORDER_INBOX}`, `D ${tag} ${key}: ${seen.mail.length} order emails`);
    check(
      m?.body.couple === 'Ana & Luís' && m.body.email === 'ana@example.com' && m.body.wedding_date === '2027-05-15' && m.body.location === 'La Paz, Bolivia' && m.body.guest_range === '180 guests' && m.body.language === lang,
      `D ${tag} ${key}: order ${JSON.stringify(m?.body)}`,
    );
    check(m?.body.price.startsWith(`$${total} `) && (m.body.ai_coordinator === 'no') === (addon === 'none' && plan !== 'grande'), `D ${tag} ${key}: price ${m?.body.price}, Coordinator ${m?.body.ai_coordinator}`);
    /* Back from Stripe: the same link is there to press. */
    check((await page.locator('.wiz-pay .btn--gold').getAttribute('href')) === s?.href, `D ${tag} ${key}: the Pay link differs`);
    check((await page.locator('.wiz-pay .btn--gold').innerText()).includes(`$${total}`), `D ${tag} ${key}: the Pay label`);
    check((await page.locator('.wiz-pay a[href="/refunds"]').count()) === 1, `D ${tag} ${key}: no refund link`);
    await page.locator('.wiz__close').click();
  }
  await ctx.close();
}

/* D. the email fails or is slow: Stripe opens all the same. */
for (const mail of ['fail', 'slow']) {
  const { ctx, page, seen } = await open({ mail });
  await page.locator('[data-track="plan-signature-start"]').click();
  await page.locator('.wiz input[name="names"]').fill('Ana');
  await page.locator('.wiz input[name="email"]').fill('ana@example.com');
  await page.locator('.wiz button[type="submit"]').click();
  check(await until(() => seen.stripe.length === 1, 3000), `D email ${mail}: Stripe did not open`);
  await ctx.close();
}

/* B. links from the old page */
for (const [hash, section, tab] of [
  ['#coordinator', 'platform', 'coordinator'],
  ['#platform=checkin', 'platform', 'door'],
  ['#platform=planner', 'planners', null],
  ['#compare', 'pricing', null],
  ['#founding', 'proof', null],
  ['#faq', 'faq', null],
]) {
  const { ctx, page } = await open({ path: `/${hash}` });
  await page.waitForTimeout(150);
  const top = await page.evaluate((id) => Math.round(document.getElementById(id).getBoundingClientRect().top), section);
  check(Math.abs(top - 64) <= 2, `B ${hash}: #${section} is at ${top}px`);
  if (tab) check((await page.locator(`#tab-${tab}`).getAttribute('aria-selected')) === 'true', `B ${hash}: the ${tab} tab is not open`);
  await ctx.close();
}

/* Widths */
for (const lang of ['en', 'es']) {
  const { ctx, page } = await open({ lang, width: 1440 });
  for (const width of [320, 360, 390, 700, 820, 821, 1000, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 844 });
    const over = await page.evaluate(() =>
      [...document.querySelectorAll('body *')]
        .filter((e) => e.getClientRects().length && !e.closest('.tabs, .skip-link, canvas, .visually-hidden') && e.getBoundingClientRect().right > innerWidth + 1)
        .map((e) => e.className || e.tagName)
        .slice(0, 4),
    );
    check(over.length === 0 && (await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)), `width ${lang} ${width}: past the edge ${JSON.stringify(over)}`);
  }
  await ctx.close();
}

check(errors.length === 0, `console or page errors: ${errors.slice(0, 5).join(' | ')}`);
await browser.close();
server.close();
rmSync(work, { recursive: true, force: true });

if (failures.length) {
  for (const f of failures) console.error(`test-order: ${f}`);
  console.error(`\ntest-order FAILED: ${failures.length} of ${checks} checks`);
  process.exit(1);
}
console.log(`test-order clean: ${checks} checks (hero chat and its limits, tool tabs, plan by guest count, ${Object.keys(PAY_LINKS).length} Stripe links in EN and ES with the order email, old links, no sideways scroll)`);
