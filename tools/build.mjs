import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import '../content.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const config = globalThis.gift;
const { cover, name, copy, photos, wishes, birthday, media } = config;
const text = value => value.replaceAll('{name}', () => name);
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const date = new Date(2000, birthday.month - 1, birthday.day);
if (date.getMonth() !== birthday.month - 1 || date.getDate() !== birthday.day) {
  throw Error('Invalid birthday. Use a calendar month and day.');
}
if (!name.trim() || !wishes.length || !config.letter.length) {
  throw Error('Add a name, at least one wish and a letter in content.js.');
}
const files = new Set(['styles.css', 'script.js', 'content.js', 'scripts/calendar.js',
  'scripts/music.js', 'scripts/players.js', 'scripts/gallery.js', 'assets/monogram.svg',
  'assets/fonts/cormorant-garamond-OFL.txt', 'assets/fonts/dm-sans-OFL.txt']);
for (const [type, item] of Object.entries(media)) {
  if (!item) continue;
  const supported = type === 'song' ? /\.(mp3|m4a|ogg)$/i : /\.(mp4|webm)$/i;
  if (!/^assets\/media\/[\w./-]+$/.test(item.src) || !supported.test(item.src)) {
    throw Error('Set a local ' + type + ' file under assets/media/ in content.js.');
  }
  files.add(item.src);
  if (item.player && new URL(item.player).protocol !== 'https:') {
    throw Error('Use HTTPS for optional embedded players.');
  }
  if (item.poster) {
    if (!/^assets\/images\/[\w./-]+\.(jpe?g|png|webp|avif)$/i.test(item.poster)) {
      throw Error('Use a local video poster under assets/images/.');
    }
    files.add(item.poster);
  }
}
const css = await readFile(resolve(root, 'styles.css'), 'utf8');
for (const [, path] of css.matchAll(/url\("([^"]+)"\)/g)) files.add(path);
for (const image of [cover, ...wishes, ...photos]) {
  if (!image.alt?.trim() || !image.src || (image !== cover && (!image.title || !image.caption))) {
    throw Error('Each image needs src and alt. Give each gallery item a title and caption.');
  }
  for (const path of [image.src, image.mobile, image.mobileAvif, image.small, image.thumb].filter(Boolean)) {
    if (!/^assets\/[a-zA-Z0-9_./-]+\.(jpe?g|png|webp|avif)$/i.test(path)) {
      throw Error('Use local image files under assets/ with URL-safe names.');
    }
    files.add(path);
  }
}

let html = await readFile(resolve(root, 'index.html'), 'utf8');
const base = process.env.SITE_URL ? new URL(process.env.SITE_URL) : null;
if (base && (base.protocol !== 'https:' || base.username || base.password ||
    base.search || base.hash || !base.pathname.endsWith('/'))) {
  throw Error('SITE_URL should be the public HTTPS directory ending in a slash.');
}
const schema = { '@context': 'https://schema.org', '@type': 'WebPage', name: copy.brand, inLanguage: 'en' };
const social = cover.small || cover.src;
const hero = photos[0] || cover;
const label = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'long' });
html = html
  .replace(/<title>.*?<\/title>/, () => '<title>' + escape(text(copy.title)) + '</title>')
  .replace(/(<meta name="description" content=")[^"]+/, (_, prefix) => prefix + escape(copy.description))
  .replace(/(<meta property="og:title" content=")[^"]+/, (_, prefix) => prefix + escape(copy.brand))
  .replace(/(<meta property="og:image" content=")[^"]+/, (_, prefix) =>
    prefix + escape(base ? new URL(social, base).href : social))
  .replace(/(id="name">)[^<]+/, (_, prefix) => prefix + escape(name))
  .replace(/(data-copy="(\w+)">)[^<]*/g, (_, prefix, field) => prefix + escape(text(copy[field])))
  .replace(/(data-date>)[^<]*/g, (_, prefix) => prefix + label)
  .replace(/<noscript>[\s\S]*?<\/noscript>/, () => '<noscript>' +
    wishes.map(item => '<p>' + escape(item.caption) + '</p>').join('') +
    '<p>Turn on JavaScript to open your letter and hear the music.</p></noscript>')
  .replace('<div id="art">', photos.length ? '<div id="art" class="portrait">' : '<div id="art">')
  .replace(/<picture>[\s\S]+?<\/picture>/, () =>
    '<picture>\n' +
    (hero.mobileAvif ? '          <source media="(max-width: 720px)" type="image/avif" srcset="' +
      hero.mobileAvif + '">\n' : '') +
    '        <source media="(max-width: 720px)" srcset="' + (hero.mobile || hero.src) + '">\n' +
    '        <source media="(max-width: 1200px)" srcset="' + (hero.small || hero.src) + '">\n' +
    '        <img src="' + hero.src + '" width="1672" height="941" fetchpriority="high" alt="' +
    escape(hero.alt) + '">\n      </picture>');
if (base) {
  schema.url = base.href;
  html = html.replace('</head>', '  <link rel="canonical" href="' + escape(base.href) + '">\n' +
    '  <meta property="og:url" content="' + escape(base.href) + '">\n</head>');
}
html = html.replace(/(<script type="application\/ld\+json">).*?(<\/script>)/,
  (_, start, end) => start + JSON.stringify(schema).replaceAll('<', '\\u003c') + end);
for (const [, path] of html.matchAll(/(?:src|srcset|href)="([^"]+)"/g)) {
  if (path.startsWith('#')) {
    if (!html.includes('id="' + path.slice(1) + '"')) throw Error('Unknown anchor ' + path);
  } else if (!path.startsWith('https://') && !files.has(path)) {
    throw Error('Unlisted resource ' + path);
  }
}

const out = resolve(root, 'dist');
await rm(out, { recursive: true, force: true });
for (const path of files) {
  if (path.split('/').includes('..') || path.startsWith('/')) throw Error('Invalid asset path');
  const target = resolve(out, path);
  await mkdir(dirname(target), { recursive: true });
  await copyFile(resolve(root, path), target);
}
await writeFile(resolve(out, 'index.html'), html);
console.log('Built dist with %d assets. Social URLs are %s.', files.size, base ? 'absolute' : 'relative');
