// Home: the thing you are on fills the top, rows slide underneath.
import { useEffect, useState } from 'preact/hooks';
import { adult } from './xtream.js';
import { Bar, Clock, Icon, Picture, clock, minutes, useNow, useStore } from './bits.jsx';
import { Face, Says, says, thinks } from './nan.jsx';
import { loved, recent, seen, settings } from './store.js';
import { landFirst } from './remote.js';
import { isTv } from './device.js';
import { Logo, current, useGuide } from './guide.jsx';
import { Card, KINDS, Shelf, facts } from './screens.jsx';
const key = (i) => i && i.kind + i.id;
/** A few things from the front of each list, so Home is never bare. */
function useShopWindow(x) {
  const [s, set] = useState({}), hide = settings.get().hideAdult;
  useEffect(() => {
    let live = true; set({});
    (async () => { for (const k of Object.keys(KINDS)) { let got = []; try { for (const c of (await x.categories(k)).filter((q) => !adult(q.name)).slice(0, 3)) { if (!live) return; got = await x.items(k, c.id); if (got.length > 2) break; } } catch (e) { /* the other pages say what is wrong */ } if (!live) return; set((o) => Object.assign({}, o, { [k]: got.slice(0, 16) })); } })();
    return () => { live = false; };
  }, [x, hide]);
  return s;
}
/** Details for whatever is highlighted, once you have settled on it. */
function useDetails(x, item) {
  const [d, set] = useState({});
  useEffect(() => { let live = true; set({}); if (!item || !['film', 'series'].includes(item.kind)) return undefined; const t = setTimeout(() => x[item.kind](item.id).then((v) => live && set(v), () => {}), isTv ? 500 : 0); return () => { live = false; clearTimeout(t); }; }, [key(item)]);
  return d;
}
function Hero({ x, at, hello, open }) {
  const item = at && at.item, d = useDetails(x, item), t = useNow(), p = current(useGuide(x, item && item.kind === 'live' ? item.id : null, 350)), art = d.back || (!isTv && item && (d.icon || item.icon));
  return <section class={'hero' + (art ? ' art' : '')} onClick={open}>{art ? <img class="backdrop" key={art} src={art} alt="" /> : <img class="nanny" src="happy.webp" alt="" />}<div class="words">
    {!item ? <><p class="kick">Nan’s Telly</p><h1 class="nansays">{hello}</h1></>
      : item.kind === 'live' ? <><p class="kick">{at.why} · {item.name}</p><h1>{p ? p.title : item.name}</h1>{p && <div class="facts">{clock(p.from)} to {clock(p.to)}<Bar from={p.from} to={p.to} at={t} /></div>}<p class="plot">{p && p.about}</p></>
        : <><p class="kick">{at.why}</p><h1>{item.show || item.name}</h1><p class="facts">{item.show ? `S${item.season} E${item.n} · ${item.name}` : facts(item, d)}</p><p class="plot">{d.plot || item.plot}</p></>}
    {item && <Says>{thinks(item)}</Says>}</div></section>;
}
function OnNow({ x, item, open, onFocus, tell }) {
  const p = current(useGuide(x, item.id)), t = useNow();
  return <Card item={item} open={open} onFocus={onFocus} tell={tell} title={p ? p.title : item.name} sub={p ? item.name : 'On now'} art={<><Logo item={item} />{p && <Bar from={p.from} to={p.to} at={t} />}</>} />;
}
export function Home({ x, go, open, play, tell }) {
  useStore(); const l = loved.all(), on = seen.all().slice(0, 12), r = recent.all(), s = useShopWindow(x), [at, look] = useState(null), [hello] = useState(() => says('hello'));
  const mine = on.length + r.length + l.length > 0, ready = mine || s.live && (s.live.length > 0 || s.series);
  useEffect(() => { if (ready) landFirst('.rows .f'); }, [!!ready]);
  const show = (item, why) => () => look({ item, why }), live = (title, a, why = title) => a.length > 0 && <Shelf title={title}>{a.map((i, n) => <OnNow key={i.id} x={x} item={i} tell={tell} onFocus={show(i, why)} open={() => play(a, n)} />)}</Shelf>;
  const pick = (k, title, a) => a === undefined ? <Shelf title={title}>{[0, 1, 2, 3, 4, 5, 6].map((n) => <div key={n} class={'card blank' + (k === 'live' ? ' wide' : '')}><span class="art" /></div>)}</Shelf>
    : k === 'live' ? live(title, a, 'On now') : a.length > 0 && <Shelf title={title}>{a.map((i) => <Card key={i.id} item={i} tell={tell} onFocus={show(i, KINDS[k])} open={() => open(i)} />)}</Shelf>;
  const star = isTv ? at : s.film && s.film[0] ? { item: s.film[0], why: 'Nan’s pick' } : null;
  return <div class="page home">{!isTv && <header class="hi"><Face /><p>{hello}</p></header>}<Hero x={x} at={star} hello={hello} open={!isTv && star ? () => open(star.item) : undefined} />{isTv && <Clock />}
    <div class="rows scroll">
      {on.length > 0 && <Shelf title="Where were we?">{on.map((q) => <Card key={key(q.item)} wide item={q.item} bar={q.t / q.d} onFocus={show(q.item, 'Carry on watching')} sub={(q.item.show ? q.item.show + ' · ' : '') + minutes(q.d - q.t) + ' left'} open={() => play([q.item], 0)} />)}</Shelf>}
      {live('You were just watching', r)}{live('Favourite channels', l.filter((i) => i.kind === 'live'))}
      {pick('live', 'On now', s.live)}
      {['film', 'series'].map((k) => { const a = l.filter((i) => i.kind === k); return a.length > 0 && <Shelf key={k} title={`Favourite ${KINDS[k].toLowerCase()}`}>{a.map((i) => <Card key={i.id} item={i} tell={tell} onFocus={show(i, 'Favourite')} open={() => open(i)} />)}</Shelf>; })}
      {pick('film', 'Films', s.film)}{pick('series', 'Series', s.series)}
      <Shelf title="What do you fancy?">{[['live', 'TV guide'], ['film', 'All films'], ['series', 'All series'], ['search', 'Find something']].map(([k, t]) => <button key={k} class={'f big ' + k} onFocus={() => look(null)} onClick={() => go(k)}><Icon n={k} />{t}</button>)}</Shelf>
    </div></div>;
}
