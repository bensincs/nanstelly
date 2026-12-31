// The only file that knows what we are running on. Shells provide window.NanNative; LG TVs and browsers use the page's own <video>.
const native = window.NanNative, lg = /web0s|webos/i.test(navigator.userAgent);
export const isTv = native ? native.isTv() : lg || /[?&]tv/.test(location.search);
export const name = native ? native.name() : lg ? 'LG TV' : 'browser';
export const hlsFirst = !native || !!native.hlsFirst && native.hlsFirst();
/** Provider calls go through the shell, which can speak plain http and is not bound by browser rules. LG apps can call out directly. */
export function get(url, { slow } = {}) {
  const c = typeof AbortController === 'function' ? new AbortController() : null, t = setTimeout(() => c && c.abort(), slow ? 90e3 : 25e3);
  return fetch(!native && (lg || !/^localhost$/.test(location.hostname)) ? url : '/x?u=' + encodeURIComponent(url), { signal: c ? c.signal : undefined, credentials: 'omit', referrerPolicy: 'no-referrer' }).then((r) => { if (!slow) clearTimeout(t); return r; }, (e) => { clearTimeout(t); throw e; });
}
export const keyboard = () => native && native.keyboard && native.keyboard();
export const hideKeyboard = () => native && native.hideKeyboard && native.hideKeyboard();
export function leave() { if (native) native.leave(); else if (lg && window.webOS && window.webOS.platformBack) window.webOS.platformBack(); else window.close(); }

let hear = () => {};
window.nanEvent = (e) => hear(e);
const v = document.getElementById('video');
if (native) v.remove(); else {
  let opened = false; const say = (e) => opened && hear(e);
  const time = () => say({ type: 'time', t: v.currentTime, d: isFinite(v.duration) ? v.duration : 0 });
  v.ontimeupdate = time; v.onplaying = () => { say({ type: 'state', state: 'playing' }); tracks(); }; v.onpause = () => say({ type: 'state', state: 'paused' }); v.onwaiting = () => say({ type: 'state', state: 'waiting' }); v.onended = () => say({ type: 'ended' }); v.onerror = () => say({ type: 'error' });
  const tracks = () => {
    const pick = (l, on) => l ? Array.from(l).map((x, i) => ({ id: String(i), label: x.label || x.language || `Track ${i + 1}`, on: on(x) })) : [];
    say({ type: 'tracks', audio: pick(v.audioTracks, (x) => x.enabled), subs: pick(v.textTracks, (x) => x.mode === 'showing') });
  };
  window.nanPage = {
    open(url, start) { opened = true; v.className = 'on'; v.src = window.NanDev ? window.NanDev(url) : url;   // NanDev only exists on the development server
      v.onloadedmetadata = () => { if (start) v.currentTime = start; }; const p = v.play(); if (p) p.catch((e) => { if (e.name === 'NotAllowedError') say({ type: 'state', state: 'paused' }); }); },
    close() { opened = false; v.className = ''; v.pause(); v.removeAttribute('src'); v.load(); },
    track(type, id) { const l = type === 'audio' ? v.audioTracks : v.textTracks; if (l) Array.from(l).forEach((x, i) => { if (type === 'audio') x.enabled = String(i) === id; else x.mode = String(i) === id ? 'showing' : 'disabled'; }); tracks(); },
  };
}
export const video = native ? {
  listen: (f) => { hear = f; }, open: (url, start, live) => native.open(url, start || 0, !!live), pause: () => native.pause(), play: () => native.play(), seek: (t) => native.seek(t), close: () => native.close(), track: (type, id) => native.track(type, id),
} : { listen: (f) => { hear = f; }, open: window.nanPage.open, pause: () => v.pause(), play: () => v.play(), seek: (t) => { v.currentTime = t; }, close: window.nanPage.close, track: window.nanPage.track };
