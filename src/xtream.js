// Talks to an Xtream login. Nothing here knows about any particular provider.
export class Trouble extends Error { constructor(kind) { super(kind); this.kind = kind; } }   // login | expired | network | server

/** Turns whatever people paste (address, address:port, or a whole get.php link) into a login. */
export function readLogin({ server = '', user = '', pass = '' }) {
  let s = server.trim(); if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
  let u; try { u = new URL(s); } catch (e) { return null; }
  user = user.trim() || u.searchParams.get('username') || ''; pass = pass.trim() || u.searchParams.get('password') || '';
  const path = u.pathname.replace(/\/(get|player_api|xmltv|panel_api)\.php$/i, '').replace(/\/+$/, '');
  return { server: u.protocol + '//' + u.host + path, user, pass };
}

const list = (v) => Array.isArray(v) ? v.filter(Boolean) : v && typeof v === 'object' ? Object.values(v).filter((x) => x && typeof x === 'object') : [];
// Text saved in the wrong alphabet somewhere along the way: "New Yearâ€™s" for "New Year’s". Turned back into bytes and read again; anything that does not come out clean is left alone.
const ODD = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ', ODD_BYTES = [128, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 142, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 158, 159], byte = (c) => { const n = ODD.indexOf(c); return n < 0 ? c.charCodeAt(0) : ODD_BYTES[n]; };
export const mended = (s) => !/[ÂÃâð][\u0080-\u00bf€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/.test(s) ? s : s.replace(/[\u0080-\u00ff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]+/g, (run) => { const b = Array.from(run, byte); try { return b.some((n) => n > 255) ? run : new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(b)); } catch (e) { return run; } });
const text = (v) => v == null ? '' : mended(String(v)).trim();
const number = (v) => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
const picture = (v) => /^https?:\/\//i.test(text(v)) ? text(v) : '';
/** Some providers put minutes, or nothing, where seconds should be. The written-out length is the one to trust. */
const seconds = (i) => { const m = /^(\d+):(\d\d):(\d\d)$/.exec(text(i.duration)), s = m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0; return s || number(i.duration_secs); };
export function unbase64(v) {
  try { return decodeURIComponent(Array.from(atob(text(v)), (c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('')); } catch (e) { return text(v); }
}
export const adult = (name) => /\b(xxx|adults?|porn\w*|erotic\w*)\b|18\s*\+|\+\s*18/i.test(name);

// One shape for everything on screen: { kind, id, name, icon, cat, ... }
export const shape = {
  live: (x) => ({ kind: 'live', id: text(x.stream_id), name: text(x.name), icon: picture(x.stream_icon), cat: text(x.category_id), epg: text(x.epg_channel_id), type: text(x.stream_type).toLowerCase() }),
  film: (x) => ({ kind: 'film', id: text(x.stream_id), name: text(x.name), icon: picture(x.stream_icon), cat: text(x.category_id), ext: text(x.container_extension) || 'mp4', rating: number(x.rating) }),
  series: (x) => ({ kind: 'series', id: text(x.series_id), name: text(x.name), icon: picture(x.cover), cat: text(x.category_id), rating: number(x.rating), plot: text(x.plot) }),
};
const ACTIONS = { live: ['get_live_categories', 'get_live_streams'], film: ['get_vod_categories', 'get_vod_streams'], series: ['get_series_categories', 'get_series'] };

/** Pulls whole {...} objects out of a JSON array as it arrives, so a list of 100,000 films never sits in memory at once. */
export function objectReader(each) {
  let depth = 0, quoted = false, escaped = false, buf = '', start = -1;
  return (chunk) => {
    const from = buf.length; buf += chunk;
    for (let i = from; i < buf.length; i++) {
      const c = buf.charCodeAt(i);
      if (quoted) { if (escaped) escaped = false; else if (c === 92) escaped = true; else if (c === 34) quoted = false; continue; }
      if (c === 34) quoted = true;
      else if (c === 123) { if (depth++ === 0) start = i; }
      else if (c === 125 && --depth === 0) { try { each(JSON.parse(buf.slice(start, i + 1))); } catch (e) { /* one bad entry is not worth losing the rest */ } start = -1; }
    }
    if (start > 0) { buf = buf.slice(start); start = 0; } else if (start < 0) buf = '';
  };
}

export function connect(login, get, quiet = async () => {}, pause = 1200) {
  const q = encodeURIComponent, base = `${login.server}/player_api.php?username=${q(login.user)}&password=${q(login.pass)}`;
  const memory = new Map(), guides = new Map(), shelves = new Map(); let rest = Date.now(); const ease = async () => { if (Date.now() - rest > 10) { await new Promise((r) => setTimeout(r, 0)); await quiet(); rest = Date.now(); } };
  const known = (id) => { const g = guides.get(id); return g && Date.now() - g.at < 5 * 60e3 ? g.value.filter((p) => p.to > Date.now()) : null; };
  // A few questions at a time. Some providers answer a crowd with empty lists, or by refusing the login, rather than saying they are busy.
  let asking = 0; const queue = [], turn = () => new Promise((ok) => { const go = () => { asking++; ok(); }; if (asking < 3) go(); else queue.push(go); }), done = () => { asking--; const n = queue.shift(); if (n) n(); };
  async function ask(params, keep) { await turn(); try { return await put(params, keep); } finally { done(); } }
  /** A list that should have something in it. An empty answer is asked about again before it is believed, and is never remembered. */
  async function lists(params) { for (let n = 0; ; n++) { const v = await ask(params), refused = v && !Array.isArray(v) && v.user_info, l = refused ? [] : list(v); if (l.length) return l; memory.delete(params); if (n > 1) { if (refused) throw new Trouble('server'); return l; } await new Promise((r) => setTimeout(r, pause * (n + 1))); } }
  async function put(params, keep = 10 * 60e3) {
    const had = memory.get(params); if (had && Date.now() - had.at < keep) return had.value;
    let r; try { r = await get(base + params); } catch (e) { throw new Trouble('network'); }
    if (r.status === 401 || r.status === 403) throw new Trouble('login');
    if (!r.ok) throw new Trouble('server');
    let value; try { value = await r.json(); } catch (e) { throw new Trouble('server'); }
    if (!keep) return value;
    if (memory.size > 40) memory.delete(memory.keys().next().value);
    memory.set(params, { at: Date.now(), value }); return value;
  }
  const stream = (kind, id, ext) => `${login.server}/${kind}/${q(login.user)}/${q(login.pass)}/${id}.${ext}`;
  return {
    login,
    async account() {
      const i = (await ask('', 0) || {}).user_info;
      if (!i || String(i.auth) === '0') throw new Trouble('login');
      const status = text(i.status).toLowerCase(), ends = number(i.exp_date) * 1000;
      if (status === 'expired' || (ends && ends < Date.now())) throw new Trouble('expired');
      if (status && !['active', 'trial'].includes(status)) throw new Trouble('login');
      return { ends, screens: number(i.max_connections), trial: String(i.is_trial) === '1' };
    },
    async categories(kind) { return (await lists(`&action=${ACTIONS[kind][0]}`)).map((c) => ({ id: text(c.category_id), name: text(c.category_name) || 'Odds and ends' })); },
    async items(kind, cat) { return (await lists(`&action=${ACTIONS[kind][1]}&category_id=${q(cat)}`)).map(shape[kind]).filter((x) => x.id && x.name); },
    /** Everything in these groups, from one pass over the whole list. */
    async pick(kind, cats) {
      let r; try { r = await get(`${base}&action=${ACTIONS[kind][1]}`, { slow: true }); } catch (e) { throw new Trouble('network'); } if (!r.ok) throw new Trouble('server');
      const out = [], read = objectReader((raw) => { if (cats.has(text(raw.category_id))) out.push(shape[kind](raw)); }); if (r.body && r.body.getReader) { const b = r.body.getReader(), d = new TextDecoder(); for (;;) { const { done, value } = await b.read(); if (done) break; read(d.decode(value, { stream: true })); } } else read(await r.text()); return out;
    },
    /** The provider's whole list of one kind, which can be tens of megabytes. Read once and kept small, without the groups in skip: { low, at }, where low is every name in small letters and at(n) the rest. */
    whole(kind, skip) {
      const key = kind + Array.from(skip).join(), had = shelves.get(key); if (had && (had.busy || Date.now() - had.when < 6 * 3600e3)) return had.list;
      const low = [], rows = [], take = objectReader((raw) => { const i = shape[kind](raw); if (!i.id || !i.name || skip.has(i.cat)) return; low.push(i.name.toLowerCase()); rows.push([i.id, i.cat, i.ext || '', i.rating || '', i.icon, i.epg || '', i.type || '', i.name].join('\t')); });
      const at = (n) => { const [id, cat, ext, rating, icon, epg, type, name] = rows[n].split('\t'); return { kind, id, name, icon, cat, ext: kind === 'film' ? ext : undefined, rating: number(rating), epg, type }; };
      const list = (async () => {
        let r; try { r = await get(`${base}&action=${ACTIONS[kind][1]}`, { slow: true }); } catch (e) { throw new Trouble('network'); } if (!r.ok) throw new Trouble('server');
        if (r.body && r.body.getReader) { const b = r.body.getReader(), d = new TextDecoder(); for (;;) { const { done, value } = await b.read(); if (done) break; for (let n = 0; n < value.length; n += 65536) { take(d.decode(value.subarray(n, n + 65536), { stream: true })); await ease(); } } } else take(await r.text());
        shelf.busy = false; shelf.when = Date.now(); return { low, at };
      })(); const shelf = { list, busy: true, when: 0 }; for (const k of shelves.keys()) if (k.startsWith(kind)) shelves.delete(k); shelves.set(key, shelf); list.catch(() => shelves.delete(key)); return list;
    },
    /** Finds names in the whole list. */
    async search(kind, words, skip, limit = 60, stop) {
      const terms = words.toLowerCase().split(/\s+/).filter(Boolean), all = await this.whole(kind, skip), found = []; if (stop && stop()) return [];
      for (let n = 0; n < all.low.length; n++) if (terms.every((t) => all.low[n].includes(t))) found.push(Object.assign(all.at(n), { exact: all.low[n].startsWith(terms[0]) ? 0 : 1 }));
      return found.sort((a, b) => a.exact - b.exact || a.name.length - b.name.length).slice(0, limit);
    },
    /** The guide for a channel if we already have it, without asking. */
    known,
    async guide(id) {
      const had = known(id); if (had) return had;
      const d = await ask(`&action=get_short_epg&stream_id=${q(id)}&limit=30`, 0);
      const value = list(d && d.epg_listings).map((p) => ({ title: unbase64(p.title), about: unbase64(p.description), from: number(p.start_timestamp) * 1000, to: number(p.stop_timestamp) * 1000 }))
        .filter((p) => p.title && p.to > Date.now()).sort((a, b) => a.from - b.from);
      if (guides.size > 600) guides.delete(guides.keys().next().value);
      guides.set(id, { at: Date.now(), value }); return value;
    },
    async film(id) {
      const i = ((await ask(`&action=get_vod_info&vod_id=${q(id)}`)) || {}).info || {};
      return { plot: text(i.plot || i.description), cast: text(i.cast || i.actors), genre: text(i.genre), year: text(i.releasedate || i.release_date).slice(0, 4), length: seconds(i), icon: picture(i.movie_image || i.cover_big), back: picture(list(i.backdrop_path)[0] || (Array.isArray(i.backdrop_path) ? i.backdrop_path[0] : i.backdrop_path)) };
    },
    async series(id) {
      const d = (await ask(`&action=get_series_info&series_id=${q(id)}`)) || {}, i = d.info || {}, seasons = [];
      const groups = Array.isArray(d.episodes) ? d.episodes : Object.values(d.episodes || {});
      for (const g of groups) for (const e of list(g)) {
        const n = number(e.season) || 1; let s = seasons.find((x) => x.n === n); if (!s) seasons.push(s = { n, episodes: [] });
        const info = Array.isArray(e.info) ? {} : e.info || {};
        s.episodes.push({ kind: 'episode', id: text(e.id), n: number(e.episode_num), season: n, name: text(e.title) || `Episode ${e.episode_num}`, ext: text(e.container_extension) || 'mp4', plot: text(info.plot), icon: picture(info.movie_image), length: seconds(info) });
      }
      seasons.sort((a, b) => a.n - b.n); seasons.forEach((s) => s.episodes.sort((a, b) => a.n - b.n));
      const back = Array.isArray(i.backdrop_path) ? i.backdrop_path[0] : i.backdrop_path;
      return { plot: text(i.plot), cast: text(i.cast), genre: text(i.genre), year: text(i.releaseDate || i.release_date).slice(0, 4), icon: picture(i.cover), back: picture(back), seasons };
    },
    /** Every address worth trying, best first. */
    addresses(item, hlsFirst) {
      // The chosen version in both formats, then the other versions of the same channel.
      if (item.kind === 'live') { const both = (id) => { const a = [stream('live', id, 'ts'), stream('live', id, 'm3u8')]; return hlsFirst ? a.reverse() : a; }; return [item.id, ...(item.versions || []).map((v) => v.id).filter((id) => id !== item.id).slice(0, 3)].reduce((a, id) => a.concat(both(id)), []); }
      return [{ id: item.id, ext: item.ext }, ...(item.kind === 'film' && item.versions || item.spare || []).filter((v) => v.id !== item.id)].map((v) => stream(item.kind === 'film' ? 'movie' : 'series', v.id, v.ext || item.ext));
    },
  };
}
