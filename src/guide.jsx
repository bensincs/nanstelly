// The TV guide: channels down the side, time along the top.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Bar, Clock, Icon, Long, Picture, clock, useHold, useNow } from './bits.jsx';
import { Says, thinks } from './nan.jsx';
import { loved } from './store.js';
const HALF = 30 * 60e3, SPAN = 3 * HALF;
// Guides are asked for a few at a time, and only for channels that stay on screen: providers do not like being hammered.
const queue = []; let busy = 0;
const next = () => { while (busy < 3 && queue.length) { const j = queue.shift(); if (j.dead) continue; busy++; j.run().then(() => { busy--; next(); }); } };
export function useGuide(x, id, wait = 280) {
  const [g, set] = useState(() => id ? x.known(id) : null);
  useEffect(() => {
    if (!id) return undefined; const had = x.known(id); set(had); if (had) return undefined;
    const j = { run: () => x.guide(id).then((v) => { if (!j.dead) set(v); }, () => { if (!j.dead) set([]); }) }, t = setTimeout(() => { queue.push(j); next(); }, wait); return () => { j.dead = true; clearTimeout(t); };
  }, [x, id]);
  return g;
}
export const initials = (n) => n.replace(/^[^|:]{2,6}[|:]\s*/, '').split(/\s+/).map((w) => w[0]).filter((q) => /[\p{L}\d]/u.test(q)).slice(0, 3).join('').toUpperCase();
export const Logo = ({ item }) => <span class="logo"><Picture src={item.icon} name={initials(item.name)} /></span>;
export const current = (g, t = Date.now()) => g && g[0] && g[0].from <= t ? g[0] : null;
function Line({ x, item, n, base, look, open, love, tell }) {
  const g = useGuide(x, item.id), hold = useHold(love), first = useRef(), end = base + SPAN, t = Date.now(), pc = (ms) => (ms - base) / SPAN * 100;
  let blocks = (g || []).filter((p) => p.from < end && p.to > base);
  if (!blocks.length || blocks[0].from > t) blocks = [{ title: g ? 'Nothing listed. Pot luck, love.' : '', from: base, to: blocks.length ? blocks[0].from : end, none: true }, ...blocks];
  useEffect(() => { if (document.activeElement === first.current) look({ item, p: blocks[0] }); }, [g]);
  return <div class="line-up" ref={hold} data-line={n} data-name={item.name}><div class="chan" onClick={open}><Logo item={item} /><span><b>{item.name}</b>{item.num && <small>{item.num}</small>}</span>{loved.has(item) && <Icon n="heart" fill />}</div>
    <div class="when">{blocks.map((p, i) => { const a = i ? Math.max(0, pc(p.from)) : 0, b = Math.min(100, pc(p.to)), on = !i; return <button key={i ? p.from : 'now'} ref={i ? undefined : first} class={'f prog' + (on ? ' now' : '') + (p.none ? ' none' : '')} style={{ left: a + '%', width: `calc(${b - a}% - .25rem)` }} aria-label={`${item.name}, ${p.title || 'on now'}${on ? '' : ' at ' + clock(p.from)}`}
      onFocus={() => look({ item, p })} onClick={() => on ? open() : tell(`Not on till ${clock(p.from)}, love.`)}><b>{p.title || '…'}</b></button>; })}</div></div>;
}
export function Epg({ x, items, play, love, tell, watched }) {
  const t = useNow(), base = Math.floor(t / HALF) * HALF, [at, look] = useState(null), p = at && at.p, i = at ? at.item : items[0], on = p && p.from <= t && !p.none;
  return <div class="epg"><header class="info"><Logo item={i} /><div><p class="kick">{i.name}{p && !p.none && <> · {on ? 'On now' : 'Later'} · {clock(p.from)} to {clock(p.to)}</>}</p><h1>{p && !p.none ? p.title : i.name}</h1>{on && <Bar from={p.from} to={p.to} at={t} />}<p class="plot">{p && p.about}</p></div><Says>{thinks(i)}</Says><Clock /></header>
    <div class="times"><b>Today</b><div class="when">{[0, 1, 2].map((n) => <span key={n} style={{ left: n * 100 / 3 + '%' }}>{clock(base + n * HALF)}</span>)}<i style={{ left: (t - base) / SPAN * 100 + '%' }} /></div></div>
    <Long items={items} height={3.7} label="Channels" at={watched}>{(q, n) => <Line x={x} item={q} n={n} base={base} look={look} open={() => play(n)} love={() => love(q)} tell={tell} />}</Long></div>;
}
/** The same thing for a phone: what is on now, one channel to a row. */
export function Channel({ x, item, open, children }) {
  const p = current(useGuide(x, item.id)), t = useNow();
  return <div class="row"><button class="f chan" onClick={open}><Logo item={item} /><span><b>{item.name}</b>{p && <><small>{p.title}</small><Bar from={p.from} to={p.to} at={t} /></>}</span></button>{children}</div>;
}
