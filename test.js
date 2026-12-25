/* node moon-court/test.js : checks the engine against the figures the Rambam prints. */
const M = require('./engine.js'), assert = require('assert');
const eq = (a, b, what) => { assert.strictEqual(a, b, what); console.log('ok ', what, a); };
eq(M.rdToGreg(M.toRD(5787, 7, 1)).dow, 6, 'Rosh Hashanah 5787 is a Shabbos:');
eq(M.rdToCivil(M.EPOCH).dow, 4, '11:16 the starting day is a Thursday:');
eq(M.toRD(4938, 4, 14) - M.EPOCH, 100, '12:2 days to 14 Tammuz:');
let r = M.rambam(M.toRD(4938, 4, 14));
eq(M.dms(r.sunMean), '105° 37′ 25″', '12:2 average sun:');
eq(M.dms(r.apogee), '86° 45′ 23″', '13:9 high point:');
eq(r.sunCourse, 19, '13:9 sun course:'); eq(r.sunCorr, -38, '13:9 correction:');
r = M.rambam(M.toRD(4938, 2, 2));
for (const [k, f, v, ref] of [['sunMean', 'dms', '35° 38′ 33″', '15:8'], ['moonMean', 'dms', '53° 36′ 39″', '15:8'], ['path', 'dms', '103° 21′ 46″', '15:8'], ['double', 'dms', '35° 56′ 12″', '15:8'],
  ['moon', 'dm', '48° 36′', '15:9'], ['node', 'dm', '177° 30′', '16:5'], ['lat1', 'dm', '−3° 53′', '16:19'], ['sun', 'dm', '37° 09′', '17:13'], ['long1', 'dm', '11° 27′', '17:13'], ['long2', 'dm', '10° 27′', '17:13'],
  ['lat2', 'dm', '−4° 03′', '17:13'], ['circuit', 'dm', '1° 01′', '17:13'], ['long3', 'dm', '11° 28′', '17:14'], ['long4', 'dm', '13° 46′', '17:14'], ['height', 'dm', '−2° 35′', '17:14'], ['arc', 'dm', '11° 11′', '17:14']]) eq(M[f](r[k]), v, `${ref} ${k}:`);
eq(r.seen, true, '17:22 it will be seen:');
let n = 0, bad = 0, flip = 0;
for (let y = 4938; y < 5038; y++) for (const m of M.monthOrder(y)) for (const o of [0, 1]) { const rd = M.thirtieth(y, m) + o, a = M.rambam(rd), z = M.evening(rd).zone; n++; if (a.seen ? 'CD'.includes(z) : z === 'A') bad++; if (M.rambam(rd, M.MOON_PRINT).seen !== a.seen) flip++; }
eq(n, 2474, 'evenings in his century:'); eq(bad, 5, 'contradictions with the modern criterion:'); eq(flip, 12, 'verdicts changed by the misprints:');
