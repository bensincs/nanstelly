// The telly itself. It keeps playing whichever screen is on top of it; screens only decide where the picture goes.
import { hlsFirst, video } from './device.js';
import { good, pictures, recent, settings } from './store.js';
import { x } from './service.js';
const heard = new Set(); let timer = 0, calm = 0, turn = 0, keep = 0, stall = 0;
/** Sound and subtitles in the language you last picked, or your own. */
const ENGLISH = /^en/i.test(typeof navigator === 'undefined' ? '' : navigator.language || '') ? 'English' : '', base = (l) => l.replace(/ \(.*/, '');
export function prefer(e) {
  const s = settings.get(), want = s.audio || ENGLISH, on = (e.audio || []).find((t) => t.on), a = want && on && base(on.label) !== want && e.audio.find((t) => base(t.label) === want), b = s.subs && !(e.subs || []).some((t) => t.on) && (e.subs || []).find((t) => base(t.label) === s.subs); if (a) video.track('audio', a.id); if (b) video.track('subs', b.id);
}
export const chose = (type, t) => !(t && /^(track|sound|audio|subtitles?)?\s*\d*$/i.test(base(t.label))) && settings.set(type === 'audio' ? { audio: t ? base(t.label) : '' } : { subs: t ? base(t.label) : '' });
/** The film or episode that is on, if one is: { item, get, seek }. */
export const film = { now: null };
const same = (a, b) => a && b && (a.key || a.id) === (b.key || b.id);
export const tv = {
  items: [], n: -1, prev: null, settled: false, sulks: 0, item: null, version: null, state: 'off', tracks: { audio: [], subs: [] }, held: false,
  hear(f) { heard.add(f); return () => heard.delete(f); }, tell() { heard.forEach((f) => f()); },
  /** Go to a channel in a list. Up and down then move through that list. */
  tune(items, n, soon = 0) { const c = items[n]; if (!c) return; const before = this.items; if (same(c, this.item) && !this.version && ['playing', 'waiting'].includes(this.state) && !this.held) { this.items = items; this.n = n; this.item = c; this.tell(); return; } if (this.settled && this.item && !same(c, this.item)) this.prev = { items: before, item: this.item }; this.items = items; this.n = n; this.settled = false; this.sulks = 0; this.item = c; this.version = null; this.start(soon); },
  /** Back to the channel before this one, and back again. Channels only flicked past do not count. */
  last() { const p = this.prev; if (!p) return false; const l = this.items.some((i) => same(i, p.item)) ? this.items : p.items, n = l.findIndex((i) => same(i, p.item)); this.settled = true; this.tune(n < 0 ? [p.item] : l, Math.max(0, n)); return true; },
  /** Next or previous channel. Flicking past a channel never opens it. */
  zap(by) { const l = this.items.length; if (l) this.tune(this.items, ((this.n < 0 ? 0 : this.n + by) % l + l) % l, 220); },
  /** The list was reloaded or renamed: stay on this channel, wherever it is now. */
  sync(items) { const n = items.findIndex((i) => same(i, this.item)); if (n < 0 && this.item && this.items.length > 1) return; this.items = items; this.n = n; if (n >= 0) this.item = items[n]; this.tell(); },
  quality(id) { this.version = id; this.start(0); },
  /** quiet: a channel that would not play is tried again by itself now and then, without disturbing what the screen says until it works. Often it is only the Wi-Fi that was slower to start than the telly. */
  start(wait = 0, quiet = false) {
    const me = ++turn, c = this.item; if (!c || !x) return; clearTimeout(timer); clearTimeout(calm); clearTimeout(keep); clearTimeout(stall); this.held = false; this.playing = null; if (!quiet) this.state = 'waiting'; this.tracks = { audio: [], subs: [] }; this.tell(); if (wait) video.close();
    const last = good.get(c), first = this.version || (c.versions || []).some((v) => v.id === last) && last, urls = x.addresses(first ? Object.assign({}, c, { id: first }) : c, hlsFirst); let k = 0, tries = 0, asked = false, stalls = []; const idOf = (url) => { const m = /([^/]+)\.\w+$/.exec(url); return m ? decodeURIComponent(m[1]) : ''; }; this.picture = null;
    // A version that keeps stopping is too much for this TV or its connection. Unless you chose it, the next one is given a go.
    const struggling = () => { const now = Date.now(), at = idOf(urls[k % urls.length]), n = urls.findIndex((u, j) => j > k % urls.length && idOf(u) !== at); stalls = stalls.filter((t) => now - t < 150e3).concat(now); if (stalls.length < 3 || this.version || n < 0) return false; pictures.set(at, Object.assign({ w: 0, h: 0, fps: 0 }, pictures.get(at), { bad: true, at: now })); stalls = []; k = n; clearTimeout(keep); timer = setTimeout(open, 100); return true; };
    // One that connects and then sends nothing would otherwise spin for ever.
    const watchdog = () => { clearTimeout(stall); stall = setTimeout(() => { if (me === turn && this.state !== 'playing') trouble(); }, 20e3); }, open = () => { if (me === turn) { video.open(urls[k % urls.length], 0, true); watchdog(); } };
    // A dropped channel usually comes straight back: try the other format, then the other versions, waiting a little longer each time.
    const trouble = () => { clearTimeout(timer); clearTimeout(calm); clearTimeout(stall); clearTimeout(keep); k++; tries++; if (quiet || tries >= Math.max(6, urls.length)) { video.close(); this.state = 'broken'; this.tell(); timer = setTimeout(() => { if (me === turn) this.start(0, true); }, Math.min(120e3, 15e3 * ++this.sulks)); return; } this.state = 'waiting'; this.tell(); timer = setTimeout(open, tries < 2 ? 200 : Math.min(5000, 500 * tries)); };
    timer = setTimeout(() => { if (me !== turn) return; video.listen((e) => {
      if (me !== turn) return;
      if (e.type === 'state') { if (quiet && e.state !== 'playing') return; if (quiet) { quiet = false; tries = 0; } const ran = this.state === 'playing' && this.playing; this.state = e.state; if (e.state === 'waiting') { watchdog(); if (ran && struggling()) { this.tell(); return; } } if (e.state === 'playing') { clearTimeout(stall); this.sulks = 0; const url = urls[k % urls.length]; clearTimeout(calm); calm = setTimeout(() => { tries = 0; }, 20e3); clearTimeout(keep); keep = setTimeout(() => { if (me === turn) { this.settled = true; recent.add(c); this.playing = idOf(url); good.set(c, this.playing); this.tell(); } }, 3000); } if (e.state === 'paused') video.play(); this.tell(); }
      else if (e.type === 'picture') { this.picture = e; if (e.h) pictures.set(idOf(urls[k % urls.length]), { w: e.w, h: e.h, fps: Math.round(e.fps * 100) / 100, bad: e.shown > 400 && e.dropped > e.shown * .15 }); }
      else if (e.type === 'tracks') { if (!asked && (e.audio || []).length) { asked = true; prefer(e); } this.tracks = { audio: e.audio || [], subs: e.subs || [] }; this.tell(); } else if (e.type === 'error' || e.type === 'ended') trouble();
    }); open(); }, wait);
  },
  /** Step aside for a film, then carry on. */
  hold() { turn++; clearTimeout(timer); clearTimeout(calm); clearTimeout(keep); clearTimeout(stall); video.close(); this.held = true; this.state = 'off'; this.tell(); },
  resume() { if (this.item) this.start(); }, off() { this.hold(); this.items = []; this.n = -1; this.item = null; this.held = false; },
};
