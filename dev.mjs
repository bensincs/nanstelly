// DEVELOPMENT ONLY. Serves dist/ on this computer and stands in for the /x?u= route that lives inside the installed app. Never deploy it.
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path'; import { Readable } from 'node:stream';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.ttf': 'font/ttf' }, port = process.env.PORT || 5180;
http.createServer(async (q, s) => {
  const u = new URL(q.url, 'http://x');
  try {
    if (u.pathname === '/x') { const r = await fetch(u.searchParams.get('u')); s.writeHead(r.status, { 'content-type': r.headers.get('content-type') || 'application/octet-stream' }); return r.body ? Readable.fromWeb(r.body).pipe(s) : s.end(); }
    const p = u.pathname === '/' ? '/index.html' : normalize(u.pathname); s.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream' }); s.end(await readFile(join('dist', p)));
  } catch (e) { s.writeHead(e.code === 'ENOENT' ? 404 : 502); s.end(); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}  (add ?tv for the TV layout)`));
