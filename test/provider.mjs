// A pretend Xtream provider with made-up channels. Login: nan / biscuits. Video comes from test/media (see test/media.sh).
import http from 'node:http'; import { createReadStream, existsSync, statSync } from 'node:fs';
const b64 = (s) => Buffer.from(s).toString('base64'), port = +process.env.PROVIDER_PORT || 5181, here = new URL('media/', import.meta.url).pathname;
const LIVE = ['Tea Time One', 'Tea Time Two', 'Bingo 24/7', 'Knitting Extra', 'Allotment TV', 'Antiques & Biscuits', 'Weather for Washing', 'Café Névé'], FILMS = ['The Great Biscuit Heist', 'Slippers on the Run', 'Bingo Royale', 'The Curtain Twitcher', 'Two Sugars', 'Gone with the Bin Men'];
const groups = (a) => a.map((n, i) => ({ category_id: String(i + 1), category_name: n, parent_id: 0 }));
const live = (n = 3000) => Array.from({ length: n }, (_, i) => ({ num: i + 1, name: i < 8 ? LIVE[i] : `Nan Channel ${i + 1}`, stream_id: i + 1, stream_icon: i % 3 ? '' : 'http://nowhere.invalid/x.png', category_id: i === 2999 ? '9' : i < 8 ? '1' : String(2 + i % 2), epg_channel_id: null }));
const films = Array.from({ length: 400 }, (_, i) => ({ name: i < 6 ? FILMS[i] : `Matinee ${i + 1}`, stream_id: 9000 + i, stream_icon: null, category_id: i < 6 ? '1' : '2', container_extension: 'mkv', rating: i % 2 ? '7.4' : 6 }));
const series = Array.from({ length: 30 }, (_, i) => ({ name: i ? `Soap ${i}` : 'Net Curtains', series_id: 500 + i, cover: '', category_id: '1', plot: 'Everyone on the close is up to something.', rating: '8' }));
// Made-up posters, so the screens can be judged with pictures in them.
const esc = (t) => t.replace(/&/g, '&amp;'), hash = (t) => [...t].reduce((n, c) => (n * 33 + c.charCodeAt(0)) % 99991, 7);
const art = (type, name) => {
  const h = hash(name), [w, t] = type === 'poster' ? [400, 600] : type === 'logo' ? [320, 180] : [1280, 720], a = h % 360, b = (a + 40 + h % 90) % 360, c = (k, s = 70, l = 55) => `hsl(${k},${s}%,${l}%)`, words = name.split(' '), lines = []; for (const x of words) { if (lines.length && (lines[lines.length - 1] + x).length < 12) lines[lines.length - 1] += ' ' + x; else lines.push(x); }
  if (type === 'logo') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect x="20" y="40" width="280" height="100" rx="${h % 2 ? 50 : 14}" fill="${c(a)}"/><text x="160" y="104" font-family="Arial" font-weight="900" font-size="${Math.min(46, 420 / name.length)}" text-anchor="middle" fill="#fff">${esc(name)}</text></svg>`;
  const R = (n) => (hash(name + n) % 1000) / 1000, hills = [0, 1, 2].map((n) => `<path d="M0 ${t * (.55 + n * .13)} C ${w * .25} ${t * (.35 + R(n) * .3 + n * .1)}, ${w * .6} ${t * (.75 + n * .08)}, ${w} ${t * (.5 + R(n + 5) * .15 + n * .13)} V ${t} H 0z" fill="${c(b, 55, 34 - n * 10)}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${t}"><defs><linearGradient id="g" x2=".3" y2="1"><stop stop-color="${c(a, 75, 62)}"/><stop offset="1" stop-color="${c(b, 70, 38)}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><circle cx="${w * (.45 + R(9) * .4)}" cy="${t * .32}" r="${t * .15}" fill="${c((a + 30) % 360, 90, 82)}"/>${hills}${type === 'poster' ? lines.map((x, n) => `<text x="28" y="${t - 34 - (lines.length - 1 - n) * 54}" font-family="Arial" font-weight="900" font-size="50" fill="#fff">${esc(x)}</text>`).join('') : ''}</svg>`;
};
export const log = [];
export const server = http.createServer((q, s) => {
  const u = new URL(q.url, 'http://x'), p = u.searchParams, a = p.get('action'), send = (v, c = 200) => { s.writeHead(c, { 'content-type': 'application/json' }); s.end(JSON.stringify(v)); }; log.push(u.pathname + (a ? '?' + a : ''));
  if (u.pathname.startsWith('/art/')) { const [, , type, name] = u.pathname.split('/'); s.writeHead(200, { 'content-type': 'image/svg+xml', 'cache-control': 'max-age=3600' }); return s.end(art(type, decodeURIComponent(name))); }
  const pic = (type, name) => `http://${q.headers.host}/art/${type}/${encodeURIComponent(name)}`;
  if (u.pathname === '/log') return send(log);
  if (u.pathname === '/player_api.php') {
    const user = p.get('username'); if (p.get('password') !== 'biscuits') return send({ user_info: { auth: 0 } });
    if (!a) return send({ user_info: { auth: 1, status: user === 'grandad' ? 'Expired' : 'Active', exp_date: user === 'grandad' ? '1500000000' : '1924991999', is_trial: '0', max_connections: '1' }, server_info: {} });
    const cat = p.get('category_id'), only = (l) => cat ? l.filter((x) => x.category_id === cat) : l;
    if (a === 'get_live_categories') return send([...groups(['UK | Nan’s Favourites', 'UK | General', 'UK | More']), { category_id: '9', category_name: 'XXX Adults' }]);
    if (a === 'get_vod_categories') return send(groups(['Classics', 'Matinees'])); if (a === 'get_series_categories') return send(groups(['Soaps']));
    if (a === 'get_live_streams') return send(only(live()).map((x) => x.stream_id % 4 ? { ...x, stream_icon: pic('logo', x.name) } : x)); if (a === 'get_vod_streams') return send(only(films).map((x) => x.stream_id % 7 === 6 ? x : { ...x, stream_icon: pic('poster', x.name) })); if (a === 'get_series') return send(only(series).map((x) => ({ ...x, cover: pic('poster', x.name) })));
    if (a === 'get_short_epg') { const h = Math.floor(Date.now() / 1000); return send({ epg_listings: p.get('stream_id') === '3' ? [] : ['Morning Natter', 'Café Society', 'Afternoon Nap', 'The News, Loudly'].map((t, i) => { const n = +p.get('stream_id'), len = [1800, 2700, 1500, 3600][n % 4], from = h - 300 * (1 + n % 4) + i * len; return { title: b64(n % 8 === 1 ? t : [t, 'Bargain Bungalow', 'Knit One, Pearl Two', 'Whose Teeth Are These?', 'Caravan Rescue', 'Repeats of Repeats', 'Songs You Know'][(n + i * 3) % 7]), description: b64('With cake.'), start_timestamp: String(from), stop_timestamp: String(from + len) }; }) }); }
    if (a === 'get_vod_info') { const f = films.find((x) => String(x.stream_id) === p.get('vod_id')) || films[0]; return send({ info: { ...(f.stream_id % 5 !== 3 ? { backdrop_path: [pic('back', f.name)] } : {}), plot: 'A gang of pensioners plan the job of a lifetime: every custard cream in Rotherham.', genre: 'Comedy', releasedate: '1998-04-01', duration_secs: 60, cast: 'Doris Pike, Reg Tanner' }, movie_data: {} }); }
    if (a === 'get_series_info') return send(p.get('series_id') === '501' ? { info: {}, episodes: [] } : { info: { plot: 'Everyone on the close is up to something.', genre: 'Soap', backdrop_path: [pic('back', 'Net Curtains')] }, episodes: { 2: [{ id: '71', episode_num: '1', title: 'The Return of Maureen', season: 2, container_extension: 'mkv', info: [] }], 1: [{ id: '62', episode_num: 2, title: 'The Wheelie Bin', season: 1, container_extension: 'mkv', info: { duration_secs: 60, plot: 'It was number 12.' } }, { id: '61', episode_num: 1, title: 'New Neighbours', season: 1, container_extension: 'mkv', info: { duration_secs: 60 } }] } });
    return send([]);
  }
  const m = /^\/(live|movie|series)\/nan\/biscuits\/(\d+)\.(\w+)$/.exec(u.pathname); if (!m) return send({}, 404);
  if (m[1] === 'live' && m[2] === '4') return send({}, 403);                       // Knitting Extra is always off air
  if (m[1] === 'live' && m[2] === '2' && m[3] === 'ts') return send({}, 404);      // Tea Time Two only does HLS
  if (m[3] === 'm3u8') { const n = Math.floor(Date.now() / 2000), lines = ['#EXTM3U', '#EXT-X-VERSION:3', '#EXT-X-TARGETDURATION:2', `#EXT-X-MEDIA-SEQUENCE:${n - 4}`]; for (let i = n - 4; i < n; i++) lines.push('#EXT-X-DISCONTINUITY', '#EXTINF:2.0,', `/seg/${i}.ts`); s.writeHead(200, { 'content-type': 'application/vnd.apple.mpegurl' }); return s.end(lines.join('\n')); }
  const f = here + (m[1] === 'live' ? 'live.ts' : 'film.mkv'); if (!existsSync(f)) return send({}, 404);
  const size = statSync(f).size, r = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '');
  if (m[1] === 'live') { s.writeHead(200, { 'content-type': 'video/mp2t' }); return createReadStream(f, { highWaterMark: 65536 }).pipe(s); }
  const from = r ? +r[1] : 0, to = r && r[2] ? +r[2] : size - 1; s.writeHead(r ? 206 : 200, { 'content-type': 'video/x-matroska', 'accept-ranges': 'bytes', 'content-length': to - from + 1, ...(r ? { 'content-range': `bytes ${from}-${to}/${size}` } : {}) }); createReadStream(f, { start: from, end: to }).pipe(s);
});
const seg = server.listeners('request')[0]; server.removeAllListeners('request'); server.on('request', (q, s) => { if (q.url.startsWith('/seg/')) { s.writeHead(200, { 'content-type': 'video/mp2t' }); return createReadStream(here + 'seg.ts').pipe(s); } seg(q, s); });
if (import.meta.url === 'file://' + process.argv[1]) server.listen(port, () => console.log(`Pretend provider on ${port}, login nan / biscuits`));
