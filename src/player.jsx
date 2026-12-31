// The one player screen, whatever is actually decoding the video underneath.
import { useEffect, useRef, useState } from 'preact/hooks';
import { hlsFirst, isTv, video } from './device.js';
import { land, landFirst, move, onKey } from './remote.js';
import { recent, seen } from './store.js';
import { Icon, clock, length } from './bits.jsx';
import { Nan } from './nan.jsx';
import { BackButton } from './screens.jsx';
import { Logo } from './guide.jsx';
export function Player({ x, items, at, fresh, moved }) {
  const [n, go] = useState(at), item = items[n], live = item.kind === 'live', [s, set] = useState({ state: 'waiting', t: 0, d: 0 }), [osd, show] = useState(true), [menu, open] = useState(null), [tracks, setTracks] = useState({ audio: [], subs: [] }), [guide, setGuide] = useState([]), [retry, again] = useState(0);
  const r = useRef({}), hide = useRef(); Object.assign(r.current, { n, s, osd, menu, item, live });
  const wake = () => { show(true); clearTimeout(hide.current); hide.current = setTimeout(() => { if (r.current.s.state === 'playing' && !r.current.menu) show(false); }, 4500); };
  const step = (by) => { const to = r.current.n + by; if (live) go((to + items.length) % items.length); else if (to >= 0 && to < items.length) go(to); wake(); };
  const seek = (by) => { const c = r.current, now = Date.now(), fast = now - (c.when || 0) < 450; c.runs = fast ? (c.runs || 0) + 1 : 0; c.when = now; const jump = by * (c.runs > 14 ? 60 : c.runs > 5 ? 30 : 10); c.want = Math.max(0, Math.min((c.s.d || 1e9) - 2, (c.want == null ? c.s.t : c.want) + jump)); set((o) => Object.assign({}, o, { t: c.want })); wake(); clearTimeout(c.seeking); c.seeking = setTimeout(() => { video.seek(c.want); c.settle = setTimeout(() => { c.want = null; }, 700); }, 350); };
  const toggle = () => { if (r.current.live) return; r.current.s.state === 'paused' ? video.play() : video.pause(); wake(); };
  useEffect(() => {
    const c = r.current, urls = x.addresses(item, hlsFirst), got = !live && !fresh && seen.get(item); let k = 0, tries = 0, dead = false, wait, clean, saved = 0, from = got ? got.t : 0, lost;
    c.want = null; clearTimeout(c.seeking); set({ state: 'waiting', t: from, d: got ? got.d : 0 }); setTracks({ audio: [], subs: [] }); setGuide([]); open(null); wake(); if (live) { recent.add(item); if (moved) moved(n); }
    const start = () => { if (!dead) video.open(urls[k % urls.length], from, live); };
    // A dropped channel usually comes straight back, so try the other format, then wait a little longer each time.
    const trouble = () => { clearTimeout(wait); clearTimeout(clean); k++; tries++; if (tries >= (live ? 6 : 3)) { video.close(); set((o) => Object.assign({}, o, { state: 'broken' })); show(true); return; } set((o) => Object.assign({}, o, { state: 'waiting' })); wait = setTimeout(start, k % urls.length ? 200 : Math.min(6000, 800 * tries)); };
    video.listen((e) => {
      if (dead) return;
      if (e.type === 'time') { if (c.want == null) set((o) => Object.assign({}, o, { t: e.t, d: e.d || o.d })); if (!live && e.d) { from = e.t; if (Math.abs(e.t - saved) > 10) { saved = e.t; seen.save(item, e.t, e.d); } lost = e; } }
      else if (e.type === 'state') { set((o) => Object.assign({}, o, { state: e.state })); if (e.state === 'playing') { clearTimeout(clean); clean = setTimeout(() => { tries = 0; }, 20e3); clearTimeout(hide.current); hide.current = setTimeout(() => { if (!r.current.menu) show(false); }, 4500); } else if (e.state === 'paused') show(true); }
      else if (e.type === 'tracks') setTracks({ audio: e.audio || [], subs: e.subs || [] });
      else if (e.type === 'ended') { if (live) trouble(); else { seen.save(item, 1, 1); lost = null; if (items[c.n + 1]) go(c.n + 1); else window.nanKey('back'); } }
      else if (e.type === 'error') trouble();
    });
    wait = setTimeout(start, live ? 250 : 0);              // zapping past a channel never opens it
    if (live) x.guide(item.id).then((g) => !dead && setGuide(g), () => {});
    return () => { dead = true; clearTimeout(wait); clearTimeout(clean); clearTimeout(c.seeking); video.close(); if (lost) seen.save(item, lost.t, lost.d); seen.tell(); };
  }, [n, retry]);
  useEffect(() => () => clearTimeout(hide.current), []);
  useEffect(() => { if (s.state === 'broken') landFirst('.nan .f'); else if (osd && !menu) landFirst(live ? '.osd .btns .f' : '.osd .seek'); else if (!osd && document.activeElement) document.activeElement.blur(); }, [osd, menu, s.state === 'broken']);
  useEffect(() => { if (menu) landFirst('.menu [aria-current=true]') || landFirst('.menu .f'); }, [menu]);
  useEffect(() => onKey((k) => {
    const c = r.current, on = document.activeElement, bar = on && on.classList.contains('seek');
    if (k === 'playpause') { toggle(); return true; } if (k === 'ch+' || k === 'ch-') { if (c.live) step(k === 'ch+' ? 1 : -1); return true; }
    if (c.s.state === 'broken') { if (c.live && (k === 'up' || k === 'down')) { step(k === 'up' ? 1 : -1); return true; } return false; }
    if (c.menu) return false;
    if (c.live && (k === 'up' || k === 'down')) { step(k === 'up' ? 1 : -1); return true; }
    if (!c.osd) { wake(); if (!c.live && (k === 'left' || k === 'right')) seek(k === 'left' ? -1 : 1); return true; }
    wake(); if (bar && (k === 'left' || k === 'right')) { seek(k === 'left' ? -1 : 1); return true; } return false;
  }), []);
  // Back closes the menu, then the controls, then the player.
  useEffect(() => { r.current.back = () => { if (r.current.menu) { open(null); return true; } if (isTv && r.current.osd && r.current.s.state === 'playing') { show(false); return true; } return false; }; window.nanPlayerBack = r.current.back; return () => { window.nanPlayerBack = null; }; }, []);
  const near = menu === 'channels' ? items.map((i, k) => [i, k]).slice(Math.max(0, n - 25), n + 26) : [];
  const now = guide[0] && guide[0].from <= Date.now() ? guide[0] : null, later = guide.filter((g) => g !== now), track = (type, i) => { video.track(type, i); open(null); wake(); };
  return <div class={'layer player' + (osd || s.state === 'broken' ? ' up' : '')} onClick={(e) => { if (e.target === e.currentTarget) { if (osd) show(false); else wake(); } }} onPointerMove={isTv ? undefined : wake}>
    {s.state === 'waiting' && <i class="spin" role="status" aria-label="Loading" />}
    {s.state === 'broken' && <><p class="kick lost">{item.name}</p><Nan mood="play" again={() => again((q) => q + 1)} /></>}
    {osd && <><div class="head"><BackButton /><time class="clock">{clock(Date.now())}</time></div>
      {s.state !== 'broken' && <div class="osd"><div class="what">{live && <Logo item={item} />}<div><p class="kick">{live ? item.name : item.show ? `${item.show} · S${item.season} E${item.n}` : 'Film'}</p><h1>{live && now ? now.title : item.name}</h1></div>{live && later[0] && <p class="next"><small>Next at {clock(later[0].from)}</small><b>{later[0].title}</b></p>}</div>{live ? now && <div class="onnow"><small>{clock(now.from)}</small><i class="got"><i style={{ width: (Date.now() - now.from) / (now.to - now.from) * 100 + '%' }} /></i><small>{clock(now.to)}</small></div>
        : <button class="f seek" role="slider" aria-label="Position" aria-valuenow={Math.round(s.t)} aria-valuemax={Math.round(s.d)} onClick={(e) => { if (e.detail && e.clientX) { const b = e.currentTarget.querySelector('.got').getBoundingClientRect(); const c = r.current; c.want = (e.clientX - b.left) / b.width * s.d; seek(0); } else toggle(); }}><small>{length(s.t)}</small><i class="got"><i style={{ width: (s.d ? s.t / s.d * 100 : 0) + '%' }} /></i><small>{s.d ? length(s.d) : ''}</small></button>}
        <div class="btns" data-group>{live ? <button class="f btn" onClick={() => open('guide')}><Icon n="info" />What’s on next</button> : <button class="f btn" onClick={toggle}><Icon n={s.state === 'paused' ? 'play' : 'pause'} fill={s.state === 'paused'} />{s.state === 'paused' ? 'Play' : 'Pause'}</button>}
          {live && items.length > 1 && <button class="f btn" onClick={() => open('channels')}><Icon n="list" />Channels</button>}
          {(tracks.audio.length > 1 || tracks.subs.length > 0) && <button class="f btn" onClick={() => open('tracks')}><Icon n="talk" />Sound and subtitles</button>}
          {!live && items[n + 1] && <button class="f btn" onClick={() => step(1)}><Icon n="next" fill />Next episode</button>}
          {live && !isTv && items.length > 1 && <><button class="f btn" onClick={() => step(-1)}>Previous</button><button class="f btn" onClick={() => step(1)}>Next</button></>}</div></div>}</>}
    {menu && <div class="menu scroll" data-group>{menu === 'channels' ? <><h2>Channels</h2>{near.map(([i, k]) => <button class="f line chan" key={k} aria-current={k === n} onClick={() => { go(k); open(null); wake(); }}><Logo item={i} /><b>{i.name}</b></button>)}</> : menu === 'guide' ? <><h2>What’s on next</h2>{later.length ? later.map((g) => <button class="f line" key={g.from} onClick={() => open(null)}><span><b>{g.title}</b><small>{clock(g.from)}</small></span></button>) : <button class="f line" onClick={() => open(null)}><span><b>No guide for this one</b><small>Pot luck, love.</small></span></button>}</>
      : <>{tracks.audio.length > 0 && <h2>Sound</h2>}{tracks.audio.map((q) => <button class="f line" key={'a' + q.id} aria-current={q.on} onClick={() => track('audio', q.id)}>{q.label}</button>)}{tracks.subs.length > 0 && <><h2>Subtitles</h2><button class="f line" aria-current={!tracks.subs.some((q) => q.on)} onClick={() => track('subs', '')}>Off</button></>}{tracks.subs.map((q) => <button class="f line" key={'s' + q.id} aria-current={q.on} onClick={() => track('subs', q.id)}>{q.label}</button>)}</>}</div>}
  </div>;
}
export { land, move };
