// DEVELOPMENT ONLY. Serves the app on this computer, rebuilds and refreshes the page on every save, and stands in for the /x?u= route that lives inside the installed app. Never deploy it.
import http from 'node:http'; import { watch } from 'node:fs'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path'; import { Readable } from 'node:stream'; import { execFile } from 'node:child_process';
const TYPES = { '.png': 'image/png', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' }, port = process.env.PORT || 5180, pages = new Set();
const RELOAD = '<script>{const e=new EventSource("/changes");e.onmessage=()=>location.reload();let lost=false;e.onerror=()=>{lost=true};e.onopen=()=>{if(lost)location.reload()}}</script>';
// Video goes through this server too, so that all of it takes this server's route out (see dev-vpn.sh). Playlists are rewritten to match.
const through = (u) => '/v?u=' + encodeURIComponent(u);
const video = async (q, s, to) => {
  const stop = new AbortController(); s.on('close', () => stop.abort());   // let go of the provider's one stream as soon as the page does
  const r = await fetch(to, { signal: stop.signal, headers: q.headers.range ? { range: q.headers.range } : {} }), type = r.headers.get('content-type') || '';
  if (r.ok && (/mpegurl/i.test(type) || /\.m3u8$/.test(new URL(r.url).pathname))) { const at = (u) => through(new URL(u, r.url).href), t = await r.text(); s.writeHead(200, { 'content-type': 'application/vnd.apple.mpegurl', 'cache-control': 'no-store' }); return s.end(t.split(/\r?\n/).map((l) => !l ? l : l[0] === '#' ? l.replace(/URI="([^"]+)"/g, (_, u) => `URI="${at(u)}"`) : at(l)).join('\n')); }
  const h = {}; for (const k of ['content-type', 'content-length', 'content-range', 'accept-ranges']) if (r.headers.get(k)) h[k] = r.headers.get(k); s.writeHead(r.status, h); if (!r.body) return s.end(); const b = Readable.fromWeb(r.body); b.on('error', () => s.destroy()); b.pipe(s);
};
let soon, busy = false, more = false;
const rebuild = () => { if (busy) { more = true; return; } busy = true; execFile(process.execPath, ['build.mjs'], (e, out, err) => { busy = false; console.log(new Date().toLocaleTimeString(), e ? 'BUILD FAILED\n' + err : 'rebuilt'); if (more) { more = false; rebuild(); } else if (!e) for (const s of pages) s.write('data: x\n\n'); }); };
for (const d of ['src', 'web']) watch(d, () => { clearTimeout(soon); soon = setTimeout(rebuild, 120); });
// Stands in for the little server inside the installed app that the phone remote talks to: what a phone asks goes to the page playing the TV, and the answer comes back.
let set = null, asks = 0; const waiting = new Map(), text = async (q) => { let b = ''; for await (const c of q) { b += c; if (b.length > 2e6) break; } return b; };
http.createServer(async (q, s) => {
  const u = new URL(q.url, 'http://x');
  try {
    if (u.pathname === '/changes') { s.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }); s.write(':\n\n'); pages.add(s); q.on('close', () => pages.delete(s)); return; }
    if (u.pathname === '/phone-in') { s.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }); s.write(':\n\n'); const me = set = { s, key: u.searchParams.get('k') }; q.on('close', () => { if (set === me) set = null; }); return; }
    if (u.pathname === '/phone-out') { const f = waiting.get(u.searchParams.get('id')), b = await text(q); if (f) f(b); return s.end(); }
    if (u.pathname === '/ask') { const b = await text(q); if (!set) { s.writeHead(504); return s.end('{}'); } if (!set.key || q.headers['x-nan'] !== set.key) { s.writeHead(403); return s.end('{}'); } const id = String(++asks), out = await new Promise((r) => { waiting.set(id, r); setTimeout(() => r('{}'), 40e3); set.s.write(`data: ${JSON.stringify({ id, body: b })}\n\n`); }); waiting.delete(id); s.writeHead(200, { 'content-type': 'application/json' }); return s.end(out); }
    if (u.pathname === '/mpegts.js') { s.writeHead(200, { 'content-type': 'text/javascript' }); return s.end(await readFile('node_modules/mpegts.js/dist/mpegts.js')); }
    if (u.pathname === '/v') return await video(q, s, u.searchParams.get('u'));
    if (u.pathname === '/x') { const r = await fetch(u.searchParams.get('u')); s.writeHead(r.status, { 'content-type': r.headers.get('content-type') || 'application/octet-stream' }); return r.body ? Readable.fromWeb(r.body).pipe(s) : s.end(); }
    const p = u.pathname === '/' ? '/index.html' : normalize(u.pathname), body = await readFile(join('dist', p)); s.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(p === '/index.html' ? (process.env.FEEDS ? `<script>window.FEEDS=${JSON.stringify(process.env.FEEDS)}</script>` : '') + '<script src="/mpegts.js"></script><script>window.NanDev=(u)=>"/v?u="+encodeURIComponent(u)</script>' + body + RELOAD : body);
  } catch (e) { if (s.headersSent) return s.destroy(); s.writeHead(e.code === 'ENOENT' ? 404 : 502); s.end(); }
}).listen(port, process.env.HOST || '127.0.0.1', () => console.log(`http://localhost:${port}`));
