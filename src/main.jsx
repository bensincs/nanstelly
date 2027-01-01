import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import * as device from './device.js';
import { due, login as saved, onChange, recent, settings } from './store.js';
import { land, landFirst, onBack } from './remote.js';
import { book, start, x } from './service.js';
import { tv } from './tv.js';
import { All, Films, Series } from './browse.jsx';
import { Guide, useChannels } from './guide.jsx';
import { Telly } from './telly.jsx';
import { invite, shut, usePhone } from './phone.js';
import { sleep } from './sleep.js';
import { update } from './update.js';
import { connect, readLogin } from './xtream.js';
import { Asleep, Countries, Detail, Login, NewVersion, Nodding, Reminder, Search, Settings, Sheet } from './screens.jsx';
import { Player } from './player.jsx';
import { Clock, says, useSleep } from './ui.jsx';
const fit = () => { document.documentElement.style.fontSize = Math.min(innerWidth, innerHeight * 16 / 9) * .0125 * (settings.get().big ? 1.15 : 1) + 'px'; document.documentElement.classList.toggle('big', !!settings.get().big); }; fit(); addEventListener('resize', fit); onChange(() => { const was = document.documentElement.style.fontSize; fit(); if (was !== document.documentElement.style.fontSize) dispatchEvent(new Event('resize')); });
device.video.match(!settings.get().noMatch); const born = Date.now(), TABS = [['guide', 'Live TV'], ['film', 'Movies'], ['series', 'Series'], ['search', 'Search'], ['settings', 'Settings']];
start(saved.get()); { const last = recent.all()[0]; if (saved.get() && last) tv.tune([last], 0); }   // like any telly: on, and where you left it
function App() {
  const [login, set] = useState(saved.get), [account, setAccount] = useState(null), [tab, go] = useState('tv'), [stack, put] = useState([]), focus = useRef([]), st = useRef(), [where, move] = useState(() => settings.get().regions); st.current = { stack, tab, login };
  useEffect(() => onChange(() => { if (!saved.get()) { tv.off(); start(null); put([]); focus.current = []; go('tv'); set(null); setAccount(null); } move((o) => { const n = settings.get().regions; return JSON.stringify(n) === JSON.stringify(o) ? o : n; }); }), []);
  useEffect(() => { if (!login || account) return undefined; let t; const ask = () => x.account().then(setAccount, (e) => { if (e.kind === 'network' || e.kind === 'server') t = setTimeout(ask, 30e3); }); ask(); return () => clearTimeout(t); }, [login]);
  const picking = stack.some((p) => p.countries), key = login && !picking && where ? where.join() : null; useEffect(() => { if (key !== null) book.open(key.split(',').filter(Boolean)); }, [key]);   // wait until you have finished choosing
  const ch = useChannels(login && where && !picking ? login.server + login.user : null);
  useEffect(() => { const a = ch.items; if (!a || !a.length) return; if (!tv.item) tv.tune(a, 0); else if (tv.items.length < 2 || ch.now === 'all' || tv.items.length === a.length) tv.sync(a); }, [ch.items]);
  useEffect(() => { const i = setInterval(() => book.tick(), 5 * 60e3); return () => clearInterval(i); }, []);
  useEffect(() => { const i = setInterval(() => { if (!st.current.login || document.hidden || st.current.stack.some((p) => p.remind || p.nod || p.update || p.countries) || sleep.asleep) return; const d = due.take(); if (d && !(tv.item && tv.item.key === d.item.key && st.current.tab === 'tv')) push({ remind: d }); }, 5000); return () => clearInterval(i); }, []);
  // The live picture belongs to Live TV. Anywhere else the channel is let go, which also frees the provider's one stream, and comes back with the telly.
  const demand = tab !== 'tv' && tab !== 'guide', was = useRef(false); useEffect(() => { if (demand && !was.current) tv.hold(); else if (!demand && was.current && tv.held) tv.resume(); was.current = demand; }, [demand]);
  const push = (p) => { focus.current.push(document.activeElement); put((a) => a.concat(p)); };
  const pop = () => { const film = st.current.stack.slice(-1)[0], top = st.current.stack.length === 1; put((a) => a.slice(0, -1)); if (film && film.items && ['tv', 'guide'].includes(st.current.tab)) tv.resume(); const e = focus.current.pop(); setTimeout(() => { if (e && e.isConnected && e !== document.body) land(e); else if (!top || st.current.tab !== 'tv') landFirst(top ? '.page .f' : '.f'); }, 40); };
  useEffect(() => onBack(() => {
    const c = st.current; if (window.playerBack && window.playerBack()) return true; if (c.stack.length) { pop(); return true; } if (!c.login) { device.leave(); return false; }
    const menu = document.querySelector('.menu-bar [aria-current=true]'); const here = document.activeElement, tabs = here && here.closest('.grid,.wall') && Array.from(document.querySelectorAll('.page .pills [aria-current=true]')).pop(); if (tabs) { land(tabs); return true; }   // the list, then its categories, then the bar
    if (menu && !menu.parentElement.contains(here)) { land(menu); return true; } go('tv'); return true;
  }, true), []);
  useEffect(() => { if (login && where === null) put((a) => a.some((p) => p.countries) ? a : a.concat({ countries: true })); }, [login, where]);
  const z = useSleep(); useEffect(() => { if (z.warned && !st.current.stack.some((p) => p.nod)) push({ nod: true }); }, [z.warned]);
  useEffect(() => { if (z.asleep) { put([]); focus.current = []; tv.hold(); } else if (tv.held && ['tv', 'guide'].includes(st.current.tab)) { tv.resume(); setTimeout(() => st.current.tab === 'guide' && landFirst('.page .f'), 40); } }, [z.asleep]);
  // A new version is mentioned when the telly has just come on or somebody is looking through the menus, never in the middle of a programme.
  useEffect(() => { const i = setInterval(() => { const c = st.current; if (!c.login || document.hidden || sleep.asleep) return; update.check(); if (update.due() && !c.stack.length && settings.get().regions && (c.tab !== 'tv' || Date.now() - born < 9e4) && !(document.activeElement && document.activeElement.tagName === 'INPUT')) { update.later(); push({ update: true }); } }, 8000); return () => clearInterval(i); }, []);
  const signIn = async (v) => { const l = readLogin(v); if (!l || !l.user || !l.pass) return l ? 'Enter your username and password too.' : says('address').join('. '); try { const a = await connect(l, device.get).account(); saved.set(l); start(l); setAccount(a); set(l); return ''; } catch (e) { return says(e.kind).join('. '); } };
  const inn = settings.get().phone; useEffect(() => { if (!login || inn) invite(); else shut(); }, [login, inn]);
  const turnTo = (items, n) => { put([]); focus.current = []; watch(items, n); if (tv.held) tv.resume(); };
  usePhone({ login, ready: !!login && !!where && !picking, signIn, turnTo, show: (i, now) => { sleep.wake(); put([]); focus.current = []; if (!['film', 'series'].includes(st.current.tab)) go(i.kind); setTimeout(() => now ? play([i], 0) : open(i), 60); } });
  const watch = (items, n) => { if (items) tv.tune(items, n); go('tv'); }, open = (item) => push({ item }), play = (items, at, fresh) => { tv.hold(); push({ items, at, fresh }); }, more = (item, p, w) => push({ sheet: item, p, watch: w }), all = (kind, group) => push({ all: kind, group }), props = { go, open, play, more, all, watch }, last = stack[stack.length - 1];
  if (!login) return <><Login signIn={signIn} />{z.asleep && <Asleep />}</>;
  return <><main class={'base on-' + tab + (stack.some((p) => !p.sheet && !p.remind && !p.nod && !p.update) ? ' away' : '')} aria-hidden={!!stack.length}>{tab === 'tv' ? where && !picking && <Telly guide={() => go('guide')} /> : <><nav class="menu-bar" data-group data-keep aria-label="Main">{TABS.map(([k, t]) => <button key={k} class="f" aria-current={tab === k} onClick={() => go(k)}>{t}</button>)}<Clock /></nav>
      {tab === 'guide' ? <Guide ch={ch} {...props} /> : tab === 'search' ? <Search {...props} ch={ch} /> : tab === 'settings' ? <Settings account={account} login={login} ch={ch} countries={() => push({ countries: true })} /> : tab === 'film' ? <Films {...props} /> : <Series {...props} />}</>}</main>
    {stack.map((p, i) => <div key={i} class={i < stack.length - 1 && !last.sheet && !last.remind && !last.nod && !last.update ? 'away' : ''}>{p.items ? <Full><Player {...p} /></Full> : p.countries ? <Countries done={pop} /> : p.all ? <All kind={p.all} group={p.group} {...props} /> : p.remind ? <Reminder item={p.remind.item} p={p.remind.p} close={pop} watch={() => { put([]); focus.current = []; const a = ch.items || [], n = a.findIndex((i) => i.key === p.remind.item.key); watch(n < 0 ? [p.remind.item] : a, Math.max(0, n)); if (tv.held) tv.resume(); }} /> : p.nod ? <Nodding close={pop} /> : p.update ? <NewVersion close={pop} /> : p.sheet ? <Sheet item={p.sheet} p={p.p} watch={p.watch} open={() => open(p.sheet)} close={pop} /> : <Detail {...props} item={p.item} />}</div>)}{z.asleep && <Asleep />}</>;
}
/** A film takes the whole screen; afterwards the picture goes back to its window. */
function Full({ children }) { useEffect(() => { device.video.place(null); }, []); return children; }
render(<App />, document.getElementById('app'));
// The one place Nan gets a word in.
const LINES = ['Give it a minute, love, it has to warm up.', 'Bear with me, I’m finding my glasses.', 'Budge up. What are we watching?', 'I’ve only gone and sat on the remote.', 'Kettle’s on. Telly’s nearly on.'], splash = document.getElementById('splash');
splash.querySelector('p').textContent = LINES[Math.floor(Math.random() * LINES.length)];
const ready = setInterval(() => { const age = Date.now() - born; if (age > 7000 || age > 1900 && (tv.state === 'playing' || tv.state === 'broken' || document.querySelector('.login,.opts .f,.notice'))) { clearInterval(ready); splash.className = 'gone'; setTimeout(() => splash.remove(), 400); } }, 100);
