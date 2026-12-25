/* Robots play the moon court: node court-test.js. Careful play has to beat every shortcut by a clear margin. */
const M = require('./engine.js'), C = require('./court.js'); let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'BAD ', n, x); };
let seed = 7; const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }, N = 260;
const play = bot => { let p = 0, m = 0, full = 0; for (let i = 0; i < N; i++) { const g = C.newYear(0, rnd); while (g.phase !== 'end') { bot(g); if (g.phase === 'ask') throw Error('no ruling'); C.advance(g, rnd); } const s = C.score(g); p += s.pts; m += s.max; full += s.pts === s.max; } return [Math.round(p / m * 100), Math.round(full / N * 100)]; };
/* what an answer means to someone who reads it */
const dirOf = s => /right|north/.test(s) ? 1 : /left|south/.test(s) ? -1 : 0, hOf = s => C.NUM.findIndex(n => n && s.toLowerCase().includes(n)), wOf = s => /hair|thread/.test(s) ? 0 : /sickle|nail/.test(s) ? 1 : 2, poor = s => C.HOW.bad.some(b => s.includes(b));
const seenBy = c => { const a = c.arc / 60, l = c.long1 / 60, lo = c.rising ? 9 : 10, hi = c.rising ? 15 : 24; if (l <= lo) return false; if (l > hi) return true; if (a <= 9) return false; if (a > 14) return true; return l >= 23 - Math.ceil(a) + 0; };
function careful(g) {
  const c = g.c, q = k => (C.ask(g, k), k[0] === 'c' ? 0 : c.say[+k[0]][k.slice(1)]), no = r => C.rule(g, false, r);
  q('cfig'); if (!c.seen) return no('calc');
  const w = q('0where'); if (poor(w)) return no('how');
  const s = dirOf(q('0side')), l = dirOf(q('0lean')); if (s !== l) return no('lean');
  const h = hOf(q('0high')); C.call(g); const h1 = hOf(q('1high')); if (Math.abs(h - h1) > 1) return no('apart');
  /* the arc gives a rough height for nothing; so does the longitude for the width */
  if (Math.abs(h - Math.max(1, (c.arc / 60 * .72 - 4) / C.STOREY)) > 2.4) return no('high');
  C.rule(g, true);
}
const only = f => g => { C.ask(g, 'cfig'); f(g); };
/* a robot that learns which phrases go with bad testimony, without comparing anything */
const words = {}; { for (let i = 0; i < 900; i++) { const g = C.newYear(0, rnd); while (g.phase !== 'end') { const c = g.c, b = !C.honest(c); for (const i of [0, 1]) for (const k of C.QS) for (const t of c.say[i][k].split('. ')) { const w = words[i + k + t] = words[i + k + t] || [1, 1]; w[+b]++; } C.rule(g, C.honest(c)); C.advance(g, rnd); } } }
const all = Object.values(words).reduce((a, w) => [a[0] + w[0], a[1] + w[1]], [0, 0]), base = Math.log(all[1] / all[0]);
const reader = g => { const c = g.c; let s = base; for (const k of ['0where', '0high', '1where', '1high', '0wide', '0side']) { if (k === '1where') C.call(g); C.ask(g, k); for (const t of c.say[+k[0]][k.slice(1)].split('. ')) { const w = words[k + t]; if (w) s += Math.log(w[1] / w[0]) - base; } } C.rule(g, s < 0, poor(c.say[0].where + c.say[1].where) ? 'how' : 'high'); };
const r = { careful: play(careful), 'accept everyone': play(g => C.rule(g, true)), 'reject everyone': play(g => C.rule(g, false, 'calc')), 'only ask if it could be seen': play(only(g => C.rule(g, g.c.seen, 'calc'))), 'match words': play(reader), guess: play(g => C.rule(g, rnd() < .5, C.FAULTS[Math.floor(rnd() * 7)])) };
console.log(Object.entries(r).map(([k, v]) => `  ${k}: ${v[0]}% of the marks, perfect year ${v[1]}%`).join('\n'));
for (const k in r) if (k !== 'careful') ok(`careful play beats "${k}" by 15 or more`, r.careful[0] - r[k][0] >= 15, r.careful[0] - r[k][0]);
ok('careful play earns 80% or more', r.careful[0] >= 80);
/* the rules themselves */
const kinds = {}, sit = {}, close = []; let amb = 0, tot = 0, drift = 0, off = 0, law = 0; for (let i = 0; i < 300; i++) { const g = C.newYear(0, rnd); while (g.phase !== 'end') { const c = g.c; tot++; kinds[c.kind] = (kinds[c.kind] || 0) + 1; amb += !c.dir; if (c.close) close.push(C.honest(c)); if (seenBy(c) !== c.seen) law++; const h = C.honest(c);
  if (h && (Math.abs(c.hs[0] - c.hs[1]) > 1 || c.hs.some(x => Math.abs(x - c.h) > 1) || dirOf(c.say[0].side) !== dirOf(c.say[0].lean) || c.say.some(s => poor(s.where) || wOf(s.wide) !== c.w || dirOf(s.side) !== c.dir))) off++;
  if (c.kind === 'high' && Math.abs(c.hs[0] - c.h) < 3 || c.kind === 'apart' && Math.abs(c.hs[0] - c.hs[1]) !== 2 || c.hs.some(x => x < 1 || !C.NUM[x])) off++; if (/undefined/.test(JSON.stringify(c.say))) off++;
  C.rule(g, h, c.kind); C.advance(g, rnd); } const last = g.year[g.year.length - 1], rc = M.toRD(last.y, last.m, 1); drift = Math.max(drift, Math.abs(g.rc - rc)); const n = C.score(g).n; sit[n] = (sit[n] || 0) + 1; }
console.log('  sittings in a year', sit, '\n  kinds', kinds, '\n  side unclear', Math.round(amb / tot * 100) + '%', 'close months', Math.round(close.length / tot * 100) + '%', 'honest when close', Math.round(close.filter(Boolean).length / close.length * 100) + '%');
ok('honest pairs fit the sky and each other, and faults are plain', !off, off); ok('the law as the page prints it gives the Rambam\'s verdict', !law, law); ok('with true rulings the year stays within three days of the calendar', drift <= 3, drift);
{ const g = C.newYear(5790, rnd); ok('the second waits to be called', !C.ask(g, '1side') && !C.call(g)); C.ask(g, '0side'); ok('then he can come in', C.call(g) && C.ask(g, '1side')); const rc = g.rc; for (const k of ['csid', '0lean', '0high', '0wide', '0where']) C.ask(g, k); ok('night falls after seven hours and the month is full', g.phase === 'done' && g.log.night && !g.log.said && g.rc === rc + 30); }
{ const a = C.newYear(5790, rnd), b = JSON.parse(JSON.stringify(a)); C.rule(a, true); C.rule(b, false); ok('a ruling moves the months after it', a.rc === b.rc - 1); }
{ const g = C.newYear(5787, rnd); ok('the year opens on the calendar', Math.abs(g.year.length ? 0 : g.rc + 30 - M.toRD(5787, 1, 1)) <= 1); }
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
