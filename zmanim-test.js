/* node moon-court/zmanim-test.js : checks zmanim.js. The expected times are for Yerushalayim on 22 December 2026 and agree with KosherJava. */
const M = require('./engine.js'), Z = require('./zmanim.js'), assert = require('assert');
const ok = (what, got, want) => { assert.deepStrictEqual(got, want, what); console.log('ok ', what, got); };
const z = Z.day(719163 + Date.UTC(2026, 11, 22) / 864e5), t = jd => new Date((jd - 2440587.5) * 864e5 + 72e5).toISOString().slice(11, 16);
for (const [k, v] of Object.entries({ alos161: '05:17', alos72: '05:23', netz: '06:35', shemaMA: '08:30', shema: '09:06', chatzos: '11:37', gedola: '12:02', ketana: '14:33', plag: '15:36', shkiah: '16:39', tzeis: '17:12', rt: '17:51' })) ok(k, t(z[k]), v);
const a = Z.molad(5787, 7); ok('molad of Tishrei 5787: day (Shabbos = 6), hours, parts', [a.dow, a.h, a.parts], [6, 2, 1063]);
const eq = Z.day(719163 + Date.UTC(2026, 2, 20) / 864e5); ok('sun 72 minutes before netz at the equinox', Z.sunAlt(eq.alos72).toFixed(1), '-16.1');
M.PLACE.lat = 51.573; M.PLACE.lon = -0.2; ok('London in June never gets 16.1° dark', Z.day(719163 + Date.UTC(2026, 5, 21) / 864e5).alos161, null);
M.PLACE.lat = 31.778; M.PLACE.lon = 35.235;
const h = Z.day(719163 + Date.UTC(2026, 11, 22) / 864e5, { height: 754 }), mins = (a, b) => ((a - b) * 1440).toFixed(1);
ok('from 754 m the sun rises earlier and sets later, minutes', [mins(z.netz, h.netz), mins(h.shkiah, z.shkiah)], ['4.7', '4.7']);
ok('and the hours stay put unless asked', [h.shema === z.shema, Z.day(z.rd, { height: 754, hours: true }).shema < z.shema], [true, true]);
