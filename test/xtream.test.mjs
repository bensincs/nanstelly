import test from 'node:test'; import assert from 'node:assert/strict';
import { adult, connect, objectReader, readLogin, unbase64 } from '../src/xtream.js'; import { server, log } from './provider.mjs';
const url = await new Promise((r) => server.listen(0, '127.0.0.1', () => r(`http://127.0.0.1:${server.address().port}`))); test.after(() => { server.closeAllConnections(); server.close(); });
const asked = [], get = (u) => { asked.push(new URL(u).origin); return fetch(u); }, x = connect({ server: url, user: 'nan', pass: 'biscuits' }, get);
test('reads whatever people paste', () => {
  assert.deepEqual(readLogin({ server: ' tv.example:8080/ ', user: ' a ', pass: 'b' }), { server: 'http://tv.example:8080', user: 'a', pass: 'b' });
  assert.deepEqual(readLogin({ server: 'https://tv.example/sub/get.php?username=a&password=b%26c&type=m3u_plus' }), { server: 'https://tv.example/sub', user: 'a', pass: 'b&c' });
  assert.equal(readLogin({ server: '' }), null); assert.equal(readLogin({ server: 'http://' }), null);
});
test('login says what went wrong', async () => {
  assert.equal((await x.account()).screens, 1);
  await assert.rejects(connect({ server: url, user: 'nan', pass: 'no' }, get).account(), { kind: 'login' }); await assert.rejects(connect({ server: url, user: 'grandad', pass: 'biscuits' }, get).account(), { kind: 'expired' });
  await assert.rejects(connect({ server: 'http://127.0.0.1:9', user: 'a', pass: 'b' }, fetch).account(), { kind: 'network' });
});
test('objects survive being cut anywhere', () => {
  const src = [{ a: 'br{ace"}\\', n: { deep: [1, { x: '}' }] } }, { b: 'é' }, { c: 3 }], s = JSON.stringify(src);
  for (let size = 1; size < s.length; size++) { const got = [], r = objectReader((o) => got.push(o)); for (let i = 0; i < s.length; i += size) r(s.slice(i, i + size)); assert.deepEqual(got, src); }
});
test('search finds names and leaves out hidden groups', async () => {
  assert.equal((await x.search('live', 'biscuits', new Set()))[0].name, 'Antiques & Biscuits'); assert.equal((await x.search('live', 'channel 3000', new Set())).length, 1); assert.equal((await x.search('live', 'channel 3000', new Set(['9']))).length, 0);
});
test('guide, films and series read properly', async () => {
  assert.equal((await x.guide(1))[1].title, 'Café Society'); assert.deepEqual(await x.guide(3), []); assert.equal((await x.film(9000)).year, '1998');
  const s = await x.series(500); assert.deepEqual(s.seasons.map((q) => q.episodes.map((e) => e.name)), [['Net Curtains - S01E01 - New Neighbours', 'The Wheelie Bin'], ['The Return of Maureen']]); assert.deepEqual((await x.series(501)).seasons, []);
});
test('rude names are spotted without blaming innocent ones', () => { for (const n of ['XXX | VIP', 'FOR ADULTS', '18+', 'Adult']) assert(adult(n), n); for (const n of ['Adulting 101', 'Sussex', 'Top 180', 'Essex']) assert(!adult(n), n); });
test('only the provider is ever contacted', () => { assert(asked.length && asked.every((o) => o === url)); assert(log.length); });
test('odd base64 is shown as it came', () => assert.equal(unbase64('Not base64!'), 'Not base64!'));
test('a busy provider is asked again, a few things at a time, and never taken at its word', async () => {
  const { connect } = await import('../src/xtream.js'); let n = 0, now = 0, most = 0; const say = (v) => new Response(JSON.stringify(v)), films = [{ stream_id: 1, name: 'A Film' }];
  const x = connect({ server: 'http://x', user: 'u', pass: 'p' }, async (u) => { now++; most = Math.max(most, now); await new Promise((r) => setTimeout(r, 5)); now--; if (/category_id=busy/.test(u)) return say(++n < 3 ? n === 1 ? [] : { user_info: { auth: 0 } } : films); if (/category_id=shut/.test(u)) return say({ user_info: { auth: 0 } }); return say(/category_id=none/.test(u) ? [] : films); }, undefined, 1);
  assert.equal((await x.items('film', 'busy')).length, 1); await assert.rejects(x.items('film', 'shut'), { kind: 'server' }); assert.deepEqual(await x.items('film', 'none'), []); await Promise.all(Array.from({ length: 12 }, (_, i) => x.items('film', String(i)))); assert.equal(most, 3);
});
