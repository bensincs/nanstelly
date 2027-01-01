// One film or series, search, countries, settings, sign in, and the little menu that holding OK brings up.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { useMain } from './guide.jsx';
import { Bar, Icon, Logo, Notice, Picture, Spinner, clock, day, minutes, says, useBook, useLoad, useStore } from './ui.jsx';
import { Alike, Card, Channel, Facts, Programme, Shelf, Wash, facts } from './browse.jsx';
import { book, census, highlights, line, programmes, searchFor, x } from './service.js';
import { readLogin } from './xtream.js';
import { REGIONS } from './regions.js';
import { invite } from './phone.js';
import { update } from './update.js';
import { encode } from 'uqr';
import { due, hidden, login as saved, loved, recent, seen, settings } from './store.js';
import { edit, land, landFirst, move, onBack, onKey } from './remote.js';
import { verdict, whereabouts } from './place.js';
import { sleep } from './sleep.js';
import { get, hideKeyboard, updater } from './device.js';
export function Detail({ item, play, open, more }) {
  const s = useLoad(() => x[item.kind](item.id), [item.id]), d = s.data || {}, [season, pick] = useState(0); useStore();
  const got = seen.get(item), queue = useMemo(() => (d.seasons || []).reduce((a, q) => a.concat(q.episodes.map((e) => Object.assign({}, e, { show: item.name, icon: e.icon || d.back || item.icon }))), []), [d]), next = queue.findIndex((e) => seen.get(e)), start = next < 0 ? 0 : next, se = d.seasons && d.seasons[season], on = loved.has(item);
  useEffect(() => { if (s.data || item.kind === 'film') landFirst('.f.main'); if (s.data && next >= 0) pick(Math.max(0, d.seasons.findIndex((q) => q.n === queue[next].season))); }, [s.data]);
  return <div class={'layer detail ' + item.kind}><div class="hero tall">{!d.back && <Wash src={d.icon || item.icon} />}{d.back ? <span class="shot" key={d.back}><Picture src={d.back} plain /></span> : <span class="cover"><Picture src={d.icon || item.icon} plain /></span>}<div class="words"><p class="kick">{item.kind === 'film' ? 'Movie' : 'Series'}</p><h1>{item.name}</h1><Facts all={facts(item, d)} /><p class="plot">{d.plot || item.plot}</p>{d.cast && <p class="cast">{d.cast}</p>}
    <div class="acts" data-group>{item.kind === 'film' ? <button class="f btn main" onClick={() => play([item], 0)}><Icon n="play" fill />{got ? `Resume, ${minutes(got.d - got.t)} left` : 'Play'}</button> : queue.length > 0 && <button class="f btn main" onClick={() => play(queue, start)}><Icon n="play" fill />{next < 0 ? 'Play' : 'Resume'} S{queue[start].season} E{queue[start].n}</button>}{got && <button class="f btn" onClick={() => play([item], 0, true)}><Icon n="restart" />Start again</button>}<button class="f btn" onClick={() => loved.toggle(item)}><Icon n={on ? 'check' : 'plus'} />{on ? 'In my list' : 'Add to my list'}</button></div></div></div>
    {item.kind === 'film' && <Alike item={item} open={open} more={more} />}{item.kind === 'series' && (s.trouble ? <Notice kind={s.trouble} again={s.again} /> : !s.data ? <Spinner>Loading episodes</Spinner> : !queue.length ? <Notice kind="empty" /> : <div class="episodes">{d.seasons.length > 1 && <div class="pills strip" data-group data-keep>{d.seasons.map((q, i) => <button key={q.n} class="f pill" aria-current={i === season} onClick={() => pick(i)}>Series {q.n}</button>)}</div>}
      <div class="strip eps" data-group key={season}>{se.episodes.map((e) => { const g = seen.get(e), i = queue.findIndex((o) => o.id === e.id); return <button key={e.id} class="f card wide ep" onClick={() => play(queue, i)}><span class="art"><Picture src={queue[i].icon} name={'' + e.n} />{g && <i class="bar"><i style={{ width: g.t / g.d * 100 + '%' }} /></i>}</span><b>{e.n}. {e.name.replace(/^.*?S\d+\s*E\d+\s*[-–:]?\s*/i, '') || `Episode ${e.n}`}</b><small>{e.length > 0 && minutes(e.length)}</small>{e.plot && <p>{e.plot}</p>}</button>; })}</div></div>)}</div>;
}
export function Search({ open, watch, more, ch }) {
  const [q, type] = useState(''), [r, set] = useState({}), turn = useRef(0), input = useRef(), v = useBook(); useStore();
  useEffect(() => { landFirst('.find'); const e = input.current, d = () => { hideKeyboard(); setTimeout(() => landFirst('.rows .f'), 50); }; e.addEventListener('done', d); return () => e.removeEventListener('done', d); }, []);
  useEffect(() => {
    const me = ++turn.current, stale = () => me !== turn.current; if (q.trim().length < 2) { set({}); return undefined; }
    const t = setTimeout(async () => {
      set({ busy: true }); let out = {}, bad = 0, why;
      for (const k of ['live', 'film', 'series']) try { const found = await searchFor(k, q, stale); if (stale()) return; out = Object.assign({}, out, { [k]: found }); set({ busy: k !== 'series', out }); } catch (e) { if (stale()) return; bad++; why = e.kind; }
      set({ out, trouble: bad === 3 ? why || 'server' : null });
    }, 600); return () => clearTimeout(t);
  }, [q]);
  const tv = useMemo(() => r.out && r.out.live ? line(r.out.live).slice(0, 24) : [], [r.out, v]), mine = useMain(ch), shows = useMemo(() => r.out ? programmes(mine, q) : [], [r.out, v, mine]), ideas = useMemo(() => mine.length ? highlights(mine) : { films: [], sport: [] }, [mine, v]), lately = r.out || r.busy ? [] : recent.all().filter((i) => i.kind === 'live').slice(0, 10), show = ({ item: i, p }) => { const go = () => watch(mine, mine.indexOf(i)); return <Programme key={i.key + p.from} item={i} p={p} open={() => p.from <= Date.now() ? go() : more(i, p, go)} more={() => more(i, p, go)} />; }, any = r.out && (tv.length || shows.length || (r.out.film || []).length || (r.out.series || []).length);
  return <div class="page searching"><label class="field"><Icon n="search" /><input ref={input} class="f find" enterkeyhint="search" autocomplete="off" readOnly placeholder="Channels, programmes, films and series" aria-label="Search" value={q} onInput={(e) => type(e.target.value)} /></label>
    <div class="rows">{tv.length > 0 && <Shelf title="Channels" wide>{tv.map((i, n) => <Channel key={i.key} item={i} open={() => watch(tv, n)} more={(p) => more(i, p, () => watch(tv, n))} />)}</Shelf>}{shows.length > 0 && <Shelf title="On TV" wide>{shows.map(show)}</Shelf>}{!r.out && !r.busy && <>{ideas.films.length > 0 && <Shelf title="Films on TV tonight" wide>{ideas.films.map(show)}</Shelf>}{ideas.sport.length > 0 && <Shelf title="Live sport" wide>{ideas.sport.map(show)}</Shelf>}{lately.length > 0 && <Shelf title="Recently watched" wide>{lately.map((i) => <Channel key={i.key || i.id} item={i} open={() => { const n = mine.findIndex((q) => q.key === i.key); watch(n < 0 ? [i] : mine, Math.max(0, n)); }} more={(p) => more(i, p)} />)}</Shelf>}</>}{[['film', 'Movies'], ['series', 'Series']].map(([k, t]) => r.out && r.out[k] && r.out[k].length > 0 && <Shelf key={k} title={t}>{r.out[k].map((i) => <Card key={i.id} item={i} open={() => open(i)} more={() => more(i)} />)}</Shelf>)}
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
const ORIGIN = [[/Freeview/, 'Freeview'], [/PlutoTV/, 'Pluto TV'], [/SamsungTVPlus/, 'Samsung TV Plus'], [/Roku/, 'The Roku Channel'], [/PLEX/, 'Plex'], [/./, 'Main guide']];
const when = (t) => `${day(t) === 'Today' ? 'today' : new Date(t).toLocaleDateString('en-GB', { weekday: 'long' })} at ${clock(t)}`;
function Where() {
  const s = useLoad(whereabouts, []), a = useLoad(async () => { const t = Date.now(); await x.account(); return Date.now() - t; }, []), p = s.data, v = p && verdict(p);
  return <><h2>Where you appear to be</h2><div class="place">{s.trouble ? <><b>Couldn’t check</b><p>The service that knows didn’t answer. This doesn’t affect your channels.</p></> : !p ? <><b>Checking</b><p><i class="spin" /></p></> : <><b>{p.city && p.city !== p.country ? `${p.city}, ${p.country}` : p.country}</b><p class={v.vpn ? 'yes' : ''}>{v.says}</p><p class="dim">{[p.by, p.ip].filter(Boolean).join(' · ')}</p></>}</div>
    <h2>Your TV provider</h2><div class="place"><b>{a.trouble ? says(a.trouble)[0] : a.data == null ? 'Checking' : 'Connected'}</b><p>{a.trouble ? says(a.trouble)[1] : a.data != null && (a.data < 200 ? 'Answered straight away.' : `Answered in ${(a.data / 1000).toFixed(1)} seconds.`)}</p></div>
    <button class="f opt" onClick={() => { s.again(); a.again(); }}><b>Check again</b></button><p class="fine">Some channels only work from certain countries. If yours won’t play, this is worth a look. The place comes from geojs.io, and is only asked for on this page.</p></>;
}
/** Sections down the side; what is in them to the right. */
export function Settings({ account, login, countries, ch }) {
  useStore(); useBook(); const s = settings.get(), [sure, ask] = useState(false), [at, go] = useState('see'), chosen = REGIONS.filter((r) => (s.regions || []).includes(r.id)); useEffect(() => { landFirst('.settings .f'); }, []);
  const all = ch && ch.now === 'all' && ch.items || [], have = all.filter((c) => c.listed || c.call).length, src = Array.from(book.sources.values()), sources = src.filter((q) => q.count || q.bad), zone = (z) => (REGIONS.find((r) => r.id === z) || {}).name;
  const listing = book.state === 'loading' ? 'Downloading' : book.state === 'failed' ? 'Couldn’t be downloaded. Using your provider’s listings' : book.state === 'ready' ? `Updated ${when(book.at)}. They renew themselves twice a day.` : 'Choose a country to get full listings';
  const parts = { see: 'What you see', guide: 'TV guide', where: 'Connection', account: 'Account', phone: 'Phone remote', about: 'About' };
  return <div class="page settings"><div class="sections" data-group data-keep>{Object.keys(parts).map((k) => <button key={k} class="f" aria-current={at === k} onFocus={() => go(k)} onClick={() => move('right')}>{parts[k]}</button>)}</div>
    <div data-group class="long pane" key={at}>{at === 'see' ? <><h2>Countries</h2><button class="f opt" onClick={countries}><span><b>Countries</b><small>{chosen.length ? chosen.map((r) => r.name).join(', ') : 'Every country'}</small></span><Icon n="right" /></button>
      {chosen.length > 0 && <Switch on={s.unlabelled} name="Show groups with no country" about="Some groups don’t say where they’re from, such as “Sports” or “Netflix”." set={() => settings.set({ unlabelled: !s.unlabelled })} />}
      <h2>Reading</h2><Switch on={!!s.big} name="Bigger text" about="Makes everything larger, with a little less on the screen at once." set={() => settings.set({ big: !s.big })} />
      <h2>Adult content</h2><Switch on={s.hideAdult} name="Hide adult groups" about="Hides groups with words like “adult”, “XXX” or “18+” in their name. It isn’t a lock, and can miss badly named ones." set={() => settings.set({ hideAdult: !s.hideAdult })} />
      {hidden.all().length > 0 && <><h2>Hidden channels</h2>{hidden.all().map((c) => <button key={c.key} class="f opt" onClick={() => { hidden.toggle(c); setTimeout(() => landFirst('.pane .f'), 30); }}><b>{c.name}</b><small>Show again</small></button>)}</>}</>
    : at === 'guide' ? <><h2>Listings</h2><button class="f opt" onClick={() => book.open(s.regions || [], true)}><span><b>Update listings now</b><small>{listing}</small></span>{book.state === 'loading' && <i class="spin" />}</button>
      {all.length > 0 && <div class="cover-bar"><p><b>{have} of your {all.length} channels</b> are in the free guides. Your provider is asked about the rest.</p><i class="bar"><i style={{ width: have / all.length * 100 + '%' }} /></i></div>}
      {sources.length > 0 && <><h2>Where they come from</h2><ul class="sources">{sources.map((q) => <li key={q.f}><b>{ORIGIN.find((o) => o[0].test(q.f))[1]}</b><span>{zone(q.zone) === 'United Kingdom' && /IE1/.test(q.f) ? 'Ireland' : zone(q.zone)}</span><span>{q.bad && !q.count ? 'Not available' : `${q.count} channels`}</span></li>)}</ul></>}</>
    : at === 'where' ? <Where /> : at === 'phone' ? <PhoneSettings /> : at === 'account' ? <><h2>Signed in as</h2><div class="place"><b>{login.user}</b><p>{login.server.replace(/^https?:\/\//, '')}</p><p class="dim">{[account && account.ends > 0 && `Ends ${new Date(account.ends).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`, account && account.screens > 0 && `${account.screens} screen${account.screens > 1 ? 's' : ''} at once`].filter(Boolean).join(' · ')}</p></div>
      <button class="f opt danger" onClick={() => sure ? saved.forget() : ask(true)} onBlur={() => ask(false)}><span><b>{sure ? 'Press OK again to sign out' : 'Sign out'}</b><small>Removes your login, favourites and history from this device.</small></span></button></>
    : <><h2>Nan’s Telly</h2><div class="place"><b>Version {VERSION}</b><p>Free and open source. No adverts, and nothing about you is collected.</p><p class="dim">github.com/bensincs/nanstelly</p></div><h2>Updates</h2><Updates /><Switch on={!s.noUpdates} name="Tell me about new versions" about="Looks once a day. Nothing is installed until you say so." set={() => settings.set({ noUpdates: !s.noUpdates })} /><h2>The remote</h2><ul class="sources keys"><li><b>Up and down</b><span>Change channel</span></li><li><b>OK</b><span>Options for what you’re watching</span></li><li><b>Hold OK</b><span>Details and favourites</span></li><li><b>Back</b><span>The TV guide, then one step back at a time</span></li></ul></>}</div></div>;
}
/** The picture a phone's camera turns into an address. Drawn here: no website is asked to make it. */
export function PhoneCode({ url }) { const q = useMemo(() => encode(url, { border: 2 }), [url]); return <svg class="qr" viewBox={`0 0 ${q.size} ${q.size}`} shape-rendering="crispEdges" role="img" aria-label="Code to scan with a phone"><path fill="#fff" d={`M0 0h${q.size}v${q.size}H0z`} /><path fill="#04123a" d={q.data.map((l, y) => l.map((on, x) => on ? `M${x} ${y}h1v1h-1z` : '').join('')).join('')} /></svg>; }
function PhoneSettings() {
  const on = !!settings.get().phone, [n, again] = useState(0), url = useMemo(() => on ? invite() : '', [on, n]);
  return <><h2>Phone remote</h2>{on ? url ? <div class="pair"><PhoneCode url={url} /><div><b>Scan this with your phone’s camera</b><p>Your phone needs to be on the same Wi-Fi as this TV.</p><p class="dim">To keep it handy on an iPhone, tap Share, then Add to Home Screen.</p></div></div> : <div class="place"><b>No home network found</b><p>Connect this TV to your Wi-Fi, then open this page again.</p></div> : null}
    <Switch on={on} name="Use a phone as a remote" about="Change channel, browse the guide and type searches from your phone, while this app is open." set={() => { settings.set({ phone: !on }); if (on) invite(true); }} />
    {on && <button class="f opt" onClick={() => { invite(true); again(n + 1); }}><span><b>Disconnect every phone</b><small>Makes a new code. Phones will have to scan it again.</small></span></button>}</>;
}
export function useUpdate() { const [, bump] = useState(0); useEffect(() => update.hear(() => bump((n) => n + 1)), []); return update; }
const PROGRESS = (u) => ({ fetching: `Downloading, ${u.done}%`, installing: 'Getting ready to install', asking: 'Say yes to the question your TV is asking', blocked: 'Your TV has to allow this app to install updates first', stopped: 'Not installed. Press OK to try again', failed: 'That didn’t work. Press OK to try again' })[u.state];
function Updates() {
  const u = useUpdate(), [said, say] = useState(''); if (u.state === 'blocked') return <Allow />;
  if (!u.found) return <button class="f opt" onClick={async () => { say(''); say(await u.check(true) ? u.found ? '' : 'You have the latest version' : 'Couldn’t check. Try again in a minute'); }}><span><b>Check for updates</b><small>{u.asking ? 'Checking' : said || 'Looks for a newer version now'}</small></span>{u.asking && <i class="spin" />}</button>;
  return <button class="f opt" onClick={() => u.start()}><span><b>Update to version {u.found.version}</b><small>{PROGRESS(u) || 'Your login and favourites are kept'}</small></span>{/^(fetching|installing)$/.test(u.state) && <i class="spin" />}</button>;
}
const Allow = () => <><div class="place"><b>One thing to turn on first</b><p>{PROGRESS(update)}. Open your TV’s settings, find “Install unknown apps”, and turn it on for Nan’s Telly. Then come back here.</p></div><button class="f opt" onClick={() => updater.permit()}><b>Open the TV’s settings</b></button><button class="f opt" onClick={() => update.start()}><b>I’ve done that</b></button></>;
/** There is a new version. */
export function NewVersion({ close }) {
  const u = useUpdate(), f = u.found || { notes: [] }, busy = /^(fetching|installing|asking)$/.test(u.state); useEffect(() => { landFirst('.update .f'); }, [u.state === 'blocked', busy]);
  useCard(close); useEffect(() => () => u.clear(), []);
  return <div class="layer sheet update"><div class="card-sheet" data-group><p class="kick">New version</p><h1>Nan’s Telly {f.version}</h1>{u.state === 'blocked' ? <Allow /> : <>{f.notes.length > 0 && <ul>{f.notes.map((n) => <li key={n}>{n}</li>)}</ul>}<p class="plot" role="status">{PROGRESS(u) || 'It takes about a minute. Your login and favourites are kept, and you’ll need to open the app again afterwards.'}</p>{busy && <Bar from={0} to={100} at={u.done} />}<div class="acts">{!busy && <button class="f btn" onClick={() => u.start()}>{u.state ? 'Try again' : 'Update now'}</button>}<button class="f btn" onClick={() => { u.later(); close(); }}>{busy ? 'Hide this' : 'Later'}</button></div></>}</div></div>;
}
/** A minute's warning before the sleep timer stops the picture. */
export function Nodding({ close }) {
  useCard(close); useEffect(() => { landFirst('.remind .f'); }, []);
  return <div class="layer remind"><div class="card-sheet" data-group><p class="kick">Sleep timer</p><h1>Stopping in a minute</h1><div class="acts"><button class="f btn" onClick={() => { sleep.set(0); close(); }}>Keep watching</button><button class="f btn" onClick={() => { sleep.set(Date.now() + 30 * 6e4); close(); }}>30 more minutes</button></div></div></div>;
}
/** Black, until any button is pressed. */
export function Asleep() {
  useEffect(() => { if (document.activeElement) document.activeElement.blur(); const up = () => { sleep.wake(); return true; }, a = onKey(up), b = onBack(up); return () => { a(); b(); }; }, []);
  return <div class="layer asleep" onClick={() => sleep.wake()} />;
}
export function Login({ signIn }) {
  const [v, set] = useState({ server: '', user: '', pass: '' }), [s, say] = useState({}), [plain, reveal] = useState(false), form = useRef(), [code, draw] = useState(''); useEffect(() => { landFirst('.login .f'); draw(invite()); }, []);
  const fill = () => { const l = /[?&]username=/.test(v.server) && readLogin({ server: v.server }); if (l && l.user && l.pass) set({ server: l.server, user: l.user, pass: l.pass }); };   // a full link has everything in it
  useEffect(() => { const next = (e) => { const all = Array.from(form.current.querySelectorAll('.f')), n = all[all.indexOf(e.target) + 1]; if (n.tagName === 'INPUT') edit(n); else { hideKeyboard(); land(n); } }; form.current.addEventListener('done', next); return () => form.current && form.current.removeEventListener('done', next); }, []);
  const go = async () => { if (s.busy) return; const l = readLogin(v); if (!l) return say({ bad: says('address').join('. ') }); if (!l.user || !l.pass) return say({ bad: 'Enter your username and password too.' }); say({ busy: true }); const bad = await signIn(l); if (bad) { say({ bad }); setTimeout(() => landFirst('.login .btn'), 30); } };
  const field = (k, label, more) => <label><span>{label}</span><input class="f" readOnly enterkeyhint="done" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck={false} value={v[k]} onInput={(e) => set(Object.assign({}, v, { [k]: e.target.value }))} onBlur={k === 'server' ? fill : undefined} {...more} /></label>;
  return <main class="login"><div class="side"><Brand /><h1>All your TV,<br />in one place.</h1><p>Sign in with the details from your TV provider. They stay on this device and are only sent to your provider.</p><p>If they gave you one long link, that’s all you need: put it in the first box.</p>{code && <div class="pair"><PhoneCode url={code} /><p><b>Easier on your phone?</b><br />Scan this to type it there instead. Your phone needs to be on the same Wi-Fi.</p></div>}</div>
    <form ref={form} onSubmit={(e) => { e.preventDefault(); go(); }}>{field('server', 'Server address or full link', { inputMode: 'url', placeholder: 'http://example.com:8080' })}{field('user', 'Username')}{field('pass', 'Password', { type: plain ? 'text' : 'password' })}<p class="bad" role="alert">{s.bad}</p><div class="acts"><button class="f btn main" type="button" onClick={go}>{s.busy ? 'Signing in' : 'Sign in'}</button><button class="f btn" type="button" onClick={() => reveal(!plain)}>{plain ? 'Hide password' : 'Show password'}</button></div></form></main>;
}
export const Brand = () => <span class="brand">Nan’s Telly</span>;
/** A card over the telly has the remote to itself until it is dealt with. Back puts it away. */
function useCard(close) { const shut = useRef(); shut.current = close; useEffect(() => { const a = onKey((k) => { if (/^(up|down|left|right)$/.test(k)) { move(k); return true; } return !/^(ok|back)$/.test(k); }), b = onBack(() => { shut.current(); return true; }); return () => { a(); b(); }; }, []); }
/** Something you asked to be reminded about is starting. */
export function Reminder({ item, p, watch, close }) {
  useCard(close); useEffect(() => { landFirst('.remind .f'); const t = setTimeout(close, 60e3); return () => clearTimeout(t); }, []);
  return <div class="layer remind"><div class="card-sheet" data-group><p class="kick">{p.from > Date.now() ? 'Starting now' : `Started at ${clock(p.from)}`}</p><h1>{p.title}</h1><p class="where"><Logo item={item} />{item.name}</p><div class="acts"><button class="f btn" onClick={() => { close(); setTimeout(watch, 40); }}><Icon n="play" fill />Watch</button><button class="f btn" onClick={close}>Not now</button></div></div></div>;
}
/** Everything you can do with one thing. */
export function Sheet({ item, p, watch, open, close }) {
  useStore(); useEffect(() => { landFirst('.sheet .f'); }, []); const on = loved.has(item), live = item.kind === 'live', t = Date.now(), later = p && p.from > t, then = (f) => () => { close(); setTimeout(f, 40); };
  return <div class="layer sheet"><div class="card-sheet" data-group>{p && p.img ? <span class="shot"><Picture src={p.img} plain /></span> : null}<p class="kick">{live ? item.name : item.show ? item.show : item.kind === 'film' ? 'Movie' : 'Series'}</p><h1>{p ? p.title : item.name}</h1>{p && <Facts all={[`${day(p.from)}, ${clock(p.from)} – ${clock(p.to)}`, p.cat, p.sub].filter(Boolean)} />}<p class="plot">{p ? p.about : item.plot}</p>
    {live && later && !p.always && <button class="f opt" onClick={() => due.toggle(item, p)}><b>{due.has(item, p) ? 'Don’t remind me' : 'Remind me when it starts'}</b><Icon n={due.has(item, p) ? 'check' : 'bell'} /></button>}{watch && <button class="f opt" onClick={then(watch)}><b>{live ? later ? `Watch ${item.name} now` : 'Watch' : 'Resume'}</b><Icon n="play" fill /></button>}{!live && !item.show && open && <button class="f opt" onClick={then(open)}><b>More details</b><Icon n="right" /></button>}
    {!item.show && <button class="f opt" onClick={() => loved.toggle(item)}><b>{on ? live ? 'Remove from favourites' : 'Remove from my list' : live ? 'Add to favourites' : 'Add to my list'}</b><Icon n={on ? 'check' : 'plus'} /></button>}{on && loved.all().filter((i) => i.kind === item.kind).length > 1 && <button class="f opt" onClick={then(() => loved.first(item))}><b>{live ? 'Move to the top of favourites' : 'Move to the front of my list'}</b></button>}{live && item.key && <button class="f opt" onClick={then(() => hidden.toggle(item))}><b>{hidden.has(item) ? 'Show this channel again' : 'Hide this channel'}</b></button>}{seen.get(item) && <button class="f opt" onClick={then(() => seen.drop(item))}><b>Remove from Continue watching</b></button>}<button class="f opt" onClick={close}><b>Close</b></button></div></div>;
}
