/* The moon court and the Rambam's calculation: two panels of the page, which point the 3D sky at the evening they are about. */
{
'use strict';
const M = window.Moon, $ = id => document.getElementById('mc-' + id), mod = M.mod;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MON = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const civil = rd => { const c = M.rdToCivil(rd); return `${c.d} ${MON[c.m]} ${c.y}`; };
/* everything here is reckoned at Yerushalayim, wherever the sky map happens to stand */
const HOME = { ...M.PLACE }, yer = f => { const k = { ...M.PLACE }; Object.assign(M.PLACE, HOME); try { return f(); } finally { Object.assign(M.PLACE, k); } };
let Sky = null;                                          // the sky map, once it has started
const winter = jd => { const t = mod((jd + 0.5) * 24 + 2, 24) + 1 / 120; return String(Math.floor(t) % 24).padStart(2, '0') + ':' + String(Math.floor(t * 60) % 60).padStart(2, '0'); };

/* ================= the sky ================= */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const DUSK = [[0, ['#4a4a92', '#a878a6', '#ffb88a', '#ffe9b4']], [-5, ['#2d2766', '#6d4788', '#ea7f72', '#ffc083']], [-10, ['#191443', '#35275f', '#7d4168', '#c0625f']], [-16, ['#0f0b2a', '#1a1440', '#2c2050', '#4a2c56']]];
const dusk = alt => { let i = 0; while (i < 2 && alt < DUSK[i + 1][0]) i++; const [a, A] = DUSK[i], [b, B] = DUSK[i + 1], t = Math.max(0, Math.min(1, (alt - a) / (b - a))); return A.map((c, k) => mix(c, B[k], t)); };
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const STARS = (() => { const r = rnd(613); return Array.from({ length: 150 }, () => [r(), r() ** 1.3, r()]); })();
const fit = c => { const d = Math.min(3, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h]; };
const ridge = (g, w, h, y, amp, seed, col, step = 5) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + step; x += step) g.lineTo(x, ridgeY(x, y, amp, seed)); g.lineTo(w, h); g.fill(); };
const ridgeY = (x, y, amp, s) => y - amp * (.55 * Math.sin(x / 173 + s) + .3 * Math.sin(x / 71 + s * 2.3) + .15 * Math.sin(x / 29 + s * 4.1));
function backdrop(g, w, h, alt) {
  const c = dusk(alt), hz = h * .8, gr = g.createLinearGradient(0, 0, 0, hz);
  gr.addColorStop(0, c[0]); gr.addColorStop(.5, c[1]); gr.addColorStop(.84, c[2]); gr.addColorStop(1, c[3]);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const a = Math.max(0, Math.min(1, (-alt - 4) / 7));
  if (a) for (const [x, y, m] of STARS) { g.globalAlpha = a * (1 - y * .8) * (.35 + .65 * m); g.fillStyle = '#fff'; g.beginPath(); g.arc(x * w, y * hz * .9, .6 + m * .9, 0, 7); g.fill(); }
  g.globalAlpha = 1; return hz;
}
function crescent(g, x, y, r, ang, lit) {
  const gl = g.createRadialGradient(x, y, r * .6, x, y, r * 5); gl.addColorStop(0, 'rgba(255,240,205,.30)'); gl.addColorStop(1, 'rgba(255,240,205,0)');
  g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 5, 0, 7); g.fill();
  g.save(); g.translate(x, y); g.rotate((ang - 90) * Math.PI / 180);        // lit edge toward +x
  g.fillStyle = 'rgba(235,225,255,.05)'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  const thick = Math.max(2.6, 2 * r * lit * 1.6);
  g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); g.ellipse(0, 0, Math.max(0, r - thick), r, 0, Math.PI / 2, -Math.PI / 2, true); g.fill();
  g.restore();
}
function west(c, jd, o = {}) {
  const [g, w, h] = fit(c); if (!w) return;
  const s = M.skyAt(jd), set = o.sunAz, hz = backdrop(g, w, h, s.sun.alt), k = h * .7 / 25;
  const mid = (set + s.moon.az) / 2, X = az => w * (o.cx || .5) + (mod(az - mid + 180, 360) - 180) * k, Y = a => hz - a * k;
  const sx = X(s.sun.az), gl = g.createRadialGradient(sx, hz, 0, sx, hz, w * .38);
  gl.addColorStop(0, `rgba(255,214,140,${Math.max(.08, .75 + s.sun.alt * .07)})`); gl.addColorStop(1, 'rgba(255,190,120,0)');
  g.fillStyle = gl; g.fillRect(0, 0, w, h);
  if (s.sun.alt > -1.2) { g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(sx, Y(s.sun.alt), h * .035, 0, 7); g.fill(); }
  const r = Math.max(12, h * .043);
  if (s.moon.alt > -4) crescent(g, X(s.moon.az), Y(s.moon.alt), r, M.litAngle(s.moon, s.sun), (1 - Math.cos(M.sep(s.moon, s.sun) * Math.PI / 180)) / 2);
  const n = Math.max(0, Math.min(1, -s.sun.alt / 12));
  ridge(g, w, h, hz + h * .012, h * .018, 1.2, mix('#8d5f8a', '#33244f', n));
  ridge(g, w, h, hz + h * .055, h * .03, 3.4, mix('#573b6b', '#241940', n));
  const near = hz + h * .13; ridge(g, w, h, near, h * .04, 5.1, '#1b1231');
  g.font = `600 ${Math.max(14, h * .036)}px Assistant,sans-serif`; g.textAlign = 'center'; g.fillStyle = '#e9dcf5';
  const px = X(set); g.fillRect(px - .75, hz - 5, 1.5, 12);
  g.fillText('sun set here', Math.max(48, Math.min(w - 48, px)), hz + h * .075);
  g.textAlign = 'left'; g.fillText('south', 14, h - 14); g.textAlign = 'right'; g.fillText('north', w - 14, h - 14);
}
let shown = '';
/* ================= the court ================= */
/* court.js keeps the rules. This half draws them */
const C = window.Court;
const FEAST = { 1: 'Pesach', 5: "Tisha B'Av", 6: 'Rosh Hashanah', 7: 'Yom Kippur and Sukkos', 9: 'Chanukah', 12: 'Purim', 13: 'Purim' }, feast = c => c.m === 12 && M.leap(c.y) ? '' : FEAST[c.m] || '';
const QS = { where: ['Where were you, and how did you see it?', ''], side: ['Which side of the sun was it?', 'לצפונה או לדרומה'], lean: ['Which way did it lean?', 'לאין היה נוטה'], high: ['How high was it?', 'כמה היה גבוה'], wide: ['How wide was it?', 'כמה היה רחב'] };
const REASONS = { calc: "The moon couldn't be seen that night", side: 'It was on the wrong side of the sun', lean: 'It leaned the wrong way', high: 'The height is wrong', apart: "Their heights don't agree", wide: 'The width is wrong', how: 'One of them never properly saw it' };
const TELL = {
  ok: ['Both accounts fit each other and fit the calculation.', 'Kiddush HaChodesh 2:4'],
  step: ['They differ by one storey, which is an honest slip, so the two testimonies combine.', 'Kiddush HaChodesh 2:5'],
  morning: ["They can't have seen the old moon that same morning. It must have been a cloud. But the evening sighting fits the calculation, and that is the one that counts. Rabban Gamliel accepted a pair who said exactly this.", 'Mishnah Rosh Hashanah 2:8, Kiddush HaChodesh 2:6'],
  side: ['The calculation puts the moon on the other side of the sun.', 'Kiddush HaChodesh 2:4, Rosh Hashanah 24a'],
  lean: ['The lit edge faces the sun, so the horns always tip away from it. A moon on one side of the sun has to lean out to that same side.', 'Mishnah Rosh Hashanah 2:6'],
  high: ['Their heights agree with each other, but the moon was nowhere near there.', 'Kiddush HaChodesh 2:4'],
  apart: ['Each one is within a storey of the calculation, but they are two storeys apart from each other. Three against five does not combine.', 'Kiddush HaChodesh 2:5'],
  wide: ['The width grows as the moon moves away from the sun, and it was not that far along, or was further.', 'Kiddush HaChodesh 2:4, 18:3'],
  how: ['A moon seen only in water, in a mirror or through cloud is not seen. Nor is a glimpse that had gone when he looked again. That leaves one witness at most, and you need two.', 'Kiddush HaChodesh 2:5–6'],
  calc: ['Their accounts may agree with each other, but the moon was too close to the sun to be seen.', 'Kiddush HaChodesh 17']
};
const KEEP = 'sky-court'; let G = null, best = null, years = 0, lit = false, why = false;
const store = () => { try { localStorage.setItem(KEEP, JSON.stringify({ G, best, years, lit })); } catch {} };
const usable = g => !!g && g.v === 2 && Array.isArray(g.year) && (g.phase === 'end' || (g.c && Array.isArray(g.c.say) && Array.isArray(g.c.people)));
try { const d = JSON.parse(localStorage.getItem(KEEP)); if (d) { if (usable(d.G)) { G = d.G; lit = !!d.lit; } if (d.best && isFinite(d.best.pts) && d.best.max > 0) best = d.best; years = +d.years || 0; } } catch {}
if (!G) G = C.newYear();
const face = (seed, i) => {
  const skin = ['#c98f63', '#a86f48', '#dcae84'][Math.floor(seed * 3)], robe = ['#6d4fa3', '#b5503f', '#3f7f86', '#8a6a35'][Math.floor(seed * 40) % 4], wrap = ['#f0e4cc', '#e8c477', '#cdd8ea'][Math.floor(seed * 300) % 3], hair = ['#3a2a22', '#6b5444', '#d8d2c8'][Math.floor(seed * 2000) % 3];
  return `<svg viewBox="0 0 60 60" aria-hidden="true"><rect width="60" height="60" fill="${i ? '#4b3a7d' : '#57407f'}"/><path d="M6 62Q8 43 30 42Q52 43 54 62Z" fill="${robe}"/><path d="M14 47Q9 12 30 10Q51 12 46 47Q40 40 40 27H20Q20 40 14 47Z" fill="${wrap}"/><ellipse cx="30" cy="29" rx="11" ry="13" fill="${skin}"/><path d="M19 30Q18 51 30 52Q42 51 41 30Q38 37 30 35.500Q22 37 19 30Z" fill="${hair}"/><path d="M18.500 23Q30 16 41.500 23L41 18Q30 11 19 18Z" fill="${robe}"/><circle cx="25.500" cy="27.500" r="1.400" fill="#1d1535"/><circle cx="34.500" cy="27.500" r="1.400" fill="#1d1535"/><path d="M27 39.500Q30 41 33 39.500" stroke="${skin}" stroke-width="1.600" fill="none"/></svg>`;
};
const cap = s => s[0].toUpperCase() + s.slice(1), friday = c => mod(c.rd, 7) === 5, sitting = () => G.phase === 'ask';
const dirWord = d => d ? (d > 0 ? 'north, to the right' : 'south, to the left') : 0, broad = ['a thread', 'a thin blade', 'a broad rim'];
const SUM = {
  side: c => dirWord(c.dir) ? dirWord(c.dir) + ' of the sun' : 'almost straight above the sun', lean: c => dirWord(c.dir) ? `horns tipped ${dirWord(c.dir)}` : 'horns almost straight up',
  high: c => `${c.alt.toFixed(1)}° up, about ${C.NUM[c.h]}`, wide: c => `${broad[c.w]}, ${(c.lit * 100).toFixed(1)}% of the face lit`
};
const lawText = c => { const lo = c.rising ? 9 : 10, hi = c.rising ? 15 : 24; return `<p>At this season, a longitude of ${lo}° or less can never be seen, and one over ${hi}° always is (17:3–4). In between, look at the arc.</p><p>An arc of 9° or less is never seen, and over 14° always is (17:15). Between those, the shorter the arc, the more longitude it needs (17:17–21):</p><table class="lawt"><tr><th>Arc</th>${[9, 10, 11, 12, 13].map(a => `<td>${a}–${a + 1}°</td>`).join('')}</tr><tr><th>Longitude</th>${[13, 12, 11, 10, 9].map(a => `<td>${a}°</td>`).join('')}</tr></table>`; };
function drawCourt() { if (!Sky || sitting()) return; const c = G.c; if (!c) return G.last && Sky.west(G.last.jd, G.last.sunAz); lit ? Sky.fires(c.rd + (friday(c) ? 1 : 0)) : Sky.west(c.jd, c.sunAz); }
/* Beis Yaazek hides the sky until the ruling. Its shadows are the clock */
const HOUR = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Last'];
function scene() {
  const used = C.HOURS - (G.c ? C.left(G) : 0), n = sitting() ? used : 7, imgs = $('scene').querySelectorAll('img'), src = i => `views/court-${i}.jpg`;
  if (sitting() && shown === 'court') { const old = imgs[0].classList.contains('up') ? 0 : 1; if (imgs[old].getAttribute('src') !== src(n)) { const next = imgs[1 - old]; next.onload = () => { next.classList.add('up'); imgs[old].classList.remove('up'); }; next.src = src(n); if (!imgs[old].getAttribute('src')) next.classList.add('up'), imgs[old].classList.remove('up'); new Image().src = src(Math.min(7, n + 1)); } }
  $('hour').textContent = `${HOUR[Math.min(6, used)]} hour`; Sky && Sky.cover();
}
/* the months since the last sitting, in which nobody came */
function between() {
  const l = []; for (let i = G.year.length - 1 - (G.phase === 'done' ? 1 : 0); i >= 0 && G.year[i].none; i--) l.unshift(G.year[i]); if (!l.length) return '';
  const nm = a => a.map(x => M.monthName(x.y, x.m)).join(a.length > 2 ? ', ' : ' and '), no = l.filter(x => !x.set), set = l.filter(x => x.set);
  return (no.length ? `No witnesses came for ${nm(no)}, so the month before ${no.length > 1 ? 'each ' : 'it '}was full. ` : '') + (set.length ? `After an earlier mistake the count was out of step with the moon, so the court fixed ${nm(set)} by calculation, with no sitting (18:8).` : '');
}
function render(sky) {
  const c = G.c, done = G.phase === 'done', end = G.phase === 'end'; $('sit').hidden = end; $('led').hidden = end;
  if (end) { $('month').textContent = 'The year is over'; $('date').textContent = ''; $('act').hidden = $('why').hidden = true; showEnd(); scene(); if (sky) drawCourt(); return; }
  const left = C.left(G); $('month').textContent = `${M.monthName(c.y, c.m)} ${c.y}`;
  $('date').textContent = `${c.summer ? 'The dusty season' : 'The rainy season'}${feast(c) ? `. ${feast(c)} depends on this month` : ''}.`; $('gap').textContent = between(); $('gap').hidden = !$('gap').textContent;
  $('hours').textContent = left === 1 ? '1 hour left' : `${left} hours left`; $('dial').innerHTML = Array.from({ length: C.HOURS }, (_, i) => `<b class="${i >= left ? 'gone' : ''}"></b>`).join('');
  const calc = k => G.asked['c' + k] || done, started = C.QS.some(k => G.asked['0' + k]);
  const cost = (k, t, l) => `<button class="sum" data-q="c${k}" aria-label="${l}, one hour">${t}</button>`;
  const who = i => `<div class="who">${face(c.look[i], i)}<div><b>${esc(c.people[i][0])}</b><span>${esc(c.people[i][1])}</span></div></div>`;
  $('led').innerHTML = who(0) + who(1) + (G.called || done ? '' : `<p class="wait">${started ? `When you are satisfied with ${esc(c.people[0][0])}, call in the second.` : `${esc(c.people[0][0])} is the greater of the two, so he goes in first. Ask him something.`}</p><button data-call ${started ? '' : 'disabled'}>Call him in</button>`) +
    C.QS.map(k => `<div class="ask"><span>${QS[k][0]}${QS[k][1] ? ` <span lang="he" dir="rtl">${QS[k][1]}</span>` : ''}</span>${SUM[k] && !calc(k) ? cost(k, 'Calculate', `Calculate: ${QS[k][0]}`) : ''}${SUM[k] && calc(k) ? `<small>The calculation says ${SUM[k](c)}.</small>` : ''}</div>` + [0, 1].map(i => G.asked[i + k] || done ? `<div class="a">${esc(c.say[i][k])}</div>` : i && !G.called ? '<div class="no" aria-hidden="true"></div>' : `<button data-q="${i + k}" aria-label="Ask ${esc(c.people[i][0])}: ${QS[k][0]}">Ask ${esc(c.people[i][0])}</button>`).join('')).join('') +
    `<div class="ask"><span>Could the moon be seen at all?</span>${calc('fig') ? '' : cost('fig', 'Calculate', 'Calculate the longitude and the arc of sighting')}</div>` + (calc('fig') ? [['Longitude', c.long1], ['Arc of sighting', c.arc]].map(r => `<div class="fig2">${r[0]}<b>${M.dm(r[1])}</b></div>`).join('') : '');
  $('lawb').innerHTML = lawText(c); $('law').hidden = done; if (G.asked.cfig && !done) $('law').open = true;
  $('act').hidden = done; $('why').hidden = done || !why; $('nope').setAttribute('aria-pressed', why);
  if (done) showOut(c); else $('out').innerHTML = ''; scene(); if (sky) drawCourt();
}
const calendarNote = g => { const c = g.c, now = M.toRD(c.y, c.m, 1), d = now - (g.log.said ? c.rd : c.rd + 1); return d ? ` Today's fixed calendar puts this Rosh Chodesh ${Math.abs(d) === 1 ? 'a day' : Math.abs(d) + ' days'} ${d > 0 ? 'later' : 'earlier'}.` : ''; };
function showOut(c) {
  const L = G.log, t = TELL[c.kind], good = C.honest(c), f = feast(c), s = C.score(G);
  const count = d => f ? ` ${f} will be counted from ${d}.` : '';
  const head = L.night ? 'Night fell before you ruled' : L.right ? (good ? 'Mekudash, mekudash!' : L.named ? 'Rightly sent away' : 'Right ruling, wrong reason') : good ? 'You turned away honest witnesses' : 'You were taken in';
  const after = L.said ? (good ? `${friday(c) ? 'Today is Friday, so the fires wait until Shabbos is out. Then they' : 'Tonight the fires'} go up from Har HaZeisim, where you are standing now.${count('today')}` : `It stands all the same. Once the court has declared the month it counts, even in error (2:10).${count('today')}`) : `${L.night ? 'With no declaration before nightfall' : 'So'} the month is full, and Rosh Chodesh is tomorrow${L.night ? ' (2:8)' : ''}.${count('tomorrow')}`;
  const spot = c.close && good ? ` It was a close one: the figures only just allow a sighting. ${c.spot === 'high' ? 'They stood high up' : c.spot === 'low' ? 'They stood low down' : 'They stood in an ordinary place'}, in ${c.summer ? 'the dusty season, when the court presses harder' : 'the rainy season, when the air is clear'} (18:4).` : '';
  const truth = c.kind === 'calc' ? ` The longitude was ${M.dm(c.long1)} and the arc ${M.dm(c.arc)}.` : !good && !L.named ? ` What was wrong: ${REASONS[c.kind][0].toLowerCase()}${REASONS[c.kind].slice(1)}.` : '', off = c.rd - M.thirtieth(c.y, c.m);
  $('out').innerHTML = `<div class="out ${L.right ? '' : 'bad'}"><h3>${head}</h3><p>${t[0]}${truth}${spot}</p><p>${after}${calendarNote(G)}</p><p class="src">${t[1]}</p><p><b>${L.pts} of 2 marks.</b> ${s.pts} of ${s.max} so far this year.</p><div class="act"><button data-act="next">On to the next month</button>${lit ? '<button data-act="moon">See the moon they saw</button>' : ''}${off === 0 || off === 1 ? `<button data-work="${c.y}:${c.m}:${off}">See the whole calculation</button>` : ''}</div></div>`;
}
const pct = s => s.pts / s.max;
function showEnd() {
  const s = C.score(G), row = x => x.none ? (x.set ? 'Set by calculation' : 'No witnesses') : x.night ? `Night fell${x.right ? ', no harm done' : ''}` : x.right ? (x.named === false ? 'Right, wrong reason' : 'Right') : 'Wrong';
  $('out').innerHTML = `<div class="out"><h3>${s.pts === s.max ? 'A flawless year' : `${s.pts} of ${s.max} marks`}</h3><p>You ruled rightly in ${s.right} of the ${s.n} months in which witnesses came.${best ? ` ${G.fresh ? 'That is your best year yet.' : `Your best year is ${best.pts} of ${best.max}.`}` : ''}</p><ul class="score">${G.year.map(x => `<li><b>${M.monthName(x.y, x.m)}</b><span>${row(x)}</span></li>`).join('')}</ul><div class="act"><button data-act="again">Sit for another year</button></div></div>`;
}
const near = e => e.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
function ruled() { why = false; lit = G.log.said && C.honest(G.c); store(); render(true); Sky && Sky.top(); $('out').firstElementChild.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }); }
$('reasons').innerHTML = Object.entries(REASONS).map(r => `<button data-r="${r[0]}">${r[1]}</button>`).join('');
$('led').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; if ('call' in b.dataset) C.call(G); else if (!C.ask(G, b.dataset.q)) return;
  if (G.phase === 'done') return ruled(); store(); render(); const n = $('led').querySelector('button:not(:disabled)'); if (n && e.detail === 0) n.focus({ preventScroll: true });
});
$('yes').addEventListener('click', () => { C.rule(G, true); ruled(); });
$('nope').addEventListener('click', () => { why = !why; render(); if (why) near($('why')); });
$('reasons').addEventListener('click', e => { const r = e.target.dataset?.r; if (r) { C.rule(G, false, r); ruled(); } });
$('out').addEventListener('click', e => {
  const a = e.target.dataset?.act; if (!a) return; if (a === 'moon') { lit = false; store(); drawCourt(); return render(); }
  if (a === 'next') { G.last = { jd: G.c.jd, sunAz: G.c.sunAz }; C.advance(G); if (G.phase === 'end') { const s = C.score(G); years++; if (s.n && (!best || pct(s) > pct(best) || pct(s) === pct(best) && s.max > best.max)) { best = { pts: s.pts, max: s.max }; G.fresh = true; } } } else G = C.newYear();
  lit = why = false; $('law').open = false; store(); render(true); Sky && Sky.top();
});

/* ================= work it out ================= */
let W = { y: 5787, m: 11, off: 1, mins: 25 }, E;
const reach = () => { const y = M.rdToCivil(M.thirtieth(W.y, W.m)); return !y.old && y.y >= 1800 && y.y < 2100; };
const HIS = { sunMean: '35° 38′ 33″', sun: '37° 09′', moonMean: '53° 36′ 39″', path: '103° 21′ 46″', double: '35° 56′ 12″', course: '108°', corr: '−5° 01′', moon: '48° 36′', node: '177° 30′', lat1: '3° 53′ south', long1: '11° 27′', long2: '10° 27′', lat2: '4° 03′ south', circuit: '1° 01′', long3: '11° 28′', long4: '13° 46′', height: '−2° 35′', arc: '11° 11′' };
const ZONE = { A: ['Easily seen', 'by the naked eye in clear air'], B: ['Borderline', 'naked eye only in very good conditions'], C: ['Not to the naked eye', 'binoculars or a telescope would find it'], D: ['Not visible', 'even with a telescope'] };
function months() { $('mo').innerHTML = M.monthOrder(W.y).map(m => `<option value="${m}">${M.monthName(W.y, m)}</option>`).join(''); if (!M.monthOrder(W.y).includes(W.m)) W.m = 12; $('mo').value = W.m; $('yr').value = W.y; }
const clock = jd => Sky && reach() ? Sky.clock(jd) : winter(jd);
function drawWork(move) { yer(() => {
  const jd = E.e.sunset + W.mins / 1440, far = !reach(); $('pic').hidden = $('far').hidden = !far;
  if (far) west($('flat'), jd, { sunAz: E.sunAz });
  const s = M.skyAt(jd); $('minsL').textContent = `${clock(jd)}, ${W.mins} minutes after sunset. ` + (s.moon.alt > -.6 ? `The moon is ${s.moon.alt < .5 ? 'on the horizon' : Math.round(s.moon.alt) + '° up'}.` : 'The moon has set.');
  if (!far && Sky && move) Sky.west(jd, E.sunAz, move === 'time');
}); }
function work() { yer(() => {
  const rd = M.thirtieth(W.y, W.m) + W.off, r = M.rambam(rd), e = M.evening(rd), his = rd === M.EPOCH + 29; E = { r, e, sunAz: M.skyAt(e.sunset).sun.az };
  $('ev0').setAttribute('aria-pressed', !W.off); $('ev1').setAttribute('aria-pressed', !!W.off); $('his').setAttribute('aria-pressed', his);
  const ns = v => M.dm(Math.abs(v)) + (v < 0 ? ' south' : ' north'), sg = v => (v > 0 ? '+' : '') + M.dm(v), place = v => `${M.SIGNS[Math.floor(v / 1800)]} <span lang="he" dir="rtl">${M.MAZAL[Math.floor(v / 1800)]}</span>`;
  const T = [
    ['Where is the sun?', [[`Days since the starting point, 3 Nisan 4938`, r.days.toLocaleString('en-GB'), '11:16'], ['Average place of the sun', M.dms(r.sunMean), '12:2', 'sunMean'], ['Its high point', M.dms(r.apogee), '12:2'], ['Correction, from the table', sg(r.sunCorr), '13:4'], [`True place of the sun, in ${place(r.sun)}`, M.dm(r.sun), '13:9', 'sun']]],
    ['Where is the moon?', [[`Average place of the moon${r.season ? `, with ${sg(r.season)} for the season` : ''}`, M.dms(r.moonMean), '14:4', 'moonMean'], ['Its place on the small circle', M.dms(r.path), '14:4', 'path'], ['Double distance from the sun', M.dms(r.double), '15:1', 'double'], [`Corrected place on the small circle (+${r.doubleAdd}°)`, r.course + '°', '15:3', 'course'], ['Correction, from the table', sg(r.moonCorr), '15:6', 'corr'], [`True place of the moon, in ${place(r.moon)}`, M.dm(r.moon), '15:9', 'moon']]],
    ['How far is it off the sun’s path?', [['Where the two paths cross, the “head”', M.dm(r.node), '16:3', 'node'], ['First latitude', ns(r.lat1), '16:10', 'lat1']]],
    ['What will the eye see?', [['First longitude, moon minus sun', M.dm(r.long1), '17:1', 'long1'], [`Second longitude, ${r.parLon}′ less for parallax`, M.dm(r.long2), '17:5', 'long2'], ['Second latitude', ns(r.lat2), '17:8', 'lat2'], [`“Circuit”, ${r.circuitName} of that`, M.dm(r.circuit), '17:10', 'circuit'], ['Third longitude', M.dm(r.long3), '17:11', 'long3'], ['Fourth longitude, for how steeply it sets', M.dm(r.long4), '17:12', 'long4'], ['Two thirds of the first latitude', sg(r.height), '17:12', 'height'], ['Arc of sighting <span lang="he" dir="rtl">קשת הראיה</span>', M.dm(r.arc), '17:12', 'arc', 1]]]];
  let hit = 0, all = 0;
  $('steps').innerHTML = T.map(([h, rows]) => `<h3>${h}</h3><table><tbody>${rows.map(([a, v, ref, k, big]) => { let ok = ''; if (his && k) { all++; if (HIS[k] === v) { hit++; ok = '<span class="ok" title="Matches his printed figure"> ✓</span>'; } } return `<tr class="${big ? 'big' : ''}"><td>${a}</td><td>${v}${ok}</td><td>${ref}</td></tr>`; }).join('')}</tbody></table>`).join('') + (his ? `<p class="law">${hit} of ${all} figures match the ones the Rambam gives for this evening in chapters 15 to 17.</p>` : '');
  const z = ZONE[e.zone];
  $('both').innerHTML = `<div><span>The Rambam</span><b>${r.seen ? 'It will be seen' : 'It won’t be seen'}</b><p>${r.rule}. (${r.ref})</p></div><div><span>Modern astronomy</span><b>${z[0]}</b><p>${z[1][0].toUpperCase() + z[1].slice(1)}. ${e.lag > 1 ? `The moon sets ${Math.round(e.lag)} minutes after the sun, ${(e.lit * 100).toFixed(1)}% lit.` : 'The moon sets before the sun.'}</p></div><p class="src" style="grid-column:1/-1">Evening of ${civil(rd - 1)}${M.rdToCivil(rd).old ? ' (Julian)' : ''}. Sunset in Jerusalem ${clock(e.sunset)}${reach() ? '' : ', winter time'}.</p>`;
  });
  drawWork(shown === 'rambam' && 1);
}
$('yr').addEventListener('change', e => { const v = Math.round(+e.target.value); W.y = Math.min(5900, Math.max(4938, v || 5787)); if (W.y === 4938 && W.m >= 7) W.m = 2; months(); work(); });
$('mo').addEventListener('change', e => { W.m = +e.target.value; work(); });
$('walk').addEventListener('click', () => Sky.month(W.y, W.m));
$('ev0').addEventListener('click', () => { W.off = 0; work(); }); $('ev1').addEventListener('click', () => { W.off = 1; work(); });
$('his').addEventListener('click', () => { W = { y: 4938, m: 2, off: 0, mins: 20 }; W.off = M.EPOCH + 29 - M.thirtieth(4938, 2); $('mins').value = 20; months(); work(); });
$('mins').addEventListener('input', e => { W.mins = +e.target.value; drawWork('time'); });

/* ================= was he right? ================= */
const CENT = [4938, 5787], cache = {}; let which = 0, P = [];
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const AX = { x0: 5, x1: 26, y0: 3, y1: 26, l: 46, r: 8, t: 8, b: 50 };
function scatter() {
  const c = $('scat'); if (!c.clientWidth) return; c.style.height = Math.min(500, Math.max(320, c.clientWidth * .82)) + 'px'; const [g, w, h] = fit(c), a = AX;
  const X = v => a.l + (v - a.x0) / (a.x1 - a.x0) * (w - a.l - a.r), Y = v => h - a.b - (v - a.y0) / (a.y1 - a.y0) * (h - a.t - a.b);
  g.font = '15px Assistant,sans-serif'; g.fillStyle = css('--soft'); g.strokeStyle = '#392d62'; g.lineWidth = 1; g.textAlign = 'center';
  for (let v = 5; v <= 25; v += 5) { g.beginPath(); g.moveTo(X(v), a.t); g.lineTo(X(v), h - a.b); g.stroke(); g.fillText(v + '°', X(v), h - a.b + 19); }
  g.fillText('First longitude', (w + a.l) / 2, h - 8); g.textAlign = 'right';
  for (let v = 5; v <= 25; v += 5) { g.beginPath(); g.moveTo(a.l, Y(v)); g.lineTo(w - a.r, Y(v)); g.stroke(); g.fillText(v + '°', a.l - 8, Y(v) + 5); }
  g.save(); g.translate(13, (h - a.b) / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('Arc of sighting', 0, 0); g.restore();
  P = []; const col = { A: css('--yes'), B: css('--edge'), C: css('--no'), D: css('--no') };
  for (const p of cache[which] || []) { const x = p.L / 60, y = p.a / 60; if (x < a.x0 || x > a.x1 || y < a.y0 || y > a.y1) continue; const q = { ...p, px: X(x), py: Y(y) }; P.push(q); g.fillStyle = col[p.z]; g.globalAlpha = .85; g.beginPath(); g.arc(q.px, q.py, 3.1, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  for (const q of P) if (q.off) { g.strokeStyle = css('--ink'); g.lineWidth = 2; g.beginPath(); g.arc(q.px, q.py, 6.500, 0, 7); g.stroke(); }
  const st = [[26, 9], [13, 9], [13, 10], [12, 10], [12, 11], [11, 11], [11, 12], [10, 12], [10, 13], [9, 13], [9, 26]];
  for (const [lw, cc] of [[6, css('--bg')], [3, css('--moon')]]) { g.lineWidth = lw; g.strokeStyle = cc; g.lineJoin = 'round'; g.beginPath(); st.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); g.stroke(); }
  g.textAlign = 'right'; g.font = '700 16px Assistant,sans-serif';
  const lab = (t, x, y) => { g.lineWidth = 5; g.strokeStyle = css('--bg'); g.strokeText(t, x, y); g.fillStyle = css('--moon'); g.fillText(t, x, y); };
  lab('Rambam: seen', w - a.r - 8, Y(9) - 10); lab('Rambam: not seen', w - a.r - 8, Y(9) + 22);
}
function tally() {
  const t = { Y: { A: 0, B: 0, N: 0 }, N: { A: 0, B: 0, N: 0 } }; let hard = 0; for (const p of cache[which]) { t[p.s ? 'Y' : 'N'][p.z === 'A' || p.z === 'B' ? p.z : 'N']++; hard += p.hard; }
  const n = cache[which].length, bad = t.Y.N + t.N.A, f = v => v.toLocaleString('en-GB');
  $('bad').textContent = bad; $('badT').textContent = `flat contradictions in ${f(n)} evenings, ringed on the chart where they fall inside it. Another ${f(t.Y.B + t.N.B)} are borderline, where the modern criterion won't commit. ${f(hard)} evenings needed his full calculation; the longitude alone settled the rest.`;
  $('conf').innerHTML = `<thead><tr><th></th><th>Easily seen</th><th>Border&shy;line</th><th>Not visible</th></tr></thead><tbody><tr><th>Rambam: seen</th><td>${f(t.Y.A)}</td><td>${f(t.Y.B)}</td><td class="off">${t.Y.N}</td></tr><tr><th>Rambam: not seen</th><td class="off">${t.N.A}</td><td>${f(t.N.B)}</td><td>${f(t.N.N)}</td></tr></tbody>`;
}
function century(i) {
  which = i; $('c0').setAttribute('aria-pressed', !i); $('c1').setAttribute('aria-pressed', !!i);
  if (cache[i]?.length && cache[i].done) { scatter(); tally(); return; }
  const out = cache[i] = []; let y = CENT[i]; const end = y + 100;
  const go = () => {
    const t = performance.now();
    yer(() => { while (y < end && performance.now() - t < 24) { for (const m of M.monthOrder(y)) for (const o of [0, 1]) { const rd = M.thirtieth(y, m) + o, r = M.rambam(rd), z = M.evening(rd).zone; out.push({ rd, y, m, L: r.long1, a: r.arc, s: r.seen, z, hard: !/^17:[34]$/.test(r.ref), off: r.seen ? 'CD'.includes(z) : z === 'A' }); } y++; } });
    if (which !== i) { if (y < end) cache[i] = null; return; }
    if (y < end) { $('badT').textContent = `Working through the century: ${y - CENT[i]} of 100 years`; $('bad').textContent = '…'; setTimeout(go); } else { out.done = 1; scatter(); tally(); }
  }; go();
}
$('c0').addEventListener('click', () => century(0)); $('c1').addEventListener('click', () => century(1));
const hover = e => { const b = $('scat').getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, d = 18; for (const p of P) { const q = Math.hypot(p.px - x, p.py - y); if (q < d) { d = q; best = p; } } const t = $('tip'); t.hidden = !best; if (!best) return; t.textContent = `Evening of ${civil(best.rd - 1)}. Longitude ${M.dm(best.L)}, arc ${M.dm(best.a)}. Rambam: ${best.s ? 'seen' : 'not seen'}. Modern: ${ZONE[best.z][0].toLowerCase()}.`; const top = $('scat').offsetTop; t.style.left = Math.min(best.px + 12, b.width - 235 > 0 ? b.width - 235 : 0) + 'px'; t.style.top = top + best.py + 14 + 'px'; };
$('scat').addEventListener('pointermove', hover); $('scat').addEventListener('pointerdown', hover); $('scat').addEventListener('pointerleave', () => $('tip').hidden = true);

/* ================= the misprints ================= */
const RAD = Math.PI / 180, eq = a => Math.atan2(.0899 * Math.sin(a * RAD), 1 + .0899 * Math.cos(a * RAD)) / RAD * 60;
$('misT').innerHTML = [12, 15, 17].map(i => `<tr><th>${i * 10}°</th><td class="off">${M.dm(M.MOON_PRINT[i])}</td><td>${M.dm(eq(i * 10))}</td><td>${M.dm(M.MOON_T[i])}</td></tr>`).join('');
function misprints() {
  const s = $('mis'), w = s.clientWidth; if (!w) return; const h = 380, l = 38, b = 48, X = a => l + a / 180 * (w - l - 14), Y = m => h - b - m / 330 * (h - b - 12);
  let o = ''; for (let d = 0; d <= 5; d++) o += `<line x1="${l}" x2="${w - 14}" y1="${Y(d * 60)}" y2="${Y(d * 60)}" stroke="#392d62"/><text x="${l - 8}" y="${Y(d * 60) + 5}" text-anchor="end">${d}°</text>`;
  for (let a = 0; a <= 180; a += 30) o += `<text x="${X(a)}" y="${h - b + 20}" text-anchor="middle">${a}°</text>`;
  o += `<text x="${(w + l) / 2}" y="${h - 6}" text-anchor="middle">Moon’s place on its small circle</text><path d="M${Array.from({ length: 91 }, (_, i) => X(i * 2).toFixed(1) + ' ' + Y(eq(i * 2)).toFixed(1)).join('L')}" fill="none" stroke="var(--no)" stroke-width="2.5"/>`;
  M.MOON_PRINT.forEach((v, i) => { const bad = v !== M.MOON_T[i], x = X(i * 10); if (bad) o += `<line x1="${x}" x2="${x}" y1="${Y(M.MOON_T[i])}" y2="${Y(v)}" stroke="var(--rose)" stroke-width="2"/>`; o += `<circle cx="${x}" cy="${Y(v)}" r="${bad ? 7 : 4.5}" fill="var(--${bad ? 'rose' : 'moon'})" stroke="var(--deep)" stroke-width="2"><title>${i * 10}°: prints ${M.dm(v)}, formula ${M.dm(eq(i * 10))}</title></circle>`; });
  o += `<text class="hi" x="${X(120) - 14}" y="${Y(260) + 20}" text-anchor="end">20′ too low</text><text class="hi" x="${X(150) + 12}" y="${Y(228) - 6}">1° too</text><text class="hi" x="${X(150) + 12}" y="${Y(228) + 11}">high</text><text class="hi" x="${X(170) + 6}" y="${Y(119) - 14}" text-anchor="middle">again</text>`;
  s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.innerHTML = o;
}

/* ================= the two panels ================= */
let sub = 'work', counted = false;
function pane(k) {
  sub = k; for (const x of ['work', 'test', 'mis']) $('s-' + x).hidden = x !== k; document.querySelectorAll('[data-sub]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sub === k));
  if (k === 'test') { if (!counted) { counted = true; century(which); } else if (cache[which]?.done) scatter(); } if (k === 'mis') misprints();
}
document.querySelector('.sub').addEventListener('click', e => { const k = e.target.dataset?.sub; if (k) pane(k); });
$('mins').value = W.mins; months(); work(); render();
let wide = 0; new ResizeObserver(() => { const w = document.getElementById('side').clientWidth; if (w === wide) return; wide = w; if (shown === 'rambam') { pane(sub); if (sub === 'work') drawWork(); } }).observe(document.getElementById('side'));
if (document.fonts) document.fonts.ready.then(() => { if (shown === 'rambam') pane(sub); });
window.Rambam = {
  /* called when a tab opens; the sky hands over its controls the first time */
  open(k, sky) { Sky = sky; shown = k; if (k === 'court') { render(true); } else if (k === 'rambam') { work(); pane(sub); } },
  load(y, m, off) { W = { y, m, off: +off ? 1 : 0, mins: 25 }; $('mins').value = 25; months(); sub = 'work'; },
  where: () => G.phase === 'ask' && (G.year.some(x => !x.none) || Object.keys(G.asked).length) ? `Your sitting for ${M.monthName(G.c.y, G.c.m)} is waiting, ${C.left(G)} ${C.left(G) === 1 ? 'hour' : 'hours'} left` : 'Question the witnesses and declare the month',
  sitting: () => shown === 'court' && sitting(),
  snap: () => ({ G, lit, W, which, sub }),
  restore(d) { try { if (usable(d.G)) { G = d.G; lit = !!d.lit; } if (d.W) W = d.W; which = d.which || 0; sub = d.sub || 'work'; $('mins').value = W.mins; months(); work(); render(); } catch { G = C.newYear(); } },
  get G() { return G; }, get W() { return W; }
};
}
