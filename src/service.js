// What the screens ask for: groups, channels, films and listings, already tidied and cut down to your regions.
import { adult, connect } from './xtream.js';
import { get } from './device.js';
import { book } from './listings.js';
import { divider, key, order, pretty, quality, rank, title } from './names.js';
import { allowed, regionsOf, withoutRegion } from './regions.js';
import { settings } from './store.js';
export let x = null; let lists = new Map();
export function start(login) { x = login && connect(login, get); lists = new Map(); }
/** Every group you want to see, with the region taken off its name when there is only one. */
export async function groups(kind) {
  const s = settings.get(), chosen = s.regions || [], all = await x.categories(kind), keep = all.filter((c) => !divider(c.name) && !(s.hideAdult && adult(c.name)) && allowed(c.name, chosen, s.unlabelled));
  return keep.map((c) => ({ id: c.id, raw: c.name, name: (chosen.length ? pretty(withoutRegion(c.name)) : c.name.normalize('NFKC')).trim() }));
}
/** How many groups each region has, for the picker. */
export async function census() {
  const count = {}, all = (await Promise.all(['live', 'film', 'series'].map((k) => x.categories(k).catch(() => [])))).reduce((a, b) => a.concat(b), []);
  for (const c of all) { const r = regionsOf(c.name); if (r && r.length === 1) count[r[0]] = (count[r[0]] || 0) + 1; } return count;
}
const local = (i, g) => { const c = settings.get().regions || []; return regionsOf(g || '') || !c.length ? true : allowed(i.name, c); };   // groups that do not say where they are from can still hold channels that do
export async function titles(kind, group) { return (await x.items(kind, group.id)).filter((i) => !divider(i.name) && local(i, group.raw)).map((i) => Object.assign(i, title(i.raw || i.name), { raw: i.raw || i.name })); }
export async function rawChannels(gs) {
  const id = gs.map((g) => g.id).join(); if (lists.has(id)) return lists.get(id); const out = [], todo = gs.slice(); let bad = null, good = 0;
  const work = async () => { while (todo.length) { const g = todo.shift(); try { const a = await x.items('live', g.id); good++; out[gs.indexOf(g)] = a.filter((i) => !divider(i.name) && local(i, g.raw)); } catch (e) { bad = e; } } };
  await Promise.all([work(), work()]); if (!good && bad) throw bad; const all = [].concat(...out.filter(Boolean)); if (!bad) lists.set(id, all); return all;
}
/** One row per channel: real name and logo from the guide, best version first, the others kept in reserve. */
export function line(items) {
  const by = new Map(), first = order(settings.get().regions || []);
  for (const i of items) {
    const raw = i.raw || i.name, own = key(raw) || raw, c = book.find({ key: own, epg: i.epg }), k = own; let ch = by.get(k);
    if (!ch) by.set(k, ch = { kind: 'live', key: k, name: c && c.name || pretty(raw), icon: c && c.icon || i.icon, epg: i.epg, listed: !!c, versions: [], at: by.size });
    if (!ch.icon) ch.icon = i.icon; ch.versions.push({ id: i.id, q: quality(raw), r: rank(raw) });
  }
  const place = (c) => first.has(c.key) ? first.get(c.key) : c.listed ? 1000 : 2000, all = Array.from(by.values()).sort((a, b) => place(a) - place(b) || a.at - b.at);
  all.forEach((c, n) => { c.versions.sort((a, b) => b.r - a.r); c.id = c.versions[0].id; c.num = n + 1; }); return all;
}
const EMPTY = /^(no (information|info|data|epg|programme|program|title)|time ?shift|to be announced|tba|n\/a|ts$)/i;
/** Listings for a channel: the public guide first, then whatever the provider has. known() never asks the network. */
export const known = (i) => { const a = book.shows(i); if (a && a.length) return a; return x.known(i.id); };
export const guide = (i) => { const a = known(i); return a ? Promise.resolve(a) : x.guide(i.id).then((g) => g.filter((p) => !EMPTY.test(p.title))); };
export { adult, book };
