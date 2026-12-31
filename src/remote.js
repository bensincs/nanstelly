// Moves the highlight with a remote or arrow keys. Anything with class "f" can be landed on.
import { keyboard } from './device.js';
const back = [], keys = [];
export const onBack = (f) => { back.push(f); return () => back.splice(back.indexOf(f), 1); };
/** A screen can take keys before normal movement does. Return true to say it was handled. */
export const onKey = (f) => { keys.push(f); return () => keys.splice(keys.indexOf(f), 1); };
export function goBack() { for (let i = back.length - 1; i >= 0; i--) if (back[i]()) return true; return false; }
const layer = () => { const l = document.querySelectorAll('.layer'); return l[l.length - 1] || document.body; };
const shown = (e) => e.offsetParent !== null || getComputedStyle(e).position === 'fixed';
export function land(e) { if (!e) return false; e.focus({ preventScroll: true }); reveal(e); return true; }
export const landFirst = (sel = '.f') => document.documentElement.classList.contains('tv') && land(Array.from(layer().querySelectorAll(sel)).find(shown));
function reveal(e) {
  for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
    const s = getComputedStyle(p), r = e.getBoundingClientRect(), b = p.getBoundingClientRect();
    if (/auto|scroll/.test(s.overflowY) && p.scrollHeight > p.clientHeight) { if (p.classList.contains('home') && r.bottom + p.scrollTop < b.bottom) { p.scrollTop = 0; continue; } const m = Math.min(b.height * .22, 150); if (r.top < b.top + m) p.scrollTop -= b.top + m - r.top; else if (r.bottom > b.bottom - m) p.scrollTop += r.bottom - b.bottom + m; p.dispatchEvent(new Event('scroll')); }   // tell long lists now, not next frame, so held keys never outrun them
    if (/auto|scroll/.test(s.overflowX) && p.scrollWidth > p.clientWidth) { const m = b.width * .12; if (r.left < b.left + m) p.scrollLeft -= b.left + m - r.left; else if (r.right > b.right - m) p.scrollLeft += r.right - b.right + m; }
  }
}
/** Starts typing in a box: brings the keyboard up on a TV, where boxes are otherwise only landed on. */
export function edit(e) { e.readOnly = false; e.focus(); keyboard(); }
const lastIn = new WeakMap();
document.addEventListener('focusin', (e) => { const g = e.target.closest && e.target.closest('[data-group]'); if (g) lastIn.set(g, e.target); });
export function move(dir) {
  const from = document.activeElement, all = Array.from(layer().querySelectorAll('.f')).filter((e) => e !== from && shown(e));
  if (!from || !from.classList.contains('f') || !layer().contains(from)) return landFirst();
  const a = from.getBoundingClientRect(), group = from.closest('[data-group]'), side = dir === 'left' || dir === 'right'; let best = null, low = Infinity;
  for (const e of all) {
    const r = e.getBoundingClientRect(); if (!r.width) continue;
    const ahead = dir === 'left' ? a.left - r.right : dir === 'right' ? r.left - a.right : dir === 'up' ? a.top - r.bottom : r.top - a.bottom; if (ahead < -Math.min(12, (side ? r.width : r.height) / 2)) continue;
    const off = side ? Math.max(0, r.top - a.bottom, a.top - r.bottom) : Math.max(0, r.left - a.right, a.left - r.right), mid = side ? Math.abs(r.top + r.height / 2 - a.top - a.height / 2) : Math.abs(r.left + r.width / 2 - a.left - a.width / 2);
    const g = e.closest('[data-group]'), stranger = g !== group ? (side ? 0 : 4000) : 0;
    if (side && g === group && off > 0) continue;            // sideways never slips to another row of the same list
    let far = off * 3; if (g && g !== group) { const q = g.getBoundingClientRect(); if (side ? q.top < a.bottom && q.bottom > a.top : q.left < a.right && q.right > a.left) far = off * .01; }   // a whole column or row counts as next to you, even where it is empty
    const score = Math.max(0, ahead) + far + mid * (far < off ? .01 : side ? .3 : .6) + stranger; if (score < low) { low = score; best = e; }
  }
  if (!best) return false;
  const g = best.closest('[data-group]');                    // walking into a list returns to where you were in it
  if (g && g !== group && side) { const was = lastIn.get(g), here = g.querySelector('[aria-current=true]'); if (was && was.isConnected && shown(was)) best = was; else if (here) best = here; }
  return land(best);
}
const DIRS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
let held = false, down = null;
export function press(k) { for (let i = keys.length - 1; i >= 0; i--) if (keys[i](k)) return true; return false; }
const typing = (e) => e && e.tagName === 'INPUT' && !e.readOnly;
document.addEventListener('keydown', (e) => {
  const el = document.activeElement, k = e.key === 'GoBack' || e.key === 'BrowserBack' || e.keyCode === 461 || e.key === 'Escape' ? 'back' : e.key;
  if (k === 'back') { e.preventDefault(); if (typing(el)) { el.readOnly = document.documentElement.classList.contains('tv'); } else goBack(); return; }
  if (typing(el) && !['ArrowUp', 'ArrowDown', 'Enter'].includes(k)) return;
  if (k === 'Enter') {
    if (!el || !el.classList.contains('f')) { if (press('ok')) e.preventDefault(); return; }
    e.preventDefault(); if (el.tagName === 'INPUT') { if (e.repeat) return; if (el.readOnly) edit(el); else { el.readOnly = document.documentElement.classList.contains('tv'); el.dispatchEvent(new CustomEvent('done', { bubbles: true })); } return; }
    if (!e.repeat) { down = el; held = false; } else if (!held && down === el) { held = true; el.dispatchEvent(new CustomEvent('hold', { bubbles: true })); }
    return;
  }
  if (DIRS[k]) { e.preventDefault(); if (!press(DIRS[k])) move(DIRS[k]); return; }
  if (k === 'MediaPlayPause' || k === 'MediaPlay' || k === 'MediaPause' || k === ' ') { if (press('playpause')) e.preventDefault(); }
  else if (k === 'PageUp' || k === 'ChannelUp') press('ch+'); else if (k === 'PageDown' || k === 'ChannelDown') press('ch-');
});
document.addEventListener('keyup', (e) => { if (e.key === 'Enter' && down) { const el = down; down = null; if (!held && el === document.activeElement) el.click(); } });
// The shell sends keys the page never sees. "back" answers whether there was anywhere to go.
window.nanKey = (k) => k === 'back' ? goBack() : k === 'menu' ? (document.activeElement && document.activeElement.dispatchEvent(new CustomEvent('hold', { bubbles: true })), true) : press(k);
