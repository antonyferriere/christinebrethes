import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium } from 'playwright';
import { startPreview } from './preview.mjs';

const pages = [
  '/', '/accompagnements/', '/accompagnements/coaching-professionnel/',
  '/accompagnements/sante-travail/', '/accompagnements/pleine-conscience/',
  '/tarifs/', '/a-propos/', '/entreprises-organisations/'
];
const server = startPreview({ port: 0 });
if (!server.listening) await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
try {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    for (const width of [320, 390, 768, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      await page.route('**/*', route => new URL(route.request().url()).origin === origin
        ? route.continue() : route.abort());
      for (const path of pages) {
        const label = width + 'px ' + path;
        const response = await page.goto(origin + path);
        assert.equal(response.status(), 200, label);
        await page.evaluate(() => document.fonts.ready);
        assert.ok(await page.locator('main h1').first().isVisible(), label);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
        assert.equal(overflow, false, label);
        const broken = await page.locator('main img').evaluateAll(async images => {
          await Promise.allSettled(images.map(image => {
            image.loading = 'eager';
            if (image.dataset.srcset) image.srcset = image.dataset.srcset;
            if (image.dataset.src) image.src = image.dataset.src;
            return image.decode();
          }));
          return images.filter(image => !image.naturalWidth).map(image => image.currentSrc || image.src);
        });
        assert.deepEqual(broken, [], label + ' ' + broken.join(', '));
        for (const link of await page.locator('main .offer-content h3 a').all()) {
          const href = await link.getAttribute('href');
          assert.ok(pages.includes(href), label + ' ' + href);
        }
        const triggers = page.locator('.editorial-price-card .domain-trigger');
        const expected = {
          '/tarifs/': 4,
          '/accompagnements/coaching-professionnel/': 3,
          '/accompagnements/pleine-conscience/': 1,
        };
        assert.equal(await triggers.count(), expected[path] ?? 0, label);
        for (const trigger of await triggers.all()) {
          await trigger.focus();
          await page.keyboard.press('Enter');
          const dialog = page.locator('dialog[open]');
          await dialog.waitFor({ state: 'visible', timeout: 3000 });
          assert.ok(await dialog.locator('.program-detail').isVisible(), label);
          assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1), label);
          await page.keyboard.press('Escape');
          await dialog.waitFor({ state: 'hidden' });
          assert.ok(await trigger.evaluate(el => document.activeElement === el), label);
        }
        console.log('OK', label);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
} finally {
  server.close();
}
