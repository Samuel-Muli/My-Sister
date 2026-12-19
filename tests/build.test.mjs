import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import '../content.js';

test('personalization reaches the fallback and keeps family photos out of social metadata', async t => {
  const root = await mkdtemp(join(tmpdir(), 'letter-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const path of ['tools', 'scripts', 'assets', 'index.html', 'script.js', 'styles.css']) {
    await cp(path, join(root, path), { recursive: true });
  }
  const settings = structuredClone(globalThis.gift);
  settings.name = 'A & B';
  settings.birthday = { month: 2, day: 29 };
  settings.photos = [{ ...settings.wishes[0], thumb: settings.wishes[0].src }];
  settings.copy.title = 'For {name}';
  async function run(base) {
    await writeFile(join(root, 'content.js'), 'globalThis.gift = ' + JSON.stringify(settings));
    return spawnSync(process.execPath, ['tools/build.mjs'], {
      cwd: root, env: { ...process.env, SITE_URL: base }, encoding: 'utf8'
    });
  }

  const site = 'https://example.org/letters/';
  const ok = await run(site);
  assert.equal(ok.status, 0, ok.stderr);
  const html = await readFile(join(root, 'dist/index.html'), 'utf8');
  assert.ok(html.includes('<title>For A &amp; B</title>'));
  assert.ok(html.includes('29 February'));
  assert.ok(html.includes('id="art" class="portrait"'));
  assert.ok(html.includes('<img src="' + settings.photos[0].src + '"'));
  assert.ok(html.includes('property="og:image" content="' + site + (settings.cover.small || settings.cover.src) + '"'));
  assert.ok(html.includes('rel="canonical" href="' + site + '"'));
  for (const item of Object.values(settings.media).filter(Boolean)) {
    const built = await readFile(join(root, 'dist', item.src));
    assert.deepEqual(built, await readFile(item.src));
  }
  const song = settings.media.song;
  settings.media.song = { src: 'assets/media/missing-test-song.mp3' };
  assert.match((await run(site)).stderr, /missing-test-song/);
  settings.media.song = { src: 'https://example.org/song.mp3' };
  assert.match((await run(site)).stderr, /local song/);
  settings.media.song = song;
  assert.equal((await run('http://example.org/')).status, 1);
  settings.birthday.day = 30;
  assert.match((await run(site)).stderr, /Invalid birthday/);
  settings.birthday.day = 28;
  settings.photos[0].src = 'assets/images/missing-test-photo.jpg';
  assert.match((await run(site)).stderr, /missing-test-photo/);
});
