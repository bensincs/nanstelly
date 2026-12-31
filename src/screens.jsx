import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { adult } from './xtream.js';
import { Nan, Says, says, thinks } from './nan.jsx';
import { Clock, Icon, Long, Picture, minutes, useHold, useLoad, useStore } from './bits.jsx';
import { loved, seen, settings } from './store.js';
import { landFirst } from './remote.js';
import { hideKeyboard, isTv } from './device.js';
import { Channel, Epg, Logo } from './guide.jsx';
export const KINDS = { live: 'Telly', film: 'Films', series: 'Series' };
const love = (i, tell) => { const on = loved.toggle(i); tell(on ? 'I’ll remember that one, love.' : 'Forgotten already.'); };
const Heart = ({ item, tell }) => <button class={'heart' + (loved.has(item) ? ' on' : '')} tabIndex={-1} aria-label={(loved.has(item) ? 'Remove favourite ' : 'Add favourite ') + item.name} onClick={(e) => { e.stopPropagation(); love(item, tell); }}><Icon n="heart" fill={loved.has(item)} /></button>;
export const facts = (item, d = {}) => [d.year, d.genre, d.length > 0 && minutes(d.length), item.rating > 0 && '★ ' + item.rating.toFixed(1), d.seasons && d.seasons.length > 0 && `${d.seasons.length} series`].filter(Boolean).join('  ·  ');
export function Card({ item, open, tell, bar, sub, wide, title, art, onFocus }) {
  const r = useHold(() => tell && love(item, tell)), live = item.kind === 'live';
  return <div class={'card' + (wide || live ? ' wide' : '') + (live ? ' onair' : '')}><button class="f" ref={r} onClick={open} onFocus={onFocus} aria-label={title && title !== item.name ? `${title}, ${item.name}` : undefined}><span class="art">{art || (live ? <Logo item={item} /> : <Picture src={item.icon} name={item.name} />)}{bar > 0 && <i class="got"><i style={{ width: bar * 100 + '%' }} /></i>}{isTv && loved.has(item) && <em><Icon n="heart" fill /></em>}</span><b>{title || item.name}</b>{sub && <small>{sub}</small>}</button>{!isTv && tell && item.kind !== 'episode' && <Heart item={item} tell={tell} />}</div>;
}
export const Shelf = ({ title, children }) => <section class="shelf"><h2>{title}</h2><div class="strip" data-group>{children}</div></section>;
export function useCategories(x, kind) {
  useStore(); const s = useLoad(() => x.categories(kind), [x, kind]), hide = settings.get().hideAdult;
  return Object.assign({}, s, { data: useMemo(() => s.data && s.data.filter((c) => !hide || !adult(c.name)), [s.data, hide]), all: s.data });
}
export function Browse({ x, kind, open, play, tell }) {
  const cats = useCategories(x, kind), [cat, pick] = useState(null), first = useRef(true), [watched, last] = useState(null); useStore();
  const start = useMemo(() => cats.data && (loved.all().some((i) => i.kind === kind) ? 'loved' : cats.data[0] ? cats.data[0].id : 'loved'), [cats.data]), now = cat || start, mine = now === 'loved' ? loved.all().filter((i) => i.kind === kind) : null;
  const s = useLoad(() => now && now !== 'loved' ? x.items(kind, now) : new Promise(() => {}), [x, kind, now]), items = mine || s.data, count = items ? items.length : -1;
  const steady = useMemo(() => items, [now, kind, s.data, mine && mine.map((i) => i.id).join()]);
  useEffect(() => { if (first.current && cats.data) { first.current = false; landFirst('.cats [aria-current=true]'); } }, [cats.data]);
  useEffect(() => { last(null); }, [now]);
  if (cats.trouble) return <div class="page mid"><Nan mood={cats.trouble} again={cats.again} /></div>;
  if (!cats.data) return <div class="page mid"><Nan mood="waiting" /></div>;
  const choice = (id, name) => <button key={id} class="f" aria-current={now === id} onClick={() => { pick(id); if (isTv) setTimeout(() => landFirst('.list .f'), 60); }}>{name}</button>;
  return <div class={'page browse ' + kind}><nav class="cats" data-group aria-label={KINDS[kind] + ' groups'}><h1>{KINDS[kind]}</h1>{choice('loved', '♥ Favourites')}{cats.data.map((c) => choice(c.id, c.name))}</nav>
    <div class="list">{s.trouble && !mine ? <Nan mood={s.trouble} again={s.again} /> : !steady ? <Nan mood="waiting" /> : !count ? <Nan mood={mine ? 'nofav' : 'empty'} />
      : kind !== 'live' ? <Long items={steady} min={isTv ? 8.4 : 7} label={KINDS[kind]}>{(i) => <Card item={i} tell={tell} open={() => open(i)} />}</Long>
        : isTv ? <Epg x={x} items={steady} watched={watched} play={(n) => play(steady, n, false, last)} love={(i) => love(i, tell)} tell={tell} />
          : <Long items={steady} height={4.6} label="Channels" at={watched}>{(i, n) => <Channel x={x} item={i} open={() => play(steady, n, false, last)}><Heart item={i} tell={tell} /></Channel>}</Long>}</div>
  </div>;
}
export function Detail({ x, item, play, tell }) {
  const s = useLoad(() => x[item.kind](item.id), [item.id]), d = s.data || {}, [season, pick] = useState(0); useStore();
  const got = seen.get(item), se = d.seasons && d.seasons[season], eps = se && se.episodes.map((e) => Object.assign({}, e, { show: item.name, icon: e.icon || item.icon }));
  const queue = d.seasons ? d.seasons.reduce((a, q) => a.concat(q.episodes.map((e) => Object.assign({}, e, { show: item.name, icon: e.icon || item.icon }))), []) : [];
  const next = queue.findIndex((e) => seen.get(e)), start = next < 0 ? 0 : next;
  useEffect(() => { if (s.data || item.kind === 'film') landFirst('.f.main'); }, [s.data]);
  const kind = item.kind === 'film' ? 'Film' : 'Series';
  return <div class="layer detail scroll">{d.back ? <img class="backdrop" src={d.back} alt="" /> : <img class="nanny" src="happy.webp" alt="" />}<BackButton />{isTv && <Clock />}<div class="top"><span class="poster"><Picture src={d.icon || item.icon} name={item.name} /></span><div class="words"><p class="kick">{kind}</p><h1>{item.name}</h1><p class="facts">{facts(item, d)}</p><p class="plot">{d.plot || item.plot}</p>
    <div class="acts" data-group>{item.kind === 'film' ? <button class="f btn main" onClick={() => play([item], 0)}><Icon n="play" fill />{got ? `Carry on (${minutes(got.d - got.t)} left)` : 'Play'}</button> : queue.length > 0 && <button class="f btn main" onClick={() => play(queue, start)}><Icon n="play" fill />{next < 0 ? 'Play first episode' : `Carry on: S${queue[start].season} E${queue[start].n}`}</button>}
      {got && <button class="f btn" onClick={() => play([item], 0, true)}>From the start</button>}<button class="f btn" onClick={() => love(item, tell)}><Icon n="heart" fill={loved.has(item)} />{loved.has(item) ? 'Favourite' : 'Add to favourites'}</button></div>
    {d.cast && <p class="cast">With {d.cast}</p>}<Says>{thinks(item)}</Says></div></div>
    {s.trouble && item.kind === 'series' && <Nan mood={s.trouble} again={s.again} small />}{!s.data && !s.trouble && item.kind === 'series' && <Nan mood="waiting" small />}
    {d.seasons && !d.seasons.length && <Nan mood="noepisodes" small />}
    {d.seasons && d.seasons.length > 1 && <div class="tabs" data-group>{d.seasons.map((q, i) => <button key={q.n} class="f" aria-current={i === season} onClick={() => pick(i)}>Series {q.n}</button>)}</div>}
    {eps && <div class="eps" data-group>{eps.map((e) => { const g = seen.get(e); return <button key={e.id} class="f ep" onClick={() => play(queue, queue.findIndex((o) => o.id === e.id))}><span class="art"><Picture src={e.icon} name={'' + e.n} />{g && <i class="got"><i style={{ width: g.t / g.d * 100 + '%' }} /></i>}</span><span><b>{e.n}. {e.name}</b>{e.length > 0 && <small>{minutes(e.length)}</small>}{e.plot && <p>{e.plot}</p>}</span></button>; })}</div>}
  </div>;
}
export const BackButton = () => isTv ? null : <button class="backbtn" aria-label="Back" onClick={() => window.nanKey('back')}><Icon n="back" /></button>;
export function Search({ x, open, play, tell }) {
  const [q, type] = useState(''), [r, set] = useState({}), turn = useRef(0), input = useRef(); useStore();
  useEffect(() => { landFirst('.find'); const e = input.current, d = () => { hideKeyboard(); setTimeout(() => landFirst('.results .f'), 50); }; e.addEventListener('done', d); return () => e.removeEventListener('done', d); }, []);
  useEffect(() => {
    const me = ++turn.current, stale = () => me !== turn.current; if (q.trim().length < 2) { set({}); return; }
    const t = setTimeout(async () => {
      set({ busy: true }); let out = {}, bad = 0, why;
      for (const k of Object.keys(KINDS)) {
        try { const cats = settings.get().hideAdult ? await x.categories(k) : [], skip = new Set(cats.filter((c) => adult(c.name)).map((c) => c.id)); const found = await x.search(k, q, skip, 40, stale); if (stale()) return; out = Object.assign({}, out, { [k]: found }); set({ busy: k !== 'series', out }); }
        catch (e) { if (stale()) return; bad++; why = e.kind; }
      }
      set({ out, trouble: bad === 3 ? why || 'server' : null });
    }, 700);
    return () => clearTimeout(t);
  }, [q]);
  const any = r.out && Object.values(r.out).some((a) => a.length);
  return <div class="page find-page"><input ref={input} class="f find" type="search" enterkeyhint="search" autocomplete="off" readOnly={isTv} placeholder="What are you after, love?" aria-label="Search" value={q} onInput={(e) => type(e.target.value)} />
    <div class="results rows scroll">{r.out && Object.entries(KINDS).map(([k, t]) => r.out[k] && r.out[k].length > 0 && <Shelf key={k} title={t}>{r.out[k].map((i, n) => <Card key={i.id} item={i} tell={tell} open={() => k === 'live' ? play(r.out[k], n) : open(i)} />)}</Shelf>)}
    {r.trouble ? <Nan mood={r.trouble} small /> : r.busy ? <Nan mood="waiting" small /> : r.out && !any ? <Nan mood="empty" small /> : !r.out && <Nan mood="search" />}</div></div>;
}
export function Settings({ account, login, forget }) {
  useStore(); const [sure, ask] = useState(false), hide = settings.get().hideAdult; useEffect(() => { landFirst('.page .f'); }, []);
  return <div class="page scroll settings"><h1>Settings</h1><Says>Don’t go fiddling with anything.</Says>
    <button class="f line" role="switch" aria-checked={hide} onClick={() => settings.set({ hideAdult: !hide })}><span><b>Hide the rude channels</b><small>{hide ? 'Nan’s watching' : 'Nan’s gone to bingo'}. Goes by the name of each group.</small></span><i class={'sw' + (hide ? ' on' : '')} /></button>
    <div class="line"><span><b>Your login</b><small>{login.user} at {login.server.replace(/^https?:\/\//, '')}{account && account.ends > 0 && ` · runs out ${new Date(account.ends).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}`}{account && account.screens > 0 && ` · ${account.screens} screen${account.screens > 1 ? 's' : ''} at once`}</small></span></div>
    <button class="f line danger" onClick={() => sure ? forget() : ask(true)}><span><b>{sure ? 'Sure? Press again' : 'Sign out'}</b><small>Forgets your login, favourites and where you got to on this device.</small></span></button>
    <p class="dim">Nan’s Telly {VERSION}. Open source, MIT licence. Nan has no channels of her own; everything comes from your provider.</p></div>;
}
export { says };
