// Everything the app remembers stays on this device.
const read = (k, d) => { try { return JSON.parse(localStorage.getItem('nan.' + k)) || d; } catch (e) { return d; } };
const write = (k, v) => { try { localStorage.setItem('nan.' + k, JSON.stringify(v)); } catch (e) { /* full or blocked: carry on without */ } };
const listeners = new Set();
export const onChange = (f) => { listeners.add(f); return () => listeners.delete(f); };
const changed = () => listeners.forEach((f) => f());
const key = (i) => i.kind + ':' + i.id, slim = ({ kind, id, name, icon, cat, ext, show, num, season, n }) => ({ kind, id, name, icon, cat, ext, show, num, season, n });
export const login = { get: () => read('login', null), set: (v) => write('login', v), forget() { ['login', 'loved', 'seen', 'recent'].forEach((k) => localStorage.removeItem('nan.' + k)); changed(); } };
export const settings = { get: () => Object.assign({ hideAdult: true }, read('settings', {})), set: (v) => { write('settings', Object.assign(settings.get(), v)); changed(); } };
export const loved = {
  all: () => read('loved', []), has: (i) => read('loved', []).some((x) => key(x) === key(i)),
  toggle(i) { const a = loved.all(), rest = a.filter((x) => key(x) !== key(i)), on = rest.length === a.length; write('loved', on ? [slim(i), ...a] : rest); changed(); return on; },
};
export const recent = { all: () => read('recent', []), add(i) { write('recent', [slim(i), ...recent.all().filter((x) => key(x) !== key(i))].slice(0, 12)); changed(); } };
/** Where you got to. Finished things and false starts are forgotten. */
export const seen = {
  all: () => Object.values(read('seen', {})).sort((a, b) => b.at - a.at),
  get: (i) => read('seen', {})[key(i)],
  save(i, t, d) { const a = read('seen', {}); if (!d || t < 30 || t > d * .95) delete a[key(i)]; else a[key(i)] = { item: slim(i), t: Math.round(t), d: Math.round(d), at: Date.now() }; const keep = Object.entries(a).sort((x, y) => y[1].at - x[1].at).slice(0, 60); write('seen', Object.fromEntries ? Object.fromEntries(keep) : keep.reduce((o, [k, v]) => (o[k] = v, o), {})); },
  tell: changed,
};
