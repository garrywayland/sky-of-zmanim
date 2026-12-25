/* The moon court's rules, with nothing of the page in them. Needs engine.js. Browser: window.Court; node: module.exports.
   One year from Nisan to Adar, each month counted from the court's own last ruling. The court sits when witnesses come. */
(function (root) {
'use strict';
const M = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.Moon, { mod } = M;
const HOURS = 7, STOREY = 2, AFTER = 20 / 1440;          // hours to use; degrees counted as a storey; the moment they all describe, after sunset
const HOME = { lat: 31.778, lon: 35.235 }, yer = f => { const k = { ...M.PLACE }; Object.assign(M.PLACE, HOME); try { return f(); } finally { Object.assign(M.PLACE, k); } };
const QS = ['where', 'side', 'lean', 'high', 'wide'], SUMS = ['fig', 'side', 'lean', 'high', 'wide'], FAULTS = ['calc', 'side', 'lean', 'high', 'apart', 'wide', 'how'];
const PEOPLE = [['Elazar', 'shepherd, Tekoa'], ['Chanina', 'potter, Lod'], ['Yehudah', 'olive presser, Gush Chalav'], ['Shimon', 'fisherman, Teveriah'], ['Nechunya', 'well digger, Yerushalayim'], ['Yosei', 'baker, Emmaus'], ['Tuvia', 'physician, Yerushalayim'], ['Levi', 'mule driver, Yericho'], ['Menachem', 'vintner, Chevron'], ['Dosa', 'weaver, Beis Shean'], ['Akavya', 'scribe, Yavne'], ['Yonasan', 'carpenter, Beis Lechem'], ['Zecharyah', 'date grower, Ein Gedi'], ['Matisyahu', 'stonecutter, Modiin']];
const NUM = ['', 'one storey', 'two storeys', 'three storeys', 'four storeys', 'five storeys', 'six storeys', 'seven storeys', 'eight storeys', 'nine storeys', 'ten storeys', 'eleven storeys', 'twelve storeys', 'thirteen storeys', 'fourteen storeys'];
const PLACE = { low: ['Down in the valley, by the threshing floor', 'In the wadi, watering the flock', 'At the bottom of the lane, between the terraces'], high: ['Up on the ridge above the town', 'On the roof of the watchtower', 'On the hilltop, with nothing higher near me'], mid: ['On my own roof', 'On the road home', 'By the town gate'] };
/* the same cisterns, clouds and glances turn up in good testimony and bad. What matters is whether he ever saw the moon itself, plainly */
const HOW = {
  good: ['I saw it plainly, until it set', 'I saw it first in the cistern, looked up, and there it was', 'A thin cloud was over it, then it cleared and I saw it sharp', 'I caught it by chance, called my wife, and we both stood and looked at it'],
  bad: ['I saw it in the cistern, bright and sharp. When I looked up the wall was in the way', 'I saw it, with a thin cloud over it that never cleared', 'I caught it by chance, called my wife to look, and it was gone', 'I saw it over my wife\'s shoulder, sharp, in her mirror'],
  morning: ['I saw it plainly. And that same morning we saw the old moon in the east', 'I saw it plainly in the west, and in the east that same morning']
};
const SIDE = { 1: ['To the right of where the sun went down', 'On the north side of the sun'], '-1': ['To the left of where the sun went down', 'On the south side of the sun'], 0: ['Almost straight above where the sun went down', 'Right over the place the sun had set'] };
const LEAN = { 1: ['Its horns tipped to the right', 'It leaned north'], '-1': ['Its horns tipped to the left', 'It leaned south'], 0: ['Its horns pointed almost straight up', 'It lay on its back, like a bowl'] };
const WIDE = [['Thin as a hair', 'A thread, no more'], ['Like the edge of a sickle', 'Like the paring of a nail'], ['As broad as a finger', 'Thick, like the rim of a cup']];

/* what the sky and the Rambam say about the night before day rd */
const evening = rd => yer(() => {
  const r = M.rambam(rd), e = M.evening(rd), jd = e.sunset + AFTER, s = M.skyAt(jd), sunAz = M.skyAt(e.sunset).sun.az, d = mod(s.moon.az - sunAz + 180, 360) - 180, q = mod(M.litAngle(s.moon, s.sun) + 180, 360), t = q > 180 ? q - 360 : q;
  const lit = (1 - Math.cos(M.sep(s.moon, s.sun) * Math.PI / 180)) / 2, dir = Math.abs(d) < 3 || Math.abs(t) < 12 || d * t < 0 ? 0 : Math.sign(d);
  return { rd, jd, sunAz, dir, lit, alt: s.moon.alt, long1: r.long1, arc: r.arc, need: r.need || 0, ref: r.ref, rising: !!r.rising, seen: !!r.seen, h: Math.max(1, Math.round(s.moon.alt / STOREY)), w: lit < .015 ? 0 : lit < .045 ? 1 : 2 };
});
const next = (y, m) => { const o = M.monthOrder(y), i = o.indexOf(m); return o[i + 1] ? [y, o[i + 1]] : [y + 1, 7]; };

function testimony(c, rnd) {
  const pick = a => a[Math.floor(rnd() * a.length)], shuffle = a => a.map(v => [rnd(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
  c.summer = c.m <= 6; c.close = !!c.need && c.long1 / 60 - c.need < 1.5 && c.long1 / 60 - c.need > -1.5;
  const spot = pick(['low', 'mid', 'mid', 'high']);
  /* 18:4: when the moon is only just visible, a summer haze or a valley is reason to doubt them, and rain-washed air or a height is not */
  const p = !c.close ? .42 : spot === 'high' || (!c.summer && spot !== 'low') ? .15 : .8;
  if (!c.seen) c.kind = 'calc';
  else if (rnd() < p) { const l = ['high', 'apart', 'how']; if (c.dir) l.push('side', 'lean'); if (c.w !== 1) l.push('wide'); if (c.h < 2) l.splice(l.indexOf('apart'), 1); c.kind = pick(l); }
  else c.kind = pick(['ok', 'ok', 'step', 'morning']);
  const u = rnd(), who = u < .6 ? [0, 1] : u < .85 ? [0] : [1], bad = (k, i) => c.kind === k && who.includes(i), slip = rnd() < .4 && c.kind !== 'step' ? pick([-1, 1]) : 0, up = pick([3, 4]);
  const hs = c.kind === 'high' ? (q => [q, q])(c.h > up && (rnd() < .5 || c.h + up > 14) ? c.h - up : c.h + up) : c.kind === 'apart' ? shuffle([c.h + 1, c.h - 1]) : c.kind === 'step' ? shuffle([c.h, c.h + 1]) : [c.h, Math.max(1, c.h + slip)];
  c.people = shuffle(PEOPLE).slice(0, 2); c.look = [rnd(), rnd()]; c.spot = spot; c.hs = hs;
  const set = o => shuffle(o), S = k => { const a = {}; for (const i in k) a[i] = set(k[i]); return a; }, sd = S(SIDE), ln = S(LEAN), wd = WIDE.map(set), pl = set(PLACE[spot]), good = set(HOW.good), poor = set(HOW.bad), morn = set(HOW.morning);
  c.say = [0, 1].map(i => { const s = bad('side', i) ? -c.dir : c.dir; return {
    where: `${pl[i]}. ${c.kind === 'morning' ? morn[i] : bad('how', i) ? poor[i] : good[i]}`, side: sd[s][i], lean: ln[bad('lean', i) ? -s : s][i],
    high: (t => i ? `About ${t}` : `${t[0].toUpperCase()}${t.slice(1)} up`)(NUM[hs[i]]), wide: wd[bad('wide', i) ? 2 - c.w : c.w][i] }; });
  return c;
}
/* go on to the next month in which witnesses come. A month without them is full */
function advance(g, rnd = Math.random) {
  g.phase = 'ask'; g.asked = {}; g.called = false;
  for (;;) {
    if (g.at[1] === 12 && !M.leap(g.at[0]) || g.at[1] === 13) { g.phase = 'end'; g.c = null; return g; }
    const [y, m] = g.at = g.started ? next(...g.at) : g.at; g.started = true;
    /* out of step with the moon after a wrong ruling: with no sitting, the court sets the month's length by its calculation (18:8) */
    const rd = g.rc + 29, len = M.rambam(rd - 1).seen ? 29 : !M.rambam(rd + 1).seen && M.rambam(rd + 1).long1 < 480 ? 30 : 0; if (len) { g.year.push({ y, m, none: true, set: len }); g.rc += len; continue; }
    const c = Object.assign(evening(g.rc + 29), { y, m });
    if (rnd() < (c.seen ? .1 : .78)) { g.year.push({ y, m, none: true, seen: c.seen }); g.rc += 30; continue; }
    g.c = testimony(c, rnd); return g;
  }
}
const newYear = (y, rnd = Math.random) => { y = y || 5787 + Math.floor(rnd() * 68); return advance({ v: 2, at: [y, 1], started: false, rc: M.toRD(y, 1, 1) - 30 + (M.monthLen(y, M.leap(y) ? 13 : 12) === 29 ? 1 : 0), year: [] }, rnd); };
const left = g => HOURS - Object.keys(g.asked).length, honest = c => ['ok', 'step', 'morning'].includes(c.kind);
/* an hour for each question and each sum. The last hour brings the night, and an undeclared month is full (2:8) */
function ask(g, k) {
  if (g.phase !== 'ask' || g.asked[k] || (k[0] === '1' && !g.called)) return false;
  g.asked[k] = 1; if (left(g) === 0) rule(g, false, null, true); return true;
}
const call = g => { if (g.phase === 'ask' && Object.keys(g.asked).some(k => k[0] === '0')) g.called = true; return g.called; };
function rule(g, said, reason, night = false) {
  if (g.phase !== 'ask') return; const c = g.c, ok = honest(c), right = said === ok, named = !ok && right ? reason === c.kind : null;
  g.log = { y: c.y, m: c.m, said, right, named, night, left: left(g), kind: c.kind, pts: !right ? 0 : named === false ? 1 : 2 }; g.year.push(g.log); g.rc += said ? 29 : 30; g.phase = 'done'; return g.log;
}
const score = g => { const l = g.year.filter(x => !x.none); return { pts: l.reduce((a, x) => a + x.pts, 0), max: l.length * 2, right: l.filter(x => x.right).length, n: l.length }; };
const api = { HOURS, STOREY, AFTER, QS, SUMS, FAULTS, NUM, HOW, evening, newYear, advance, ask, call, rule, left, honest, score, testimony };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Court = api;
})(typeof window !== 'undefined' ? window : globalThis);
