// Watching live TV, full screen.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Bar, Clock, Icon, Logo, Notice, SleepMenu, clock, day, onAir, useGuide, useNow, useSleep, useStore } from './ui.jsx';
import { video } from './device.js';
import { landFirst, onBack, onKey } from './remote.js';
import { fact } from './service.js';
import { due, loved, settings } from './store.js';
import { chose, tv } from './tv.js';
export function useTv() { const [, bump] = useState(0); useEffect(() => tv.hear(() => bump((n) => n + 1)), []); return tv; }
/** Where the picture goes. Without one of these on screen it fills the television. */
export function Window({ open }) {
  const r = useRef(), t = useTv();
  useLayoutEffect(() => { const put = () => { const b = r.current.getBoundingClientRect(); video.place([b.left / innerWidth, b.top / innerHeight, b.width / innerWidth, b.height / innerHeight]); }; put(); addEventListener('resize', put); return () => { removeEventListener('resize', put); video.place(null); }; }, []);
  return <div class="window" ref={r} onClick={open}>{t.state === 'waiting' ? <i class="spin" /> : t.state === 'broken' ? <p>This channel won’t play right now</p> : null}</div>;
}
const Near = ({ item, on, pick }) => { const p = onAir(useGuide(item, 100)); return <button class="f opt near" aria-current={on} onClick={pick}><span class="num">{item.num}</span><Logo item={item} /><span><b>{item.name}</b><small>{p ? p.title : ''}</small></span></button>; };
export function Telly({ guide }) {
  const z = useSleep(), t = useTv(), now = useNow(), c = t.item, g = useGuide(c, 100) || [], p = onAir(g, now), later = g.filter((q) => q.from > now), [up, show] = useState(true), [acts, buttons] = useState(false), [menu, open] = useState(null), [digits, type] = useState(''), hide = useRef(), st = useRef({}), [hint] = useState(() => !settings.get().hinted); st.current = { up, acts, menu, digits, broken: t.state === 'broken' }; useStore();
  const wake = (ms = 5000) => { show(true); clearTimeout(hide.current); hide.current = setTimeout(() => { if (!st.current.menu) { show(false); buttons(false); } }, ms); }, shut = () => { open(null); wake(); };
  useEffect(() => { wake(hint ? 9000 : 5000); if (hint) settings.set({ hinted: true }); return () => clearTimeout(hide.current); }, []);
  useEffect(() => { wake(); }, [c && (c.key || c.id)]);
  useEffect(() => { if (menu) landFirst('.menu [aria-current=true]') || landFirst('.menu .f'); else if (t.state === 'broken') landFirst('.broken .f'); else if (acts) landFirst('.osd .f'); else if (document.activeElement) document.activeElement.blur(); }, [acts, menu, t.state === 'broken']);
  useEffect(() => { if (!digits) return undefined; const i = setTimeout(() => { const n = t.items.findIndex((q) => q.num === +digits); type(''); if (n >= 0) t.tune(t.items, n); }, 1400); return () => clearTimeout(i); }, [digits]);
  useEffect(() => onKey((k) => {
    const s = st.current; if (s.menu) return false; if (/^\d$/.test(k)) { type((s.digits + k).slice(0, 4)); return true; }
    if (k === 'up' || k === 'ch+') { tv.zap(1); wake(); return true; } if (k === 'down' || k === 'ch-') { tv.zap(-1); wake(); return true; } if (k === 'rw') { if (tv.last()) { buttons(false); wake(); } return true; } if (s.broken) return false;
    if (s.acts) { wake(8000); return false; } if (k === 'ok') { buttons(true); wake(8000); return true; } if (k === 'left') { open('channels'); return true; } if (k === 'right') { open('next'); return true; } return false;
  }), []);
  useEffect(() => onBack(() => { const s = st.current; if (s.menu) { shut(); return true; } if (s.acts) { buttons(false); show(false); return true; } guide(); return true; }), []);
  if (!c) return <div class="telly"><div class="broken"><i class="spin" /></div></div>;
  const track = (a, b) => { video.track(a, b); chose(a, t.tracks[a].find((q) => q.id === b)); shut(); }, near = menu === 'channels' ? t.items.map((i, k) => [i, k]).slice(Math.max(0, t.n - 25), t.n + 26) : [], vs = c.versions || [], on = loved.has(c);
  return <div class="telly" onClick={(e) => { if (e.target === e.currentTarget) { buttons(true); wake(8000); } }}>{t.state === 'waiting' && <i class="spin big" role="status" aria-label="Loading" />}{digits && <p class="digits">{digits}</p>}
    {t.state === 'broken' && <div class="broken"><p class="kick">{c.num} {c.name}</p><Notice kind="play" again={() => t.start()} /><p class="kick">Up and down still change channel</p></div>}
    {up && t.state !== 'broken' && <><Clock /><div class="osd live"><div class="what"><span class="num">{c.num}</span><Logo item={c} /><div><p class="kick">{c.name}</p><h1>{p ? p.title : c.name}</h1>{acts && p && p.about && <p class="plot">{p.about}</p>}</div>{later[0] && <p class="next"><small>Next, {clock(later[0].from)}</small><b>{later[0].title}</b></p>}</div>
      {p && !p.always && !p.soon && <div class="seek"><small>{clock(p.from)}</small><Bar from={p.from} to={p.to} at={now} /><small>{clock(p.to)}</small></div>}{hint && !acts && <p class="hint">Up and down change channel. OK shows options. Back opens the guide, Movies and Series.</p>}
      {acts && <div class="acts" data-group><button class="f btn" onClick={guide}><Icon n="list" />TV Guide</button>{t.items.length > 1 && <button class="f btn" onClick={() => open('channels')}><Icon n="layers" />Channels</button>}{later.length > 0 && <button class="f btn" onClick={() => open('next')}><Icon n="info" />Coming up</button>}{t.prev && <button class="f btn" onClick={() => { t.last(); buttons(false); wake(); }}><Icon n="restart" />{t.prev.item.name}</button>}<button class="f btn" onClick={() => { loved.toggle(c); wake(8000); }}><Icon n={on ? 'check' : 'plus'} />{on ? 'Favourite' : 'Add to favourites'}</button>{(t.tracks.audio.length > 1 || t.tracks.subs.length > 0) && <button class="f btn" onClick={() => open('tracks')}><Icon n="talk" />Sound and subtitles</button>}{vs.length > 1 && <button class="f btn" onClick={() => open('quality')}><Icon n="layers" />Versions</button>}<button class="f btn" onClick={() => open('sleep')}><Icon n="moon" />{z.left(now) ? 'Sleep in ' + z.left(now) : 'Sleep timer'}</button></div>}</div></>}
    {menu && <div class={'menu long' + (menu === 'channels' ? ' left' : '')} data-group>{menu === 'channels' ? <><h2>Channels</h2>{near.map(([i, k]) => <Near key={i.key || i.id} item={i} on={k === t.n} pick={() => { t.tune(t.items, k); shut(); }} />)}</>
      : menu === 'next' ? <><h2>{c.name}</h2>{later.length ? later.slice(0, 24).map((q) => <button class="f opt" key={q.from} onClick={() => due.toggle(c, q)}><span><b>{q.title}</b><small>{day(q.from) === 'Today' ? '' : day(q.from) + ', '}{clock(q.from)} – {clock(q.to)}{due.has(c, q) ? '. We’ll remind you' : ''}</small></span><Icon n={due.has(c, q) ? 'check' : 'bell'} /></button>) : <button class="f opt" onClick={shut}><b>No listings for this channel</b></button>}</>
      : menu === 'quality' ? <><h2>Versions</h2>{vs.map((q, k) => { const name = q.name || q.q || 'Standard', on = q.id === (t.playing || t.version || c.id), twins = vs.filter((o) => o.name === q.name); return <button class="f opt" key={q.id} aria-current={on} onClick={() => { t.quality(q.id); shut(); }}><span><b>{name}{twins.length > 1 ? `, ${twins.indexOf(q) + 1}` : ''}</b><small>{[on && 'On now', fact(q.id)].filter(Boolean).join('. ') || 'Not watched yet'}</small></span></button>; })}</> : menu === 'sleep' ? <SleepMenu live={p && !p.always && !p.soon ? p : null} done={shut} /> : <Tracks t={t.tracks} track={track} />}</div>}</div>;
}
export const Tracks = ({ t, track }) => <>{t.audio.length > 0 && <h2>Sound</h2>}{t.audio.map((q) => <button class="f opt" key={'a' + q.id} aria-current={q.on} onClick={() => track('audio', q.id)}><b>{q.label}</b></button>)}{t.subs.length > 0 && <><h2>Subtitles</h2><button class="f opt" aria-current={!t.subs.some((q) => q.on)} onClick={() => track('subs', '')}><b>Off</b></button></>}{t.subs.map((q) => <button class="f opt" key={'s' + q.id} aria-current={q.on} onClick={() => track('subs', q.id)}><b>{q.label}</b></button>)}</>;
