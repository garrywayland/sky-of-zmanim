/* Opens the page in a browser and clicks through it: node page-test.js. Needs Playwright with Chromium. Fails on any page error. */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), url = 'file://' + path.join(__dirname, 'index.html');
  let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'BAD ', n, v ? '' : x); };
  const open = async (hash = '#day', o = {}) => {
    const c = await b.newContext({ viewport: { width: 1200, height: 800 }, reducedMotion: 'reduce', ...o }), p = await c.newPage(); p.errs = [];
    p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) p.errs.push(m.text()); });
    await c.route(/^https?:/, r => r.abort()); await p.goto(url + hash); await p.waitForFunction(() => window.__sky && __sky.S.rd); return p;
  };
  const errs = (p, n) => { ok(n + ': no page errors', !p.errs.length, [...new Set(p.errs)].slice(0, 4).join(' | ')); p.errs.length = 0; }, tab = async (p, t) => { const n = `.tabs [data-tab=${t}]`; if (await p.locator(n).count()) return p.click(n); await p.click('.tabs [data-tab=home]'); await p.click(`#body [data-tab=${t}]`); }, place = p => p.evaluate(() => __sky.S.place);
  const settle = p => p.evaluate(() => new Promise(r => { __sky.settle(); requestAnimationFrame(() => requestAnimationFrame(r)); })), saved = p => p.evaluate(() => JSON.parse(localStorage.getItem('sky-prefs') || '{}').place);
  const TEXT = /NaN|undefined|Infinity|Invalid|\bnull\b/;

  const jobs = [];
  /* every row of every lesson list, by its row and by Next, and then every button inside it */
  for (const [t, key] of [['day', 'DAY'], ['month', 'MONTH'], ['sug', 'SUG']]) jobs.push((async () => {
    const p = await open(); await tab(p, t); const ks = await p.evaluate(k => __sky[k].map(q => q.k), key), on = () => p.evaluate(t => [__sky.S[t], [...document.querySelectorAll('.list>li.on')].map(e => e.id).join(), !!document.querySelector('.list .say')].join(), t);
    const wrong = []; for (const k of [...ks].reverse()) { await p.click(`#s-${k} .row`); await settle(p); const g = await on(); if (g !== `${k},s-${k},true`) wrong.push(k + ' opened ' + g); }
    ok(`${t}: all ${ks.length} rows open`, !wrong.length, wrong.join(' ; '));
    const next = []; for (const k of ks.slice(1)) { await p.click('.say .nav .main[data-step]'); await settle(p); const g = await on(); if (g !== `${k},s-${k},true`) next.push(k + ' got ' + g); } ok(`${t}: Next walks through`, !next.length, next.join(' ; ')); errs(p, t);
    let n = 0; const text = []; for (const k of ks) {
      const c = await p.evaluate(k => { document.querySelector(`#s-${k} .row`).click(); return document.querySelectorAll('.say button:not([data-step]):not([data-tab]):not([data-wxget])').length; }, k);
      for (let i = 0; i < c; i++) { n++; const r = await p.evaluate(([k, i]) => { const l = document.querySelector('#s-' + k + ' .say'); if (!l) return k + ' closed'; const e = l.querySelectorAll('button:not([data-step]):not([data-tab]):not([data-wxget])')[i]; if (!e) return ''; const d = JSON.stringify(e.dataset); e.click(); __sky.settle(); const s = __sky.S, m = document.getElementById('side').innerText.match(/.{0,30}(NaN|undefined|Infinity|Invalid|\bnull\b).{0,20}/); return ![s.t, s.az, s.alt, s.fov].every(isFinite) || m ? k + d + (m || '') : ''; }, [k, i]); if (r) text.push(r); if (p.errs.length) { text.push(k + ' button ' + i + ': ' + p.errs[0]); p.errs.length = 0; } }
    }
    ok(`${t}: ${n} buttons inside the lessons`, !text.length, text.slice(0, 5).join(' ; ')); await p.close();
  })());

  /* the home page */
  for (const o of [{ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }, {}]) jobs.push((async () => {
    const w = o.viewport ? 'phone' : 'desktop', p = await open('', o); await settle(p); ok(`home ${w}: opens first, with the time and the next zman`, await p.evaluate(() => __sky.S.tab) === 'home' && /^\d\d:\d\d in Yerushalayim\. Next is .+, at \d\d:\d\d\.$/.test(await p.innerText('#nowl')), await p.innerText('#nowl'));
    ok(`home ${w}: every door has its picture`, await p.evaluate(async () => { const l = [...document.querySelectorAll('.doors img')]; await Promise.all(l.map(i => i.decode())); return l.length === 5 && l.every(i => i.naturalWidth > 300); }));
    for (const t of ['day', 'month', 'court', 'sug', 'free', 'test', 'rambam']) { await p.click('.tabs [data-tab=home]'); await settle(p); await p.click(`#body [data-tab=${t}]`); await settle(p); const g = await p.evaluate(() => [__sky.S.tab, document.documentElement.scrollWidth <= innerWidth].join()); ok(`home ${w}: door to ${t}`, g === t + ',true', g); if (['free', 'test', 'rambam'].includes(t)) { await p.click('#up'); ok(`home ${w}: back from ${t}`, await p.evaluate(() => __sky.S.tab) === (t === 'rambam' ? 'month' : 'home')); } }
    await p.click('.tabs [data-tab=home]'); await p.click('.doors [data-stand]'); await settle(p); ok(`home ${w}: the Kotel door is only a visit`, await place(p) === await p.evaluate(() => __sky.PLACES.findIndex(q => q[5] === 'kotel')) && await p.evaluate(() => __sky.home().place) === 0); await p.click('.tabs [data-tab=home]'); ok(`home ${w}: and home again`, await place(p) === 0); await p.click('#dts'); await p.selectOption('#place', '3'); ok(`home ${w}: changing the place`, /in Manchester\./.test(await p.innerText('#nowl')) && await saved(p) === '3' * 1, await p.innerText('#nowl')); errs(p, `home ${w}`); await p.close();
  })());

  /* the court: a year by clicking, on a phone and on a desktop */
  for (const o of [{ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }, {}]) jobs.push((async () => {
    const w = o.viewport ? 'phone' : 'desktop', p = await open('#court', o), G = () => p.evaluate(() => JSON.parse(JSON.stringify(Rambam.G))), wrong = []; await settle(p); if (o.viewport) await p.evaluate(() => scrollTo(0, 0));
    const box = await p.evaluate(() => { const b = document.querySelector('[data-q="0where"]').getBoundingClientRect(); return b.top > 0 && b.bottom <= innerHeight ? '' : [b.top, b.bottom, innerHeight].join(); }); ok(`court ${w}: the first question is on the first screen`, !box, box);
    const hid = () => p.evaluate(() => { const s = document.getElementById('mc-scene').getBoundingClientRect(), v = document.getElementById('sky').getBoundingClientRect(); return s.width === v.width && s.height === v.height && s.height > 100; });
    ok(`court ${w}: the second witness waits`, await p.locator('[data-q^="1"]').count() === 0 && await p.isDisabled('[data-call]'));
    let n = 0, nights = 0, seen = ''; for (let g = await G(); g.phase !== 'end' && n < 14; g = await G()) {
      if (!(await hid())) wrong.push('sky showed early'); const led = await p.innerText('#mc-led'); if (/The calculation says/.test(led)) wrong.push('answer given away');
      await p.click('[data-q="0where"]'); await p.click('[data-call]'); await p.click('[data-q="1high"]'); await p.click('[data-q="cfig"]');
      if (n === 1) { const h = await p.innerText('#mc-hours'); await p.reload(); await p.waitForFunction(() => window.__sky && __sky.S.rd); if (await p.innerText('#mc-hours') !== h || await p.locator('[data-q="1high"]').count()) wrong.push('lost on reload'); }
      if (n === 2) { for (const k of ['cside', '0side', '0lean', '0wide']) await p.click(`[data-q="${k}"]`); nights++; if (!/Night fell/.test(await p.innerText('#mc-out'))) wrong.push('no nightfall'); }
      else if (['ok', 'step', 'morning'].includes(g.c.kind)) await p.click('#mc-yes'); else { await p.click('#mc-nope'); await p.click(`[data-r=${g.c.kind}]`); }
      await settle(p); if (await hid()) wrong.push('sky still covered'); const t = await p.innerText('#p-court'); if (TEXT.test(t)) seen = t.match(TEXT)[0]; const S = await p.evaluate(() => [__sky.S.t, __sky.S.az, __sky.S.alt, __sky.S.fov].every(Number.isFinite)); if (!S) wrong.push('bad sky');
      if (await p.locator('[data-act=moon]').count()) await p.click('[data-act=moon]'); n++; await p.click('[data-act=next]'); await settle(p);
    }
    const end = await p.innerText('#mc-out'); ok(`court ${w}: ${n} sittings, right rulings, one nightfall`, !wrong.length && n > 0, [...new Set(wrong)].join(' ; ')); ok(`court ${w}: clean text`, !seen, seen); ok(`court ${w}: best year kept`, /best year/.test(end) && await p.evaluate(() => JSON.parse(localStorage.getItem('sky-court')).best.pts > 0), end.slice(0, 200));
    await p.click('[data-act=again]'); ok(`court ${w}: another year opens`, (await G()).phase === 'ask' && await hid()); await tab(p, 'day'); ok(`court ${w}: the sky is clear on leaving`, !(await hid())); errs(p, `court ${w}`); await p.close();
  })());

  /* borrowed places come back and are never saved */
  jobs.push((async () => {
    const p = await open(); await p.selectOption('#place', '3'); const L = 3;
    for (const [t, k, note] of [['month', 'new', 1], ['month', await p.evaluate(() => __sky.MONTH.find(q => q.yer && q.k !== 'new').k), 1], ['sug', 'fire'], ['sug', 'polar']]) {
      await tab(p, t); await p.click(`#s-${k} .row`); await settle(p); ok(`${k}: moves from Manchester`, await place(p) !== L); if (note) ok(`${k}: says so`, /You have been moved to Yerushalayim/.test(await p.innerText(`#s-${k} .say`)));
      if (!(await p.$('.opts[open]'))) await p.click('.opts summary'); await p.click('.opts [data-sh="day:ma90"]'); ok(`${k}: a switch saves Manchester`, await saved(p) === L, await saved(p));
      if (k === 'fire') { await p.click('.say [data-view=sartava]'); ok('fire: a view inside the lesson is borrowed too', await saved(p) === L && await place(p) !== L); }
      await p.click(`.list .row[data-step=${t === 'month' ? 'half' : 'under'}]`); ok(`${k}: back in Manchester at the next row`, await place(p) === L, await place(p));
      await p.click(`#s-${k} .row`); await tab(p, 'day'); ok(`${k}: back in Manchester at the next tab`, await place(p) === L);
    }
    const day = () => p.evaluate(() => __sky.S.rd), d0 = await day(); await tab(p, 'sug'); await p.click('#s-polar .row'); await p.click('[data-polar=p1]'); await tab(p, 'day'); ok('polar: the date comes back', await day() === d0);
    const own = await p.evaluate(() => __sky.PLACES.findIndex(q => q[5] === 'masada')); await p.selectOption('#place', String(own)); await p.click('#s-bend .row'); ok('bend: moved off the hills, and says so', await place(p) === 0 && /You have been moved/.test(await p.innerText('#s-bend .say'))); await p.click('#s-netz .row'); ok('bend: back at Masada', await place(p) === own && await saved(p) === own);
    await p.selectOption('#place', String(await p.evaluate(() => __sky.PLACES.length - 1))); const pole = await place(p); await tab(p, 'month'); await p.click('#s-half .row'); ok('month from the pole: moved', await place(p) === 0); await tab(p, 'day'); ok('month from the pole: back', await place(p) === pole); errs(p, 'places');
    /* the quiz and the court */
    await p.selectOption('#place', '3'); await p.fill('#date', '2027-03-04'); await p.dispatchEvent('#date', 'change'); const d1 = await day();
    for (const t of ['test', 'court', 'rambam']) for (const back of ['day', 'free', 'month']) { await tab(p, t); await settle(p); if (t === 'test') for (let i = 0; i < 6; i++) { const e = await p.$('[data-quiz=lock],[data-edge],[data-kl]'); await e.click(); await p.click('[data-quiz=next]'); } if (t === 'test' && back === 'day') await p.click('[data-quiz=again]'); await tab(p, back); ok(`${t} then ${back}: Manchester${back === 'month' ? '' : ' on the same day'}`, await p.evaluate(() => __sky.home().place) === L && (back === 'month' || await day() === d1)); await tab(p, 'day'); await p.fill('#date', '2027-03-04'); await p.dispatchEvent('#date', 'change'); }
    await tab(p, 'test'); await tab(p, 'court'); await tab(p, 'rambam'); await tab(p, 'test'); await tab(p, 'free'); ok('quiz, court, Rambam, quiz: still Manchester', await p.evaluate(() => __sky.home().place) === L && await day() === d1); ok('and saved as Manchester', await saved(p) === L); errs(p, 'quiz and court');
    await p.reload(); await p.waitForFunction(() => window.__sky && __sky.S.rd); ok('Manchester after a reload', await place(p) === L); await p.close();
  })());

  /* a typed place has its own clock, whatever clock the device keeps */
  jobs.push((async () => {
    const p = await open('#day', { timezoneId: 'Europe/London' }); await p.selectOption('#place', '99'); const set = async (la, lo) => { await p.fill('#lat', String(la)); await p.dispatchEvent('#lat', 'change'); await p.fill('#lon', String(lo)); await p.dispatchEvent('#lon', 'change'); };
    await set(-36.85, 174.76); await p.fill('#date', '2026-12-22'); await p.dispatchEvent('#date', 'change'); await settle(p); const netz = await p.innerText('#s-netz .row i'); ok('Auckland from London: netz about 05:58', /^05:5\d$/.test(netz), netz); ok('and the clock is named', await p.inputValue('#zone') === 'Pacific/Auckland', await p.inputValue('#zone'));
    await p.selectOption('#zone', 'Asia/Tokyo'); ok('another clock can be chosen', await p.evaluate(() => __sky.zoneOf()) === 'Asia/Tokyo'); await p.reload(); await p.waitForFunction(() => window.__sky && __sky.S.rd); ok('and is kept', await p.evaluate(() => __sky.zoneOf()) === 'Asia/Tokyo' && await place(p) === 99);
    await set(31.7, 35.2); ok('near Yerushalayim keeps Israel\'s clock', await p.inputValue('#zone') === 'Asia/Jerusalem'); for (const [a, o] of [[90, 0], [-90, 0], [0, 180], [0, -150], [66, -180]]) await set(a, o); errs(p, 'typed places'); await p.close();
  })());

  /* the sky survives a bad frame, and losing its graphics */
  jobs.push((async () => {
    const p = await open(); await p.evaluate(() => __sky.visit('masada')); await settle(p); await p.waitForFunction(() => __sky.VIEWS.masada && __sky.VIEWS.masada.tex); await p.waitForTimeout(300); errs(p, 'before the trouble');
    const grab = () => p.evaluate(() => { __sky.settle(); const o = []; for (const id of ['gl', 'cl']) { const c = document.getElementById(id), g = c.getContext('webgl'), b = new Uint8Array(4 * 64); for (let i = 0; i < 64; i++) { const q = new Uint8Array(4); g.readPixels(c.width * ((i % 8) + .5) / 8 | 0, c.height * ((i >> 3) + .5) / 8 | 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, q); b.set(q, i * 4); } o.push([...b]); } return o; }), dif = (a, b) => Math.max(...a.map((l, i) => l.reduce((m, v, j) => m + Math.abs(v - b[i][j]), 0) / l.length));
    const one = await grab();
    await p.evaluate(() => { const o = Moon.skyAt; let n = 0; Moon.skyAt = (...a) => { if (n++ < 1) throw Error('planned'); Moon.skyAt = o; return o(...a); }; __sky.S.az += .001; __sky.resize(); }); await p.waitForTimeout(200); ok('the planned error happened', p.errs.join().includes('planned')); p.errs.length = 0;
    const t0 = await p.evaluate(() => __sky.S.t); await p.click('#play'); await p.waitForTimeout(400); await p.click('#play'); ok('the sky still runs after a bad frame', await p.evaluate(() => __sky.S.t) > t0); await p.evaluate(t => __sky.setT(t), t0);
    await p.evaluate(() => { window.ext = ['gl', 'cl'].map(i => document.getElementById(i).getContext('webgl').getExtension('WEBGL_lose_context')); ext.forEach(e => e.loseContext()); }); await p.waitForTimeout(200); await p.click('#less'); await p.waitForTimeout(200); errs(p, 'graphics lost');
    await p.evaluate(() => ext.forEach(e => e.restoreContext())); await p.waitForTimeout(500); await p.evaluate(t => __sky.setT(t), t0); await p.waitForTimeout(400); const two = await grab(), d = dif(one, two); ok('the same sky and land come back', d < 3, d.toFixed(1)); errs(p, 'graphics back'); await p.close();
  })());

  /* the other tabs, on a phone too */
  for (const o of [{}, { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true }]) jobs.push((async () => {
    const w = o.viewport ? 'phone' : 'desktop', p = await open('', o); for (const t of ['home', 'day', 'month', 'sug', 'court', 'rambam', 'test', 'free']) { await tab(p, t); await settle(p); const r = await p.evaluate(() => [__sky.S.tab, document.documentElement.scrollWidth <= innerWidth, document.getElementById('side').innerText]); ok(`${w} ${t}: opens and fits`, r[0] === t && r[1] && !TEXT.test(r[2]), r.slice(0, 2).join()); }
    const n = await p.evaluate(() => { let n = 0; for (const s of ['[data-view]', '[data-find]', '[data-zod]', '[data-dir]', '[data-tog]', '.opts [data-cloud]', '.opts [data-elev]', '.opts [data-sh]']) for (let i = 0; i < document.querySelectorAll('#side ' + s).length; i++) { document.querySelectorAll('#side ' + s)[i].click(); __sky.settle(); n++; } return n; }); ok(`${w} Look: ${n} buttons`, n > 40, n);
    await tab(p, 'rambam'); for (const s of ['test', 'mis', 'work']) await p.click(`[data-sub=${s}]`); await p.click('#mc-his'); ok(`${w} the Rambam's example`, /18 of 18/.test(await p.innerText('#mc-steps'))); errs(p, w); await p.close();
  })());

  const done = await Promise.allSettled(jobs); done.forEach(r => r.status === 'rejected' && ok('a part of the test stopped', false, r.reason.message.slice(0, 400)));
  await b.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
