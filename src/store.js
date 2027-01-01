// Everything the app remembers stays on this device.
// Read from disk once, then kept here: some of these are asked about for every row on screen, and a TV's disk and processor are slow.
const P = 'nan.', mem = new Map(), read = (k, d) => { if (mem.has(k)) return mem.get(k); let v = d; try { v = JSON.parse(localStorage.getItem(P + k)) || d; } catch (e) { /* unreadable: start afresh */ } mem.set(k, v); return v; };
const write = (k, v) => { mem.set(k, v); try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) { /* full or blocked: carry on without */ } };
if (typeof addEventListener === 'function') addEventListener('storage', () => mem.clear());   // changed from another window
const listeners = new Set(), changed = () => listeners.forEach((f) => f());
export const onChange = (f) => { listeners.add(f); return () => listeners.delete(f); };
const letters = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
// An episode is the same episode whichever version of the series it came from.
const id = (i) => i.kind === 'episode' && i.show ? `episode:${letters(i.show)}${i.syear || ''}s${i.season}e${i.n}` : i.kind + ':' + (i.kind === 'live' && i.key || i.id), slim = ({ kind, id: n, name, icon, ext, show, season, n: ep, key, epg, versions, year, rating, stream, call, cat, radio, sid, syear }) => ({ kind, id: n, name, icon, ext, show, season, n: ep, key, epg, versions, year, rating, stream, call, cat, radio, sid, syear });
export const login = { get: () => read('login', null), set: (v) => write('login', v), forget() { ['login', 'loved', 'seen', 'recent', 'settings', 'hidden', 'tones', 'due', 'good', 'picked', 'pictures'].forEach((k) => localStorage.removeItem(P + k)); mem.clear(); changed(); } };
/** regions: null until asked, [] for everywhere. */
export const settings = { get: () => Object.assign({ hideAdult: true, regions: null, unlabelled: true }, read('settings', {})), set: (v) => { write('settings', Object.assign(settings.get(), v)); changed(); } };
export const loved = { all: () => read('loved', []), has: (i) => read('loved', []).some((x) => id(x) === id(i)), toggle(i) { const a = loved.all(), rest = a.filter((x) => id(x) !== id(i)), on = rest.length === a.length; write('loved', on ? a.concat(slim(i)) : rest); changed(); return on; }, /** The first one is the one you see first. */ first(i) { const a = loved.all(); write('loved', a.filter((x) => id(x) === id(i)).concat(a.filter((x) => id(x) !== id(i)))); changed(); } };
/** Which copy of a channel worked last time, when it was not the first, or was one you chose. */
export const good = { get: (i) => read('good', {})[i.key], set(i, v) { if (!i.key) return; const a = read('good', {}); if (a[i.key] === v || !a[i.key] && v === i.id) return; delete a[i.key]; if (v !== i.id) a[i.key] = v; write('good', Object.entries(a).slice(-300).reduce((o, [k, q]) => { o[k] = q; return o; }, {})); } };
/** Which version of a film or series you chose: { id, ext }. Kept by title, as the same one can be found in several places. */
const title = (i) => (i.kind === 'film' ? 'f' : 's') + letters(i.show || i.name) + (i.kind === 'episode' ? i.syear || '' : i.year || '');
export const picked = { get: (i) => read('picked', {})[title(i)], set(i, v) { const a = read('picked', {}), k = title(i); delete a[k]; if (v) a[k] = { id: v.id, ext: v.ext, name: v.name }; write('picked', Object.entries(a).slice(-200).reduce((o, [q, w]) => { o[q] = w; return o; }, {})); changed(); } };
/** What each version turned out to be, once watched: { w, h, fps, bad }. */
export const pictures = { get: (id) => read('pictures', {})[id], set(id, v) { const a = read('pictures', {}), o = a[id]; if (o && o.h === v.h && o.fps === v.fps && !!o.bad === !!v.bad) return; delete a[id]; a[id] = Object.assign({ at: Date.now() }, v); write('pictures', Object.entries(a).slice(-400).reduce((m, [q, w]) => { m[q] = w; return m; }, {})); } };
/** Programmes to be reminded about: { item, p }. Ones that have been and gone are dropped. */
export const due = { all: () => read('due', []).filter((d) => d.p.to > Date.now()), has: (i, p) => due.all().some((d) => d.item.key === i.key && d.p.from === p.from), toggle(i, p) { const a = due.all(), rest = a.filter((d) => !(d.item.key === i.key && d.p.from === p.from)); write('due', rest.length === a.length ? a.concat({ item: slim(i), p: { title: p.soon || p.title, from: p.from, to: p.to } }).slice(-40) : rest); changed(); },
  /** The next one that is starting, once. */
  take() { const a = due.all(), n = a.findIndex((d) => d.p.from - Date.now() < 45e3); if (n < 0) return null; const [d] = a.splice(n, 1); write('due', a); changed(); return d; } };
/** Channels you never want to see. */
export const hidden = { all: () => read('hidden', []), has: (i) => read('hidden', []).some((x) => x.key === i.key), toggle(i) { const a = hidden.all(), rest = a.filter((x) => x.key !== i.key); write('hidden', rest.length === a.length ? a.concat({ key: i.key, name: i.name }) : rest); changed(); } };
export const recent = { all: () => read('recent', []), add(i) { write('recent', [slim(i), ...recent.all().filter((x) => id(x) !== id(i))].slice(0, 14)); changed(); } };
/** Where you got to. Finished things and false starts are forgotten. */
export const seen = {
  all: () => Object.values(read('seen', {})).sort((a, b) => b.at - a.at), get: (i) => read('seen', {})[id(i)] || read('seen', {})[i.kind + ':' + i.id],
  save(i, t, d) { const a = read('seen', {}); delete a[i.kind + ':' + i.id]; if (!d || t < 30 || t > d * .95) delete a[id(i)]; else a[id(i)] = { item: slim(i), t: Math.round(t), d: Math.round(d), at: Date.now() }; write('seen', Object.entries(a).sort((x, y) => y[1].at - x[1].at).slice(0, 60).reduce((o, [k, v]) => { o[k] = v; return o; }, {})); },
  drop(i) { const a = read('seen', {}); delete a[id(i)]; delete a[i.kind + ':' + i.id]; write('seen', a); changed(); }, tell: changed,
};
