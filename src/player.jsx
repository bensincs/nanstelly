// Watching a film or an episode.
import { useEffect, useRef, useState } from 'preact/hooks';
import { hlsFirst, video } from './device.js';
import { landFirst, onKey } from './remote.js';
import { seen } from './store.js';
import { Clock, Icon, Notice, SleepMenu, length, useSleep } from './ui.jsx';
import { sleep } from './sleep.js';
import { Tracks } from './telly.jsx';
import { chose, film, prefer } from './tv.js';
import { x } from './service.js';
export function Player({ items, at, fresh }) {
  const z = useSleep(), [n, go] = useState(at), item = items[n], [s, set] = useState({ state: 'waiting', t: 0, d: 0 }), [osd, show] = useState(true), [menu, open] = useState(false), [tracks, setTracks] = useState({ audio: [], subs: [] }), [retry, again] = useState(0), [snooze, doze] = useState(false), [quiet, dismiss] = useState(false), r = useRef({}), hide = useRef(); Object.assign(r.current, { n, s, osd, menu });
  const wake = () => { show(true); clearTimeout(hide.current); hide.current = setTimeout(() => { if (r.current.s.state === 'playing' && !r.current.menu) show(false); }, 4500); }, toggle = () => { r.current.s.state === 'paused' ? video.play() : video.pause(); wake(); };
  // Held down, skipping speeds up; the picture only moves once you let go.
  const seek = (by) => { const c = r.current, now = Date.now(); c.runs = now - (c.when || 0) < 450 ? (c.runs || 0) + 1 : 0; c.when = now; const jump = by * (c.runs > 14 ? 60 : c.runs > 5 ? 30 : 10); c.want = Math.max(0, Math.min((c.s.d || 1e9) - 2, (c.want == null ? c.s.t : c.want) + jump)); set((o) => Object.assign({}, o, { t: c.want })); wake(); clearTimeout(c.seeking); c.seeking = setTimeout(() => { video.seek(c.want); setTimeout(() => { c.want = null; }, 700); }, 350); };
  useEffect(() => {
    const c = r.current, urls = x.addresses(item, hlsFirst), got = !fresh && seen.get(item); let tries = 0, dead = false, wait, saved = 0, from = got ? got.t : 0, lost; c.want = null; set({ state: 'waiting', t: from, d: got ? got.d : 0 }); setTracks({ audio: [], subs: [] }); open(false); dismiss(false); let asked = false; if (c.alone >= 4) { doze(true); return undefined; } wake();
    const trouble = () => { if (++tries >= Math.max(3, urls.length)) { video.close(); set((o) => Object.assign({}, o, { state: 'broken' })); return; } set((o) => Object.assign({}, o, { state: 'waiting' })); wait = setTimeout(() => video.open(urls[tries % urls.length], from, false), 600 * tries); };
    video.listen((e) => {
      if (dead) return;
      if (e.type === 'time') { if (c.want == null) set((o) => Object.assign({}, o, { t: e.t, d: e.d || o.d })); if (e.d) { from = e.t; if (Math.abs(e.t - saved) > 10) { saved = e.t; tries = 0; seen.save(item, e.t, e.d); } lost = e; } }
      else if (e.type === 'state') { set((o) => Object.assign({}, o, { state: e.state })); if (e.state === 'playing') wake(); else if (e.state === 'paused') show(true); } else if (e.type === 'tracks') { if (!asked && (e.audio || []).length) { asked = true; prefer(e); } setTracks({ audio: e.audio || [], subs: e.subs || [] }); }
      else if (e.type === 'ended') { seen.save(item, 1, 1); lost = null; if (sleep.end) sleep.now(); else if (items[c.n + 1]) { c.alone = (c.alone || 0) + 1; go(c.n + 1); } else window.nanKey('back'); } else if (e.type === 'error') trouble();
    }); video.open(urls[0], from, false);
    return () => { dead = true; clearTimeout(wait); clearTimeout(c.seeking); video.close(); if (lost) seen.save(item, lost.t, lost.d); seen.tell(); };
  }, [n, retry]);
  useEffect(() => () => clearTimeout(hide.current), []);
  useEffect(() => { film.now = { item, get: () => r.current.s, seek(to) { const c = r.current; c.want = Math.max(0, Math.min((c.s.d || 1e9) - 2, to)); set((o) => Object.assign({}, o, { t: c.want })); wake(); video.seek(c.want); setTimeout(() => { c.want = null; }, 700); } }; return () => { film.now = null; if (sleep.end) sleep.set(0); }; }, [n]);
  const left = s.d - s.t, soon = !!items[n + 1] && !z.end && !quiet && !menu && !osd && s.state === 'playing' && s.d > 300 && left > 0 && left < 30;
  useEffect(() => { if (snooze) landFirst('.broken .f'); else if (soon) landFirst('.soon .f'); else if (menu) landFirst('.menu [aria-current=true]') || landFirst('.menu .f'); else if (s.state === 'broken') landFirst('.broken .f'); else if (osd) landFirst('.osd .seek'); else if (document.activeElement) document.activeElement.blur(); }, [osd, menu, s.state === 'broken', soon, snooze]);
  useEffect(() => onKey((k) => { const c = r.current, on = document.activeElement; c.alone = 0; if (c.snooze) return false; if (c.soon && k !== 'playpause') { if (k === 'ok') return false; dismiss(true); return true; } if (k === 'playpause') { toggle(); return true; } if (k === 'ff' || k === 'rw') { if (c.menu || c.s.state === 'broken') return true; wake(); seek(k === 'rw' ? -1 : 1); return true; } if (c.s.state === 'broken' || c.menu) return false; const side = k === 'left' || k === 'right'; if (!c.osd) { wake(); if (side) seek(k === 'left' ? -1 : 1); return true; } wake(); if (side && on && on.classList.contains('seek')) { seek(k === 'left' ? -1 : 1); return true; } return false; }), []);
  useEffect(() => { window.playerBack = () => { r.current.alone = 0; if (r.current.soon) { dismiss(true); return true; } if (r.current.menu) { open(false); return true; } if (r.current.osd && r.current.s.state === 'playing') { show(false); return true; } return false; }; return () => { window.playerBack = null; }; }, []);
  Object.assign(r.current, { soon, snooze });
  if (snooze) return <div class="layer player"><div class="broken"><p class="kick">{item.show}</p><div class="notice"><h2>Still watching?</h2><p>Four episodes have gone by without a peep.</p><button class="f btn" onClick={() => { r.current.alone = 0; doze(false); again((q) => q + 1); }}>Yes, carry on</button></div></div></div>;
  return <div class="layer player" onClick={(e) => { if (e.target === e.currentTarget) wake(); }}>{s.state === 'waiting' && <i class="spin big" role="status" aria-label="Loading" />}{s.state === 'broken' && <div class="broken"><p class="kick">{item.name}</p><Notice kind="play" again={() => again((q) => q + 1)} /></div>}
    {osd && s.state !== 'broken' && <><Clock /><div class="osd"><div class="what"><div><p class="kick">{item.show ? `${item.show}, S${item.season} E${item.n}` : 'Movie'}</p><h1>{item.name}</h1></div></div><button class="f seek" role="slider" aria-label="Position" aria-valuenow={Math.round(s.t)} aria-valuemax={Math.round(s.d)} onClick={toggle}><small>{length(s.t)}</small><i class="bar"><i style={{ width: (s.d ? s.t / s.d * 100 : 0) + '%' }} /></i><small>{s.d ? length(s.d) : ''}</small></button>
      <div class="acts" data-group><button class="f btn" onClick={toggle}><Icon n={s.state === 'paused' ? 'play' : 'pause'} fill={s.state === 'paused'} />{s.state === 'paused' ? 'Play' : 'Pause'}</button>{(tracks.audio.length > 1 || tracks.subs.length > 0) && <button class="f btn" onClick={() => open('tracks')}><Icon n="talk" />Sound and subtitles</button>}<button class="f btn" onClick={() => open('sleep')}><Icon n="moon" />{z.left() ? z.end ? 'Sleep when this ends' : 'Sleep in ' + z.left() : 'Sleep timer'}</button>{items[n + 1] && <button class="f btn" onClick={() => go(n + 1)}><Icon n="next" fill />Next episode</button>}</div></div></>}
    {soon && <div class="soon"><p class="kick">Next episode in {Math.ceil(left)}</p><h2>{items[n + 1].name}</h2><button class="f btn" onClick={() => { r.current.alone = 0; go(n + 1); }}><Icon n="next" fill />Play now</button></div>}
    {menu && <div class="menu long" data-group>{menu === 'sleep' ? <SleepMenu film done={() => { open(false); wake(); }} /> : <Tracks t={tracks} track={(a, b) => { video.track(a, b); chose(a, tracks[a].find((q) => q.id === b)); open(false); wake(); }} />}</div>}</div>;
}
