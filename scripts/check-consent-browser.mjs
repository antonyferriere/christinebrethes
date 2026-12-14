import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { startPreview } from './preview.mjs';

const server = startPreview({ port: 0 });
if (!server.listening) await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ headless: true });
await mkdir('consent-screenshots', { recursive: true });
try {
  for (const [label, width, height] of [['mobile-320',320,640],['mobile',390,844],['tablette',768,1024],['bureau',1440,900],['paysage',844,390]]) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    let requests = 0;
    await context.route('https://www.googletagmanager.com/**', route => {
      requests++;
      return route.fulfill({ contentType: 'application/javascript', body: '/* GA stub: no network or data collection */' });
    });
    const page = await context.newPage();
    await page.goto(origin + '/');
    const banner = page.locator('.consent-banner');
    await banner.waitFor({ state: 'visible' });
    assert.ok(await page.evaluate(() => performance.now() - performance.getEntriesByType('navigation')[0].loadEventEnd >= 350), label + ': delayed until after load');
    await banner.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished.catch(() => {}))));
    await page.evaluate(() => document.fonts.ready);
    assert.equal(requests, 0);
    assert.equal(await banner.locator('[aria-modal="true"], [inert]').count(), 0);
    assert.equal(await banner.getAttribute('aria-modal'), null);
    assert.equal(await page.locator('main[inert], .site-header[inert], body[inert]').count(), 0);
    assert.equal(await banner.locator('[data-consent-close]').count(), 0);
    assert.equal(await banner.locator('.button-outline').count(), 0);
    assert.equal(await banner.evaluate(el => getComputedStyle(el).borderTopWidth), '0px');
    assert.equal(await banner.evaluate(el => getComputedStyle(el).position), 'fixed');
    const bounds = await banner.boundingBox();
    assert.ok(bounds.x >= 0 && bounds.y >= 0 && bounds.x + bounds.width <= width + 1 && bounds.y + bounds.height <= height + 1, label + ': fits viewport');
    assert.ok(bounds.height < height * .8, label + ': leaves page usable');
    assert.ok(await banner.evaluate(el => el.scrollWidth <= el.clientWidth + 1), label + ': no horizontal overflow');
    for (const selector of ['[data-consent="no"]','[data-consent="yes"]']) {
      const button = banner.locator(selector);
      const rect = await button.boundingBox();
      assert.ok(rect.height >= 44 && rect.width >= 44, label + ': touch target');
      assert.ok(rect.x >= bounds.x && rect.x + rect.width <= bounds.x + bounds.width + 1, label + ': button fits');
    }
    await page.screenshot({ path: 'consent-screenshots/' + label + '.png', animations: 'disabled' });
    await page.evaluate(() => window.scrollTo(0, 500));
    await page.waitForFunction(() => window.scrollY > 0);
    const scrolled = await banner.boundingBox();
    assert.ok(Math.abs(scrolled.y - bounds.y) < 2, label + ': fixed while scrolling');
    // Underlying navigation remains actionable, not modal.
    const link = page.locator('.site-header a[href="/"]').first();
    await link.click({ trial: true });
    await banner.locator('[data-consent="no"]').click();
    await banner.waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('cb-consent-v1')).analytics), false);
    assert.equal(requests, 0);
    await page.goto(origin + '/accompagnements/sante-travail/');
    assert.equal(await banner.isVisible(), false);
    await page.locator('[data-cookie-settings]').click();
    await banner.locator('[data-consent="yes"]').click();
    await page.waitForFunction(() => Boolean(document.getElementById('cb-ga-script')));
    await page.waitForFunction(() => window.dataLayer.some(command => command[0] === 'event' && command[1] === 'page_view'));
    assert.equal(await page.evaluate(() => window.dataLayer.find(c => c[0] === 'event' && c[1] === 'page_view')[2].page_location), origin + '/accompagnements/sante-travail/');
    await page.locator('[data-cookie-settings]').click();
    await banner.locator('[data-consent="yes"]').press('Escape');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('cb-consent-v1')).analytics), true);
    await page.goto(origin + '/accompagnements/pleine-conscience/');
    await page.waitForFunction(() => Boolean(document.getElementById('cb-ga-script')));
    await page.locator('[data-cookie-settings]').click();
    await banner.locator('[data-consent="no"]').click();
    await page.waitForFunction(() => !document.getElementById('cb-ga-script') && JSON.parse(localStorage.getItem('cb-consent-v1')).analytics === false);
    await context.close();
    console.log(label + ': responsive, consent, navigation OK');
  }
  const reduced = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const reducedPage = await reduced.newPage();
  await reducedPage.goto(origin + '/');
  const reducedBanner = reducedPage.locator('.consent-banner');
  await reducedBanner.waitFor({ state: 'visible' });
  assert.equal(await reducedBanner.evaluate(el => getComputedStyle(el).animationName), 'none');
  await reduced.close();
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
