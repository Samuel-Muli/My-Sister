// Exercise decoded media, phone taps and the real birthday transition without provider accounts.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import '../content.js';

const engine = process.argv[2] || 'chromium';
const playwright = createRequire(import.meta.url)('playwright');
const browser = await playwright[engine].launch(
  engine === 'chromium' ? { executablePath: process.env.BROWSER_BIN } : {}
);
const url = process.env.TEST_URL || 'http://127.0.0.1:4173/dist/';
const reports = 'reports/' + engine;
await mkdir(reports, { recursive: true });
const problems = [];
const { day, month } = gift.birthday;
const birthday = Date.UTC(2028, month - 1, day) - 3 * 3600000;

async function phone(width, height, when, motion = 'no-preference', target = url) {
  const page = await browser.newPage({
    viewport: { width, height }, hasTouch: true, isMobile: true,
    timezoneId: 'Africa/Nairobi', reducedMotion: motion
  });
  page.setDefaultTimeout(9000);
  page.on('popup', popup => {
    problems.push('Unexpected tab');
    popup.close();
  });
  page.on('pageerror', error => problems.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('request', request => {
    if (request.url().startsWith('https:')) problems.push('Unexpected third-party request');
  });
  await page.clock.setFixedTime(new Date(when));
  await page.goto(target);
  await page.waitForSelector('#birthday', { state: 'attached' });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function playing(page, selector, muted) {
  await page.waitForFunction(({ selector, muted }) => {
    const element = document.querySelector(selector);
    return element && !element.paused && element.muted === muted && element.currentTime > .15 &&
      element.readyState >= 2 && (!(element instanceof HTMLVideoElement) ||
      (element.videoWidth > 0 && element.playsInline));
  }, { selector, muted });
  const at = await page.locator(selector).evaluate(element => element.currentTime);
  await page.waitForFunction(({ selector, at }) =>
    document.querySelector(selector).currentTime > at + .22, { selector, at });
}

async function checkLocal(page, type, seek) {
  const selector = type === 'video' ? '#player video' : '#player audio';
  await page.tap('[data-player="' + type + '"]');
  await playing(page, selector, false);
  const control = page.locator(selector);
  assert.equal(await control.evaluate(element => element.controls), true);
  assert.equal(await page.locator('iframe, a[target="_blank"]').count(), 0);
  const box = await control.boundingBox();
  assert.ok(box.width <= page.viewportSize().width);
  if (seek) {
    await page.screenshot({ path: reports + '/player-' + type + '.png' });
    await control.evaluate(media => { media.currentTime = media.duration - .45; });
    await page.waitForSelector('#retry');
    assert.equal(await page.textContent('#retry'), 'Play again');
    await page.tap('#retry');
    await playing(page, selector, false);
  }
  const old = await control.elementHandle();
  await page.tap('#media form button');
  await page.waitForFunction(() => !document.querySelector('#player > *'));
  assert.equal(await old.evaluate(element => element.paused && !element.hasAttribute('src')), true);
  console.log(type, 'decoded, advanced and closed', seek ? 'with seek and replay' : '');
}

try {
  const normal = await phone(390, 844, birthday - 86400000, 'reduce');
  assert.equal(await normal.locator('#preview').getAttribute('src'), null);
  assert.equal(await normal.evaluate(() => performance.getEntriesByType('resource')
    .filter(entry => entry.name.includes('/assets/media/')).length), 0);
  for (const type of ['song', 'video']) {
    if (gift.media[type]) await checkLocal(normal, type, true);
  }
  await normal.close();

  const file = await phone(375, 667, birthday - 86400000, 'reduce',
    pathToFileURL(process.cwd() + '/dist/index.html').href);
  for (const type of ['song', 'video']) {
    if (gift.media[type]) await checkLocal(file, type, false);
  }
  await file.close();

  if (gift.media.video) {
    for (const [width, height] of [[320, 568], [390, 844], [812, 375]]) {
      const page = await phone(width, height, birthday + 5000);
      await page.waitForSelector('#premiere');
      await playing(page, '#preview', true);
      await page.waitForTimeout(900);
      const bounds = await page.locator('#reveal').boundingBox();
      assert.ok(bounds.height >= 44 && bounds.y + bounds.height <= height, 'Sound control must fit on screen');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.screenshot({ path: reports + '/birthday-film-' + width + '.png' });
      await page.tap('#reveal');
      await playing(page, '#preview', false);
      await page.tap('#reveal');
      assert.ok(await page.locator('#preview').evaluate(video => video.paused));
      await page.tap('#reveal');
      await playing(page, '#preview', false);
      await page.tap('.actions [data-letter]');
      assert.ok(await page.locator('#preview').evaluate(video => video.paused));
      await page.tap('#letter button');
      await page.close();
      console.log('Muted preview, sound, pause and resume passed at', width);
    }
    const quiet = await phone(390, 844, birthday + 10000, 'reduce');
    assert.ok(await quiet.locator('#preview').evaluate(video => video.paused));
    await quiet.tap('#reveal');
    await playing(quiet, '#preview', false);
    await quiet.tap('#music');
    await quiet.waitForSelector('#track');
    assert.ok(await quiet.locator('#preview').evaluate(video => video.paused));
    await quiet.close();
    console.log('Reduced motion and single audio source passed');
  }
  assert.deepEqual(problems, []);
} finally {
  await browser.close();
}
