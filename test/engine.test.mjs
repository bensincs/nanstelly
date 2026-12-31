import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.window = {}; globalThis.navigator ??= { userAgent: '' }; globalThis.document = { getElementById: () => ({ remove() {} }) }; globalThis.location = { search: '', hostname: 'localhost' };
const { regionsOf, withoutRegion, allowed } = await import('../src/regions.js'), { key, pretty, title, quality, rank, divider } = await import('../src/names.js'), { reader, when } = await import('../src/listings.js');
test('regions are read from the ways providers write them', () => {
  for (const [l, r] of [['UK | Sports', 'UK'], ['|UK| GENERAL ᴴᴰ', 'UK'], ['┃DE┃ KINO', 'DE'], ['[FR] Cinéma', 'FR'], ['VIP | IT | Calcio', 'IT'], ['4K UK SPORT', 'UK'], ['IRL: RTE', 'IE'], ['Netflix - ES', 'ES'], ['GERMAN MOVIES', 'DE'], ['US ENTERTAINMENT', 'US'], ['EX-YU | SPORT', 'EXYU'], ['USA', 'US'], ['TR ▎ULUSAL', 'TR']]) assert.deepEqual(regionsOf(l), [r], l);
  for (const l of ['Sports', 'No Limits', 'In Cinemas Now', 'It Came From Space', 'Netflix', '24/7', 'Be Mine', 'Documentaries']) assert.equal(regionsOf(l), null, l);
  assert(regionsOf('EN - Action').includes('UK')); assert(allowed('EN - Action', ['UK'])); assert(!allowed('FR | X', ['UK'])); assert(allowed('Kids', ['UK'])); assert(!allowed('Kids', ['UK'], false)); assert(allowed('FR | X', []));
  assert.equal(withoutRegion('UK | Sports'), 'Sports'); assert.equal(withoutRegion('UK: BBC ONE'), 'BBC ONE'); assert.equal(withoutRegion('|UK| GENERAL'), 'GENERAL'); assert.equal(withoutRegion('US Entertainment'), 'Entertainment'); assert.equal(withoutRegion('It Came From Space'), 'It Came From Space');
});
test('every spelling of a channel is one channel', () => {
  const same = (...a) => assert.equal(new Set(a.map(key)).size, 1, a.map((n) => n + '=' + key(n)).join(' '));
  same('UK: BBC ONE FHD ◉', 'BBC 1 HD', 'UK | BBC One ᴴᴰ', 'BBC 1 RAW 50FPS'); same('UK: SKY SPORTS PREMIER LEAGUE 4K', 'SkySp PL HD'); same('Sky Sports Main Event', 'SkySpMainEvHD', 'UK: SKY SPORTS MAIN EVENT HEVC'); same('U and Dave HD', 'UK: DAVE', 'U&Dave HD'); same('ITV HD', 'ITV1 HD', 'UK: ITV 1'); same('IRL: RTE ONE 4K', 'RTÉ One HD'); same('Disc.History', 'DISCOVERY HISTORY'); same('ComedyCentHD', 'UK: COMEDY CENTRAL FHD'); same('Crime+Inv HD', 'CRIME & INVESTIGATION', 'Crime + Investigation'); same('U and Dave ja vu', 'DAVE +1');
  assert.notEqual(key('BBC ONE'), key('BBC ONE +1')); assert.notEqual(key('BBC One'), key('BBC Two')); assert.notEqual(key('Sky Cinema Comedy'), key('Sky Comedy')); assert.notEqual(key('Movies24'), key('Movies24+'));
  assert.equal(pretty('UK: BBC ONE FHD ◉'), 'BBC One'); assert.equal(pretty('UK: SKY SPORTS NEWS HD'), 'Sky Sports News'); assert.equal(pretty('SkySp F1 HD'), 'Sky Sports F1');
  assert.deepEqual(title('EN - The Biscuit Heist (1998) 4K'), { name: 'The Biscuit Heist', year: '1998' }); assert.deepEqual(title('1917'), { name: '1917', year: '' }); assert.deepEqual(title('Blade Runner 2049 (2017)'), { name: 'Blade Runner 2049', year: '2017' });
  assert.equal(quality('X UHD'), '4K'); assert(rank('A FHD') > rank('A HD') && rank('A HD') > rank('A 4K')); assert(divider('#### UK ####')); assert(!divider('E!'));
});
test('listings survive being cut anywhere', () => {
  const now = when('20261231120000 +0000'), xml = '<?xml?><tv><channel id="a.uk"><icon src="http://i/a.png"/><display-name lang="en">A &amp; B HD</display-name></channel><programme channel="a.uk" start="20261231110000 +0000" stop="20261231130000 +0000"><title>Tea &amp; Cake</title><desc>Mm.</desc><category>Food</category><icon src="http://i/p.jpg"/></programme><programme start="20250101000000 +0100" stop="20250101010000 +0100" channel="a.uk"><title>Old</title></programme></tv>';
  for (let n = 1; n < 300; n += 7) { const r = reader(now, now + 9e6); for (let i = 0; i < xml.length; i += n) r.read(xml.slice(i, i + n)); assert.deepEqual(Array.from(r.channels), [{ id: 'a.uk', name: 'A & B HD', icon: 'http://i/a.png' }]); assert.deepEqual(r.shows['a.uk'], [{ title: 'Tea & Cake', sub: '', about: 'Mm.', cat: 'Food', img: 'http://i/p.jpg', from: now - 36e5, to: now + 36e5 }]); }
  assert.equal(when('20260701120000 +0100'), Date.UTC(2026, 6, 1, 11));
});
