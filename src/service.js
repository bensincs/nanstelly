// What the screens ask for: groups, channels, films and listings, already tidied and cut down to your regions.
import { adult, connect } from './xtream.js';
import { get } from './device.js';
import { book } from './listings.js';
import { divider, key, late, loop, order, pretty, quality, rank, title, titled } from './names.js';
import { allowed, plain, regionsOf, withoutRegion } from './regions.js';
import { settings } from './store.js';
export let x = null; let lists = new Map();
export function start(login) { x = login && connect(login, get); lists = new Map(); }
// The provider's dozens of "SPORT HD VIP", "SPORT SD" and "SPORT hevc" are one thing each.
const GENRES = [[/IRELAND|IRISH/i, 'Ireland'], [/SPORT/i, 'Sports'], [/CINEMA|MOVIE|FILM/i, 'Movies'], [/NEWS/i, 'News'], [/KIDS|CHILD/i, 'Kids'], [/DOCU|DISCOVERY/i, 'Documentaries'], [/MUSIC/i, 'Music'], [/GENERAL|ENTERTAIN|IPLAYER|ITV ?X/i, 'Entertainment']], SHOWN = ['Entertainment', 'Movies', 'Sports', 'Documentaries', 'Kids', 'News', 'Music'];
const FIRST = [/^new|latest|release/i, /^top|imdb|trend/i, /^(action|comedy|drama|thriller|family|kids|horror|romance|adventure|science|documentar|crime|english)/i, /^(netflix|disney|amazon|apple|hbo|paramount|sky|discovery|peacock|showtime|marvel)/i];
/** Every group you want to see, with versions of the same group put together: { id, ids, raw, name, loop } */
export async function groups(kind) {
  const s = settings.get(), chosen = s.regions || [], all = await x.categories(kind), keep = all.filter((c) => !divider(c.name) && !(s.hideAdult && adult(c.name)) && allowed(c.name, chosen, s.unlabelled)), by = new Map();
  for (const c of keep) {
    const off = kind === 'live' && loop(c.name), bare = pretty(withoutRegion(c.name, true)), g = kind === 'live' && !off && GENRES.find((q) => q[0].test(c.name)), name = !chosen.length ? c.name.normalize('NFKC').trim() : off ? /24\s*\/\s*7|SERIES|SHOW|STORE|DOCS/i.test(c.name) ? '24/7 shows' : 'Events' : g ? g[1] : bare, k = name.toLowerCase(), had = by.get(k);
    if (had) { had.ids.push(c.id); had.raws.push(c.name); } else by.set(k, { id: k, ids: [c.id], raws: [c.name], raw: c.name, name, loop: off });
  }
  const place = kind === 'live' ? (g) => g.loop ? 99 : SHOWN.includes(g.name) ? SHOWN.indexOf(g.name) : 50 : (g) => { const n = FIRST.findIndex((q) => q.test(g.name)); return n < 0 ? 9 : n; };
  return Array.from(by.values()).map((g, n) => [chosen.length ? place(g) : g.loop ? 1 : 0, n, g]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((q) => q[2]);
}
/** How many groups each region has, for the picker. */
export async function census() {
  const count = {}, all = (await Promise.all(['live', 'film', 'series'].map((k) => x.categories(k).catch(() => [])))).reduce((a, b) => a.concat(b), []);
  for (const c of all) { const r = regionsOf(c.name); if (r && r.length === 1) count[r[0]] = (count[r[0]] || 0) + 1; } return count;
}
const local = (i, g) => { const c = settings.get().regions || []; return regionsOf(g || '') || !c.length ? true : allowed(i.name, c); };   // groups that do not say where they are from can still hold channels that do
/** The films or series in a group, each one once, with its other versions kept in reserve. */
export async function titles(kind, group) {
  const lists = await Promise.all(group.ids.slice(0, 6).map((id) => x.items(kind, id).catch((e) => { if (group.ids.length === 1) throw e; return []; }))), by = new Map();
  for (const i of [].concat(...lists)) { const raw = i.raw || i.name; if (divider(raw) || !local(i, group.raw) || (settings.get().regions || []).length && !/[a-z]/i.test(plain(i.name))) continue; const t = title(raw), k = t.name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') + (t.year || ''), v = { id: i.id, ext: i.ext, r: rank(raw + ' ' + (group.raws[lists.findIndex((l) => l.includes(i))] || '')) }, had = by.get(k); if (had) { had.versions.push(v); if (!had.icon) had.icon = i.icon; } else by.set(k, Object.assign({}, i, t, { raw, versions: [v] })); }
  return Array.from(by.values()).map((i) => { if (i.versions.length > 1) { i.versions.sort((a, b) => b.r - a.r); i.id = i.versions[0].id; i.ext = i.versions[0].ext; } return i; });
}
const real = (i, off) => !divider(i.name) && i.type !== 'movie' && i.type !== 'series' && !/\bINFO\b|NO (EVENT|GAME|MATCH)/i.test(i.name) && (off || i.type !== 'created_live' && !loop(i.name) && !titled(i.name));
export async function rawChannels(gs) {
  const todo = [].concat(...gs.map((g) => g.ids.map((id, n) => ({ id, off: g.loop, raw: g.raws[n] })))), name = todo.map((g) => g.id).join(); if (lists.has(name)) return lists.get(name); const out = []; let bad = null, good = 0; const all = todo.slice();
  if (todo.length > 40) { const from = new Map(todo.map((g) => [g.id, g])), got = (await x.pick('live', new Set(from.keys()))).filter((i) => real(i, from.get(i.cat).off) && local(i, from.get(i.cat).raw)); lists.set(name, got); return got; }   // one long list is kinder than fifty short ones
  const work = async () => { while (todo.length) { const g = todo.shift(); try { const a = await x.items('live', g.id); good++; out[all.indexOf(g)] = a.filter((i) => real(i, g.off) && local(i, g.raw)); } catch (e) { bad = e; } } };
  await Promise.all([work(), work(), work()]); if (!good && bad) throw bad; const got = [].concat(...out.filter(Boolean)); if (!bad) lists.set(name, got); return got;
}
/** One row per channel: real name and logo from the guide, best version first, the others kept in reserve. */
export function line(items) {
  const by = new Map(), first = order(settings.get().regions || []);
  for (const i of items) {
    const raw = i.raw || i.name, own = key(raw) || raw, c = book.find({ key: own, epg: i.epg }), k = c && !c.loose && c.name ? key(c.name, true) : own; let ch = by.get(k);
    if (!ch) by.set(k, ch = { kind: 'live', key: k, name: c && !c.loose && c.name || pretty(raw), icon: c && !c.loose && c.icon || i.icon, epg: i.epg, listed: !!c && !c.loose || first.has(k), versions: [], at: by.size });
    if (!ch.icon) ch.icon = i.icon; if (!ch.epg) ch.epg = i.epg; ch.versions.push({ id: i.id, q: quality(raw), r: rank(raw) });
  }
  const place = (c) => first.has(c.key) ? first.get(c.key) : (c.listed ? 1000 : 9000) + late(c.key) * 1000, all = Array.from(by.values()).sort((a, b) => place(a) - place(b) || a.at - b.at);
  all.forEach((c, n) => { c.versions.sort((a, b) => b.r - a.r); c.id = c.versions[0].id; c.num = n + 1; }); return all;
}
const EMPTY = /^(no (information|info|data|epg|programme|program|title)|time ?shift|to be announced|tba|n\/a|ts$)/i;
/** Listings for a channel: the public guide first, then whatever the provider has. known() never asks the network. */
export const known = (i) => { const a = book.shows(i); if (a && a.length) return a; return x.known(i.id); };
export const guide = (i) => { const a = known(i); return a ? Promise.resolve(a) : x.guide(i.id).then((g) => g.filter((p) => !EMPTY.test(p.title))); };
export { adult, book };
