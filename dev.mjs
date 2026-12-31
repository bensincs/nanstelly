// DEVELOPMENT ONLY. Serves the app on this computer, rebuilds and refreshes the page on every save, and stands in for the /x?u= route that lives inside the installed app. Never deploy it.
import http from 'node:http'; import { watch } from 'node:fs'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path'; import { Readable } from 'node:stream'; import { execFile } from 'node:child_process';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.ttf': 'font/ttf' }, port = process.env.PORT || 5180, pages = new Set();
const RELOAD = '<script>{const e=new EventSource("/changes");e.onmessage=()=>location.reload();let lost=false;e.onerror=()=>{lost=true};e.onopen=()=>{if(lost)location.reload()}}</script>';
const BOTH = `<!doctype html><meta charset="utf-8"><title>Nan's Telly, TV and phone</title><style>body{margin:0;height:100vh;display:flex;gap:24px;align-items:center;justify-content:center;background:#111}iframe{border:0;border-radius:14px;flex:none}.tv{width:1280px;height:720px}.phone{width:390px;height:780px}</style><body><iframe class="tv" src="/?tv"></iframe><iframe class="phone" src="/"></iframe><script>const fit=()=>{document.body.style.zoom=Math.min(1,innerWidth/1740,innerHeight/810)};fit();onresize=fit</script>`;
let soon, busy = false, more = false;
const rebuild = () => { if (busy) { more = true; return; } busy = true; execFile(process.execPath, ['build.mjs'], (e, out, err) => { busy = false; console.log(new Date().toLocaleTimeString(), e ? 'BUILD FAILED\n' + err : 'rebuilt'); if (more) { more = false; rebuild(); } else if (!e) for (const s of pages) s.write('data: x\n\n'); }); };
for (const d of ['src', 'web']) watch(d, () => { clearTimeout(soon); soon = setTimeout(rebuild, 120); });
http.createServer(async (q, s) => {
  const u = new URL(q.url, 'http://x');
  try {
    if (u.pathname === '/changes') { s.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }); s.write(':\n\n'); pages.add(s); q.on('close', () => pages.delete(s)); return; }
    if (u.pathname === '/both') { s.writeHead(200, { 'content-type': 'text/html' }); return s.end(BOTH); }
    if (u.pathname === '/x') { const r = await fetch(u.searchParams.get('u')); s.writeHead(r.status, { 'content-type': r.headers.get('content-type') || 'application/octet-stream' }); return r.body ? Readable.fromWeb(r.body).pipe(s) : s.end(); }
    const p = u.pathname === '/' ? '/index.html' : normalize(u.pathname), body = await readFile(join('dist', p)); s.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); s.end(p === '/index.html' ? body + RELOAD : body);
  } catch (e) { s.writeHead(e.code === 'ENOENT' ? 404 : 502); s.end(); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/both  (or /?tv for the TV layout, / for the phone)`));
