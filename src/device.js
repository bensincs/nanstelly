// The only file that knows what we are running on. The Android TV app provides window.NanNative. The development page uses its own <video>.
const native = window.NanNative;
export const hlsFirst = !native && !window.mpegts;
/** The remote comes first: long jobs in the background wait here until nobody has pressed anything for a moment (but never for more than a few seconds). */
export const touched = { at: 0 };
export const quiet = async () => { for (let i = 0; i < 40 && Date.now() - touched.at < 400; i++) await new Promise((r) => setTimeout(r, 80)); };
/** Every call is made by this device. On a TV it goes through the app itself. */
export function get(url, { slow } = {}) {
  const c = typeof AbortController === 'function' ? new AbortController() : null, t = setTimeout(() => c && c.abort(), slow ? 240e3 : 25e3);
  return fetch('/x?u=' + encodeURIComponent(url), { signal: c ? c.signal : undefined, credentials: 'omit', referrerPolicy: 'no-referrer' }).then((r) => { if (!slow) clearTimeout(t); return r; }, (e) => { clearTimeout(t); throw e; });
}
export const keyboard = () => native && native.keyboard && native.keyboard();
export const hideKeyboard = () => native && native.hideKeyboard && native.hideKeyboard();
export function leave() { if (native) native.leave(); }

let hear = () => {};
window.nanEvent = (e) => hear(e);
const v = document.getElementById('video');
if (native) { v.remove(); document.documentElement.classList.add('native'); } else {   // in the app the picture is behind the page, so the page must be see-through
  let opened = false; const say = (e) => opened && hear(e);
  const time = () => say({ type: 'time', t: v.currentTime, d: isFinite(v.duration) ? v.duration : 0 });
  v.ontimeupdate = time; v.onplaying = () => { say({ type: 'state', state: 'playing' }); tracks(); if (v.videoHeight) say({ type: 'picture', w: v.videoWidth, h: v.videoHeight, fps: 0, dropped: 0, shown: 0 }); }; v.onpause = () => say({ type: 'state', state: 'paused' }); v.onwaiting = () => say({ type: 'state', state: 'waiting' }); v.onended = () => say({ type: 'ended' }); v.onerror = () => say({ type: 'error' });
  const tracks = () => {
    const pick = (l, on) => l ? Array.from(l).map((x, i) => ({ id: String(i), label: x.label || x.language || `Track ${i + 1}`, on: on(x) })) : [];
    say({ type: 'tracks', audio: pick(v.audioTracks, (x) => x.enabled), subs: pick(v.textTracks, (x) => x.mode === 'showing') });
  };
  let ts = null; const drop = () => { const t = ts; ts = null; if (t) t.destroy(); }, play = () => { const p = v.play(); if (p) p.catch((e) => { if (e.name === 'NotAllowedError' && !v.muted) { v.muted = true; play(); addEventListener('keydown', () => { v.muted = false; }, { once: true }); } }); };   // browsers start silent until a key is pressed
  window.nanPage = {
    place(r) { const s = v.style; [s.left, s.top, s.width, s.height] = (r || [0, 0, 1, 1]).map((n) => n * 100 + '%'); },
    open(url, start) {
      opened = true; v.className = 'on'; drop(); const src = window.NanDev ? window.NanDev(url) : url;
      if (/\.ts$/.test(url) && window.mpegts) { ts = window.mpegts.createPlayer({ type: 'mpegts', isLive: true, url: location.origin + src }, { enableWorker: true, autoCleanupSourceBuffer: true }); const mine = ts; ts.on('error', () => { if (ts === mine) say({ type: 'error' }); }); ts.on('loading_complete', () => { if (ts === mine) say({ type: 'ended' }); }); ts.attachMediaElement(v); ts.load(); }   // browsers cannot play .ts by themselves; the development page brings a helper
      else { v.src = src; v.onloadedmetadata = () => { if (start) v.currentTime = start; }; }
      play();
    },
    play,
    close() { opened = false; drop(); v.className = ''; v.pause(); v.removeAttribute('src'); v.load(); },
    track(type, id) { const l = type === 'audio' ? v.audioTracks : v.textTracks; if (l) Array.from(l).forEach((x, i) => { if (type === 'audio') x.enabled = String(i) === id; else x.mode = String(i) === id ? 'showing' : 'disabled'; }); tracks(); },
  };
}
export const video = native ? {
  listen: (f) => { hear = f; }, open: (url, start, live) => native.open(url, start || 0, !!live), pause: () => native.pause(), play: () => native.play(), seek: (t) => native.seek(t), match: (on) => native.match && native.match(on), close: () => native.close(), track: (type, id) => native.track(type, id), place: (r) => { if (native.place) { const q = r || [0, 0, 1, 1]; native.place(q[0], q[1], q[2], q[3]); } },
} : { listen: (f) => { hear = f; }, open: window.nanPage.open, pause: () => v.pause(), play: window.nanPage.play, seek: (t) => { v.currentTime = t; }, match() {}, close: window.nanPage.close, track: window.nanPage.track, place: window.nanPage.place };
/** Sound up or down, where the TV allows it. */
export const volume = (by) => native && native.volume && native.volume(by);
/** Installing new versions: only a TV can. */
export const updater = native ? { allowed: () => native.canUpdate(), permit: () => native.allowUpdates(), start: (url, sum) => native.update(url, sum) } : { allowed: () => true, permit() {}, start() {} };
/** The door for the phone remote. open(key) gives the address phones should use, open('') shuts it. While developing, the development server stands in. */
let line = null;
export const phones = native ? { open: (k) => native.phones(k), answer: (id, s) => native.answer(id, s) } : window.NanDev ? {
  open(k) { const at = location.origin + '/phone.html'; if (line && k && line.key === k) return at; if (line) line.close(); line = null; if (!k) return ''; line = new EventSource('/phone-in?k=' + k); line.key = k; line.onmessage = (e) => { const d = JSON.parse(e.data); if (window.nanPhone) window.nanPhone(d.id, d.body); }; return at; },
  answer: (id, s) => fetch('/phone-out?id=' + id, { method: 'POST', body: s }),
} : { open: () => '', answer() {} };
