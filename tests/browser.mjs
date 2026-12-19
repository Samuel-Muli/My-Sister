import '../content.js';
import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const url = process.env.TEST_URL || 'http://127.0.0.1:4173/dist/';
const engine = process.argv[2] || 'chromium';
const browser = engine === 'webkit' ? await webkit.launch()
  : await chromium.launch({ executablePath: process.env.BROWSER_BIN });
const reports = 'reports/' + engine;
await mkdir(reports, { recursive: true });
const problems = [];
const { photos, wishes, letter, media: selections, copy, name } = globalThis.gift;
const count = wishes.length;
const counter = index => (index % count + 1) + ' / ' + count;
const check = async (page, label) => {
  if (engine !== 'chromium') return;
  if (!await page.evaluate(() => Boolean(window.axe))) {
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  }
  const violations = await page.evaluate(async () => {
    const options = { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } };
    return (await window.axe.run(document, options)).violations.map(({ id, nodes }) =>
      [id, nodes.slice(0, 4).map(node => [node.target, node.failureSummary])]);
  });
  if (violations.length) problems.push({ label, violations });
};
async function setup(width, height, options = {}) {
  const page = await browser.newPage({
    viewport: { width, height }, hasTouch: width < 800, isMobile: width < 800,
    reducedMotion: 'reduce', timezoneId: 'Africa/Nairobi', ...options
  });
  page.setDefaultTimeout(6000);
  page.on('pageerror', error => problems.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('response', response => {
    if (response.status() >= 400) problems.push([response.status(), response.url()]);
  });
  return page;
}
async function visit(page, target = url, ordinary = true) {
  if (ordinary) {
    const { month, day } = gift.birthday;
    await page.clock.setFixedTime(new Date(Date.UTC(2028, month - 1, day - 1, 12)));
  }
  await page.goto(target);
  await page.waitForSelector('.actions');
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('iframe').count(), 0);
  assert.equal(await page.locator('#music').getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('#memories').isVisible(), photos.length > 0);
  assert.equal(await page.evaluate(() => performance.getEntriesByType('resource')
    .filter(entry => entry.name.startsWith('https://')).length), 0);
}
async function layout(page, width) {
  const result = await page.evaluate(() => {
    const box = selector => document.querySelector(selector).getBoundingClientRect();
    return {
      overflow: document.documentElement.scrollWidth - innerWidth,
      header: Math.round(box('.bar').height),
      nameFits: box('h1').right <= innerWidth && box('h1').left >= 0,
      art: document.querySelector('#art img').naturalWidth,
      menu: box('.menu').width
    };
  });
  console.log('Layout', width, result);
  assert.ok(result.overflow <= 1 && result.nameFits && result.art > 0);
  assert.equal(result.menu > 0, width <= 800);
}
async function shot(page, label) {
  await page.screenshot({ path: reports + '/' + label + '.png', animations: 'disabled' });
}

try {
  for (const [width, height] of [[320,568],[390,844],[720,1024],[768,1024],[820,1180],[1024,768],[1440,900],[1920,1080]]) {
    const page = await setup(width, height);
    await visit(page);
    await layout(page, width);
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    await shot(page, 'cover-' + width);
    if (width === 390) {
      await check(page, 'phone');
      const source = await page.locator('#art img').evaluate(img => img.currentSrc);
      console.log('Phone cover', source.split('/').pop());
      if (!photos.length) {
        assert.equal(await page.locator('#wishes img[src]').count(), 0, 'Prints should wait below the fold');
      }
      await page.tap(photos.length ? '.actions [data-letter]' : '#seal');
      await page.waitForSelector('#letter[open]');
      await page.tap('#letter button');
      await page.tap('.menu');
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('nav').isVisible(), false);
      await page.tap('.menu');
      await page.tap('nav [data-letter]');
      await page.tap('#letter button');
      await page.tap('.menu');
      await page.tap('nav a[href="#wishes"]');
      assert.equal(await page.locator('nav').isVisible(), false);
      await page.tap('.print >> nth=0');
      await page.evaluate(() => {
        const fire = (type, x) => {
          const point = { clientX: x, clientY: 200 };
          document.querySelector('#frame').dispatchEvent(Object.assign(new Event(type), {
            changedTouches: [point], touches: type === 'touchend' ? [] : [point]
          }));
        };
        fire('touchstart', 240);
        fire('touchend', 20);
      });
      assert.equal(await page.textContent('#counter'), counter(1));
      await shot(page, 'gallery-mobile');
      await page.tap('#viewer form button');
      await page.tap('.menu');
      await page.tap('nav a[href="#birthday"]');
      await page.tap('#blow');
      assert.equal(await page.locator('.cake i').count(), 0);
      await shot(page, 'candles-mobile');
      await page.tap('footer a');
    }
    await page.close();
  }

  const page = await setup(1440, 900);
  const requests = [];
  // Test player lifecycle deterministically without sending visitors' data to a provider in CI.
  await page.route('https://**/*', route => {
    requests.push(route.request().url());
    return route.fulfill({ contentType: 'text/html', body: '<p>Test player</p>' });
  });
  await visit(page);
  await check(page, 'home');
  assert.equal(requests.length, 0);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.className), 'skip');
  await page.keyboard.press('Enter');
  await page.focus('.actions [data-letter]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#letter[open]');
  assert.equal(await page.locator('#writing p').count(), letter.length);
  await shot(page, 'letter');
  await check(page, 'letter');
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => document.activeElement.matches('.actions [data-letter]')), true);
  await page.click(photos.length ? '.actions [data-letter]' : '#seal');
  await page.waitForSelector('#letter[open]');
  await page.keyboard.press('Escape');
  await page.click('nav [data-letter]');
  await page.click('#letter button');
  await page.click('.actions a');
  await page.waitForSelector('nav a[href="#wishes"][aria-current]');
  assert.equal(await page.locator('#wishes .print').count(), count);
  assert.equal(await page.locator('#memories .print').count(), photos.length);
  await page.waitForFunction(() => document.querySelector('#wishes img')?.naturalWidth > 0);
  await shot(page, 'wishes');
  await check(page, 'wishes');
  await page.locator('.print').first().click();
  if (count > 1) {
    await page.click('#previous');
    assert.equal(await page.textContent('#counter'), counter(count - 1));
    await page.click('#next');
  }
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.textContent('#counter'), counter(1));
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.textContent('#counter'), counter(0));
  await check(page, 'gallery');
  await page.keyboard.press('Escape');
  for (const print of await page.locator('.print').all()) {
    await print.scrollIntoViewIfNeeded();
    await print.locator('img[src]').evaluate(image => image.decode());
    await print.click();
    await page.waitForFunction(() => document.querySelector('#frame img')?.naturalWidth > 0);
    await page.click('#viewer form button');
  }
  await page.click('nav a[href="#birthday"]');
  await page.waitForSelector('nav a[href="#birthday"][aria-current]');
  await shot(page, 'birthday');
  await check(page, 'birthday');
  await page.click('#blow');
  assert.ok(await page.textContent('#blessing'));
  await page.click('#blow');
  assert.equal(await page.textContent('#blessing'), '');

  await page.click('#music');
  await page.waitForFunction(() => Number(document.querySelector('#progress').value) > 0);
  await page.locator('#progress').focus();
  await page.keyboard.press('End');
  await page.keyboard.press('Home');
  await page.click('#music');
  assert.equal(await page.locator('#track').isVisible(), false);
  await page.click('#music');
  await page.waitForSelector('#track');
  const available = ['song', 'video'].filter(type => selections[type]);
  for (const type of available) {
    await page.click('[data-player="' + type + '"]');
    const local = type === 'song' ? '#player audio' : '#player video';
    await page.waitForSelector(local);
    assert.equal(await page.locator('#music').getAttribute('aria-pressed'), 'false');
    assert.equal(await page.locator('iframe, [target="_blank"]').count(), 0);
    await check(page, type + ' dialog');
    const item = selections[type];
    if (item.player) {
      await page.click('#switch-player');
      await page.frameLocator('#player iframe').getByText('Test player').waitFor();
      assert.equal(requests.at(-1), item.player);
      const sandbox = await page.locator('#player iframe').getAttribute('sandbox');
      assert.ok(sandbox && !/allow-popups|allow-top-navigation/.test(sandbox));
      assert.ok(!item.player.includes('autoplay=1'));
      await page.click('#switch-player');
      await page.waitForSelector(local);
      assert.equal(await page.locator('iframe').count(), 0);
    }
    await page.click('#media form button');
    await page.waitForFunction(() => !document.querySelector('iframe'));
  }
  await page.click('nav a[href="#home"]');
  await page.click('nav a[href="#wishes"]');
  await page.click('.brand');
  await page.waitForSelector('nav a[href="#home"][aria-current]');
  assert.equal(requests.length, available.filter(type => selections[type].player).length);
  await page.close();
  console.log('Navigation, dialogs, gallery, music position and player lifecycle passed');

  const special = await setup(1280, 800, { reducedMotion: 'no-preference' });
  await special.clock.install({ time: new Date('2027-04-06T23:59:57+03:00') });
  await special.route('**/content.js', async route => {
    const script = await readFile('dist/content.js', 'utf8');
    await route.fulfill({ contentType: 'application/javascript',
      body: script + '\ngift.showMilliseconds = true; gift.birthday = { month: 4, day: 7 };' });
  });
  await visit(special, url, false);
  await special.waitForSelector('#fractions');
  assert.ok(await special.evaluate(() => document.getAnimations().length > 0));
  await special.clock.fastForward(5000);
  await special.waitForSelector('#birthday.today', { state: 'attached' });
  assert.equal(await special.locator('#clock').isVisible(), false);
  assert.equal(await special.textContent('#occasion'), copy.celebration.replaceAll('{name}', () => name));
  if (selections.video) {
    await special.waitForSelector('#premiere');
    await special.waitForFunction(() => document.querySelector('#preview').currentTime > .1);
    assert.ok(await special.locator('#preview').evaluate(video => video.muted));
  }
  await special.click('#blow');
  await special.waitForSelector('.cake i', { state: 'attached' });
  await special.waitForSelector('.cake i', { state: 'detached' });
  await special.clock.fastForward(86400000);
  await special.waitForSelector('#clock');
  assert.equal(await special.locator('#preview').getAttribute('src'), null);
  assert.equal(await special.locator('#reveal').isVisible(), false);
  await special.close();
  console.log('Midnight rollover, celebration and animation cleanup passed');

  if (!photos.length && globalThis.gift.cover.mobileAvif) {
    const retry = await setup(390, 844);
    await retry.route('**/*.avif', route => route.fulfill({ contentType: 'image/avif', body: 'corrupt' }));
    await visit(retry);
    await retry.waitForFunction(() => {
      const cover = document.querySelector('#art img');
      return cover.naturalWidth && cover.currentSrc.endsWith(gift.cover.mobile);
    });
    await retry.close();
    console.log('Mobile image fallback passed');
  }

  const album = await setup(960, 750);
  await album.route('**/content.js', async route => {
    const js = await readFile('dist/content.js', 'utf8');
    await route.fulfill({ contentType: 'application/javascript', body: js +
      '\ngift.photos = [{ ...gift.wishes[0], thumb: "assets/images/invalid.jpg" }, ' +
      '{ ...gift.wishes.at(-1), src: "assets/images/invalid.jpg" }];' });
  });
  await album.route('**/invalid.jpg', route => route.fulfill({ contentType: 'image/jpeg', body: 'broken' }));
  await album.goto(url);
  await album.waitForSelector('#art.portrait');
  await album.click('nav a[href="#memories"]');
  await album.waitForSelector('#memories .unavailable');
  await album.waitForFunction(() => document.querySelector('#memories img')?.naturalWidth > 0);
  await album.locator('#memories .print').last().click();
  await album.waitForSelector('#frame .unavailable');
  await album.click('#previous');
  await album.waitForSelector('#frame img');
  await album.keyboard.press('Escape');
  await album.close();
  console.log('Optional album, thumbnail recovery and unavailable image passed');

  const fallback = await setup(390, 844, { javaScriptEnabled: false });
  await fallback.goto(url);
  assert.ok(await fallback.locator('noscript').first().isVisible() ||
    (await fallback.locator('#home').innerText()).includes(wishes[0].caption));
  assert.equal(await fallback.locator('#seal').isVisible(), false);
  await fallback.close();
  console.log('No-script fallback passed');

  const local = await setup(1024, 768);
  await visit(local, pathToFileURL(process.cwd() + '/index.html').href);
  await local.click('.actions [data-letter]');
  await local.waitForSelector('#letter[open]');
  await local.close();
  console.log('Direct file launch passed');
  if (problems.length) console.error(JSON.stringify(problems));
  assert.equal(problems.length, 0, 'Accessibility, console or network failures');
  console.log(engine + ' passed.');
} finally {
  await browser.close();
}
