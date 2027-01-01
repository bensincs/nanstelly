// Films and Series: one big picture for what is highlighted, rows sliding underneath.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Bar, Icon, Logo, Long, Notice, Picture, Spinner, clock, day, minutes, onAir, only, sized, useBook, useGuide, useHold, useLoad, useNow, useStore } from './ui.jsx';
import { groups, titles, x } from './service.js';
import { loved, seen, settings } from './store.js';
import { landFirst } from './remote.js';
const key = (i) => i && i.kind + (i.key || i.id);
export const facts = (item, d = {}) => [d.year || item.year, d.genre, d.length > 60 && minutes(d.length), item.rating > 0 && `${item.rating.toFixed(1)} / 10`, d.seasons && d.seasons.length > 0 && `${d.seasons.length} series`].filter(Boolean);
export const Facts = ({ all }) => <p class="facts">{all.map((f) => <span key={f}>{f}</span>)}</p>;
export const Card = (p) => <Tile {...p} liked={loved.has(p.item)} />;
const Tile = only(({ item, wide, open, more, onFocus, bar, sub, liked }) => { const r = useHold(more); return <button class={'f card' + (wide ? ' wide' : '')} ref={r} onClick={open} onFocus={onFocus} aria-label={item.show ? `${item.show}, ${item.name}` : item.name}><span class="art"><Picture src={item.icon} w={185} name={item.name} />{bar > 0 && <i class="bar"><i style={{ width: bar * 100 + '%' }} /></i>}{liked && <em><Icon n="check" /></em>}</span><b>{item.show || item.name}</b>{sub && <small>{sub}</small>}</button>; }, ['item', 'bar', 'sub', 'liked', 'wide']);
export function Channel({ item, open, more, onFocus }) {
  const p = onAir(useGuide(item)), t = useNow(), r = useHold(() => more(p));
  return <button class="f card wide air" ref={r} onClick={open} onFocus={onFocus} aria-label={`${item.name}${p ? ', ' + p.title : ''}`}><span class="art">{p && p.img ? <><Picture src={p.img} plain /><i class="shade" /></> : null}<Logo item={item} />{p && <Bar from={p.from} to={p.to} at={t} />}</span><b>{p ? p.title : item.name}</b><small>{p ? item.name : 'Live'}</small></button>;
}
/** A programme found by searching, on now or later. */
export function Programme({ item, p, open, more }) {
  const t = useNow(), live = p.from <= t && p.to > t, r = useHold(more);
  return <button class="f card wide air" ref={r} onClick={open} aria-label={`${p.title}, ${item.name}`}><span class="art">{p.img ? <><Picture src={p.img} plain /><i class="shade" /></> : null}<Logo item={item} />{live && <Bar from={p.from} to={p.to} at={t} />}</span><b>{p.title}</b><small>{item.name}, {live ? 'on now' : `${day(p.from) === 'Today' ? '' : (day(p.from) === 'Tomorrow' ? 'tomorrow' : day(p.from)) + ' '}${clock(p.from)}`}</small></button>;
}
export const Shelf = ({ title, children, wide, n }) => <section class={'shelf' + (wide ? ' low' : '')} data-shelf={n}><h2>{title}</h2><div class="strip" data-group>{children}</div></section>;
const Ghosts = ({ wide }) => [0, 1, 2, 3, 4, 5, 6, 7].map((n) => <div key={n} class={'card ghost' + (wide ? ' wide' : '')}><span class="art" /></div>);
/** Details for whatever is highlighted, once you have settled on it. */
function useDetails(item) { const [d, set] = useState({}), k = key(item); useEffect(() => { let live = true; if (!item || !['film', 'series'].includes(item.kind)) return undefined; const t = setTimeout(() => x[item.kind](item.id).then((v) => live && set({ k, v }), () => {}), 450); return () => { live = false; clearTimeout(t); }; }, [k]); return d.k === k ? d.v : {}; }
/** For a film with no wide picture: its poster's own colours, very softly, behind everything. A tiny blurred picture stretched, so it costs the TV nothing. */
export const Wash = ({ src }) => src ? <span class="wash" key={src}><img src={sized(src, 92)} alt="" onError={(e) => { e.target.style.display = 'none'; }} /></span> : null;
function Hero({ tell }) {
  const [at, set] = useState(null); tell.current = set; const item = at && at.item, live = item && item.kind === 'live', d = useDetails(item), t = useNow(), p = onAir(useGuide(live ? item : null)); if (!item) return <section class="hero" />;
  const art = live ? p && p.img : d.back;
  return <section class="hero">{!art && !live && <Wash src={item.icon} />}{art ? <span class="shot" key={art}><Picture src={art} plain /></span> : !live && item.icon ? <span class="cover" key={item.icon}><Picture src={item.icon} plain /></span> : live ? <span class="cover on"><Logo item={item} /></span> : null}
    <div class="words"><p class="kick">{at.why}</p><h1>{live && p ? p.title : item.show || item.name}</h1>{live ? <><p class="facts"><span>{item.name}</span>{p && <span>{clock(p.from)} – {clock(p.to)}</span>}{p && p.cat && <span>{p.cat}</span>}</p>{p && <Bar from={p.from} to={p.to} at={t} />}<p class="plot">{p && p.about}</p></> : <>{item.show ? <Facts all={[`Series ${item.season}, episode ${item.n}`, item.name]} /> : <Facts all={facts(item, d)} />}<p class="plot">{d.plot || item.plot}</p></>}</div></section>;
}
/** A row that fetches its films only when you get near it. */
const Group = only(({ g, kind, near, n, show, open, more, all }) => {
  const s = useLoad(() => near ? titles(kind, g) : new Promise(() => {}), [near, g.id]), a = s.data; useEffect(() => { if (!near || !a || a.length) return undefined; const t = setTimeout(s.again, 30e3); return () => clearTimeout(t); }, [near, a]);   // an empty row may only mean a busy provider
  return <Shelf title={g.name} n={n}>{!a ? s.trouble ? <button class="f pill" onClick={s.again}>Couldn’t load this. Try again</button> : <Ghosts /> : !a.length ? <button class="f pill" onClick={s.again}>Nothing here at the moment. Look again</button> : <>{a.slice(0, 24).map((i) => <Card key={i.id} item={i} onFocus={show(i, g.name, n)} open={() => open(i)} more={() => more(i)} />)}{a.length > 8 && <button class="f card all" onClick={() => all(g)}><span class="art"><Icon n="right" /></span><b>See all {a.length}</b></button>}</>}</Shelf>;
}, ['g', 'near', 'n', 'mine']);
const useView = () => { const s = settings.get(); return JSON.stringify([s.regions, s.hideAdult, s.unlabelled]); };
/** Movies: a cinema. The artwork fills the screen and rows of posters slide over the bottom of it. */
export function Films({ open, play, more, all, go }) {
  useStore(); const k = useView(), gs = useLoad(() => groups('film'), [k]), look = useRef(() => {}), [row, near] = useState(0), first = useRef(true), box = useRef();
  const show = (item, why, n) => () => { first.current = false; look.current({ item, why }); near(n); }, mine = loved.all().filter((i) => i.kind === 'film'), part = seen.all().filter((q) => q.item.kind === 'film').slice(0, 14), start = (mine.length ? 1 : 0) + (part.length ? 1 : 0);
  useEffect(() => { if (!gs.data) return undefined; const born = Date.now(), i = setInterval(() => { const top = box.current && box.current.querySelector('[data-shelf="0"]'), any = '.rows .f'; if (!first.current) clearInterval(i); else if (top && top.querySelector('.f')) { clearInterval(i); landFirst(any); } else if ((top && top.querySelector('.pill') || Date.now() - born > 6000) && box.current.querySelector(any)) { clearInterval(i); landFirst(any); } }, 60); return () => clearInterval(i); }, [gs.data]);
  if (gs.trouble) return <div class="page mid"><Notice kind={gs.trouble} again={gs.again} /></div>; if (!gs.data) return <div class="page mid"><Spinner>Loading movies</Spinner></div>; if (!gs.data.length) return <div class="page mid"><Notice kind="region" again={() => go('settings')} label="Open Settings" /></div>;
  return <div class="page show" ref={box}><Hero tell={look} /><div class="rows">{part.length > 0 && <Shelf title="Continue watching" n={0}>{part.map((q) => <Card key={q.item.id} item={q.item} bar={q.t / q.d} onFocus={show(q.item, 'Continue watching', 0)} sub={minutes(q.d - q.t) + ' left'} open={() => play([q.item], 0)} more={() => more(q.item, null, () => play([q.item], 0))} />)}</Shelf>}
    {mine.length > 0 && <Shelf title="My list" n={start - 1}>{mine.map((i) => <Card key={i.id} item={i} onFocus={show(i, 'My list', start - 1)} open={() => open(i)} more={() => more(i)} />)}</Shelf>}
    {gs.data.map((g, n) => <><Group key={g.id} g={g} kind="film" n={n + start} near={n + start <= row + 2 && n + start >= row - 6} show={show} open={open} more={more} mine={loved.all()} all={() => all('film', g)} />
      {n === 0 && gs.data.length > 6 && <section class="shelf kinds"><h2>Browse</h2><div class="strip" data-group>{gs.data.slice(1).map((q) => <button key={q.id} class="f kind" onFocus={() => near(start + 1)} onClick={() => all('film', q)}>{q.name}</button>)}</div></section>}</>)}</div></div>;
}
/** Series: a library of box sets. A wall of covers, with the story and where you are up to at the side. */
export function Series({ open, play, more, go }) {
  useStore(); const k = useView(), gs = useLoad(() => groups('series'), [k]), mine = loved.all().filter((i) => i.kind === 'series'), part = seen.all().filter((q) => q.item.kind === 'episode').slice(0, 30), [pick, set] = useState(null), tell = useRef(() => {}), look = (i) => tell.current(i), first = useRef(true);
  const now = pick || (gs.data ? part.length ? 'part' : gs.data[0] && gs.data[0].id : null), s = useLoad(() => !now || now === 'mine' || now === 'part' ? new Promise(() => {}) : titles('series', gs.data.find((g) => g.id === now)), [now, gs.data]), items = now === 'mine' ? mine : now === 'part' ? part.map((q) => q.item) : s.data;
  useEffect(() => { if (first.current && items) { first.current = false; landFirst(items.length ? '.wall .f' : '.pills .f'); } }, [items]);
  if (gs.trouble) return <div class="page mid"><Notice kind={gs.trouble} again={gs.again} /></div>; if (!gs.data) return <div class="page mid"><Spinner>Loading series</Spinner></div>; if (!gs.data.length) return <div class="page mid"><Notice kind="region" again={() => go('settings')} label="Open Settings" /></div>;
  const tabs = [part.length > 0 && { id: 'part', name: 'Continue watching' }, mine.length > 0 && { id: 'mine', name: 'My list' }, ...gs.data].filter(Boolean);
  return <div class="page library"><div class="shelves"><div class="pills strip" data-group data-keep>{tabs.map((g) => <button key={g.id} class="f pill" aria-current={now === g.id} onClick={() => { set(g.id); look(null); }}>{g.name}</button>)}</div>
    <div class="wall">{s.trouble && !items ? <Notice kind={s.trouble} again={s.again} /> : !items ? <Spinner /> : !items.length ? <Notice kind="empty" /> : <Long items={items} cols={6} height={15.4} top={now} label="Series">{(i) => { const q = i.kind === 'episode' && seen.get(i); return <Card item={i} bar={q ? q.t / q.d : 0} sub={q ? `S${i.season} E${i.n}, ${minutes(q.d - q.t)} left` : null} onFocus={() => look(i)} open={() => q ? play([i], 0) : open(i)} more={() => more(i, null, q ? () => play([i], 0) : undefined)} />; }}</Long>}</div></div><About tell={tell} /></div>;
}
function About({ tell }) {
  const [item, set] = useState(null); tell.current = set; const d = useDetails(item); if (!item) return <aside class="about" />; const ep = item.kind === 'episode', all = d.seasons ? d.seasons.reduce((n, q) => n + q.episodes.length, 0) : 0, up = d.seasons && d.seasons.reduce((a, q) => a.concat(q.episodes), []).find((e) => seen.get(Object.assign({}, e, { show: item.name, syear: item.year || '' })));
  return <aside class="about"><span class="still" key={d.back || item.icon}><Picture src={d.back || item.icon} w={780} plain /></span><h1>{item.show || item.name}</h1>{ep ? <Facts all={[`Series ${item.season}, episode ${item.n}`]} /> : <Facts all={[d.year || item.year, d.genre, item.rating > 0 && `${item.rating.toFixed(1)} / 10`].filter(Boolean)} />}{ep ? <p class="count">{item.name}</p> : all > 0 ? <p class="count">{d.seasons.length} series, {all} episode{all === 1 ? '' : 's'}</p> : null}{up && <p class="count next-up">You’re on S{up.season} E{up.n}</p>}<p class="plot">{d.plot || item.plot}</p></aside>;
}
/** More from the same group, under a film's details. */
export function Alike({ item, open, more }) {
  const s = useLoad(async () => { if (!item.cat) return null; const g = (await groups('film')).find((q) => q.ids.includes(item.cat)); if (!g) return null; const a = (await titles('film', { ...g, ids: [item.cat], raws: [g.raws[g.ids.indexOf(item.cat)]] })).filter((i) => i.name !== item.name && i.icon), at = a.length > 40 ? Array.from(item.name).reduce((n, c) => (n * 31 + c.charCodeAt(0)) % (a.length - 24), 7) : 0; return { name: g.name, a: a.slice(at, at + 24) }; }, [item.id]);
  return s.data && s.data.a.length > 3 ? <div class="alike"><Shelf title={'More in ' + s.data.name}>{s.data.a.map((i) => <Card key={i.id} item={i} open={() => open(i)} more={() => more(i)} />)}</Shelf></div> : null;
}
/** Everything in one group. */
export function All({ kind, group, open, more }) {
  const s = useLoad(() => titles(kind, group), [group.id]); useStore(); useEffect(() => { if (s.data) landFirst('.long .f'); }, [s.data]);
  return <div class="layer all-page"><header><h1>{group.name}</h1>{s.data && <p>{s.data.length.toLocaleString('en-GB')} titles</p>}</header>{s.trouble ? <Notice kind={s.trouble} again={s.again} /> : !s.data ? <Spinner /> : <Long items={s.data} cols={9} height={13.7} label={group.name}>{(i) => <Card item={i} open={() => open(i)} more={() => more(i)} />}</Long>}</div>;
}
