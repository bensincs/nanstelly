import { render } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { connect, readLogin } from './xtream.js';
import * as device from './device.js';
import { login as saved, onChange } from './store.js';
import { edit, land, landFirst, onBack } from './remote.js';
import { Browse, Detail, KINDS, Search, Settings } from './screens.jsx';
import { Home } from './home.jsx';
import { Player } from './player.jsx';
import { Icon } from './bits.jsx';
import { Face, Nan, says } from './nan.jsx';
document.documentElement.className = device.isTv ? 'tv' : 'touch';
function Login({ done }) {
  const [v, set] = useState({ server: '', user: '', pass: '' }), [s, say] = useState({}), form = useRef(); useEffect(() => { landFirst('.f'); }, []);
  useEffect(() => {   // the keyboard's arrow goes on to the next box, then to the button
    const next = (e) => { const all = Array.from(form.current.querySelectorAll('.f')), n = all[all.indexOf(e.target) + 1]; if (n.tagName === 'INPUT') edit(n); else { device.hideKeyboard(); land(n); } };
    form.current.addEventListener('done', next); return () => form.current && form.current.removeEventListener('done', next);
  }, []);
  const go = async (e) => {
    if (e) e.preventDefault(); if (s.busy) return; const l = readLogin(v); if (!l) return say({ bad: says('address') }); if (!l.user || !l.pass) return say({ bad: 'I need a username and password too, love.' });
    say({ busy: true }); try { const a = await connect(l, device.get).account(); saved.set(l); done(l, a); } catch (x) { say({ bad: says(x.kind) }); setTimeout(() => landFirst('.btn'), 30); }
  };
  const field = (k, label, more) => <label><span>{label}</span><input class="f" readOnly={device.isTv} enterkeyhint="done" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck={false} value={v[k]} onInput={(e) => set(Object.assign({}, v, { [k]: e.target.value }))} {...more} /></label>;
  return <main class="login"><div class="who"><h1 class="brand">Nan’s Telly</h1><img src={s.bad ? 'cross.webp' : 'happy.webp'} alt="" /></div>
    <form ref={form} onSubmit={go}><h2>Come in, love.</h2><p>Pop in the login your TV provider gave you.</p>{field('server', 'Server address, or the whole link', { inputMode: 'url', placeholder: 'http://example.com:8080' })}{field('user', 'Username')}{field('pass', 'Password', { type: 'password' })}
      <p class="bad" role="alert">{s.bad}</p><button class="f btn main" type="button" onClick={() => go()}>{s.busy ? 'Finding my glasses…' : 'Turn it on'}</button><p class="dim">Your login stays on this device and only ever goes to your provider.</p></form></main>;
}
const TABS = [['home', 'Home'], ['live', 'Telly'], ['film', 'Films'], ['series', 'Series'], ['search', 'Search'], ['cog', 'Settings']];
function App() {
  const [login, set] = useState(saved.get), [account, setAccount] = useState(null), [tab, go] = useState('home'), [stack, put] = useState([]), [toast, tell] = useState(''), focus = useRef([]), st = useRef(); st.current = { stack, tab, login };
  const x = useMemo(() => login && connect(login, device.get), [login]);
  useEffect(() => onChange(() => { if (!saved.get()) { put([]); go('home'); set(null); } }), []);
  useEffect(() => { if (x && !account) x.account().then(setAccount, () => {}); }, [x]);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => tell(''), 2600); return () => clearTimeout(t); }, [toast]);
  const push = (p) => { tell(''); focus.current.push(document.activeElement); put((a) => a.concat(p)); };
  useEffect(() => onBack(() => {
    const c = st.current; if (window.nanPlayerBack && window.nanPlayerBack()) return true;
    if (c.stack.length) { put(c.stack.slice(0, -1)); const e = focus.current.pop(); setTimeout(() => { const on = device.isTv && !c.stack[1] && document.querySelector('.list [data-watched] .f'); if (on) land(on); else if (e && e.isConnected) land(e); else landFirst(); }, 30); return true; }
    const rail = document.querySelector('.rail [aria-current=true]'); if (c.login && device.isTv && rail && document.activeElement !== rail) { land(rail); return true; }
    if (c.login && c.tab !== 'home') { go('home'); return true; } device.leave(); return false;
  }), []);
  if (!login) return <Login done={(l, a) => { setAccount(a); set(l); }} />;
  const open = (item) => push({ item }), play = (items, at, fresh, moved) => push({ items, at, fresh, moved }), props = { x, go, open, play, tell }, playing = stack.length && stack[stack.length - 1].items;
  return <><main class={'base' + (stack.length ? ' away' : '')} aria-hidden={!!stack.length}><nav class="rail" data-group aria-label="Main"><p class="brand" aria-hidden="true"><Face /><span>Nan’s Telly</span></p>{TABS.map(([k, t]) => <button key={k} class="f" aria-current={tab === k} onClick={() => go(k)}><Icon n={k} /><span>{t}</span></button>)}</nav>
    {tab === 'home' ? <Home {...props} /> : KINDS[tab] ? <Browse key={tab} kind={tab} {...props} /> : tab === 'search' ? <Search {...props} /> : <Settings account={account} login={login} forget={saved.forget} />}</main>
    {stack.map((p, i) => <div key={i} class={i < stack.length - 1 ? 'away' : ''}>{p.items ? <Player x={x} {...p} /> : <Detail {...props} item={p.item} />}</div>)}
    <Watching on={!!playing} />{toast && <div class="toast" role="status"><Face />{toast}</div>}</>;
}
function Watching({ on }) { useEffect(() => { document.documentElement.classList.toggle('watching', on); }, [on]); return null; }
render(<App />, document.getElementById('app'));
export { Nan };
