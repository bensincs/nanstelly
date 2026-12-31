// What the screens ask for: groups, channels, films and listings, already tidied and cut down to your regions.
import { adult, connect } from './xtream.js';
import { get } from './device.js';
import { book } from './listings.js';
import { blank, divider, fixture, key, late, loop, order, over, pretty, quality, rank, title, titled } from './names.js';
import { REGIONS, allowed, plain, regionsOf, withoutRegion, zoneOf } from './regions.js';
import { station, stationGuide, stationKnown } from './stations.js';
import { settings } from './store.js';
export let x = null; let lists = new Map();
export function start(login) { x = login && connect(login, get); lists = new Map(); }
// Which country a group's channels belong to, when it is not the main one you watch: null for the main one.
const away = (label) => { const c = settings.get().regions || [], r = (regionsOf(label) || []).filter((x) => c.includes(x)), first = REGIONS.find((x) => c.includes(x.id)); if (!r.length || !first) return null; const z = zoneOf(r[0]); return r.length > 1 || z === zoneOf(first.id) ? null : z; };
export const zones = () => { const c = REGIONS.filter((r) => (settings.get().regions || []).includes(r.id)), main = c[0] && zoneOf(c[0].id); return c.map((r) => zoneOf(r.id)).filter((z, i, a) => z !== main && a.indexOf(z) === i).map((z) => REGIONS.find((r) => r.id === z)); };
// The provider's dozens of "SPORT HD VIP", "SPORT SD" and "SPORT hevc" are one thing each.
const GENRES = [[/IRELAND|IRISH/i, 'Ireland'], [/SPORT/i, 'Sports'], [/CINEMA|MOVIE|FILM/i, 'Movies'], [/NEWS/i, 'News'], [/KIDS|CHILD/i, 'Kids'], [/DOCU|DISCOVERY/i, 'Documentaries'], [/MUSIC/i, 'Music'], [/GENERAL|ENTERTAIN|IPLAYER|ITV ?X/i, 'Entertainment']], SHOWN = ['Entertainment', 'Movies', 'Sports', 'Documentaries', 'Kids', 'News', 'Music'];
const FIRST = [/^new|latest|release/i, /^top|imdb|trend/i, /^(action|comedy|drama|thriller|family|kids|horror|romance|adventure|science|documentar|crime|english)/i, /^(netflix|disney|amazon|apple|hbo|paramount|sky|discovery|peacock|showtime|marvel)/i];
// Loops come in thousands, so they are kept by kind.
const LOOPS = [[/PRIME RAW|PEACOCK RAW|ROKU|TUBI|PLUTO|SAMSUNG|PLEX/i, 'Streaming'], [/KIDS|CARTOON|CHILD|ANIM/i, '24/7 Kids'], [/COMEDY/i, '24/7 Comedy'], [/CRIME/i, '24/7 Crime'], [/REALITY/i, '24/7 Reality'], [/MUSIC|RADIO|RELAX|SINGER|MC VIDEO/i, '24/7 Music'], [/MOVIE|ACTOR|ACTION|CINEM|CINE\b|ONEPLAY|SKY STORE|CHRISTMAS|BOLLYWOOD/i, '24/7 Films'], [/SERIES|SHOWS|CLASSIC|ORIGINAL|NETWORK|NETFLIX|VIDEO|DISNEY|HULU|IPLAYER|ITV/i, '24/7 Series'], [/^/, '24/7 shows']];
/** Every group you want to see, with versions of the same group put together: { id, ids, raw, name, loop } */
export async function groups(kind) {
  const s = settings.get(), chosen = s.regions || [], all = await x.categories(kind), keep = all.filter((c) => !divider(c.name) && !(s.hideAdult && adult(c.name)) && (allowed(c.name, chosen, s.unlabelled) || kind === 'live' && MIXED.test(c.name))), by = new Map();
  for (const c of keep) {
    const zone = kind === 'live' ? away(c.name) : null, wide = kind === 'live' && WIDE.test(c.name), off = wide || kind === 'live' && (loop(c.name) || SHOWS.test(plain(c.name))), bare = pretty(withoutRegion(c.name, true)), g = kind === 'live' && !off && GENRES.find((q) => q[0].test(c.name)), name = !chosen.length ? c.name.normalize('NFKC').trim() : wide ? 'World sport' : off ? /PPV|EVENTS?\b|REPLAY/i.test(c.name) && !/24\s*\/\s*7/.test(c.name) ? 'PPV' : LOOPS.find((q) => q[0].test(plain(c.name)))[1] : g ? g[1] : bare, k = zone && !off && !g ? 'zone' + zone : name.toLowerCase(), had = by.get(k);
    if (had) { had.ids.push(c.id); had.raws.push(c.name); } else by.set(k, { id: k, ids: [c.id], raws: [c.name], raw: c.name, name, loop: off, extra: !!zone && !off && !g });
  }
  const place = kind === 'live' ? (g) => g.loop ? 99 + LOOPS.findIndex((q) => q[1] === g.name) : SHOWN.includes(g.name) ? SHOWN.indexOf(g.name) : 50 : (g) => { const n = FIRST.findIndex((q) => q.test(g.name)); return n < 0 ? 9 : n; };
  return Array.from(by.values()).map((g, n) => [chosen.length ? place(g) : g.loop ? 1 : 0, n, g]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((q) => q[2]);
}
/** How many groups each region has, for the picker. */
export async function census() {
  const count = {}, all = (await Promise.all(['live', 'film', 'series'].map((k) => x.categories(k).catch(() => [])))).reduce((a, b) => a.concat(b), []);
  for (const c of all) { const r = regionsOf(c.name); if (r && r.length === 1) count[r[0]] = (count[r[0]] || 0) + 1; } return count;
}
// "8K| SPORT" holds every country's channels, each saying which; "HR| HORSE RACING" and the like are one sport from all over.
const MIXED = /^\W*[48]K\W+.*SPORT/i, WIDE = /^\W*(HR\W+HORSE|TS\W+TENNIS LIVE|WT\W+WORLD CRICKET)/i;
const local = (i, g) => { const c = settings.get().regions || []; if (c.length && MIXED.test(g || '')) return !!regionsOf(i.name) && allowed(i.name, c); return !WIDE.test(g || '') && regionsOf(g || '') || !c.length ? true : allowed(i.name.replace(/^HR: */, ''), c); };   // groups that do not say where they are from can still hold channels that do
/** The films or series in a group, each one once, with its other versions kept in reserve. */
export async function titles(kind, group) {
  const lists = await Promise.all(group.ids.slice(0, 6).map((id) => x.items(kind, id).catch((e) => { if (group.ids.length === 1) throw e; return []; }))), by = new Map();
  for (const i of [].concat(...lists)) { const raw = i.raw || i.name; if (divider(raw) || !local(i, group.raw) || (settings.get().regions || []).length && !/[a-z]/i.test(plain(i.name))) continue; const t = title(raw), k = t.name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') + (t.year || ''), v = { id: i.id, ext: i.ext, r: rank(raw + ' ' + (group.raws[lists.findIndex((l) => l.includes(i))] || '')) }, had = by.get(k); if (had) { had.versions.push(v); if (!had.icon) had.icon = i.icon; } else by.set(k, Object.assign({}, i, t, { raw, versions: [v] })); }
  return Array.from(by.values()).map((i) => { if (i.versions.length > 1) { i.versions.sort((a, b) => b.r - a.r); i.id = i.versions[0].id; i.ext = i.versions[0].ext; } return i; });
}
// Groups that hold a country's actual channels, rather than its local stations and streaming services' loops.
const PROPER = /[|:]\s*(ENTERTAINMENT|NEWS|MOVIES|KIDS|SPORTS?|DOCUMENTAR\w+|MUSIC)\b/i;
/** Things worth a tab of their own, wherever the provider has put them: channels, streaming channels and live events. */
export const TOPICS = { golf: { name: 'Golf', has: /GOLF/i, group: /GOLF|MASTERS PPV|PRIME(?= )|\bROKU\b|\|\s*TV\b/i, item: /\bgolf|\bPGA\b|DP WORLD TOUR|RYDER CUP|\bLIV GOLF|^(US: )?THE MASTERS -|SOLHEIM/i, empty: /^[\s:]*golf\s*\d*[\s:]*$/i }, dazn: { name: 'DAZN', has: /DAZN/i, group: /DAZN|\|\s*TV\b|\bROKU\b/i, item: /\bDAZN/i, empty: /^$/ },
  racing: { name: 'Racing', has: /HORSE RACING/i, group: /HORSE RACING/i, all: /HORSE RACING/i, item: /\b(horse|racing tv|at the races|sports racing|greyhound|racing uk)/i, empty: /^$/ }, cricket: { name: 'Cricket', has: /CRICKET/i, group: /CRICKET/i, all: /WORLD CRICKET/i, item: /cricket|ckreckt|willow/i, empty: /^$/ }, tennis: { name: 'Tennis', has: /TENNIS/i, group: /TENNIS/i, all: /TENNIS/i, item: /tennis/i, empty: /^[\s:]*tennis\s*\d*[\s:]*$/i } };
export async function topic(id, gs) {
  const t = TOPICS[id], main = await rawChannels(gs.filter((g) => !g.loop)), extra = gs.filter((g) => g.loop).map((g) => { const at = g.raws.map((x, n) => t.group.test(x) ? n : -1).filter((n) => n >= 0); return Object.assign({}, g, { ids: at.map((n) => g.ids[n]), raws: at.map((n) => g.raws[n]) }); }).filter((g) => g.ids.length), more = extra.length ? await rawChannels(extra) : [], had = new Set(main.map((i) => i.id)), whole = t.all ? new Set(extra.reduce((a, g) => a.concat(g.ids.filter((id, n) => t.all.test(g.raws[n]))), [])) : new Set();
  return main.concat(more.filter((i) => !had.has(i.id))).filter((i) => (t.item.test(i.name) || whole.has(i.cat)) && !t.empty.test(i.name) && !(/THE MASTERS -/i.test(i.name) && new Date().getMonth() !== 3));   // those are only ever live in April
}
const real = (i, off) => !divider(i.name) && !/^\W*(?:[A-Z]{2}\W+)?24\s*\/\s*7\W*$/.test(i.name) && i.type !== 'movie' && i.type !== 'series' && !/\bINFO\b|NO (EVENT|GAME|MATCH)/i.test(i.name) && !(off && (blank(i.name) || over(i.name))) && (off || i.type !== 'created_live' && !loop(i.name) && !titled(i.name));
// Groups made of one programme or film series on a loop, and ones that relay free streaming channels, which have guides of their own.
const SHOWS = /24\s*[\/x-]\s*7|TV SHOWS|\bSERIES\b|ORIGINALS?\b|CINEMANIA|REALITY SHOW|SKY STORE|CINE PRO|MC VIDEO|SKY MIX|MOVIES\/ACTORS/i, STREAMS = /^\W*(AT&T|PRIME|TUBI|RK|ROKU|TV|SAMSUNG|PLUTO|PLEX|XUMO|STIRR|DISTRO)\s*:|\b(ROKU|TUBI|PLUTO|SAMSUNG|PLEX|PEACOCK|XUMO|RAKUTEN|AT&T|PRIME RAW)\b/i;
const tag = (i, raw) => { const label = plain(raw); if (SHOWS.test(label)) i.show = true; else if (STREAMS.test(i.name) || STREAMS.test(label)) i.stream = true; const z = away(raw); if (z) { i.zone = z; i.proper = !loop(raw) && PROPER.test(raw) && !/\([KW][A-Z]{2,3}(-\w+)?\)|\b(ABC|CBS|NBC|FOX|CW) (?!SPORTS|NEWS)[A-Z ]*$/i.test(i.name.replace(/\b(HD|4K|RAW)\b/gi, '').trim()); } return i; };
export async function rawChannels(gs) {
  const todo = [].concat(...gs.map((g) => g.ids.map((id, n) => ({ id, off: g.loop, raw: g.raws[n] })))), name = todo.map((g) => g.id).join(); const events = gs.some((g) => g.loop), old = lists.get(name); if (old && (!events || Date.now() - old.at < 10 * 60e3)) return old.a; const keep = (a) => { lists.set(name, { a, at: Date.now() }); return a; }; /* events change through the day, channels do not */ const out = []; let bad = null, good = 0; const all = todo.slice();
  if (todo.length > 80) { const from = new Map(todo.map((g) => [g.id, g])), got = (await x.pick('live', new Set(from.keys()))).filter((i) => real(i, from.get(i.cat).off) && local(i, from.get(i.cat).raw)).map((i) => tag(i, from.get(i.cat).raw)); return keep(got); }   // one long list is kinder than fifty short ones
  const work = async () => { while (todo.length) { const g = todo.shift(); try { const a = await x.items('live', g.id); good++; out[all.indexOf(g)] = a.filter((i) => real(i, g.off) && local(i, g.raw)).map((i) => tag(i, g.raw)); } catch (e) { bad = e; } } };
  await Promise.all([work(), work(), work()]); if (!good && bad) throw bad; const got = [].concat(...out.filter(Boolean)); return bad ? got : keep(got);
}
// "ABC KOCO", "Wpvi ABC6 Philadelphia", "CW 7 ( Wspa) Spartanburg": network, number, then where it is, or the call sign if it does not say.
const local1 = (raw, call) => { const s = pretty(raw.replace(new RegExp(`[(\\s]*\\b${call}\\b[(\\s)]*`, 'i'), ' ').replace(/\((?:\w|\s)\)/g, ' ')), m = /\b(ABC|CBS|NBC|FOX|PBS|CW|ION|MYTV|Telemundo|Univision|Unim[aá]s)\s*(\d*)\b/i.exec(s); if (!m) return s; const place = (s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)).replace(/^\s*[A-Z]{2}:|-(DT|CD|LD)\b|[():]/g, ' ').replace(/\s+/g, ' ').trim(); return [m[1], m[2], place || call].filter(Boolean).join(' '); };
/** One row per channel: real name and logo from the guide, best version first, the others kept in reserve. Channels from another country keep to themselves, after yours. */
export function line(items) {
  const by = new Map(), mine = settings.get().regions || [], apart = zones().map((z) => z.id), firsts = {}; firsts[''] = order(mine.filter((r) => !apart.includes(zoneOf(r)))); apart.forEach((z) => { firsts[z] = order([z]); });
  for (const i of items) {
    if (/^\W*(?:[A-Z]{2}\W+)?24\s*\/\s*7\W*(RAW)?\W*$/i.test(plain(i.name))) continue; const fx = i.show ? null : fixture(i.raw || i.name), raw = fx && fx.channel || i.raw || i.name, z = i.show ? '' : i.zone || '', st = (z || book.main) === 'US' && !fx && !i.show && station(raw), tidy = i.show ? withoutRegion(raw).replace(/^\W*24\s*[\/x-]\s*7\W+(?=\S)/i, '') : raw, own = st ? 'LOCAL' + st.call : i.show ? 'SHOW' + key(tidy) : key(raw) || raw, c = book.find({ key: own, zone: z, epg: i.epg, show: i.show, stream: i.stream }), sure = c && !c.loose && c.name, bare = sure ? key(c.name, true) : own, k = (z ? z + '/' : '') + bare; let ch = by.get(k);
    if (!ch) by.set(k, ch = { kind: 'live', key: k, bare, zone: z, name: firsts[z] && firsts[z].names[bare] || sure || st && (st.name || local1(tidy, st.call)) || pretty(tidy.replace(/\(([A-Z])\)/gi, ' ')).replace(/^the /, 'The ').replace(/^a /, 'A '), icon: c && !c.loose && c.icon || i.icon, epg: i.epg, listed: !!c && !c.loose && !c.stream || !!firsts[z] && firsts[z].has(bare), proper: false, show: true, versions: [], at: by.size });
    if (st) { ch.call = st.call; if (st.name && /\d/.test(st.name) && !/\d/.test(ch.name)) ch.name = st.name; } if (i.proper) ch.proper = true; if (i.stream) ch.stream = true; if (!i.show) ch.show = false; if (!ch.icon) ch.icon = i.icon; if (!ch.epg) ch.epg = i.epg; if (fx && !(fx.at && !fx.live && fx.at + 4 * 3600e3 < Date.now())) ch.event = fx; else if (fx) ch.gone = true; ch.versions.push({ id: i.id, q: quality(raw), r: rank(raw) + (fx ? 20 : 0) });
  }
  for (const [k, c] of by) if (c.gone && !c.event) by.delete(k);
  // Two countries often carry the same fixture; the first will do.
  const on = new Set(); for (const [k, c] of by) if (c.event) { const t = c.event.title.toLowerCase(); if (on.has(t)) by.delete(k); on.add(t); }
  const minor = (c) => /NFHS|\bFLO|FLSP|MILB|\bBTN/i.test(c.name) ? 3e5 : 0, soon = (c) => -1e6 + minor(c) + (c.event.live ? 0 : Math.max(1, c.event.at ? (c.event.at - Date.now()) / 6e4 : 6e5)), place = (c) => c.event && c.event.title ? soon(c) : (c.zone ? 1e5 * (1 + apart.indexOf(c.zone)) : 0) + (firsts[c.zone] && firsts[c.zone].has(c.bare) ? firsts[c.zone].get(c.bare) : (c.listed ? 1000 : 9000) + late(c.bare) * 1000), all = Array.from(by.values()).sort((a, b) => place(a) - place(b) || a.at - b.at), taken = new Set(all.filter((c) => !c.zone).map((c) => c.name.toLowerCase()));
  all.forEach((c, n) => { c.versions.sort((a, b) => b.r - a.r); c.id = c.versions[0].id; c.num = n + 1; if (c.zone && taken.has(c.name.toLowerCase())) c.name += ' ' + c.zone; }); return all;
}
const EMPTY = /^(no (information|info|data|epg|programme|program|title)|time ?shift|to be announced|tba|n\/a|ts$)/i;
/** Listings for a channel: the public guide first, then whatever the provider has. known() never asks the network. */
const stamp = (t) => { const d = Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); return (d === 0 ? '' : d === 1 ? 'Tomorrow ' : new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + ' ') + new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
/** What an event channel shows in the guide: until it starts, when it starts. */
const fixtures = (e) => { const now = Date.now(); if (!e.at && !e.live) return [{ title: e.title, sub: e.league, about: 'Your provider hasn’t said when this starts.', cat: 'Event', img: '', from: now - 1800e3, to: now + 4 * 3600e3 }]; const wait = e.at > now && !e.live ? [{ title: `${stamp(e.at)}  ${e.title}`, sub: e.league, about: `Starts ${stamp(e.at)}.`, cat: 'Coming up', img: '', from: now - 1800e3, to: e.at }] : []; const from = e.at || Date.now() - 1800e3; return wait.concat([{ title: e.title, sub: e.league, about: '', cat: 'Live event', img: '', from: e.live && from > Date.now() ? Date.now() - 6e4 : from, to: Math.max(from + 4 * 3600e3, e.live ? Date.now() + 3600e3 : 0) }]); };
const allDay = (i) => { const d = new Date().setHours(0, 0, 0, 0); return { title: i.name, about: 'On all day, one after another. Your provider doesn’t say which one is on now.', cat: 'All day', sub: '', img: '', always: true, from: d, to: d + 72 * 3600e3 }; };
export const known = (i) => { if (i.event) return fixtures(i.event); const a = book.shows(i); if (a && a.length) return a; if (i.show) return [allDay(i)]; const l = i.call && stationKnown(i.call); return l && l.length ? l : x.known(i.id); };
/** Channels found by searching, tidied the way the guide's are. */
export const tidied = (found, gs) => { const from = new Map(); gs.forEach((g) => g.ids.forEach((id, n) => from.set(id, [g, g.raws[n]]))); return found.filter((i) => { const q = from.get(i.cat); return q && real(i, q[0].loop) && local(i, q[1]) && !/^\W*(?:[\w+ ]+\W+)?(live football|ppv event|event|ppv)\W*\d+\W*$/i.test(i.name); }).map((i) => tag(i, from.get(i.cat)[1])); };
/** Programmes on these channels, now or in the next two days, with these words in the title. Each one once per channel, whatever is soonest first. */
export function programmes(items, words, limit = 30) {
  const terms = words.toLowerCase().split(/\s+/).filter(Boolean), out = [], now = Date.now(), seen = new Set();
  for (const i of items) { if (i.show) continue; const shows = i.event ? fixtures(i.event).slice(-1) : book.shows(i); if (!shows) continue; for (const p of shows) { const t = p.title.toLowerCase(); if (p.to <= now || !terms.every((w) => t.includes(w))) continue; const w = t.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 16), k = (i.zone || '') + i.name.replace(/ \+1$/, '') + w, s = (i.zone || '') + w + Math.round(p.from / 9e5); if (seen.has(k) || seen.has(s)) continue; seen.add(k); seen.add(s);   /* the same showing on every region is one showing */ out.push({ item: i, p, start: new RegExp('(^|\\W)' + terms[0].replace(/\W/g, '\\$&')).test(t) ? 0 : 1 }); } }
  return out.sort((a, b) => a.start - b.start || (a.p.from <= now ? 0 : a.p.from) - (b.p.from <= now ? 0 : b.p.from) || a.item.num - b.item.num).slice(0, limit);
}
export const guide = (i) => { const a = known(i); return a ? Promise.resolve(a) : (i.call ? stationGuide(i.call) : Promise.resolve([])).then((l) => l.length ? l : x.guide(i.id)).then((g) => g.filter((p) => !EMPTY.test(p.title))); };
export { adult, book };
