// How much of a real channel list has listings. Needs a folder with get_live_categories.json and get_live_streams.json, saved from a provider; keep it out of the repository.
// Usage: CATALOGUE=/folder node test/coverage.mjs [UK,IE,US] [-v: name the channels with nothing on]   Guides are downloaded once into /folder/feeds; delete them for new ones.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
const DIR = (process.env.CATALOGUE || process.env.HOME + '/.cache/nans-telly-real') + '/', C = (process.argv.find((a) => /^[A-Z]{2,6}(,|$)/.test(a)) || 'UK,IE,US').split(','); if (!existsSync(DIR)) { console.error('Set CATALOGUE to the folder with the saved lists'); process.exit(1); }
globalThis.window = {}; globalThis.document = { getElementById: () => ({ remove() {} }), documentElement: { classList: { add() {} } } }; globalThis.location = { search: '', hostname: 'localhost' }; globalThis.localStorage = { getItem: (k) => k === 'nan.settings' ? JSON.stringify({ regions: C }) : null, setItem() {} };
const net = globalThis.fetch; const { reader } = await import('../src/listings.js'), svc = await import('../src/service.js'), { line, book } = svc, SRC = await import('../src/regions.js');
const json = (n) => JSON.parse(readFileSync(DIR + n + '.json')), cats = json('get_live_categories'), all = json('get_live_streams'), by = {}; for (const x of all) (by[x.category_id] ??= []).push(x);
const file = (u) => DIR + 'feeds/' + u.replace(/^https?:\/\/[^/]*\/(epgshare01\/)?/, '').replace(/[^\w.]+/g, '_');
export async function read(f, hours = 14) {
  const url = /^http/.test(f) ? f : `https://epgshare01.online/epgshare01/epg_ripper_${f}.xml.gz`, at = file(url); mkdirSync(DIR + 'feeds', { recursive: true }); if (!existsSync(at)) { const r = await net(url); if (!r.ok) throw new Error(url + ' ' + r.status); writeFileSync(at, Buffer.from(await r.arrayBuffer())); }
  const b = readFileSync(at), t = b[0] === 31 ? gunzipSync(b) : b, x = reader(Date.now() - 36e5, Date.now() + hours * 36e5); for (let i = 0; i < t.length; i += 1 << 20) x.read(t.subarray(i, i + (1 << 20)).toString()); return { at: Date.now(), channels: Array.from(x.channels), shows: x.shows };
}
const feeds = SRC.feedsFor(C).concat(SRC.feedsFor(C, true));
book.main = SRC.zoneOf(C[0]); for (const q of feeds) try { book.add(await read(q.f), q.extra, q.zone, q.stream); } catch (e) { console.log('No guide:', q.f, e.message); }
globalThis.fetch = async (u) => { const q = new URL(new URL(u, 'http://x').searchParams.get('u')).searchParams, a = q.get('action'), c = q.get('category_id'); return new Response(JSON.stringify(a === 'get_live_streams' ? c ? by[c] || [] : all : a === 'get_live_categories' ? cats : [])); };
svc.start({ server: 'http://s', user: 'u', pass: 'p' }); const gs = await svc.groups('live'), now = Date.now();
export const on = (c) => { const s = svc.known(c); return !!s && s.some((p) => p.from <= now && p.to > now); }, rows = line(await svc.rawChannels(gs.filter((g) => !g.loop))), loops = line(await svc.rawChannels(gs.filter((g) => g.loop && g.name !== 'PPV')));
const home = rows.filter((c) => !c.zone), away = rows.filter((c) => c.zone), good = (c) => c.listed || c.proper; export const parts = { 'Your countries': home, 'Other countries': away.filter(good), 'Local stations': away.filter((c) => !good(c)), '24/7 shows': loops }; export { book, svc, gs };
console.log(`${feeds.length} guides, ${book.index.size} channels in them`); for (const n in parts) { const l = parts[n], k = l.filter(on).length; console.log(n.padEnd(16), String(l.length).padStart(5), 'channels', String(k).padStart(5), 'on now', String(Math.round(100 * k / (l.length || 1))).padStart(3) + '%'); }
if (process.argv.includes('-v')) for (const n in parts) console.log(`\n${n}, nothing on: ` + parts[n].filter((c) => !on(c)).map((c) => c.name + (c.epg ? ` [${c.epg}]` : '')).join(' ; '));
