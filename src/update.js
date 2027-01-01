// New versions. Once a day this asks GitHub what the latest release is. Nothing about you is sent, and nothing is installed until you say so.
import { get, updater } from './device.js';
import { settings } from './store.js';
const LATEST = 'https://api.github.com/repos/bensincs/nanstelly/releases/latest', DAY = 864e5, heard = new Set();
/** Is a newer than b? "0.10.0" is newer than "0.9.2". */
export const newer = (a, b) => { const [x, y] = [a, b].map((v) => String(v).replace(/^v/, '').split('.').map(Number)); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
/** What matters in GitHub's answer: { version, url, sum, notes }, or null if there is nothing to install in it. */
export function release(j) {
  const a = j && !j.draft && !j.prerelease && (j.assets || []).find((f) => f.name === 'nans-telly.apk'), sum = a && /^sha256:([0-9a-f]{64})$/.exec(a.digest || ''); if (!sum || !/^v?\d+\.\d+\.\d+$/.test(j.tag_name)) return null;
  return { version: j.tag_name.replace(/^v/, ''), url: a.browser_download_url, sum: sum[1], notes: String(j.body || '').split(/\r?\n/).filter((l) => /^[-*] /.test(l)).map((l) => l.slice(2).replace(/[*_`]/g, '').trim()).slice(0, 5) };
}
export const update = {
  found: null, state: '', done: 0, asking: false, tried: 0,   // state: fetching, installing, asking, blocked, stopped, failed
  hear(f) { heard.add(f); return () => heard.delete(f); }, tell() { heard.forEach((f) => f()); },
  /** Looks once a day, or whenever somebody asks. Says whether it could. */
  async check(now) {
    const s = settings.get(), had = this.found || s.found, t = Date.now(); if (this.asking) return true;
    if (!now) { if (s.noUpdates) return true; if (!this.found && had && newer(had.version, VERSION)) { this.found = had; this.tell(); } if (t - (s.checked || 0) < DAY || t - this.tried < DAY / 24) return true; } this.tried = t;
    this.asking = true; this.tell(); let ok = false;
    try { const r = await get(window.FEEDS ? window.FEEDS + 'release.json' : LATEST); if (r.ok) { const f = release(await r.json()); ok = true; this.found = f && newer(f.version, VERSION) ? f : null; settings.set({ checked: Date.now(), found: this.found }); } } catch (e) { /* tomorrow, then */ }
    this.asking = false; this.tell(); return ok;
  },
  /** Worth mentioning without being asked? Not if you said Later in the last three days. */
  due() { const s = settings.get(); return !!this.found && !s.noUpdates && !this.state && !(s.later && s.later.version === this.found.version && Date.now() - s.later.at < 3 * DAY); },
  later() { if (this.found) settings.set({ later: { version: this.found.version, at: Date.now() } }); },
  start() { if (!this.found || /^(fetching|installing)$/.test(this.state)) return; this.done = 0; this.state = updater.allowed() ? 'fetching' : 'blocked'; this.tell(); if (this.state === 'fetching') updater.start(this.found.url, this.found.sum); },
  clear() { if (!/^(fetching|installing)$/.test(this.state)) { this.state = ''; this.tell(); } },
};
window.nanUpdate = (e) => { update.state = e.state; update.done = e.done || 0; update.tell(); };
