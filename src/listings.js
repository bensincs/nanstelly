// Real listings, from free public XMLTV guides (see regions.js). Fetched by this device, straight from there, with nothing about you in the request.
import { Gunzip } from 'fflate';
import { get, quiet } from './device.js';
import { guideName, homely, key, pretty, standIn } from './names.js';
import { REGIONS, feedsFor, zoneOf } from './regions.js';
const HOME = () => window.FEEDS || 'https://epgshare01.online/epgshare01/', HOUR = 3600e3, STALE = 10 * HOUR, AHEAD = 50 * HOUR;
const breathe = () => new Promise((r) => setTimeout(r, 0));
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }, words = (s) => s ? s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e.toLowerCase()] || m).trim() : '';
const inside = (b, tag) => { const i = b.indexOf('<' + tag); if (i < 0) return ''; const a = b.indexOf('>', i), z = b.indexOf('</' + tag, a); return z < 0 ? '' : words(b.slice(a + 1, z)); };
const attr = (b, name) => { const i = b.indexOf(name + '="'); return i < 0 ? '' : b.slice(i + name.length + 2, b.indexOf('"', i + name.length + 2)); };
export function when(v) { const m = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)?\s*(?:([+-])(\d\d)(\d\d))?/.exec(v); return m ? Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6] || 0) - (m[7] === '-' ? -1 : 1) * ((m[8] || 0) * 60 + +(m[9] || 0)) * 60e3 : NaN; }
const badge = (url) => /\/generic|no[-_]?(logo|image)/i.test(url) ? '' : url;   // a stand-in picture is worse than the provider's own logo
const GONE = /no longer available|channel (is|has) (now )?(closed|ceased)|^(no (information|info|data|epg|programme|program) ?(available)?|to be announced|tba|off ?air)\.?$/i;
/** Reads XMLTV as it arrives, keeping only the next couple of days. */
export function reader(from, to) {
  let buf = ''; const channels = [], shows = {};
  return { channels, shows, read(text) {
    buf += text; let at = 0, c = -2;   // where the next channel is: some guides list them all first, others one at a time with its programmes
    for (;;) {
      const p = buf.indexOf('<programme', at); if (c !== -1 && c < at) c = buf.indexOf('<channel', at); const i = c >= 0 && (p < 0 || c < p) ? c : p; if (i < 0) { at = Math.max(at, buf.length - 12); break; }
      const tag = i === c ? '</channel>' : '</programme>', z = buf.indexOf(tag, i); if (z < 0) { at = i; break; } const b = buf.slice(i, z); at = z + tag.length;
      if (i === c) { const id = words(attr(b, 'id')), name = inside(b, 'display-name'), icon = b.indexOf('<icon'); channels.push({ id, name, icon: icon < 0 ? '' : words(attr(b.slice(icon), 'src')) }); continue; }
      const a = when(attr(b, 'start')), e = when(attr(b, 'stop')); if (!(e > from && a < to && e > a)) continue;
      const title = inside(b, 'title').replace(/\s*\*\*[^*]{1,30}\*\*\s*/g, ' ').replace(/^[\s:–-]+|\s+$/g, ''), icon = b.indexOf('<icon'), id = words(attr(b, 'channel')); if (!title || GONE.test(title)) continue;
      (shows[id] || (shows[id] = [])).push({ title, sub: inside(b, 'sub-title'), about: inside(b, 'desc').slice(0, 420), cat: inside(b, 'category'), img: icon < 0 ? '' : words(attr(b.slice(icon), 'src')), from: a, to: e });
    }
    buf = buf.slice(at);
  } };
}
const disk = () => new Promise((ok, no) => { const r = indexedDB.open('nans-telly', 1); r.onupgradeneeded = () => r.result.createObjectStore('guide'); r.onsuccess = () => ok(r.result); r.onerror = no; });
const saved = (id) => disk().then((d) => new Promise((ok) => { const r = d.transaction('guide').objectStore('guide').get(id); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); })).catch(() => null);
const save = (id, v) => disk().then((d) => { d.transaction('guide', 'readwrite').objectStore('guide').put(v, id); }).catch(() => {});
async function download(file, stream) {
  const own = /^https?:/.test(file), url = !own ? HOME() + 'epg_ripper_' + file + '.xml.gz' : window.FEEDS ? HOME() + file.split('/').pop() : file, r = await get(url, { slow: true }); if (!r.ok) throw new Error('guide ' + r.status);
  const x = reader(Date.now() - HOUR, Date.now() + (stream ? 20 * HOUR : AHEAD)), text = new TextDecoder(); let t = Date.now();
  const take = async (bytes) => { for (let i = 0; i < bytes.length; i += 16384) { x.read(text.decode(bytes.subarray(i, i + 16384), { stream: true })); if (Date.now() - t > 8) { await breathe(); await quiet(); t = Date.now(); } } };   // little and often, so the remote never sticks
  if (!/\.gz$/.test(url)) { if (r.body) { const s = r.body.getReader(); for (;;) { const { done, value } = await s.read(); if (done) break; await take(value); } } else await take(new Uint8Array(await r.arrayBuffer())); }
  else if (typeof DecompressionStream !== 'undefined' && r.body) { const s = r.body.pipeThrough(new DecompressionStream('gzip')).getReader(); for (;;) { const { done, value } = await s.read(); if (done) break; await take(value); } }
  else { const out = [], g = new Gunzip((c) => out.push(c)), all = new Uint8Array(await r.arrayBuffer()); for (let i = 0; i < all.length; i += 32768) { g.push(all.subarray(i, i + 32768), i + 32768 >= all.length); while (out.length) await take(out.shift()); } }
  if (!x.channels.length) throw new Error('guide was empty');
  const v = { at: Date.now(), channels: Array.from(x.channels), shows: x.shows }; for (const k in v.shows) v.shows[k].sort((a, b) => a.from - b.from); save(file, v); return v;
}
export const book = {
  main: 'UK', regions: [], sources: new Map(), version: 0, state: 'off', at: 0, count: 0, index: new Map(), heard: new Set(), turn: 0,
  tell() { this.version++; this.heard.forEach((f) => f()); },
  /** zone: which country's channels these are. UK and Irish ones are looked up together, others apart. */
  add(v, extra, zone = 'UK', stream, into = this.index) {
    const Z = zone + (stream ? '~' : '/');
    const put = (name, c, shows, spare) => { const k = Z + key(name, true), it = { id: c.id, name: k === 'UK/BBC1' ? 'BBC One' : pretty(name, true), icon: badge(c.icon), shows, hd: /HD/.test(c.name) }; const had = into.get(k); if (!had || !spare && !extra && it.hd && !had.hd && had.shows.length <= shows.length * 2) into.set(k, it); };
    const later = []; for (const c of v.channels) { const shows = v.shows[c.id]; if (!shows) continue; const n = guideName(c.name); if (n.home && n.home !== zone) later.push([n.name, c, shows, true]); else put(n.name, c, shows); if (n.any) later.push([n.any, c, shows, true]); } later.forEach((a) => put(...a));
    [['UK/STV', 'UK/STVCENTRAL']].forEach(([a, b]) => { const c = into.get(b); if (c && !into.has(a)) into.set(a, Object.assign({}, c, { name: '' })); });
    if (!stream) this.at = this.at ? Math.min(this.at, v.at) : v.at;
  },
  /** Whether a guide's times can be believed: where it overlaps with ones already here, it should mostly say the same thing is on. One popular source turned out to be eight hours out. */
  agrees(v, zone, into = this.index) {
    const at = (l, t) => { const p = l.find((q) => q.from <= t && q.to > t); return p && [p.title.toLowerCase().replace(/^(new|live):?\s*|[^\p{L}\p{N}]/gu, '').slice(0, 8), p.from, p.to]; }, now = Date.now(); let same = 0, both = 0;
    for (const c of v.channels) { const mine = v.shows[c.id], k = mine && key(guideName(c.name).name, true), other = mine && into.get(zone + '/' + k); if (!other || other.shows === mine) continue; for (const t of [now, now + 3 * HOUR]) { const a = at(mine, t), b = at(other.shows, t); if (a && b) { both++; if (a[0] === b[0] || /^(EXYU|IN|CH|BE|LAT|AF|ASIA|EUR|AR)$/.test(zone) && Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 5 * 60e3) same++;   /* where one channel has titles in several languages, the same times will do */ } } if (both > 160) break; }
    return both < 12 || same / both > .45;
  },
  /** For Settings: every guide in use, how many channels it covers and when it came. */
  note(q, v, bad) { this.sources.set(q.f, { f: q.f, zone: q.zone, count: v ? Object.keys(v.shows).length : 0, at: v ? v.at : 0, bad: !!bad }); },
  /** Loads the guides for these regions. What this device has is shown at once, then anything old is replaced behind the scenes. */
  async open(regions, fresh) {
    const me = ++this.turn, feeds = feedsFor(regions), same = this.index.size && String(this.regions) === String(regions), have = new Map(), gone = () => me !== this.turn; let bad = 0, swap = false;
    if (!same) { this.regions = regions; this.main = regions.length ? zoneOf(REGIONS.find((r) => regions.includes(r.id)).id) : 'UK'; this.index = new Map(); this.streams = 'off'; this.at = 0; } this.state = feeds.length ? 'loading' : 'off'; this.tell();
    for (const q of feeds) { const v = await saved(q.f); await breathe(); if (gone()) return; if (v && v.at + AHEAD > Date.now()) { have.set(q.f, v); if (!same && (!q.extra || this.agrees(v, q.zone))) this.add(v, q.extra, q.zone); } }
    if (!same) this.sources = new Map(); feeds.forEach((q) => { const v = have.get(q.f); if (!same || v) this.note(q, v); }); if (this.index.size) this.tell();
    // Two at a time, so one slow site never holds up the rest.
    const todo = feeds.filter((q) => fresh || !have.has(q.f) || Date.now() - have.get(q.f).at >= STALE), work = async () => { while (todo.length && !gone()) { const q = todo.shift(), had = have.get(q.f); if (q.extra && this.index.size && this.state === 'loading' && !fresh) { this.state = 'ready'; this.tell(); }
      try { const v = await download(q.f); if (gone()) return; have.set(q.f, v); this.note(q, v); if (had || same) swap = true; else { if (!q.extra || this.agrees(v, q.zone)) this.add(v, q.extra, q.zone); this.tell(); swap = swap || q !== feeds[0]; } } catch (e) { if (gone()) return; if (!q.extra) bad++; this.note(q, had, true); } } };
    await Promise.all([work(), work()]); if (gone()) return;   // then put together again, in order of trust
    await quiet(); if (gone()) return;
    if (swap) { const into = new Map(); this.at = 0; for (const q of feeds) if (have.has(q.f)) { await breathe(); await quiet(); if (gone()) return; const v = have.get(q.f); if (!q.extra || this.agrees(v, q.zone, into)) this.add(v, q.extra, q.zone, false, into); else this.note(q, null, true); } this.index.forEach((v, k) => { if (k.includes('~')) into.set(k, v); }); this.index = into; }
    if (feeds.length) { this.state = bad && !this.index.size ? 'failed' : 'ready'; this.tried = Date.now(); this.tell(); }
    if (this.wanted) this.streaming();
  },
  /** A telly can be left on for days. Called now and then: gets new listings before the old ones run out, and tries again after a failure. */
  tick() { if (this.state === 'failed' || this.state === 'ready' && this.regions.length && Date.now() - this.at > STALE && Date.now() - this.tried > 36e5) this.open(this.regions); if (this.streams === 'ready' && Date.now() - this.streamed > STALE) { this.streams = 'off'; this.streaming(); } },
  /** The guides for free streaming channels are big and most people never need them, so they wait until something on screen does. */
  async streaming() { this.wanted = true; if (this.streams !== 'off' || this.state === 'loading') return; this.streams = 'loading'; const me = this.turn; for (const q of feedsFor(this.regions || [], true)) { let v = await saved(q.f); if (!v || Date.now() - v.at > STALE) try { v = await download(q.f, true); } catch (e) { /* an old one will do */ } if (me !== this.turn) { this.streams = 'off'; return; } const ok = v && this.agrees(v, q.zone); this.note(q, ok ? v : null, !ok); if (ok) { this.add(v, true, q.zone, true); this.tell(); } } this.streams = 'ready'; this.streamed = Date.now(); this.tell(); },
  /** The guide entry for a channel, by its name or the provider's own guide id. */
  find(item) {
    if (!this.index.size || item.show) return null; const full = item.key || key(item.raw || item.name), cut = full.indexOf('/'), zone = cut > 0 ? full.slice(0, cut) : item.zone || this.main, k = full.slice(cut + 1), Z = zone + '/', id = item.epg && key(item.epg.replace(/\.[a-z]{2,3}$/i, '').replace(/[._]/g, ' '));
    const one = (n) => this.index.get(Z + n), stream = this.index.get(zone + '~' + k), c = item.stream && stream || one(k); if (c) return c === stream ? Object.assign({}, c, { stream: true }) : c;
    if (/\+1$/.test(k)) { const b = one(k.slice(0, -2)); if (b) return Object.assign({}, b, { name: b.name && b.name + ' +1', later: HOUR }); }
    const hours = /^(.+)\+(\d)H$/.exec(k), then = hours && one(hours[1]); if (then) return Object.assign({}, then, { name: '', later: hours[2] * HOUR, loose: true });
    const near = standIn(k), short = homely(k, zone), abroad = zone !== 'UK' && zone !== 'US', tv = /TV$/.test(k) ? k.slice(0, -2) : k + 'TV', other = near && one(near) || short !== k && one(short) || abroad && k.length > 3 && one(tv); if (other) return Object.assign({}, other, { loose: true });
    const by = id && id.length > 2 && one(id); return by ? Object.assign({}, by, { loose: true }) : stream ? Object.assign({}, stream, { stream: true }) : null;   // the provider's own label is often a near neighbour: good for listings, not proof of being the same channel
  },
  shows(item) { const c = this.find(item); if (!c) return null; const n = Date.now(), l = c.later || 0; const a = c.shows.filter((p) => p.to + l > n); return l ? a.map((p) => Object.assign({}, p, { from: p.from + l, to: p.to + l })) : a; },
};
