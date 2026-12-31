// DEVELOPMENT ONLY. Serves the app on this computer, rebuilds and refreshes the page on every save, and stands in for the /x?u= route that lives inside the installed app. Never deploy it.
import http from 'node:http'; import { watch } from 'node:fs'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path'; import { Readable } from 'node:stream'; import { execFile } from 'node:child_process';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.ttf': 'font/ttf' }, port = process.env.PORT || 5180, pages = new Set();
const RELOAD = '<script>{const e=new EventSource("/changes");e.onmessage=()=>location.reload();let lost=false;e.onerror=()=>{lost=true};e.onopen=()=>{if(lost)location.reload()}}</script>';
const BOTH = `<!doctype html><meta charset="utf-8"><title>Nan's Telly, TV and phone</title><style>body{margin:0;height:100vh;display:flex;gap:24px;align-items:center;justify-content:center;background:#111}iframe{border:0;border-radius:14px;flex:none}.tv{width:1280px;height:720px}.phone{width:390px;height:780px}</style><body><iframe class="tv" src="/?tv"></iframe><iframe class="phone" src="/"></iframe><script>const fit=()=>{document.body.style.zoom=Math.min(1,innerWidth/1740,innerHeight/810)};fit();onresize=fit</script>`;
// With VIDEO=here, video goes through this server too, so that all of it takes this server's route out (see dev-vpn.sh). Playlists are rewritten to match.
const here = process.env.VIDEO === 'here', through = (u) => '/v?u=' + encodeURIComponent(u);
const video = async (q, s, to) => {
  const stop = new AbortController(); s.on('close', () => stop.abort());   // let go of the provider's one stream as soon as the page does
  const r = await fetch(to, { signal: stop.signal, headers: q.headers.range ? { range: q.headers.range } : {} }), type = r.headers.get('content-type') || '';
  if (r.ok && (/mpegurl/i.test(type) || /\.m3u8$/.test(new URL(r.url).pathname))) { const at = (u) => through(new URL(u, r.url).href), t = await r.text(); s.writeHead(200, { 'content-type': 'application/vnd.apple.mpegurl', 'cache-control': 'no-store' }); return s.end(t.split(/\r?\n/).map((l) => !l ? l : l[0] === '#' ? l.replace(/URI="([^"]+)"/g, (_, u) => `URI="${at(u)}"`) : at(l)).join('\n')); }
  const h = {}; for (const k of ['content-type', 'content-length', 'content-range', 'accept-ranges']) if (r.headers.get(k)) h[k] = r.headers.get(k); s.writeHead(r.status, h); if (!r.body) return s.end(); const b = Readable.fromWeb(r.body); b.on('error', () => s.destroy()); b.pipe(s);
};
let soon, busy = false, more = false;
const rebuild = () => { if (busy) { more = true; return; } busy = true; execFile(process.execPath, ['build.mjs'], (e, out, err) => { busy = false; console.log(new Date().toLocaleTimeString(), e ? 'BUILD FAILED\n' + err : 'rebuilt'); if (more) { more = false; rebuild(); } else if (!e) for (const s of pages) s.write('data: x\n\n'); }); };
for (const d of ['src', 'web']) watch(d, () => { clearTimeout(soon); soon = setTimeout(rebuild, 120); });
http.createServer(async (q, s) => {
  const u = new URL(q.url, 'http://x');
  try {
    if (u.pathname === '/changes') { s.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }); s.write(':\n\n'); pages.add(s); q.on('close', () => pages.delete(s)); return; }
    if (u.pathname === '/both') { s.writeHead(200, { 'content-type': 'text/html' }); return s.end(BOTH); }
    if (u.pathname === '/v' && here) return await video(q, s, u.searchParams.get('u'));
    if (u.pathname === '/x') { const r = await fetch(u.searchParams.get('u')); s.writeHead(r.status, { 'content-type': r.headers.get('content-type') || 'application/octet-stream' }); return r.body ? Readable.fromWeb(r.body).pipe(s) : s.end(); }
    const p = u.pathname === '/' ? '/index.html' : normalize(u.pathname), body = await readFile(join('dist', p)); s.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(p === '/index.html' ? (here ? '<script>window.NanDev=(u)=>"/v?u="+encodeURIComponent(u)</script>' : '') + body + RELOAD : body);
  } catch (e) { if (s.headersSent) return s.destroy(); s.writeHead(e.code === 'ENOENT' ? 404 : 502); s.end(); }
}).listen(port, process.env.HOST || '127.0.0.1', () => console.log(`http://localhost:${port}/both  (or /?tv for the TV layout, / for the phone)`));
