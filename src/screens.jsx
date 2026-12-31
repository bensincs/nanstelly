// One film or series, search, countries, settings, sign in, and the little menu that holding OK brings up.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Icon, Notice, Picture, Spinner, clock, day, minutes, says, useBook, useLoad, useStore } from './ui.jsx';
import { Card, Channel, Facts, Shelf, facts } from './browse.jsx';
import { book, census, groups, line, x } from './service.js';
import { connect, readLogin } from './xtream.js';
import { REGIONS } from './regions.js';
import { title } from './names.js';
import { login as saved, loved, seen, settings } from './store.js';
import { edit, land, landFirst } from './remote.js';
import { get, hideKeyboard } from './device.js';
export function Detail({ item, play }) {
  const s = useLoad(() => x[item.kind](item.id), [item.id]), d = s.data || {}, [season, pick] = useState(0); useStore();
  const got = seen.get(item), queue = useMemo(() => (d.seasons || []).reduce((a, q) => a.concat(q.episodes.map((e) => Object.assign({}, e, { show: item.name, icon: e.icon || d.back || item.icon }))), []), [d]), next = queue.findIndex((e) => seen.get(e)), start = next < 0 ? 0 : next, se = d.seasons && d.seasons[season], on = loved.has(item);
  useEffect(() => { if (s.data || item.kind === 'film') landFirst('.f.main'); if (s.data && next >= 0) pick(Math.max(0, d.seasons.findIndex((q) => q.n === queue[next].season))); }, [s.data]);
  return <div class={'layer detail ' + item.kind}><div class="hero tall">{d.back ? <span class="shot" key={d.back}><Picture src={d.back} plain /></span> : <span class="cover"><Picture src={d.icon || item.icon} plain /></span>}<div class="words"><p class="kick">{item.kind === 'film' ? 'Movie' : 'Series'}</p><h1>{item.name}</h1><Facts all={facts(item, d)} /><p class="plot">{d.plot || item.plot}</p>{d.cast && <p class="cast">{d.cast}</p>}
    <div class="acts" data-group>{item.kind === 'film' ? <button class="f btn main" onClick={() => play([item], 0)}><Icon n="play" fill />{got ? `Resume, ${minutes(got.d - got.t)} left` : 'Play'}</button> : queue.length > 0 && <button class="f btn main" onClick={() => play(queue, start)}><Icon n="play" fill />{next < 0 ? 'Play' : 'Resume'} S{queue[start].season} E{queue[start].n}</button>}{got && <button class="f btn" onClick={() => play([item], 0, true)}><Icon n="restart" />Start again</button>}<button class="f btn" onClick={() => loved.toggle(item)}><Icon n={on ? 'check' : 'plus'} />{on ? 'In my list' : 'Add to my list'}</button></div></div></div>
    {item.kind === 'series' && (s.trouble ? <Notice kind={s.trouble} again={s.again} /> : !s.data ? <Spinner>Loading episodes</Spinner> : !queue.length ? <Notice kind="empty" /> : <div class="episodes">{d.seasons.length > 1 && <div class="pills strip" data-group data-keep>{d.seasons.map((q, i) => <button key={q.n} class="f pill" aria-current={i === season} onClick={() => pick(i)}>Series {q.n}</button>)}</div>}
      <div class="strip eps" data-group key={season}>{se.episodes.map((e) => { const g = seen.get(e), i = queue.findIndex((o) => o.id === e.id); return <button key={e.id} class="f card wide ep" onClick={() => play(queue, i)}><span class="art"><Picture src={queue[i].icon} name={'' + e.n} />{g && <i class="bar"><i style={{ width: g.t / g.d * 100 + '%' }} /></i>}</span><b>{e.n}. {e.name.replace(/^.*?S\d+\s*E\d+\s*[-–:]?\s*/i, '') || `Episode ${e.n}`}</b><small>{e.length > 0 && minutes(e.length)}</small>{e.plot && <p>{e.plot}</p>}</button>; })}</div></div>)}</div>;
}
export function Search({ open, watch, more }) {
  const [q, type] = useState(''), [r, set] = useState({}), turn = useRef(0), input = useRef(), v = useBook(); useStore();
  useEffect(() => { landFirst('.find'); const e = input.current, d = () => { hideKeyboard(); setTimeout(() => landFirst('.rows .f'), 50); }; e.addEventListener('done', d); return () => e.removeEventListener('done', d); }, []);
  useEffect(() => {
    const me = ++turn.current, stale = () => me !== turn.current; if (q.trim().length < 2) { set({}); return undefined; }
    const t = setTimeout(async () => {
      set({ busy: true }); let out = {}, bad = 0, why;
      for (const k of ['live', 'film', 'series']) try { const [cs, mine] = await Promise.all([x.categories(k), groups(k)]), keep = new Set([].concat(...mine.map((g) => g.ids))), skip = new Set(cs.filter((c) => !keep.has(c.id)).map((c) => c.id)), found = await x.search(k, q, skip, 60, stale); if (stale()) return; out = Object.assign({}, out, { [k]: k === 'live' ? found : found.map((i) => Object.assign(i, title(i.name))) }); set({ busy: k !== 'series', out }); } catch (e) { if (stale()) return; bad++; why = e.kind; }
      set({ out, trouble: bad === 3 ? why || 'server' : null });
    }, 600); return () => clearTimeout(t);
  }, [q]);
  const tv = useMemo(() => r.out && r.out.live ? line(r.out.live).slice(0, 24) : [], [r.out, v]), any = r.out && (tv.length || (r.out.film || []).length || (r.out.series || []).length);
  return <div class="page searching"><label class="field"><Icon n="search" /><input ref={input} class="f find" enterkeyhint="search" autocomplete="off" readOnly placeholder="Channels, films and series" aria-label="Search" value={q} onInput={(e) => type(e.target.value)} /></label>
    <div class="rows">{tv.length > 0 && <Shelf title="Channels" wide>{tv.map((i, n) => <Channel key={i.key} item={i} open={() => watch(tv, n)} more={(p) => more(i, p, () => watch(tv, n))} />)}</Shelf>}{[['film', 'Movies'], ['series', 'Series']].map(([k, t]) => r.out && r.out[k] && r.out[k].length > 0 && <Shelf key={k} title={t}>{r.out[k].map((i) => <Card key={i.id} item={i} open={() => open(i)} more={() => more(i)} />)}</Shelf>)}
      {r.trouble ? <Notice kind={r.trouble} /> : r.busy ? <Spinner>Searching</Spinner> : r.out && !any ? <Notice kind="nothing" /> : null}</div></div>;
}
const Switch = ({ on, name, about, set, id }) => <button class="f opt" role="switch" aria-checked={on} data-id={id} onClick={set}><span><b>{name}</b>{about && <small>{about}</small>}</span><i class={'sw' + (on ? ' on' : '')} /></button>;
const locale = () => { const c = (navigator.language || '').split('-')[1]; return c === 'GB' ? 'UK' : c; };
// Where you are comes first, then the neighbours whose channels you probably get as well.
const NEXT = { UK: 'IE', IE: 'UK', US: 'CA', CA: 'US', AU: 'NZ', NZ: 'AU', DE: 'AT', AT: 'DE' }, near = (id, here) => id === here ? 2 : id === NEXT[here] ? 1 : 0;
/** Turn countries on and off. Shown once after signing in, and in Settings. */
export function Countries({ done }) {
  useStore(); const s = settings.get(), chosen = s.regions || [], c = useLoad(census, []), here = locale(), [start] = useState(chosen), rows = useMemo(() => c.data && REGIONS.filter((r) => c.data[r.id] || start.includes(r.id)).sort((a, b) => start.includes(b.id) - start.includes(a.id) || near(b.id, here) - near(a.id, here) || (c.data[b.id] || 0) - (c.data[a.id] || 0)), [c.data]);
  useEffect(() => { if (rows) landFirst(rows.length ? '.opts .f' : '.btn'); }, [rows]); const flip = (id) => settings.set({ regions: chosen.includes(id) ? chosen.filter((r) => r !== id) : chosen.concat(id) });
  return <div class="layer countries"><div class="side"><h1>Your countries</h1><p>Turn on the countries you watch. Channels, movies and series from everywhere else are hidden, and the TV guide uses real listings for the ones you choose.</p><p class="tally">{chosen.length ? REGIONS.filter((r) => chosen.includes(r.id)).map((r) => r.name).join(', ') : 'Showing every country'}</p><button class="f btn main" onClick={() => { settings.set({ regions: chosen }); done(); }}>{chosen.length ? 'Done' : 'Show everything'}</button></div>
    <div class="opts long" data-group>{c.trouble ? <Notice kind={c.trouble} again={c.again} /> : !rows ? <Spinner>Finding countries</Spinner> : <>{rows.map((r) => <Switch key={r.id} id={r.id} on={chosen.includes(r.id)} name={r.name} about={`${c.data[r.id] || 0} group${c.data[r.id] === 1 ? '' : 's'}`} set={() => flip(r.id)} />)}{!rows.length && <p class="none">Your provider doesn’t label its groups by country, so there’s nothing to choose.</p>}</>}</div></div>;
}
export function Settings({ account, login, countries }) {
  useStore(); useBook(); const s = settings.get(), [sure, ask] = useState(false), chosen = REGIONS.filter((r) => (s.regions || []).includes(r.id)); useEffect(() => { landFirst('.settings .f'); }, []);
  const listing = book.state === 'loading' ? 'Downloading' : book.state === 'failed' ? 'Couldn’t be downloaded. Using your provider’s listings' : book.state === 'ready' ? `${book.index.size} channels, updated ${day(book.at) === 'Today' ? 'today' : new Date(book.at).toLocaleDateString('en-GB', { weekday: 'long' })} at ${clock(book.at)}` : 'Choose a country to get full listings';
  return <div class="page settings"><h1>Settings</h1><div data-group class="long">
    <h2>What you see</h2><button class="f opt" onClick={countries}><span><b>Countries</b><small>{chosen.length ? chosen.map((r) => r.name).join(', ') : 'Every country'}</small></span><Icon n="right" /></button>
    {chosen.length > 0 && <Switch on={s.unlabelled} name="Show groups with no country" about="Some groups don’t say where they’re from, such as “Sports” or “Netflix”." set={() => settings.set({ unlabelled: !s.unlabelled })} />}
    <Switch on={s.hideAdult} name="Hide adult groups" about="Hides groups with words like “adult”, “XXX” or “18+” in their name. It isn’t a lock, and can miss badly named ones." set={() => settings.set({ hideAdult: !s.hideAdult })} />
    <h2>TV guide</h2><button class="f opt" onClick={() => book.open(s.regions || [], true)}><span><b>Update listings</b><small>{listing}</small></span></button>
    <h2>Account</h2><div class="opt flat"><span><b>{login.user}</b><small>{[login.server.replace(/^https?:\/\//, ''), account && account.ends > 0 && `ends ${new Date(account.ends).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`, account && account.screens > 0 && `${account.screens} screen${account.screens > 1 ? 's' : ''} at once`].filter(Boolean).join(' · ')}</small></span></div>
    <button class="f opt danger" onClick={() => sure ? saved.forget() : ask(true)} onBlur={() => ask(false)}><span><b>{sure ? 'Press OK again to sign out' : 'Sign out'}</b><small>Removes your login, favourites and history from this device.</small></span></button>
    <p class="fine">Nan’s Telly {VERSION}. Open source. Channels, movies and series come from your provider; listings come from epgshare01.online, epg.pw and the Freeview guide.</p></div></div>;
}
export function Login({ done }) {
  const [v, set] = useState({ server: '', user: '', pass: '' }), [s, say] = useState({}), form = useRef(); useEffect(() => { landFirst('.login .f'); }, []);
  useEffect(() => { const next = (e) => { const all = Array.from(form.current.querySelectorAll('.f')), n = all[all.indexOf(e.target) + 1]; if (n.tagName === 'INPUT') edit(n); else { hideKeyboard(); land(n); } }; form.current.addEventListener('done', next); return () => form.current && form.current.removeEventListener('done', next); }, []);
  const go = async () => { if (s.busy) return; const l = readLogin(v); if (!l) return say({ bad: says('address').join('. ') }); if (!l.user || !l.pass) return say({ bad: 'Enter your username and password too.' }); say({ busy: true }); try { const a = await connect(l, get).account(); saved.set(l); done(l, a); } catch (e) { say({ bad: says(e.kind).join('. ') }); setTimeout(() => landFirst('.login .btn'), 30); } };
  const field = (k, label, more) => <label><span>{label}</span><input class="f" readOnly enterkeyhint="done" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck={false} value={v[k]} onInput={(e) => set(Object.assign({}, v, { [k]: e.target.value }))} {...more} /></label>;
  return <main class="login"><div class="side"><Brand /><h1>All your TV,<br />in one place.</h1><p>Sign in with the details from your TV provider. They stay on this device and are only sent to your provider.</p></div>
    <form ref={form} onSubmit={(e) => { e.preventDefault(); go(); }}>{field('server', 'Server address or full link', { inputMode: 'url', placeholder: 'http://example.com:8080' })}{field('user', 'Username')}{field('pass', 'Password', { type: 'password' })}<p class="bad" role="alert">{s.bad}</p><button class="f btn main" type="button" onClick={go}>{s.busy ? 'Signing in' : 'Sign in'}</button></form></main>;
}
export const Brand = () => <span class="brand">Nan’s Telly</span>;
/** Everything you can do with one thing. */
export function Sheet({ item, p, watch, open, close }) {
  useStore(); useEffect(() => { landFirst('.sheet .f'); }, []); const on = loved.has(item), live = item.kind === 'live', t = Date.now(), later = p && p.from > t, then = (f) => () => { close(); setTimeout(f, 40); };
  return <div class="layer sheet"><div class="card-sheet" data-group>{p && p.img ? <span class="shot"><Picture src={p.img} plain /></span> : null}<p class="kick">{live ? item.name : item.show ? item.show : item.kind === 'film' ? 'Movie' : 'Series'}</p><h1>{p ? p.title : item.name}</h1>{p && <Facts all={[`${day(p.from)}, ${clock(p.from)} – ${clock(p.to)}`, p.cat, p.sub].filter(Boolean)} />}<p class="plot">{p ? p.about : item.plot}</p>
    {watch && <button class="f opt" onClick={then(watch)}><b>{live ? later ? `Watch ${item.name} now` : 'Watch' : 'Resume'}</b><Icon n="play" fill /></button>}{!live && !item.show && open && <button class="f opt" onClick={then(open)}><b>More details</b><Icon n="right" /></button>}
    {!item.show && <button class="f opt" onClick={() => loved.toggle(item)}><b>{on ? live ? 'Remove from favourites' : 'Remove from my list' : live ? 'Add to favourites' : 'Add to my list'}</b><Icon n={on ? 'check' : 'plus'} /></button>}{seen.get(item) && <button class="f opt" onClick={then(() => seen.drop(item))}><b>Remove from Continue watching</b></button>}<button class="f opt" onClick={close}><b>Close</b></button></div></div>;
}
