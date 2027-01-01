// The TV guide: channels down the side, time along the top, two days ahead.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Bar, Icon, Logo, Long, Notice, Spinner, clock, day, onAir, only, useBook, useGuide, useHold, useLoad, useNow, useStore } from './ui.jsx';
import { book, groups, line, rawChannels, topic, TOPICS, zones } from './service.js';
import { due, hidden, loved, settings } from './store.js';
import { land, landFirst, onBack, onKey } from './remote.js';
import { Window, useTv } from './telly.jsx';
const HALF = 30 * 60e3, SPAN = 4 * HALF, MAX = 46 * 2 * HALF, half = (t) => Math.floor(t / HALF) * HALF;
/** Programmes for this stretch of time, with the gaps filled so every channel can be landed on. */
function blocks(g, a, b) {
  const out = []; let t = a; if (g) for (const p of g) { if (p.to <= t || p.from >= b) continue; if (p.from > t + 60e3 && (out.length || p.from > Date.now())) out.push({ from: t, to: p.from, none: true }); out.push(p); t = p.to; }
  if (t < b) out.push({ from: t, to: b, none: true, wait: !g }); return out;
}
const Line = only(({ item, n, num, playing, from, first, liked, bells, look, watch, more }) => {
  const g = useGuide(item), hold = useHold(() => more(item, onAir(g), n)), row = useRef(), t = Date.now(), end = from + SPAN, bs = blocks(g, from, end);
  const show = (p) => look({ item, p }); const mark = g ? g.length + '/' + (g[0] ? g[0].from : 0) : '';
  useEffect(() => { const e = document.activeElement; if (row.current.contains(e) && e.dataset.from) show(bs.find((p) => p.from === +e.dataset.from) || bs[0]); }, [mark, from]);
  return <div class={'line' + (playing ? ' playing' : '')} ref={hold} data-line={n} data-first={first ? 1 : 0} data-name={item.name}><div class="chan" onClick={() => watch(n)}><span class="num">{num}</span><Logo item={item} /><b>{item.name}</b>{liked && <Icon n="check" />}</div>
    <div class="when" ref={row}>{bs.map((p, i) => { const a = i ? Math.max(0, (p.from - from) / SPAN * 100) : 0, b = Math.min(100, (p.to - from) / SPAN * 100), now = p.from <= t && p.to > t, f = ((t - from) / SPAN * 100 - a) / (b - a); return <button key={i ? p.from : 'first'} class={'f prog' + (now ? ' now' : '') + (p.none ? ' none' : '') + (p.from < from ? ' cut' : '')} data-from={p.from} data-to={p.to} style={{ left: a + '%', width: `calc(${b - a}% - .22rem)` }} aria-label={`${item.name}: ${p.none ? 'no listing' : p.title + ', ' + clock(p.from)}`} onFocus={() => show(p)} onClick={() => p.none || p.from <= Date.now() ? watch(n) : more(item, p, n)}>{now && f >= 0 && f <= 1 && <i style={{ left: `calc(${f * 100}% + ${f * .22}rem)` }} />}{p.from > t && !p.none && bells.includes('/' + p.from) && <Icon n="bell" />}<span><b>{b - a < 4 ? '' : p.none ? p.wait ? '' : item.event ? '' : item.listed ? 'No listing' : 'No listings available' : p.title}</b>{!p.none && b - a > 14 && <small>{clock(p.from)}{p.sub && ` · ${p.sub}`}</small>}</span></button>; })}</div></div>;
}, ['item', 'n', 'num', 'playing', 'from', 'first', 'liked', 'bells', 'minute']);
function Info({ first, tell, of }) {
  const t = useNow(), [got, set] = useState(null); tell.current = set; const at = got && got.of === of ? got : null, i = at ? at.item : first, g = useGuide(at ? null : first), p = at ? !at.p.none ? at.p : null : onAir(g, t), live = p && p.from <= t && p.to > t;
  return <header class="info"><div><h1>{p ? p.soon || p.title : i.name}</h1><p class="facts"><span>{i.num} {i.name}</span>{p ? <><span>{p.soon ? p.about.replace(/\.$/, '') : p.always ? 'On all day' : `${live ? 'On now' : day(p.from)}, ${clock(p.from)} – ${clock(p.to)}`}</span>{p.cat && !p.always && !p.soon && <span>{p.cat}</span>}</> : at && !at.p.wait ? <span>No listing for this time</span> : null}</p>{live && !p.always && !p.soon && <Bar from={p.from} to={p.to} at={t} />}<p class="plot">{p && (p.sub ? p.sub + '. ' : '') + (p.soon ? '' : p.about)}</p></div></header>;
}
function Grid({ items, group, watch, more, watched, playing }) {
  const t = useNow(), base = half(t), [off, shift] = useState(0), from = base + off, look = useRef(() => {}), box = useRef(), go = useRef(), st = useRef(), act = useRef({}), can = useRef({ look: (v) => look.current(Object.assign(v, { of: act.current.group })), watch: (n) => act.current.watch(n), more: (c, r, n) => act.current.more(c, r, () => act.current.watch(n)) }).current; act.current = { group, watch, more }; st.current = { off, base, from, count: items.length }; useStore();
  useEffect(() => { const e = box.current, f = (x) => { const d = x.detail, c = st.current, to = d.dir === 'right' ? d.to + 1 : d.from - 1, want = Math.max(0, Math.min(MAX, half(to) - c.base - (d.dir === 'right' ? HALF : SPAN - HALF * 2))); if (d.dir === 'left' && c.off === 0 || want === c.off) return; go.current = { n: d.n, to: Math.max(to, c.base + 1) }; shift(want); }; e.addEventListener('page', f); return () => e.removeEventListener('page', f); }, []);
  useLayoutEffect(() => { const w = go.current; go.current = null; if (!w) return; const all = Array.from(box.current.querySelectorAll(`[data-line="${w.n}"] .f`)); land(all.find((e) => +e.dataset.from <= w.to && +e.dataset.to > w.to) || all[0]); }, [off]);
  useEffect(() => onBack(() => { if (!box.current.contains(document.activeElement) || document.querySelector('.layer') || !st.current.off) return false; const l = document.activeElement.closest('[data-line]'); go.current = { n: l ? +l.dataset.line : 0, to: Date.now() }; shift(0); return true; }), []);
  // Fast-forward and rewind go a day at a time, channel up and down go a page, and play comes back to now.
  useEffect(() => onKey((k) => {
    const e = document.activeElement, l = e && box.current.contains(e) && e.closest('[data-line]'), c = st.current; if (!l || document.querySelector('.layer') || !/^(ff|rw|ch\+|ch-|playpause)$/.test(k)) return false; const n = +l.dataset.line;
    if (/^ch/.test(k)) { const v = box.current.querySelector('.long'), to = Math.max(0, Math.min(c.count - 1, n + (k === 'ch+' ? -8 : 8))), h = l.parentElement.offsetHeight; v.scrollTop = Math.max(0, to * h - v.clientHeight / 3); v.dispatchEvent(new Event('scroll')); setTimeout(() => { const q = box.current.querySelector(`[data-line="${to}"]`); if (q) land(q.querySelector('.now') || q.querySelector('.f')); }, 40); return true; }
    const want = k === 'playpause' ? 0 : Math.max(0, Math.min(MAX, c.off + (k === 'ff' ? 48 : -48) * HALF)); if (want === c.off) return true; go.current = { n, to: want ? Math.max(c.base + want + 6e4, (k === 'ff' ? c.from + 48 * HALF : c.from - 48 * HALF) + 6e4) : Date.now() }; shift(want); return true;
  }), []);
  useEffect(() => { shift(0); }, [group]);
  const bells = due.all(), minute = Math.floor(t / 6e4);
  const line0 = (t - from) / SPAN * 100;
  return <div class="grid" ref={box}><Info first={items[Math.max(0, watched || 0)] || items[0]} tell={look} of={group} />
    <div class="times"><b>{day(from)}</b><div class="when">{[0, 1, 2, 3].map((n) => <span key={n} style={{ left: n * 25 + '%' }}>{clock(from + n * HALF)}</span>)}{line0 >= 0 && line0 <= 100 && <i style={{ left: line0 + '%' }} />}</div></div>
    <Long items={items} height={2.95} label="Channels" at={watched} top={group}>{(q, n) => <Line item={q} n={n} num={q.num} playing={q.key === playing} from={from} first={!off} liked={loved.has(q)} bells={bells.length ? bells.filter((d) => d.item.key === q.key).map((d) => '/' + d.p.from).join() : ''} minute={minute} {...can} />}</Long></div>;
}
/** From another country, the main guide only takes its actual channels. The rest (local stations, single-show loops) have a tab to themselves. */
const numbers = new Map();   // a channel's number in All channels is its number everywhere
const pickOut = (all, now) => { const off = new Set(hidden.all().map((c) => c.key)), l = off.size ? all.filter((c) => !off.has(c.key)) : all; const m = /^(in|more|local):(.*)/.exec(now), good = (c) => c.listed || c.proper, part = (c) => good(c) ? 'in' : c.call ? 'local' : 'more', name = (c) => c.name.replace(/^(the|a) /i, ''), sure = (c) => c.event && (c.event.at || c.event.live), slot = (c) => !c.event && /(PPV|EVENTS?|\d)$/i.test(c.name), keep = /^topic:|^ppv$/.test(now) ? l.filter(sure).concat(l.filter((c) => !c.event && c.listed), l.filter((c) => c.event && !sure(c)), l.filter((c) => !c.event && !c.listed && !slot(c)), l.filter((c) => !c.listed && slot(c))) : now === 'radio' ? l.filter((c) => c.radio) : l.filter((c) => c.radio && !m || now === 'all' && /^BBC Red Button/.test(c.name) ? false : m ? c.zone === m[2] && part(c) === m[1] : !c.zone || good(c)); const town = (c) => c.name.replace(/^\S+( \d+)? /, ''); if (now === 'sports') { const other = (c) => !/sport|golf|racing|tennis|cricket|rugby|ufc|wwe|fight|espn|nfl|nba|nhl|mlb|eurosport|setanta|dazn|lfc|mutv|chelsea/i.test(c.name) && c.listed; keep.sort((a, b) => other(a) - other(b)); } if (/^local:/.test(now)) keep.sort((a, b) => town(a).localeCompare(town(b), 'en', { numeric: true })); if (/^24\/7|^more:|^streaming/.test(now)) keep.sort((a, b) => name(a).localeCompare(name(b), 'en', { numeric: true })); if (now === 'all') { numbers.clear(); keep.forEach((c, n) => numbers.set(c.key, n + 1)); } const known = keep.some((c) => numbers.has(c.key)); return keep.map((c, n) => Object.assign(c, { num: known ? numbers.get(c.key) || '' : n + 1 })); };
/** What a tab of the guide has in it, before it is tidied. */
const inside = (now, gs) => /^topic:/.test(now) ? topic(now.slice(6), gs) : rawChannels(['all', 'radio'].includes(now) || /^(in|more|local):/.test(now) ? gs.filter((g) => !g.loop) : gs.filter((g) => g.id === now));
const liked = () => loved.all().filter((i) => i.kind === 'live').map((c, q) => Object.assign({}, c, { num: numbers.get(c.key) || q + 1 }));
/** The same lists for the phone, whatever the TV is showing. */
export async function listFor(tab) { if (tab === 'loved') return liked(); const gs = await groups('live'), many = !(settings.get().regions || []).length, now = many && tab === 'all' ? gs[0] && gs[0].id : tab; return now ? pickOut(line(await inside(now, gs)), now) : []; }
export const tabsFor = (gs) => rows(gs, !(settings.get().regions || []).length).reduce((a, g) => a.concat(g.subs ? g.subs.map((s, n) => ({ id: s.id, name: n ? s.name : g.name, sub: n > 0 })) : { id: g.id, name: g.name }), []);
/** The main list, whichever tab the guide was left on: what Search looks through. */
export function useMain(ch) {
  const v = useBook(), gs = ch && !ch.many && ch.gs.data, l = useLoad(() => gs ? rawChannels(gs.filter((g) => !g.loop)) : [], [gs]);
  return useMemo(() => ch && ch.many ? ch.items || [] : l.data && l.data.length ? pickOut(line(l.data), 'all') : [], [l.data, v, ch && ch.many && ch.items]);
}
export function useChannels(on) {
  useStore(); const v = useBook(), s = settings.get(), k = JSON.stringify([on, s.regions, s.hideAdult, s.unlabelled]), gs = useLoad(() => on ? groups('live') : new Promise(() => {}), [k]), [pick, set] = useState('all'), n = loved.all().filter((i) => i.kind === 'live').length, less = hidden.all().length;
  const many = gs.data && !(s.regions || []).length, now = !gs.data ? null : pick === 'all' && many || !['all', 'loved', 'radio'].includes(pick) && !/^(in|more|local|topic):/.test(pick) && !gs.data.some((g) => g.id === pick) ? many ? gs.data[0] && gs.data[0].id : 'all' : pick, raw = useLoad(() => !now ? new Promise(() => {}) : now === 'loved' ? [] : inside(now, gs.data), [/^(in|more|local):|^radio$/.test(now) ? 'all' : now, gs.data]);
  useEffect(() => { if (/^more:|^streaming|^24\/7 shows/.test(now || '')) book.streaming(); }, [now, book.state]);
  const items = useMemo(() => now === 'loved' ? liked() : raw.data ? pickOut(line(raw.data), now) : null, [raw.data, v, now, now === 'loved' && n, less]);   // channels with listings first, everything else after them
  return { gs, many, now, pick: set, items, raw };
}
/** The tabs: a short row of kinds, and for the big ones a second row to choose from. */
function rows(gs, many) {
  if (!gs || !gs.length) return []; const plain = gs.filter((q) => !q.loop && !q.extra), one = (q) => ({ id: q.id, name: q.name }), loops = gs.filter((q) => /^24\/7/.test(q.name)), pick = (n) => gs.filter((q) => q.loop && q.name === n), topics = Object.keys(TOPICS).filter((k) => gs.some((e) => e.raws.some((r) => TOPICS[k].has.test(r)))).map((k) => ({ id: 'topic:' + k, name: TOPICS[k].name }));
  if (many) return [{ id: 'loved', name: 'Favourites' }, ...gs.map(one)]; const kin = (g, subs) => subs.length > 1 ? Object.assign({}, g, { id: 'top:' + g.id, subs }) : g;
  return [{ id: 'all', name: 'All channels' }, { id: 'loved', name: 'Favourites' }, ...plain.reduce((a, q) => a.concat(q.name === 'Sports' ? [kin(one(q), [{ id: q.id, name: 'All sport' }, ...topics]), ...pick('PPV').map(one)] : one(q)), []), ...(plain.some((q) => q.name === 'Sports') ? [] : pick('PPV').map(one)),
    ...zones().map((z) => kin({ id: 'in:' + z.id, name: z.name }, [{ id: 'in:' + z.id, name: 'Main channels' }, ...(z.id === 'US' ? [{ id: 'local:US', name: 'Local stations' }] : []), { id: 'more:' + z.id, name: 'Everything else' }])), ...(many ? [] : [{ id: 'radio', name: 'Radio' }]), ...pick('Streaming').map(one), ...(loops.length ? [kin({ id: loops[0].id, name: '24/7' }, loops.map((q) => ({ id: q.id, name: q.name.replace('24/7 ', '').replace(/^s/, 'S') })))] : [])];
}
export function Guide({ ch, watch, more, go }) {
  const { gs, many, now, items, raw } = ch, first = useRef(true), t = useTv(), here = items ? items.findIndex((i) => t.item && i.key === t.item.key) : -1, [start, at] = useState(null), tabs = useMemo(() => rows(gs.data, many), [gs.data, many]), top = tabs.find((g) => g.id === now || g.subs && g.subs.some((q) => q.id === now)); useBook();
  useEffect(() => { if (first.current && items) { first.current = false; at(here >= 0 ? here : 0); setTimeout(() => { if (!document.activeElement || !document.activeElement.closest('.grid,.pills,.menu-bar')) landFirst('.grid [data-watched] .now') || landFirst('.grid [data-watched] .f') || landFirst('.grid .f') || landFirst('.pills .f'); }, 30); } }, [!!items]);
  const bad = gs.trouble ? <Notice kind={gs.trouble} again={gs.again} /> : gs.data && !gs.data.length ? <Notice kind="region" again={() => go('settings')} label="Open Settings" /> : raw.trouble ? <Notice kind={raw.trouble} again={raw.again} /> : !items ? <Spinner>Loading channels</Spinner> : !items.length ? <Notice kind={now === 'loved' ? 'loved' : 'empty'} /> : null;
  return <div class={'page guide' + (top && top.subs ? ' two' : '')}><Window open={() => watch()} />{listing()}
    {tabs.length > 0 && <div class="pills strip" data-group data-keep>{tabs.map((g) => <button key={g.id} class="f pill" aria-current={g === top} onClick={() => { at(null); ch.pick(g.subs ? g.subs[0].id : g.id); }}>{g.name}</button>)}</div>}
    {top && top.subs && <div class="pills strip sub" data-group data-keep key={top.id}>{top.subs.map((g) => <button key={g.id} class="f pill" aria-current={now === g.id} onClick={() => { at(null); ch.pick(g.id); }}>{g.name}</button>)}</div>}
    {bad ? <div class="under">{bad}</div> : <Grid items={items} group={now} watch={(n) => watch(items, n)} more={more} watched={start} playing={t.item && t.item.key} />}</div>;
}
const listing = () => book.state === 'loading' && !book.index.size ? <p class="note" role="status"><i class="spin" />Downloading TV listings</p> : null;
