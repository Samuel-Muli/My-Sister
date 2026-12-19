// Optional live smoke test. Use only when you want both providers contacted.
// No sign-in, cookies or personal test data are supplied.
import { chromium } from 'playwright';

const browser = await chromium.launch({ executablePath: process.env.BROWSER_BIN });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(8000);
  await page.goto('http://127.0.0.1:4173/dist/');
  for (const type of ['song', 'video']) {
    const trigger = page.locator('[data-player="' + type + '"]');
    if (!await trigger.isVisible()) continue;
    await trigger.click();
    const frame = page.frameLocator('#player iframe');
    const link = await page.locator('#external').getAttribute('href');
    const response = await page.request.get(link, { timeout: 9000 }).catch(() => null);
    console.log('Provider', type, 'direct link HTTP', response?.status() || 'unavailable');
    try {
      const play = frame.locator('button.ytp-large-play-button, button[aria-label^="Play"], ' +
        'button[title^="Play"], .play, #play, .fa-play, .jp-play').first();
      if (await play.isVisible()) await play.click();
      const media = frame.locator('video, audio').first();
      await media.waitFor({ state: 'attached' });
      if (await media.evaluate(item => item.paused)) {
        await media.evaluate(item => Promise.race([
          item.play().catch(() => {}), new Promise(resolve => setTimeout(resolve, 3000))
        ]));
      }
      await page.waitForTimeout(2500);
      const advanced = await media.evaluate(item => !item.paused && item.currentTime > 0);
      console.log('Provider', type, 'playback advanced', advanced);
    } catch {
      console.log('Provider', type, 'playback could not be verified in this browser.');
    } finally {
      await page.locator('#media button').click();
    }
  }
} finally {
  await browser.close();
}
