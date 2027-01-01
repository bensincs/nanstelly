// Works out where a group or channel is from by how providers label them: "UK | Sports", "[FR] Cinema", "|DE| ᴴᴰ", "Netflix - ES".
// id: [name, codes, words, public guides]. The first guide is the main one and the rest fill its gaps. Those after ~ are for free streaming channels, and only fetched when you look at those.
// UK1 is a file at epgshare01.online, pluto:gb, samsung:gb and roku:all are at i.mjh.nz, and anything else is a full address.
const R = {
  UK: ['United Kingdom', 'UK GB GBR', 'BRITISH BRITAIN ENGLAND SCOTLAND WALES', 'UK1 https://raw.githubusercontent.com/dp247/Freeview-EPG/master/epg.xml ~ pluto:gb samsung:gb'], IE: ['Ireland', 'IE IRL', 'IRELAND IRISH', 'IE1 ~ samsung:ie'], US: ['United States', 'US USA', 'AMERICA AMERICAN', 'US2 ~ PLEX1 pluto:us roku:all samsung:us'], CA: ['Canada', 'CA CAN', 'CANADA CANADIAN', 'CA2 ~ pluto:ca samsung:ca'], AU: ['Australia', 'AU AUS', 'AUSTRALIA AUSTRALIAN', 'AU1 ~ samsung:au'], NZ: ['New Zealand', 'NZ', 'ZEALAND', 'NZ1 ~ samsung:nz'],
  FR: ['France', 'FR FRA QC', 'FRANCE FRENCH FRANCAIS QUEBEC', 'FR1 ~ pluto:fr samsung:fr'], DE: ['Germany', 'DE GER DEU', 'GERMANY GERMAN DEUTSCH DEUTSCHLAND JOYN', 'DE1 ~ pluto:de samsung:de'], AT: ['Austria', 'AT AUT', 'AUSTRIA OSTERREICH', 'AT1 ~ samsung:at'], CH: ['Switzerland', 'CH SUI', 'SWITZERLAND SWISS SCHWEIZ', 'CH1 ~ samsung:ch'], ES: ['Spain', 'ES ESP SP', 'SPAIN SPANISH ESPANA ESPANOL', 'ES1 ~ pluto:es samsung:es'], PT: ['Portugal', 'PT POR', 'PORTUGAL PORTUGUESE', 'PT1 ~ samsung:pt'], IT: ['Italy', 'IT ITA', 'ITALY ITALIAN ITALIA', 'IT1 ~ pluto:it samsung:it'],
  NL: ['Netherlands', 'NL NED', 'NETHERLANDS DUTCH NEDERLAND HOLLAND', 'NL1 ~ samsung:nl'], BE: ['Belgium', 'BE BEL', 'BELGIUM BELGIE BELGIQUE', 'BE2 ~ samsung:be'], PL: ['Poland', 'PL POL', 'POLAND POLISH POLSKA', 'PL1'], SE: ['Sweden', 'SE SWE', 'SWEDEN SWEDISH SVERIGE SVENSK SVENSKA', 'SE1 ~ pluto:se samsung:se'], NO: ['Norway', 'NO NOR', 'NORWAY NORWEGIAN NORGE NORSK', 'NO1 ~ pluto:no samsung:no'], DK: ['Denmark', 'DK DEN DNK', 'DENMARK DANISH DANMARK DANSK DANSKE', 'DK1 ~ pluto:dk samsung:dk'], FI: ['Finland', 'FI FIN', 'FINLAND FINNISH SUOMI SUOMEN', 'FI1 ~ samsung:fi'], NORDIC: ['Nordic', 'SCAN NORDIC IS ISL', 'NORDIC SCANDINAVIA ICELAND ISLANDS VIAPLAY', 'SE1 DK1 NO1'],
  GR: ['Greece', 'GR GRE', 'GREECE GREEK', 'GR1'], TR: ['Turkey', 'TR TUR', 'TURKEY TURKISH TURKSIH TURKIYE', 'TR3 TR1'], RO: ['Romania', 'RO ROU ROM', 'ROMANIA ROMANIAN', 'RO1 RO2'], BG: ['Bulgaria', 'BG BUL', 'BULGARIA BULGARIAN BULGARIYA', 'BG1'], HU: ['Hungary', 'HU HUN', 'HUNGARY HUNGARIAN MAGYAR', 'HU1'], CZ: ['Czechia', 'CZ CZE', 'CZECH CZECHIA', 'CZ1'], SK: ['Slovakia', 'SK SVK', 'SLOVAKIA SLOVAK', 'SK1'], EXYU: ['Balkans', 'EXYU EX YU HR SRB SR RS BIH BA BH SLO SI MK MKD CG MNE', 'BALKAN BALKANS CROATIA SERBIA BOSNIA SLOVENIA MACEDONIA MONTENEGRO', 'HR1 RS1 BA1'], AL: ['Albania', 'AL ALB', 'ALBANIA ALBANIAN SHQIP', 'AL1'], RU: ['Russia', 'RU RUS', 'RUSSIA RUSSIAN RUSSAIN', ''], UA: ['Ukraine', 'UA UKR', 'UKRAINE UKRAINIAN', 'UA1'],
  AR: ['Arabic', 'AR ARA ARAB MENA OSN', 'ARABIC ARABE ARABIA MENA', 'AE1 SA2 BEIN1'], IL: ['Israel', 'IL ISR', 'ISRAEL HEBREW', 'IL1'], IR: ['Iran', 'IR IRN', 'IRAN PERSIAN FARSI', ''], IN: ['India', 'IN IND INPREM YP', 'INDIA INDIAN HINDI TAMIL TELUGU PUNJABI MALAYALAM BENGALI KANNADA GUJARATI MARATHI', 'IN1 IN4 ~ samsung:in'], PK: ['Pakistan', 'PK PAK PAKPREM', 'PAKISTAN PAKISTANI URDU', ''], KU: ['Kurdish', 'KU KRD', 'KURDISH KURDISTAN', ''],
  BR: ['Brazil', 'BR BRA', 'BRAZIL BRASIL', 'BR1 BR2 ~ pluto:br samsung:br'], LAT: ['Latin America', 'LA LAT LATAM MX ARG CO CL PE VE BO UY', 'LATINO LATIN MEXICO ARGENTINA COLOMBIA CHILE PERU VENEZUELA BOLIVIA', 'MX1 CO1 CL1 PE1 AR1 EC1 UY1 ~ pluto:mx samsung:mx'], AF: ['Africa', 'AF AFR NG KE ZA SO SOM ETH ERI DSTV', 'AFRICA AFRICAN NIGERIA KENYA GHANA SOMALI SOMALIA ETHIOPIA', 'ZA1 NG1 KE1'], EUR: ['Rest of Europe', 'CY LV LT EE MT MA', 'CYPRUS LATVIA LITHUANIA ESTONIA MALTA', 'CY1 LT1 LV1 MT1'], CIS: ['Caucasus and Central Asia', 'GE AZ AM ARM UZ KZ AFG AG', 'GEORGIA AZERBAIJAN ARMENIA UZBEKISTAN KAZAKHSTAN KAZACHSTAN AFGHANISTAN', ''], CAR: ['Caribbean', 'CR HT SU CRB', 'CARIBBEAN HAITI SURINAME JAMAICA', 'JM1'],
  ASIA: ['Asia', 'CN JP KR TH VN VI PH ID MY HK TN SG ASIA', 'ASIA ASIAN CHINA CHINESE JAPAN JAPANESE KOREA KOREAN THAILAND VIETNAM PHILIPPINES FILIPINO INDONESIA MALAYSIA TAIWAN HONGKONG', 'JP1 KR1 HK1 SG1 MY1 TH1 ID1 VN1'],
};
/** Countries that share channels share listings; the rest are kept apart, because Comedy Central in London is not Comedy Central in New York. */
export const zoneOf = (id) => id === 'IE' ? 'UK' : id;
export const REGIONS = Object.keys(R).map((id) => ({ id, name: R[id][0] }));
// Not epg.pw's country files: checked against the others in December 2026, most of their channels were 8 or 16 hours out. (Its answers for one channel at a time are right; see stations.js.)
const FROM = { pluto: ['https://i.mjh.nz/PlutoTV/', '.xml.gz'], samsung: ['https://i.mjh.nz/SamsungTVPlus/', '.xml.gz'], roku: ['https://i.mjh.nz/Roku/', '.xml.gz'] };
const address = (f) => { const m = /^([a-z]+):(\w+)$/.exec(f), a = m && FROM[m[1]]; return a ? a[0] + m[2] + a[1] : f; };
/** The guides for these countries: { f, zone, extra, stream }. Every country's main guide comes first, then the gap fillers. */
export const feedsFor = (regions, stream = false) => REGIONS.filter((r) => regions.includes(r.id)).reduce((all, r) => all.concat((R[r.id][3].split('~')[stream ? 1 : 0] || '').split(' ').filter(Boolean).map((f, n) => ({ f: address(f), zone: zoneOf(r.id), extra: n > 0 || stream, stream }))), []).sort((a, b) => a.extra - b.extra);
const CODES = {}, WORDS = {}; for (const id in R) { R[id][1].split(' ').forEach((c) => { CODES[c] = [id]; }); R[id][2].split(' ').forEach((w) => { WORDS[w] = [id]; }); }
const ENGLISH = ['UK', 'IE', 'US', 'CA', 'AU', 'NZ']; CODES.EN = CODES.ENG = WORDS.ENGLISH = ENGLISH;
// Words as well as codes, so these only count next to a separator: "IT | Cinema", never "It Movies".
const SHY = /^(IT|IN|NO|IS|AM|SU|HT|AT|BE|SO|ID|AL|MY|CO|LA|CAN|DEN|FIN|POL|ROM|YU|EX|PE|SP)$/;
const EXTRA = /^(VIP|VOD|LIVE|TV|SERIES|SERIE|MOVIES?|FILMS?|8K|4K|UHD|FHD|HD|SD|24|7|H265|HEVC|RAW|NEW|TOP|PPV)$/;
/** Keeps the answers to a slow question about a name: the same few thousand come round again and again. */
export const remembered = (f, max = 20000) => { const had = new Map(); return (s, more) => { const k = more ? '1' + s : s; let v = had.get(k); if (v === undefined) { if (had.size > max) had.clear(); had.set(k, v = f(s, more)); } return v; }; };
export const plain = remembered((s) => String(s || '').normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g, ''), 40000);
// A name written in another alphabet says where it is from without a code.
const SCRIPTS = [[/[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufefc]/, ['AR']], [/[\u0590-\u05ff]/, ['IL']], [/[\u0386-\u03ce]/, ['GR']], [/[\u0400-\u04ff]/, ['RU']], [/[\u0900-\u0dff]/, ['IN']], [/[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af\u0e00-\u0e7f]/, ['ASIA']]];
/** The regions a label belongs to, or null when it does not say. */
export function regionsOf(label) {
  const s = plain(label).toUpperCase().replace(/^[^A-Z0-9]+/, ''), words = s.match(/[A-Z0-9]+/g) || []; let first = words[0], at = 0;
  for (let n = 0; n < 3 && first && EXTRA.test(first) && words[n + 1]; n++) first = words[at = n + 1];
  if (/^(HR|TS|WT)\b.*\b(RACING|TENNIS|CRICKET)\b/.test(s)) return null;   // sports, filed under two letters of their own
  if (/^(AR|ASIA|AFR?|MA|LA|CR)$/.test(first)) for (const w of words.slice(1)) if (WORDS[w] && WORDS[w][0] !== 'ASIA' && !/^(ENGLISH|ARABIC|SPORTS?)$/.test(w)) return WORDS[w];   // "AR| ARGENTINA", "ASIA| PAKISTAN": the word knows better than the code
  if (words.includes('UKRAINE')) return ['UA'];   // often filed as "UK| UKRAINE"
  if (first && CODES[first]) { let from = 0; for (let n = 0; n <= at; n++) from = s.indexOf(words[n], from) + words[n].length; const next = s.slice(from, from + 3); if (!SHY.test(first) || /^\s?[^A-Z0-9\s&']/.test(next) || !next) return CODES[first]; }
  const boxed = /[[(|]\s*([A-Z]{2,4})\s*[\])|]/.exec(s) || /[-|:]\s*([A-Z]{2,4})\s*$/.exec(s); if (boxed && CODES[boxed[1]]) return CODES[boxed[1]];
  for (const w of words) if (WORDS[w]) return WORDS[w];
  const whole = String(label).normalize('NFKC'); for (const [letters, r] of SCRIPTS) if (letters.test(whole)) return r;
  return /^[^\p{L}\p{N}]*[A-Z0-9]{2,3}\s?[|┃]/u.test(whole) ? ['?'] : null;   // "RX| " or "8K| ": filed under something, but not a country
}
/** Takes "UK | " or "[EN] " off the front once it has done its job. */
// Where a provider got a channel, in front of its name: "WOW: SKY KRIMI", "PLAY+: NPO 1", "CA EN: CBC". Some have two.
const VIA = /^(?:WOW|PLAY\+?|T2|GO|AV|TF|VO|OR|CABEL|CABLE|GOLD|SKY|YP|DVB-T|SAT|C\+|DSTV|SG|CRB|TS|SPORTS|CA (?:EN|FR))\s*:\s*(?=\S{2})/i;
export const withoutRegion = (label, group) => { let s = strip(label, group); if (!group) for (let n = 0; n < 2 && VIA.test(s); n++) s = strip(s.replace(VIA, '')); return s; };
function strip(label, group) {
  const s = String(label || '').normalize('NFKC').trim().replace(/^(?:[A-Z]{2,4}-)?(?:VIP|NOW|PRIME|SPORTS|4K|8K|UHD|SKYGO|LIVE|TV|RK|TUBI|AT&T)\s*:+\s*/i, ''), m = /^[^\p{L}\p{N}]*([A-Za-z-]{2,5})\s*[^\p{L}\p{N}\s&'+.!]+\s*(?=\S)/u.exec(s); if (m && CODES[m[1].toUpperCase().replace('-', '')]) return s.slice(m[0].length).replace(/^[A-Z]{2,3}\s*:\s*/, (q) => CODES[q.replace(/\W/g, '')] ? '' : q).replace(/^[\s:;|]+/, '').trim();
  const b = /^[^\p{L}\p{N}]*([A-Z]{2,3})\s+(?=\S)/u.exec(s); return group && b && CODES[b[1]] && !SHY.test(b[1]) ? s.slice(b[0].length).trim() : s;
}
export const allowed = (label, chosen, unlabelled = true) => { if (!chosen || !chosen.length) return true; const r = regionsOf(label); return r ? r.some((x) => chosen.includes(x)) : unlabelled; };
