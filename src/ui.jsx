// The pieces every screen is built from.
import { Component } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { onChange } from './store.js';
import { book, guide, known } from './service.js';
import { get } from './device.js';
import { LENGTHS, minutes as span, sleep } from './sleep.js';
const P = { moon: 'M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z', phone: 'M7 2.500h10v19H7zM11 18.500h2', bell: 'M18 9a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7M10 20a2.200 2.200 0 0 0 4 0', search: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.500 21 21', plus: 'M12 5v14M5 12h14', check: 'M5 12.500l4.500 4.500L19 7.500', play: 'M7 4v16l13-8z', pause: 'M8 5v14M16 5v14', next: 'M5 4v16l10-8zM19 4v16', talk: 'M3 5h18v12h-9l-5 4v-4H3z', list: 'M4 6h16M4 12h16M4 18h16', layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', right: 'M9 5l7 7-7 7', restart: 'M4 12a8 8 0 1 0 2.500-5.800M4 4v4.500h4.500', info: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 11v5.500M12 7.500v.1' };
export const Icon = ({ n, fill }) => <svg viewBox="0 0 24 24" aria-hidden="true" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d={P[n]} /></svg>;
/** Draws something again only when one of these has changed. Everything else it is given must behave the same from one time to the next. */
export const only = (C, names) => class extends Component { shouldComponentUpdate(p) { return names.some((n) => p[n] !== this.props[n]); } render(p) { return <C {...p} />; } };
/** Runs a loader and says how it went: { data } | { trouble } | {} while waiting. */
export function useLoad(load, deps) {
  const [s, set] = useState({}), [turn, again] = useState(0), quiet = useRef(false);
  // No answer at all is usually a moment's bad Wi-Fi, so it is asked again without anyone pressing anything.
  useEffect(() => { if (!/^(network|server)$/.test(s.trouble || '')) return undefined; const t = setTimeout(() => { quiet.current = true; again((n) => n + 1); }, 12e3); return () => clearTimeout(t); }, [s]);
  useEffect(() => { let live = true; if (!quiet.current) set({}); quiet.current = false; Promise.resolve().then(load).then((data) => live && set({ data }), (e) => { if (live) set({ trouble: e.kind || 'server' }); }); return () => { live = false; }; }, [...deps, turn]);
  return Object.assign({ again: () => again((n) => n + 1) }, s);
}
export function useStore() { const [, bump] = useState(0); useEffect(() => onChange(() => bump((n) => n + 1)), []); }
export function useBook() { const [v, set] = useState(book.version); useEffect(() => { const f = () => set(book.version); book.heard.add(f); f(); return () => book.heard.delete(f); }, []); return v; }
export function useHold(f) { const r = useRef(), g = useRef(); g.current = f; useEffect(() => { const e = r.current, h = (x) => { x.stopPropagation(); if (g.current) g.current(); }; e.addEventListener('hold', h); return () => e.removeEventListener('hold', h); }, []); return r; }
export function useNow(every = 20e3) { const [t, set] = useState(Date.now()); useEffect(() => { const i = setInterval(() => set(Date.now()), every); return () => clearInterval(i); }, []); return t; }
// Channels without public listings are asked about a few at a time, and only if they stay on screen.
const queue = []; let busy = 0;
const pump = () => { while (busy < 3 && queue.length) { const j = queue.shift(); if (j.dead) continue; busy++; j.run().then(() => { busy--; pump(); }); } };
export function useGuide(item, wait = 280) {
  const v = useBook(), k = item && (item.key || item.id) + '/' + item.id, [got, set] = useState({}), had = item ? known(item) : null;
  useEffect(() => { if (!item || had || book.state === 'loading') return undefined; const j = { run: () => guide(item).then((g) => { if (!j.dead) set({ k, g }); }, () => { if (!j.dead) set({ k, g: [] }); }) }, t = setTimeout(() => { queue.push(j); pump(); }, wait); return () => { j.dead = true; clearTimeout(t); }; }, [k, v, !!had]);
  return had || (got.k === k ? got.g : null);
}
export const onAir = (g, t = Date.now()) => g && g.find((p) => p.from <= t && p.to > t) || null;
const two = (n) => (n < 10 ? '0' : '') + n;
export const clock = (ms) => { const d = new Date(ms); return two(d.getHours()) + ':' + two(d.getMinutes()); };   // by hand: the built-in way takes a Fire TV a whole millisecond, and the guide needs dozens at once
export const day = (ms) => { const n = new Date(ms).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0), d = Math.round(n / 864e5); return d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : new Date(ms).toLocaleDateString('en-GB', { weekday: 'long' }); };
export const length = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), q = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${q}` : `${m}:${q}`; };
export const minutes = (s) => s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.round(s % 3600 / 60)}m` : `${Math.max(1, Math.round(s / 60))}m`;
export const Clock = () => <time class="clock">{clock(useNow())}</time>;
export const Bar = ({ from, to, at }) => <i class="bar"><i style={{ width: Math.max(0, Math.min(100, (at - from) / (to - from) * 100)) + '%' }} /></i>;
/** The same picture, no bigger than it is shown. Most artwork lives on TMDB, which keeps every size; unpacking a poster ten times too big is what makes a TV stutter. */
export const sized = (src, w) => (src || '').replace(/(image\.tmdb\.org\/t\/p\/)(original|[wh](\d+)[^/]*)\//, (m, a, b, n) => n && +n <= w ? m : `${a}w${w}/`);
export function Picture({ src: full, w, name, plain }) { const src = w ? sized(full, w) : full; const [bad, no] = useState(false); useEffect(() => no(false), [src]); return src && !bad ? <img src={src} alt="" loading="lazy" decoding="async" onError={() => no(true)} /> : plain ? null : <span class="noimg" aria-hidden="true">{name}</span>; }
/** The sleep timer's choices, in the menu at the side. live: what is on, if it says when it ends. */
export function SleepMenu({ live, film, done }) {
  const pick = (at, end) => () => { sleep.set(at, end); done(); }, on = sleep.at || sleep.end;
  return <><h2>Sleep timer</h2>{on ? <button class="f opt" aria-current onClick={pick(0)}><span><b>Turn off</b><small>{sleep.end ? 'Stops when this ends' : `Stops in ${sleep.left()}`}</small></span></button> : null}{(film || live) && <button class="f opt" onClick={film ? pick(0, true) : pick(live.to)}><span><b>When this ends</b>{live && <small>{live.title}, {clock(live.to)}</small>}</span></button>}{LENGTHS.map((m) => <button class="f opt" key={m} onClick={pick(Date.now() + m * 6e4)}><b>{span(m)}</b></button>)}</>;
}
export function useSleep() { const [, bump] = useState(0); useEffect(() => sleep.hear(() => bump((n) => n + 1)), []); return sleep; }
const initials = (n) => n.split(/\s+/).map((w) => w[0]).filter((q) => /[\p{L}\d]/u.test(q)).slice(0, 3).join('').toUpperCase();
// Many logos are drawn dark, for white paper, and would vanish here. Those are put on a light plate. Each is looked at once and remembered.
const tones = new Map(Object.entries((() => { try { return JSON.parse(localStorage.getItem('nan.tones')) || {}; } catch (e) { return {}; } })())), looking = []; let eyes = 0, keepTones = 0;
async function look(src) {
  const r = await get(src); if (!r.ok) return ''; const b = await createImageBitmap(await r.blob()), c = document.createElement('canvas'), w = c.width = 24, h = c.height = 14, g = c.getContext('2d'); g.drawImage(b, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data; let light = 0, ink = 0;
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; ink += a; light += a * Math.max(d[i], d[i + 1], d[i + 2] * .45); } return ink > 4 && ink < w * h * .92 && light / ink < 105 ? 'dark' : '';
}
/** Whether a logo is one of the dark ones. */
export const dark = (src) => tones.get(src) === 'dark';
const peek = () => { while (eyes < 2 && looking.length) { const [src, f] = looking.shift(); eyes++; look(src).catch(() => '').then((v) => { eyes--; tones.set(src, v); f(v); clearTimeout(keepTones); keepTones = setTimeout(() => { try { localStorage.setItem('nan.tones', JSON.stringify(Object.fromEntries(Array.from(tones).slice(-900)))); } catch (e) { /* full: they will be looked at again */ } }, 4000); peek(); }); } };
const useTone = (src) => { const [v, set] = useState(() => tones.get(src)); useEffect(() => { let on = true; set(tones.get(src)); if (!src || tones.has(src) || typeof createImageBitmap !== 'function') return undefined; const t = setTimeout(() => { looking.push([src, (x) => on && set(x)]); peek(); }, 600); return () => { on = false; clearTimeout(t); }; }, [src]); return v; };
export const Logo = ({ item }) => { const tone = useTone(item.icon); return <span class={'logo' + (tone ? ' plate' : '')}><Picture src={item.icon} name={initials(item.name)} /></span>; };
export const Spinner = ({ children }) => <div class="wait" role="status"><i class="spin" /><p>{children || 'Loading'}</p></div>;
const SAY = { login: ['That login wasn’t accepted', 'Check the username and password, then try again.'], expired: ['This subscription has ended', 'Renew it with your provider, then sign in again.'], network: ['Can’t reach your provider', 'Check this device is online and the server address is right.'], server: ['Your provider isn’t responding', 'It’s usually temporary. Try again in a minute.'], play: ['This won’t play right now', 'Every available version was tried. It may be off air.'], address: ['That address doesn’t look right', 'It should look like http://example.com:8080'], empty: ['Nothing here', 'Your provider has nothing in this section.'], region: ['Nothing for your countries', 'You can turn more countries on in Settings.'], loved: ['No favourites yet', 'Hold OK on any channel, movie or series to add it.'], nothing: ['No results', 'Try fewer words, or check the spelling.'] };
export const says = (k) => SAY[k] || SAY.server;
export const Notice = ({ kind, again, label = 'Try again' }) => <div class="notice"><h2>{says(kind)[0]}</h2><p>{says(kind)[1]}</p>{again && <button class="f btn" onClick={again}>{label}</button>}</div>;
/** Only draws what is near the screen, so ten thousand things scroll like ten. */
export function Long({ items, cols = 1, height, children, at, label, top }) {
  const box = useRef(), [v, set] = useState({ row: 0, end: 20, px: 1, w: 0 });
  useLayoutEffect(() => { const e = box.current, read = () => set((o) => { const w = e.clientWidth, h = e.clientHeight, px = Math.round(height * parseFloat(getComputedStyle(e).fontSize)) || 1, n = { row: Math.floor(e.scrollTop / px), end: Math.ceil((e.scrollTop + h) / px), px, w }; return n.row === o.row && n.end === o.end && n.px === o.px && n.w === o.w ? o : n; }); read(); e.addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); return () => { e.removeEventListener('scroll', read); removeEventListener('resize', read); }; }, []);
  useLayoutEffect(() => { box.current.scrollTop = 0; box.current.dispatchEvent(new Event('scroll')); }, [top]);
  const h = v.px, rows = Math.ceil(items.length / cols), a = Math.max(0, v.row - 2), b = Math.min(rows, v.end + 2);
  useLayoutEffect(() => { if (at != null && at >= 0 && v.w) { const e = box.current; e.scrollTop = Math.max(0, Math.floor(at / cols) * h - e.clientHeight / 3); e.dispatchEvent(new Event('scroll')); } }, [at]);
  return <div class="long" ref={box} data-group aria-label={label}><div style={{ height: rows * h + 'px', position: 'relative' }}>{v.w > 0 && items.slice(a * cols, b * cols).map((x, i) => { const n = a * cols + i; return <div class="cell" key={x.kind + (x.key || x.id)} data-watched={n === at || undefined} style={{ position: 'absolute', top: Math.floor(n / cols) * h + 'px', left: n % cols * 100 / cols + '%', width: 100 / cols + '%', height: h + 'px' }}>{children(x, n)}</div>; })}</div></div>;
}
