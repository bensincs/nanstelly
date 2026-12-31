import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { onChange } from './store.js';
const P = { home: 'M3 11 12 3l9 8v10h-6v-6H9v6H3z', live: 'M3 7h18v12H3zM8 2l4 5 4-5', film: 'M3 5h18v14H3zM7 5v14M17 5v14M3 10h4M3 14h4M17 10h4M17 14h4', series: 'M3 8h14v12H3zM7 4h14v12', search: 'M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zM15.5 15.5 21 21', cog: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6', heart: 'M12 20S3 14.500 3 8.500A4.700 4.700 0 0 1 12 6.500 4.700 4.700 0 0 1 21 8.500C21 14.500 12 20 12 20z', play: 'M7 4v16l13-8z', pause: 'M7 4v16M17 4v16', back: 'M15 4l-8 8 8 8', next: 'M5 4v16l10-8zM19 4v16', info: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 11v5M12 7.500v.1', talk: 'M3 5h18v12h-9l-5 4v-4H3z', list: 'M4 6h16M4 12h16M4 18h16' };
export const Icon = ({ n, fill }) => <svg viewBox="0 0 24 24" aria-hidden="true" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d={P[n]} /></svg>;
/** Runs a loader and says how it went: { data } | { trouble } | {} while waiting. */
export function useLoad(load, deps) {
  const [s, set] = useState({}), [turn, again] = useState(0);
  useEffect(() => { let live = true; set({}); load().then((data) => live && set({ data }), (e) => { if (live) set({ trouble: e.kind || 'server' }); }); return () => { live = false; }; }, [...deps, turn]);
  return Object.assign({ again: () => again((n) => n + 1) }, s);
}
export function useStore() { const [, bump] = useState(0); useEffect(() => onChange(() => bump((n) => n + 1)), []); }
export function useHold(f) { const r = useRef(), g = useRef(); g.current = f; useEffect(() => { const e = r.current, h = (x) => { x.stopPropagation(); g.current(); }; e.addEventListener('hold', h); return () => e.removeEventListener('hold', h); }, []); return r; }
/** Only draws what is near the screen, so ten thousand channels scroll like ten. */
export function Long({ items, min, height, class: c, children, label, at }) {
  const box = useRef(), [v, set] = useState({ top: 0, h: 800, w: 0 });
  useLayoutEffect(() => {
    const e = box.current, read = () => set((o) => { const n = { top: e.scrollTop, h: e.clientHeight, w: e.clientWidth }; return n.top === o.top && n.h === o.h && n.w === o.w ? o : n; });
    e.scrollTop = 0; read(); e.addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); return () => { e.removeEventListener('scroll', read); removeEventListener('resize', read); };
  }, [items]);
  useLayoutEffect(() => { if (at != null && v.w) { const e = box.current; e.scrollTop = Math.max(0, at * h - e.clientHeight / 3); e.dispatchEvent(new Event('scroll')); } }, [at]);
  const em = v.w ? parseFloat(getComputedStyle(box.current).fontSize) : 16, cols = min ? Math.max(2, Math.floor(v.w / (min * em))) : 1, h = min ? Math.round((v.w / cols - em) * 1.5 + 3.6 * em) : Math.round(height * em);
  const rows = Math.ceil(items.length / cols), a = Math.max(0, Math.floor(v.top / h) - 4), b = Math.min(rows, Math.ceil((v.top + v.h) / h) + 5);
  return <div class={'long ' + (c || '')} ref={box} data-group aria-label={label}><div style={{ height: rows * h + 'px', position: 'relative' }}>
    {v.w > 0 && items.slice(a * cols, b * cols).map((x, i) => { const n = a * cols + i; return <div key={x.kind + x.id + '/' + n} data-watched={n === at || undefined} style={{ position: 'absolute', top: Math.floor(n / cols) * h + 'px', left: (n % cols) * 100 / cols + '%', width: 100 / cols + '%', height: h + 'px' }}>{children(x, n)}</div>; })}
  </div></div>;
}
export function Picture({ src, name }) { const [bad, no] = useState(false); useEffect(() => no(false), [src]); return src && !bad ? <img src={src} alt="" loading="lazy" onError={() => no(true)} /> : <span class="noimg" aria-hidden="true">{name}</span>; }
export const clock = (ms) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
/** Redraws now and then, for clocks and progress bars. */
export function useNow(every = 20e3) { const [t, set] = useState(Date.now()); useEffect(() => { const i = setInterval(() => set(Date.now()), every); return () => clearInterval(i); }, []); return t; }
export const Clock = () => <time class="clock">{clock(useNow())}</time>;
export const Bar = ({ from, to, at }) => <i class="got"><i style={{ width: Math.max(0, Math.min(100, (at - from) / (to - from) * 100)) + '%' }} /></i>;
export const length = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), q = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${q}` : `${m}:${q}`; };
export const minutes = (s) => s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min` : `${Math.round(s / 60)} min`;
