// Moves the highlight with a remote or arrow keys. Anything with class "f" can be landed on.
import { keyboard, lg, touched } from './device.js';
const back = [], keys = [];
/** The newest listener hears Back first. The app itself asks to go last, whatever order things appeared in. */
export const onBack = (f, last) => { if (last) back.unshift(f); else back.push(f); return () => back.splice(back.indexOf(f), 1); };
/** A screen can take keys before normal movement does. Return true to say it was handled. */
export const onKey = (f) => { keys.push(f); return () => keys.splice(keys.indexOf(f), 1); };
export function goBack() { for (let i = back.length - 1; i >= 0; i--) if (back[i]()) return true; return false; }
const layer = () => { const l = document.querySelectorAll('.layer'); return l[l.length - 1] || document.body; };
const shown = (e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed';
export function land(e) { if (!e) return false; e.focus({ preventScroll: true }); reveal(e); return true; }
export const landFirst = (sel = '.f') => land(Array.from(layer().querySelectorAll(sel)).find(shown));
function reveal(e) {
  for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
    if (p.classList.contains('rows')) { const q = e.closest('.shelf'); if (q) p.scrollTop = q.offsetTop; continue; }
    if (p.classList.contains('strip')) { p.scrollLeft += e.getBoundingClientRect().left - p.getBoundingClientRect().left - parseFloat(getComputedStyle(p).paddingLeft); continue; }
    const s = getComputedStyle(p), r = e.getBoundingClientRect(), b = p.getBoundingClientRect();
    if (/auto|scroll/.test(s.overflowY) && p.scrollHeight > p.clientHeight) { const m = Math.min(b.height * .22, 150); if (r.top < b.top + m) p.scrollTop -= b.top + m - r.top; else if (r.bottom > b.bottom - m) p.scrollTop += r.bottom - b.bottom + m; p.dispatchEvent(new Event('scroll')); }   // tell long lists now, not next frame, so held keys never outrun them
    if (/auto|scroll/.test(s.overflowX) && p.scrollWidth > p.clientWidth) { const m = b.width * .12; if (r.left < b.left + m) p.scrollLeft -= b.left + m - r.left; else if (r.right > b.right - m) p.scrollLeft += r.right - b.right + m; }
  }
}
/** Starts typing in a box: brings the keyboard up on a TV, where boxes are otherwise only landed on. */
export function edit(e) { e.readOnly = false; e.focus(); keyboard(); }
const lastIn = new WeakMap(); let inPage = null;
document.addEventListener('focusin', (e) => { const g = e.target.closest && e.target.closest('[data-group]'); if (g) lastIn.set(g, e.target); if (e.target.closest && e.target.closest('.page')) inPage = e.target; });
// In the guide, up and down keep to the same time of day however long the programmes are.
let when = null;
function timeline(from, line, dir) {
  const r = from.getBoundingClientRect(), all = Array.from(line.querySelectorAll('.f'));
  if (dir === 'left' || dir === 'right') { const to = all[all.indexOf(from) + (dir === 'left' ? -1 : 1)]; if (to) when = Math.max(to.getBoundingClientRect().left, all[0].getBoundingClientRect().left) + 4; else line.dispatchEvent(new CustomEvent('page', { bubbles: true, detail: { n: +line.dataset.line, dir, from: +from.dataset.from, to: +from.dataset.to } })); return to || from; }
  const next = line.parentElement.parentElement.querySelector(`[data-line="${+line.dataset.line + (dir === 'up' ? -1 : 1)}"]`); if (!next) return null;
  if (from.matches('.now') && next.querySelector('.now')) return next.querySelector('.now');
  if (when == null || when < r.left || when > r.right) when = r.left + 4;
  const there = Array.from(next.querySelectorAll('.f')); return there.find((e) => { const b = e.getBoundingClientRect(); return b.left <= when && b.right > when; }) || there[there.length - 1];
}
export function move(dir) {
  const from = document.activeElement;
  if (!from || !from.classList.contains('f') || !layer().contains(from)) return landFirst();
  const line = from.closest('[data-line]'), page = document.querySelector('.page'), menu = document.querySelector('.menu-bar [aria-current=true]');
  if (from.closest('.menu-bar') && dir === 'down') return land(inPage && inPage.isConnected && shown(inPage) ? inPage : page && page.querySelector('.f'));
  if (line) { const to = timeline(from, line, dir); if (to) return land(to); }
  if (dir === 'down' && from.matches('input')) { const form = from.closest('form'), l = form && Array.from(form.querySelectorAll('.f')); if (l) return land(l[l.indexOf(from) + 1]); const s = from.closest('.page') && from.closest('.page').querySelector('.strip .f'); if (s) return land(s); }   // a wide box leads to the start of the row, not its middle
  const group = from.closest('[data-group]'), side = dir === 'left' || dir === 'right';
  if (side && group && group.matches('.strip,.acts,.menu-bar')) { const l = Array.from(group.querySelectorAll('.f')), n = l.indexOf(from) + (dir === 'left' ? -1 : 1); if (l[n]) return land(l[n]); if (!group.matches('.pills')) return false; }   // along a row is simply the next one, without measuring the whole page
  const shelf = !side && from.closest('.rows>.shelf');
  if (shelf) for (let s = shelf; s = dir === 'up' ? s.previousElementSibling : s.nextElementSibling;) { const l = Array.from(s.querySelectorAll('.f')), at = from.getBoundingClientRect().left, far = (e) => Math.abs(e.getBoundingClientRect().left - at); if (l.length) return land(l.reduce((m, e) => { const d = far(e); return d < m[0] ? [d, e] : m; }, [Infinity])[1]); }   // the next row that has anything in it, in the same place
  const all = Array.from(layer().querySelectorAll('.f')).filter((e) => e !== from && shown(e)), a = from.getBoundingClientRect(); let best = null, low = Infinity;
  const inMenu = !!from.closest('.menu-bar');
  for (const e of all) {
    if (group && (inMenu || side && group.matches('.strip,.acts')) && e.closest('[data-group]') !== group) continue;   // sideways stays in the row
    if (!inMenu && e.closest('.menu-bar')) continue;   // the bar is only ever reached from the top of a page
    const r = e.getBoundingClientRect(); if (!r.width) continue;
    const ahead = dir === 'left' ? a.left - r.right : dir === 'right' ? r.left - a.right : dir === 'up' ? a.top - r.bottom : r.top - a.bottom; if (ahead < -Math.min(12, (side ? r.width : r.height) / 2)) continue;
    const off = side ? Math.max(0, r.top - a.bottom, a.top - r.bottom) : Math.max(0, r.left - a.right, a.left - r.right), mid = side ? Math.abs(r.top + r.height / 2 - a.top - a.height / 2) : from.closest('.strip') && e.closest('.strip') ? Math.abs(r.left - a.left) : Math.abs(r.left + r.width / 2 - a.left - a.width / 2);   // rows of tiles line up by their left edges
    const g = e.closest('[data-group]'), stranger = g !== group ? (side ? 0 : 4000) : 0;
    if (side && g === group && off > 0) continue;            // sideways never slips to another row of the same list
let near = 1; if (g && g !== group) { const q = g.getBoundingClientRect(); if (side ? q.top < a.bottom && q.bottom > a.top : q.left < a.right && q.right > a.left) near = .08; }   // a whole column or row counts as next to you, even where it is empty
    const score = Math.max(0, ahead) + (off * 3 + mid * (side ? .3 : .6)) * near + stranger; if (score < low) { low = score; best = e; }
  }
  if (!best && side && from.closest('.pills')) { const l = Array.from(from.closest('.pills').querySelectorAll('.f')); best = dir === 'left' ? l[l.length - 1] : l[0]; }   // a long row of tabs goes round
  if (!best && dir === 'up' && menu && page && page.contains(from)) best = menu;
  if (!best) return false;
  const keep = best.closest('[data-keep]'); if (keep && !side && keep !== group) best = keep.querySelector('[aria-current=true]') || best;   // menus are entered where you left them
  const row = best.closest('[data-line]'); if (row && !line) { best = row.querySelector('.now') || row.querySelector('.f'); when = null; }
  const g = best.closest('[data-group]');                    // walking into a list returns to where you were in it
  if (g && g !== group && side) { const was = lastIn.get(g), here = g.querySelector('[aria-current=true]'); if (was && was.isConnected && shown(was)) best = was; else if (here) best = here; }
  return land(best);
}
const DIRS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
// LG sends some buttons as numbers only.
const LG_KEYS = lg ? { 19: 'MediaPause', 415: 'MediaPlay', 10252: 'MediaPlayPause', 412: 'MediaRewind', 417: 'MediaFastForward', 33: 'PageUp', 34: 'PageDown' } : {};
let held = false, down = null;
export function press(k) { for (let i = keys.length - 1; i >= 0; i--) if (keys[i](k)) return true; return false; }
const typing = (e) => e && e.tagName === 'INPUT' && !e.readOnly;
document.addEventListener('keydown', (e) => {
  touched.at = Date.now();
  const el = document.activeElement, k = e.key === 'GoBack' || e.key === 'BrowserBack' || e.keyCode === 461 || e.key === 'Escape' ? 'back' : LG_KEYS[e.keyCode] || e.key;
  if (k === 'back') { e.preventDefault(); if (typing(el)) { el.readOnly = true; } else goBack(); return; }
  if (typing(el) && !['ArrowUp', 'ArrowDown', 'Enter'].includes(k)) return;
  if (k === 'Enter') {
    if (!el || !el.classList.contains('f')) { if (press('ok')) e.preventDefault(); return; }
    e.preventDefault(); if (el.tagName === 'INPUT') { if (e.repeat) return; if (el.readOnly) edit(el); else { el.readOnly = true; el.dispatchEvent(new CustomEvent('done', { bubbles: true })); } return; }
    if (!e.repeat) { down = el; held = false; } else if (!held && down === el) { held = true; el.dispatchEvent(new CustomEvent('hold', { bubbles: true })); }
    return;
  }
  if (DIRS[k]) { e.preventDefault(); if (!press(DIRS[k])) move(DIRS[k]); return; }
  if (k === 'MediaPlayPause' || k === 'MediaPlay' || k === 'MediaPause' || k === ' ') { if (press('playpause')) e.preventDefault(); }
  else if (k === 'MediaFastForward') wind('ff'); else if (k === 'MediaRewind') wind('rw');
  else if (/^\d$/.test(k)) press(k);
  else if (k === 'PageUp' || k === 'ChannelUp') press('ch+'); else if (k === 'PageDown' || k === 'ChannelDown') press('ch-');
});
document.addEventListener('keyup', (e) => { if (e.key === 'Enter' && down) { const el = down; down = null; if (!held && el === document.activeElement) el.click(); } });
// The shell sends keys the page never sees. "back" answers whether there was anywhere to go.
const wind = (k) => press(k) || press(k === 'ff' ? 'right' : 'left');   // films wind with the same keys as left and right
window.nanKey = (k) => (touched.at = Date.now(), k === 'ff' || k === 'rw' ? wind(k) : k === 'back' ? goBack() : k === 'menu' ? (document.activeElement && document.activeElement.dispatchEvent(new CustomEvent('hold', { bubbles: true })), true) : press(k));
// LG's Magic Remote is a pointer: whatever it is over is highlighted, and the wheel goes up and down.
if (lg) {
  let last = 0;
  document.addEventListener('mouseover', (e) => { const f = e.target.closest && e.target.closest('.f'); if (f && f !== document.activeElement && f.tagName !== 'INPUT' && layer().contains(f)) f.focus({ preventScroll: true }); });
  document.addEventListener('wheel', (e) => { e.preventDefault(); if (Date.now() - last < 110 || !e.deltaY) return; last = Date.now(); const d = e.deltaY < 0 ? 'up' : 'down'; if (!press(d)) move(d); }, { passive: false });
}
