// Serve only the production copy on loopback. Byte ranges let phones seek and replay.
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.avif': 'image/avif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.png': 'image/png', '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg', '.webm': 'video/webm', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg'
};
const server = createServer(async (req, res) => {
  function finish(status) {
    res.writeHead(status);
    res.end();
  }
  if (!['GET', 'HEAD'].includes(req.method)) return finish(405);
  const path = req.url.split('?')[0];
  if (path === '/') {
    res.setHeader('Location', '/dist/');
    return finish(302);
  }
  if (!/^\/dist\/[\w./-]*$/.test(path) || path.includes('..')) return finish(404);
  const filename = root + (path.slice('/dist/'.length) || 'index.html');
  const info = await stat(filename).catch(() => null);
  if (!info?.isFile()) return finish(404);
  const size = info.size;
  let start = 0;
  let end = size - 1;
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
  if (range && (range[1] || range[2])) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
    } else {
      start = Math.max(0, size - Number(range[2]));
    }
    if (start > end) {
      res.setHeader('Content-Range', 'bytes */' + size);
      return finish(416);
    }
    res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
  }
  res.setHeader('Content-Type', types[extname(filename).toLowerCase()] || 'application/octet-stream');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Length', end - start + 1);
  res.writeHead(res.hasHeader('Content-Range') ? 206 : 200);
  if (req.method === 'HEAD' || !size) return res.end();
  const reader = createReadStream(filename, { start, end });
  reader.on('error', () => res.destroy());
  res.on('close', () => reader.destroy());
  reader.pipe(res);
});

server.listen(4173, '127.0.0.1', () => console.log('Open http://127.0.0.1:4173/dist/'));
