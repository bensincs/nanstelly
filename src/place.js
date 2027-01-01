// Where the internet thinks this device is, so you can tell whether a VPN is working. Asked only when Settings shows it, and nothing about you is sent.
import { get } from './device.js';
const ASK = [['https://get.geojs.io/v1/ip/geo.json', (j) => ({ city: j.city, country: j.country, code: j.country_code, zone: j.timezone, ip: j.ip, by: j.organization_name })], ['https://ipwho.is/', (j) => ({ city: j.city, country: j.country, code: j.country_code, zone: j.timezone && j.timezone.id, ip: j.ip, by: j.connection && j.connection.org })]];
export async function whereabouts() {
  for (const [url, read] of window.FEEDS ? [[window.FEEDS + 'place.json', ASK[0][1]]] : ASK) try { const r = await Promise.race([get(url), new Promise((ok, no) => setTimeout(() => no(new Error('slow')), 9000))]); if (!r.ok) continue; const p = read(await r.json()); if (p.country) return p; } catch (e) { /* ask the next one */ }
  throw Object.assign(new Error('no answer'), { kind: 'place' });
}
const offset = (zone, t) => { try { const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(t).forEach((q) => { p[q.type] = +q.value; }); return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - t) / 6e4); } catch (e) { return null; } };
/** What that means. The device's own clock is the other clue: a VPN changes where you appear to be, but not the time zone the telly is set to. */
export function verdict(p, now = Date.now(), mine = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const there = p.zone && offset(p.zone, now), here = mine && offset(mine, now); if (there == null || here == null || !mine || /^UTC|^Etc/.test(mine)) return { vpn: null, says: 'If you use a VPN, this should be the country you picked in it.' };
  return Math.abs(there - here) > 5 ? { vpn: true, says: `A VPN looks to be on: your telly is set to ${mine.split('/').pop().replace(/_/g, ' ')} time.` } : { vpn: false, says: 'This matches your telly’s own clock. If you use a VPN, it is off, or set to a place with the same time.' };
}
