/* Wizard walkthrough (Part 4 VERIFY): drives the form and the payment step in EN and ES,
   both themes, screenshots both, and intercepts the FormSubmit call to
   verify the payload shape WITHOUT hitting the real inbox (request aborted
   unless --send-one is passed). */

import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const baseUrl = process.argv[2] || 'http://localhost:5199';
const outDir = process.argv[3] || '../docs/wave5-screens/c-wizard';
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
let failures = 0;
const check = (label, ok) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
  if (!ok) failures++;
};

for (const [lang, theme, vp] of [
  ['en', 'night', { width: 1440, height: 900 }],
  ['es', 'day', { width: 390, height: 844 }],
]) {
  const ctx = await browser.newContext({ viewport: vp, reducedMotion: 'reduce' });
  const page = await ctx.newPage();

  let payload = null;
  await page.route('**/formsubmit.co/**', async (route) => {
    payload = JSON.parse(route.request().postData() || '{}');
    await route.abort(); /* dry run: never spam the real inbox */
  });

  await page.addInitScript(
    ([t, l]) => {
      localStorage.setItem('gl-theme', t);
      localStorage.setItem('guestly-lang', l);
    },
    [theme, lang],
  );
  await page.goto(baseUrl, { waitUntil: 'networkidle' });

  const tag = `${lang}-${theme}-${vp.width}`;

  /* Open the wizard from the nav CTA (burger flow on mobile). */
  if (vp.width < 880) {
    await page.click('.nav__burger');
    await page.waitForTimeout(400);
    await page.click('.nav__menu-foot .btn--gold');
  } else {
    await page.click('.nav__actions .btn--gold');
  }
  await page.waitForSelector('.wiz');
  await page.waitForTimeout(400);

  /* The form: guests, add-on, who, when and where. */
  const continueDisabled = await page.locator('.wiz__continue').isDisabled();
  check(`[${tag}] continue disabled before range pick`, continueDisabled);
  await page.click('.wiz-range >> nth=1'); /* 161 to 300 */
  const picked = await page.locator('.wiz-pick__name').textContent();
  check(`[${tag}] 161 to 300 guests picks Signature`, /Signature/.test(picked || ''));
  /* EN picks the $79 one-time add-on, ES the $19/mo subscription. */
  const addonChoice = lang === 'es' ? 'monthly' : 'once';
  await page.check(`.wiz-addon input[value="${addonChoice}"]`);
  const field = page.locator('.wiz__fields .field input');
  await field.nth(0).fill(lang === 'es' ? 'Ana y Luis' : 'Anna and Luis');
  await field.nth(1).fill('demo@example.com');
  await field.nth(2).fill('2027-03-20');
  await field.nth(3).fill('Tarija, Bolivia');
  await page.screenshot({ path: `${outDir}/wiz-form-${tag}.png` });
  await page.click('.wiz__continue');
  await page.waitForTimeout(600);

  check(`[${tag}] FormSubmit fired when the form is sent`, payload !== null);
  if (payload) {
    const keys = Object.keys(payload);
    const expected = ['couple', 'email', 'wedding_date', 'location', 'guest_range', 'plan', 'ai_coordinator', 'price'];
    check(`[${tag}] payload has order fields`, expected.every((k) => keys.includes(k)));
    check(`[${tag}] payload addon recorded`, /yes/.test(payload.ai_coordinator || ''));
    check(`[${tag}] payload date`, payload.wedding_date === '2027-03-20');
  }

  /* Payment step: live Stripe checkout for plan + add-on, and the refund link. */
  const expectLink = addonChoice === 'monthly' ? '4gMcMY3o96hp12Z70A63K06' : '00w4gscYJ9tB7rn5Ww63K04';
  const expectTotal = addonChoice === 'monthly' ? '418' : '478';
  const payHref = (await page.locator('.wiz-pay .btn--gold').getAttribute('href')) || '';
  check(`[${tag}] payment pay button opens Stripe`, /^https:\/\/buy\.stripe\.com\//.test(payHref));
  check(`[${tag}] payment uses the Signature + Coordinator (${addonChoice}) link`, payHref.includes(expectLink));
  check(`[${tag}] payment prefills the email`, /prefilled_email=demo%40example\.com/.test(payHref));
  const payText = await page.locator('.wiz-pay .btn--gold').textContent();
  check(`[${tag}] payment total is plan + add-on ($${expectTotal})`, (payText || '').includes(`$${expectTotal}`));
  const priceRow = await page.locator('.wiz-summary dd').last().textContent();
  if (addonChoice === 'monthly') check(`[${tag}] payment price row says then $19/mo`, /\$19\/m/.test(priceRow || ''));
  if (payload) check(`[${tag}] payload price is the total`, (payload.price || '').includes(`$${expectTotal}`));
  const refundHref = await page.locator('.wiz-pay__refund a').getAttribute('href');
  check(`[${tag}] payment links the refund policy`, refundHref === '/refunds');
  await page.screenshot({ path: `${outDir}/wiz-payment-${tag}.png` });

  await ctx.close();
}

await browser.close();
console.log(failures === 0 ? '\nALL PASS' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
