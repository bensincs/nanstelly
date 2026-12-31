// Works out where a group or channel is from by how providers label them: "UK | Sports", "[FR] Cinema", "|DE| ᴴᴰ", "Netflix - ES".
// id: [name, codes, words, public guide files]
const R = {
  UK: ['United Kingdom', 'UK GB GBR', 'BRITISH BRITAIN ENGLAND SCOTLAND WALES', 'UK1'], IE: ['Ireland', 'IE IRL', 'IRELAND IRISH', 'IE1'], US: ['United States', 'US USA', 'AMERICA AMERICAN', 'US2'], CA: ['Canada', 'CA CAN', 'CANADA CANADIAN', 'CA2'], AU: ['Australia', 'AU AUS', 'AUSTRALIA AUSTRALIAN', 'AU1'], NZ: ['New Zealand', 'NZ', 'ZEALAND', 'NZ1'],
  FR: ['France', 'FR FRA', 'FRANCE FRENCH FRANCAIS', 'FR1'], DE: ['Germany', 'DE GER DEU', 'GERMANY GERMAN DEUTSCH DEUTSCHLAND', 'DE1'], AT: ['Austria', 'AT AUT', 'AUSTRIA OSTERREICH', 'AT1'], CH: ['Switzerland', 'CH SUI', 'SWITZERLAND SWISS SCHWEIZ', 'CH1'], ES: ['Spain', 'ES ESP SP', 'SPAIN SPANISH ESPANA ESPANOL', 'ES1'], PT: ['Portugal', 'PT POR', 'PORTUGAL PORTUGUESE', 'PT1'], IT: ['Italy', 'IT ITA', 'ITALY ITALIAN ITALIA', 'IT1'],
  NL: ['Netherlands', 'NL NED', 'NETHERLANDS DUTCH NEDERLAND HOLLAND', 'NL1'], BE: ['Belgium', 'BE BEL', 'BELGIUM BELGIE BELGIQUE', 'BE2'], PL: ['Poland', 'PL POL', 'POLAND POLISH POLSKA', 'PL1'], SE: ['Sweden', 'SE SWE', 'SWEDEN SWEDISH SVERIGE', 'SE1'], NO: ['Norway', 'NO NOR', 'NORWAY NORWEGIAN NORGE', 'NO1'], DK: ['Denmark', 'DK DEN DNK', 'DENMARK DANISH DANMARK', 'DK1'], FI: ['Finland', 'FI FIN', 'FINLAND FINNISH SUOMI', 'FI1'], NORDIC: ['Nordic', 'SCAN', 'NORDIC SCANDINAVIA', ''],
  GR: ['Greece', 'GR GRE', 'GREECE GREEK', 'GR1'], TR: ['Turkey', 'TR TUR', 'TURKEY TURKISH TURKIYE', 'TR3'], RO: ['Romania', 'RO ROU ROM', 'ROMANIA ROMANIAN', 'RO1'], BG: ['Bulgaria', 'BG BUL', 'BULGARIA BULGARIAN', 'BG1'], HU: ['Hungary', 'HU HUN', 'HUNGARY HUNGARIAN MAGYAR', 'HU1'], CZ: ['Czechia', 'CZ CZE', 'CZECH CZECHIA', 'CZ1'], SK: ['Slovakia', 'SK SVK', 'SLOVAKIA SLOVAK', 'SK1'], EXYU: ['Balkans', 'EXYU EX YU HR SRB RS BIH BA SLO MKD', 'BALKAN BALKANS CROATIA SERBIA BOSNIA SLOVENIA MACEDONIA', 'HR1 RS1'], AL: ['Albania', 'AL ALB', 'ALBANIA ALBANIAN SHQIP', 'AL1'], RU: ['Russia', 'RU RUS', 'RUSSIA RUSSIAN', ''], UA: ['Ukraine', 'UA UKR', 'UKRAINE UKRAINIAN', ''],
  AR: ['Arabic', 'AR ARA ARAB MENA BEIN OSN', 'ARABIC ARABE', 'AE1'], IL: ['Israel', 'IL ISR', 'ISRAEL HEBREW', 'IL1'], IR: ['Iran', 'IR IRN', 'IRAN PERSIAN FARSI', ''], IN: ['India', 'IN IND', 'INDIA INDIAN HINDI TAMIL TELUGU PUNJABI MALAYALAM BENGALI KANNADA GUJARATI MARATHI', 'IN1'], PK: ['Pakistan', 'PK PAK', 'PAKISTAN PAKISTANI URDU', ''], KU: ['Kurdish', 'KU KRD', 'KURDISH KURDISTAN', ''],
  BR: ['Brazil', 'BR BRA', 'BRAZIL BRASIL', 'BR1'], LAT: ['Latin America', 'LA LAT LATAM MX ARG CO CL PE', 'LATINO LATIN MEXICO ARGENTINA COLOMBIA CHILE PERU', 'MX1'], AF: ['Africa', 'AF AFR NG KE ZA', 'AFRICA AFRICAN NIGERIA KENYA GHANA SOMALI ETHIOPIA', 'NG1 KE1'], ASIA: ['East Asia', 'CN JP KR TH VN PH ID MY', 'ASIA ASIAN CHINA CHINESE JAPAN JAPANESE KOREA KOREAN THAILAND VIETNAM PHILIPPINES FILIPINO INDONESIA MALAYSIA', 'JP1 KR1'],
};
export const REGIONS = Object.keys(R).map((id) => ({ id, name: R[id][0], feeds: R[id][3].split(' ').filter(Boolean) }));
const CODES = {}, WORDS = {}; for (const id in R) { R[id][1].split(' ').forEach((c) => { CODES[c] = [id]; }); R[id][2].split(' ').forEach((w) => { WORDS[w] = [id]; }); }
const ENGLISH = ['UK', 'IE', 'US', 'CA', 'AU', 'NZ']; CODES.EN = CODES.ENG = WORDS.ENGLISH = ENGLISH;
// Words as well as codes, so these only count next to a separator: "IT | Cinema", never "It Movies".
const SHY = /^(IT|IN|NO|AT|BE|SO|ID|AL|MY|CO|LA|CAN|DEN|FIN|POL|ROM|YU|EX|PE|SP)$/;
const EXTRA = /^(VIP|VOD|LIVE|TV|SERIES|SERIE|MOVIES?|FILMS?|8K|4K|UHD|FHD|HD|SD|24|7|H265|HEVC|RAW|NEW|TOP|PPV)$/;
export const plain = (s) => String(s || '').normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** The regions a label belongs to, or null when it does not say. */
export function regionsOf(label) {
  const s = plain(label).toUpperCase().replace(/^[^A-Z0-9]+/, ''), words = s.match(/[A-Z0-9]+/g) || []; let first = words[0], at = 0;
  for (let n = 0; n < 3 && first && EXTRA.test(first) && words[n + 1]; n++) first = words[at = n + 1];
  if (first && CODES[first]) { let from = 0; for (let n = 0; n <= at; n++) from = s.indexOf(words[n], from) + words[n].length; const next = s.slice(from, from + 3); if (!SHY.test(first) || /^\s?[^A-Z0-9\s&']/.test(next) || !next) return CODES[first]; }
  const boxed = /[[(|]\s*([A-Z]{2,4})\s*[\])|]/.exec(s) || /[-|:]\s*([A-Z]{2,4})\s*$/.exec(s); if (boxed && CODES[boxed[1]]) return CODES[boxed[1]];
  for (const w of words) if (WORDS[w]) return WORDS[w];
  return null;
}
/** Takes "UK | " or "[EN] " off the front once it has done its job. */
export function withoutRegion(label) {
  const s = String(label || '').normalize('NFKC').trim(), m = /^[^\p{L}\p{N}]*([A-Za-z-]{2,5})\s*[^\p{L}\p{N}\s&'+.!]+\s*(?=\S)/u.exec(s); if (m && CODES[m[1].toUpperCase().replace('-', '')]) return s.slice(m[0].length).trim();
  const b = /^[^\p{L}\p{N}]*([A-Z]{2,3})\s+(?=\S)/u.exec(s); return b && CODES[b[1]] && !SHY.test(b[1]) ? s.slice(b[0].length).trim() : s;
}
export const allowed = (label, chosen, unlabelled = true) => { if (!chosen || !chosen.length) return true; const r = regionsOf(label); return r ? r.some((x) => chosen.includes(x)) : unlabelled; };
