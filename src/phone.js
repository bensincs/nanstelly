// The TV's half of the phone remote. The app shell passes on what a phone asks for, once it has shown it has the key; this decides what each request may do.
import { useEffect, useRef } from 'preact/hooks';
import { phones, volume } from './device.js';
import { groups, guide, known, programmes, searchFor } from './service.js';
import { listFor, tabsFor } from './guide.jsx';
import { due, loved, settings } from './store.js';
import { sleep } from './sleep.js';
import { film, tv } from './tv.js';
import { press } from './remote.js';
import { dark, onAir } from './ui.jsx';
const secret = () => { const b = new Uint8Array(16); crypto.getRandomValues(b); return Array.from(b, (n) => n.toString(16).padStart(2, '0')).join(''); };
/** Lets phones in, and gives the address to put in the picture they scan. fresh: a new key, so phones already connected have to scan again. */
export function invite(fresh) { let k = settings.get().phoneKey; if (!k || fresh) settings.set({ phoneKey: k = secret() }); const at = phones.open(k); return at ? at + '?k=' + k : ''; }
export const shut = () => phones.open('');
const KEYS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', ok: 'Enter' };
function button(k) {
  if (sleep.asleep) { press(k); return; } if (!KEYS[k]) { if (/^(back|playpause|ff|rw|ch\+|ch-)$/.test(k)) window.nanKey(k); else if (k === 'hold' && document.activeElement) document.activeElement.dispatchEvent(new CustomEvent('hold', { bubbles: true })); return; }
  const e = document.activeElement || document.body; if (k === 'ok' && e.tagName === 'INPUT') return;   // it is being typed in from the phone
  for (const type of ['keydown', 'keyup']) e.dispatchEvent(new KeyboardEvent(type, { key: KEYS[k], bubbles: true, cancelable: true }));
}
const box = () => { const e = document.activeElement; return e && e.tagName === 'INPUT' ? e : null; };
const set = (e, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); };
// A picture's address is the provider's choice, and could have the login in it. Those stay here.
const safe = (url, l) => url && l && (url.includes(l.pass) || url.includes(encodeURIComponent(l.pass))) ? '' : url || '';
const slot = (p) => p && { title: p.soon || p.title, from: p.from, to: p.to, always: !!(p.always || p.soon) }, full = (i, p) => Object.assign(slot(p), { about: p.about || '', bell: due.has(i, p) });
/** app: what the rest of the app can do, always the latest. */
export function usePhone(app) {
  const now = useRef(app), lists = useRef(new Map()), finds = useRef([]); now.current = app;
  useEffect(() => {
    const row = (i) => { const g = known(i), t = Date.now(), p = onAir(g, t), q = g && g.find((s) => s.from > t); return { key: i.key, num: i.num || '', name: i.name, icon: safe(i.icon, now.current.login), plate: dark(i.icon), liked: loved.has(i), now: slot(p), next: slot(q) }; };
    const list = async (tab) => { const c = lists.current, had = c.get(tab); if (had && Date.now() - had.at < 30e3 && tab !== 'loved') return had.l; const l = await listFor(tab); if (!l.length) return l; if (c.size > 6) c.clear(); c.set(tab, { at: Date.now(), l }); return l; };
    const find = async (a) => { const l = await list(a.tab || 'all'), n = l.findIndex((i) => i.key === a.key); return [l, n]; };
    const state = () => {
      const a = now.current, e = box(), f = film.now, i = tv.item, out = { signed: !!a.login, ready: a.ready, asleep: sleep.asleep, sleep: sleep.left(), typing: e && { label: e.getAttribute('aria-label') || (e.parentElement.querySelector('span') || {}).textContent || 'Type here', secret: e.type === 'password', text: e.type === 'password' ? '' : e.value } };
      if (f) { const s = f.get(); out.film = { title: f.item.name, show: f.item.show ? `${f.item.show}, S${f.item.season} E${f.item.n}` : '', icon: safe(f.item.icon, a.login), t: s.t, d: s.d, paused: s.state === 'paused' }; } else if (i && !tv.held) out.live = Object.assign(row(i), { state: tv.state }); return out;
    };
    const can = {
      state: () => ({}), key: (a) => { button(String(a.k)); }, volume: (a) => { volume(a.by > 0 ? 1 : -1); },
      type: (a) => { const e = box(); if (!e) return; if (typeof a.text === 'string') set(e, a.text.slice(0, 500)); if (a.enter) { if (e.form) button('down'); else e.dispatchEvent(new CustomEvent('done', { bubbles: true })); } },
      login: async (a) => { if (now.current.login) return { error: 'The telly is already signed in.' }; const error = await now.current.signIn({ server: String(a.server || ''), user: String(a.user || ''), pass: String(a.pass || '') }); return error ? { error } : {}; },
    }, home = {   // these need to be signed in, with countries chosen
      tabs: async () => ({ tabs: tabsFor(await groups('live')) }),
      guide: async (a) => { const l = await list(a.tab), from = Math.max(0, a.from | 0); return { total: l.length, rows: l.slice(from, from + 40).map(row) }; },
      channel: async (a) => { const [l, n] = await find(a); if (n < 0) return { error: 'That channel has gone.' }; const g = await guide(l[n]).catch(() => []); return { channel: row(l[n]), shows: (g || []).filter((p) => p.to > Date.now()).slice(0, 40).map((p) => full(l[n], p)) }; },
      watch: async (a) => { const [l, n] = await find(a); if (n < 0) return { error: 'That channel has gone.' }; now.current.turnTo(l, n); },
      like: async (a) => { const [l, n] = await find(a); if (n >= 0) loved.toggle(l[n]); },
      remind: async (a) => { const [l, n] = await find(a), p = n >= 0 && (known(l[n]) || []).find((q) => q.from === a.from); if (p) due.toggle(l[n], p); },
      search: async (a) => {
        const q = String(a.q || '').slice(0, 80); if (q.trim().length < 2) return { rows: [] };
        if (a.part === 'live') { const l = await list('all'), w = q.toLowerCase().split(/\s+/).filter(Boolean); return { rows: l.filter((i) => w.every((s) => i.name.toLowerCase().includes(s))).slice(0, 12).map(row), shows: programmes(l, q).slice(0, 20).map(({ item, p }) => ({ key: item.key, name: item.name, icon: safe(item.icon, now.current.login), plate: dark(item.icon), p: full(item, p) })) }; }
        if (!/^(film|series)$/.test(a.part)) return { rows: [] }; const found = (await searchFor(a.part, q, () => false)).slice(0, 30); finds.current = finds.current.filter((i) => i.kind !== a.part).concat(found); return { rows: found.map((i) => ({ kind: i.kind, id: i.id, name: i.name, year: i.year || '', icon: safe(i.icon, now.current.login) })) };
      },
      open: (a) => { const i = finds.current.find((q) => q.kind === a.kind && q.id === a.id); if (!i) return { error: 'Search for it again.' }; now.current.show(i, !!a.play && i.kind === 'film'); },
      sleep: (a) => { if (a.end) { const p = !film.now && tv.item && onAir(known(tv.item)); sleep.set(film.now ? 0 : p ? p.to : 0, !!film.now); } else sleep.set(a.min > 0 ? Date.now() + Math.min(600, a.min) * 6e4 : 0); },
      seek: (a) => { if (film.now && isFinite(a.t)) film.now.seek(Math.max(0, +a.t)); },
    };
    window.nanPhone = async (id, body) => {
      let out; try { const a = JSON.parse(body), own = (o) => Object.prototype.hasOwnProperty.call(o, a.do) && o[a.do]; if (!settings.get().phone) settings.set({ phone: true }); if (sleep.asleep && !/^(state|key|tabs|guide|channel|search)$/.test(a.do)) sleep.wake(); const f = own(can) || now.current.ready && own(home); out = f ? await f(a) || {} : { error: 'Finish setting up on the telly first.' }; } catch (e) { out = { error: 'The telly couldn’t do that.' }; }
      await new Promise((r) => setTimeout(r, 30)); phones.answer(id, JSON.stringify(Object.assign({ state: state() }, out)));   // a moment later, so what it reports is what came of it
    };
    return () => { window.nanPhone = null; };
  }, []);
}
