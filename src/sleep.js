// The sleep timer. When it runs out the picture stops and the screen goes black, which lets the TV's own screensaver and standby take over.
const heard = new Set(); let tick = 0;
export const sleep = {
  at: 0, end: false, asleep: false, warned: false,
  hear(f) { heard.add(f); return () => heard.delete(f); }, tell() { heard.forEach((f) => f()); },
  /** at: when. end: a film or episode is playing, and it should stop when that does. Neither: off. */
  set(at, end) { this.at = at || 0; this.end = !!end; this.warned = false; clearInterval(tick); tick = at ? setInterval(() => this.look(), 1000) : 0; this.tell(); },
  look(now = Date.now()) { if (!this.at) return; if (now >= this.at) this.now(); else if (!this.warned && this.at - now <= 60e3) { this.warned = true; this.tell(); } },
  now() { this.set(0); this.asleep = true; this.tell(); }, wake() { this.asleep = false; this.tell(); },
  /** "28 min", "When this ends", or nothing. */
  left(now = Date.now()) { return this.end ? 'When this ends' : this.at ? `${Math.max(1, Math.ceil((this.at - now) / 6e4))} min` : ''; },
};
export const LENGTHS = [15, 30, 45, 60, 90, 120], minutes = (m) => m < 60 ? `${m} minutes` : m === 60 ? '1 hour' : m === 90 ? '1½ hours' : `${m / 60} hours`;
