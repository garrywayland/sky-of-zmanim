/* Beis Yaazek engine. No dependencies; runs in the browser (window.Moon) and in node (module.exports).
   1. The fixed Hebrew calendar.
   2. The Rambam's visibility calculation, Hilchos Kiddush HaChodesh ch. 12-17, step by step, with his rounding.
   3. Modern sun and moon positions (Meeus, Astronomical Algorithms ch. 25 and 47) and Odeh's 2004 crescent criterion.
   Angles in part 2 are whole arc-seconds, so the arithmetic is exact in the way his is. */
(function (root) {
'use strict';
const mod = (a, n) => ((a % n) + n) % n;

/* ---------- 1. Hebrew calendar. Months: 1 = Nisan ... 7 = Tishrei ... 12 = Adar (I), 13 = Adar II ---------- */
const leap = y => mod(7 * y + 1, 19) < 7;
const elapsed = y => {
  const m = Math.floor((235 * y - 234) / 19), p = 12084 + 13753 * m;
  const d = 29 * m + Math.floor(p / 25920);
  return mod(3 * (d + 1), 7) < 3 ? d + 1 : d;
};
const newYear = y => {
  const a = elapsed(y - 1), b = elapsed(y), c = elapsed(y + 1);
  return -1373427 + b + (c - b === 356 ? 2 : b - a === 382 ? 1 : 0);
};
const yearLen = y => newYear(y + 1) - newYear(y);
const monthsIn = y => leap(y) ? 13 : 12;
const monthLen = (y, m) => {
  if ([2, 4, 6, 10, 13].includes(m)) return 29;
  if (m === 12) return leap(y) ? 30 : 29;
  if (m === 8) return yearLen(y) % 10 === 5 ? 30 : 29;
  if (m === 9) return yearLen(y) % 10 === 3 ? 29 : 30;
  return 30;
};
const monthOrder = y => { const o = [7, 8, 9, 10, 11, 12]; if (leap(y)) o.push(13); return o.concat([1, 2, 3, 4, 5, 6]); };
const toRD = (y, m, d) => {
  let r = newYear(y);
  for (const k of monthOrder(y)) { if (k === m) break; r += monthLen(y, k); }
  return r + d - 1;
};
const rdToCivil = rd => {                            // Julian calendar before 15 October 1582
  if (rd >= 577736) return { ...rdToGreg(rd), old: false };
  const c = rd + 1721425 + 32082, d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
  return { d: e - Math.floor((153 * m + 2) / 5) + 1, m: m + 3 - 12 * Math.floor(m / 10), y: d - 4800 + Math.floor(m / 10), dow: mod(rd, 7), old: true };
};
const NAMES = ['', 'Nisan', 'Iyar', 'Sivan', 'Tammuz', 'Av', 'Elul', 'Tishrei', 'Cheshvan', 'Kislev', 'Teves', 'Shevat', 'Adar', 'Adar II'];
const monthName = (y, m) => m === 12 && leap(y) ? 'Adar I' : NAMES[m];
/* the month before (y, m), as [y, m] */
const prevMonth = (y, m) => { const o = monthOrder(y), i = o.indexOf(m); return i ? [y, o[i - 1]] : [y - 1, 6]; };
/* R.D. of the 30th day counted from the previous Rosh Chodesh: the evening that begins it is the night of sighting */
const thirtieth = (y, m) => { const p = prevMonth(y, m); return toRD(p[0], p[1], 1) + 29; };
const rdToGreg = rd => { const d = new Date(Date.UTC(1970, 0, 1) + (rd - 719163) * 864e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), dow: d.getUTCDay() }; };

/* ---------- 2. The Rambam ---------- */
const S = (d, m = 0, s = 0) => d * 3600 + m * 60 + s;
const FULL = S(360);
const EPOCH = toRD(4938, 1, 3);                    // 11:16, the night before Thursday 3 Nisan 4938
/* motion in 10000, 1000, 100, 10, 1 and 29 days, exactly as he lists them, and the position at the epoch */
const RATE = {
  sun:    { t: [S(136,28,20), S(265,38,50), S(98,33,53),  S(9,51,23),   S(0,59,8)],  m29: S(28,35,1), at: S(7,3,32) },      // 12:1-2
  apogee: { t: [S(0,25),      S(0,2,30),    15,           1.5,          0.15],       m29: 4,          at: S(86,45,8) },     // 12:2
  moon:   { t: [S(3,58,20),   S(216,23,50), S(237,38,23), S(131,45,50), S(13,10,35)], m29: S(22,6,56), at: S(31,14,43) },   // 14:1-4
  path:   { t: [S(329,48,20), S(104,58,50), S(226,29,53), S(130,39,0),  S(13,3,54)], m29: S(18,53,4), at: S(84,28,42) },    // 14:3-4
  node:   { t: [S(169,31,40), S(52,57,10),  S(5,17,43),   S(0,31,47),   S(0,3,11)],  m29: S(1,32,9),  at: S(180,57,28) }    // 16:2
};
const mean = (k, days) => {
  const r = RATE[k], back = days < 0; let n = Math.abs(days), sum = 0;
  const units = [10000, 1000, 100, 10, 1];
  for (let i = 0; i < 5; i++) {
    if (i === 3 && n === 29) { sum += r.m29; break; }
    sum += Math.floor(n / units[i]) * r.t[i]; n %= units[i];
  }
  return mod(r.at + (back ? -sum : sum), FULL);
};
/* tables of corrections, in arc-minutes, for every ten degrees */
const SUN_T  = [0, 20, 40, 58, 75, 89, 101, 111, 117, 119, 118, 113, 105, 93, 79, 61, 42, 21, 0];              // 13:4
const MOON_T = [0, 50, 98, 144, 186, 224, 256, 281, 300, 305, 308, 299, 280, 251, 213, 168, 116, 59, 0];      // 15:6, manuscripts
const MOON_PRINT = [0, 50, 98, 144, 186, 224, 256, 281, 300, 305, 308, 299, 260, 251, 213, 228, 116, 119, 0]; // 15:6, standard print
const LAT_T  = [0, 52, 103, 150, 193, 230, 260, 282, 295, 300];                                               // 16:11
const interp = (t, deg) => { const i = Math.floor(deg / 10), f = deg - i * 10; return f ? Math.round(t[i] + (t[i + 1] - t[i]) * f / 10) : t[i]; };
const wholeDeg = s => Math.floor(s / 3600 + 0.5);  // 13:9, thirty minutes or more count as a degree
const wholeMin = s => Math.floor(s / 60 + 0.5);    // 13:10, thirty seconds or more count as a minute
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const MAZAL = ['טלה', 'שור', 'תאומים', 'סרטן', 'אריה', 'בתולה', 'מאזנים', 'עקרב', 'קשת', 'גדי', 'דלי', 'דגים'];
const PAR_LON = [59, 60, 58, 52, 43, 37, 34, 34, 36, 44, 53, 58];   // 17:5
const PAR_LAT = [9, 10, 16, 27, 38, 44, 46, 45, 44, 36, 27, 12];    // 17:8
/* 17:10, the part of the second latitude taken as the "circuit", by the moon's place in each half circle from Aries or Libra */
const CIRCUIT = [[20, 2/5, 'two fifths'], [40, 1/3, 'a third'], [50, 1/4, 'a quarter'], [60, 1/5, 'a fifth'], [70, 1/6, 'a sixth'], [80, 1/12, 'a twelfth'], [85, 1/24, 'a twenty-fourth'],
  [95, 0, 'nothing'], [100, 1/24, 'a twenty-fourth'], [110, 1/12, 'a twelfth'], [120, 1/6, 'a sixth'], [130, 1/5, 'a fifth'], [140, 1/4, 'a quarter'], [160, 1/3, 'a third'], [180, 2/5, 'two fifths']];
const SETTING = [1/6, 1/5, 1/6, 0, -1/5, -1/3, -1/3, -1/5, 0, 1/6, 1/5, 1/6];   // 17:12
const DOUBLE = [[5, 0], [11, 1], [18, 2], [24, 3], [31, 4], [38, 5], [45, 6], [51, 7], [59, 8], [999, 9]]; // 15:3

function rambam(rd, table = MOON_T) {
  const days = rd - EPOCH, r = { days };
  r.sunMean = mean('sun', days);
  r.apogee = mean('apogee', days);
  r.sunCourse = wholeDeg(mod(r.sunMean - r.apogee, FULL)) % 360;
  r.sunCorr = interp(SUN_T, r.sunCourse > 180 ? 360 - r.sunCourse : r.sunCourse) * (r.sunCourse < 180 ? -1 : 1);
  r.sun = mod(wholeMin(r.sunMean + r.sunCorr * 60), 21600);            // minutes from here on
  const sd = r.sun / 60;                                               // 14:5, sunset is earlier or later than six
  r.season = sd >= 345 || sd < 15 ? 0 : sd < 60 ? 15 : sd < 120 ? 30 : sd < 165 ? 15 : sd < 195 ? 0 : sd < 240 ? -15 : sd < 300 ? -30 : -15;
  r.moonMean = mod(mean('moon', days) + r.season * 60, FULL);
  r.path = mean('path', days);
  r.elong = mod(r.moonMean - r.sunMean + FULL / 2, FULL) - FULL / 2;
  r.double = 2 * r.elong;
  const dd = wholeDeg(r.double);
  r.doubleAdd = dd <= 5 ? 0 : DOUBLE.find(x => dd <= x[0])[1];
  r.course = wholeDeg(mod(r.path + r.doubleAdd * 3600, FULL)) % 360;
  r.moonCorr = interp(table, r.course > 180 ? 360 - r.course : r.course) * (r.course < 180 ? -1 : 1);
  r.moon = mod(wholeMin(r.moonMean + r.moonCorr * 60), 21600);
  r.nodeMean = mean('node', days);
  r.node = mod(Math.floor((FULL - r.nodeMean) / 60), 21600);           // 16:5, seconds are dropped
  r.latCourse = Math.floor(mod(r.moon - r.node, 21600) / 60 + 0.5) % 360;
  const q = r.latCourse, h = q % 180;
  r.lat1 = interp(LAT_T, h > 90 ? 180 - h : h) * (q <= 180 ? 1 : -1);  // north is positive
  r.long1 = mod(r.moon - r.sun + 10800, 21600) - 10800;
  r.sign = Math.floor(r.moon / 1800);
  r.rising = r.sign >= 9 || r.sign <= 2;                               // Capricorn to the end of Gemini
  r.parLon = PAR_LON[r.sign]; r.long2 = r.long1 - r.parLon;
  r.parLat = PAR_LAT[r.sign]; r.lat2 = r.lat1 - r.parLat;
  const place = (r.moon / 60) % 180, c = CIRCUIT.find(x => place < x[0]);
  r.circuitName = c[2];
  r.circuit = Math.round(Math.abs(r.lat2) * c[1]);
  r.circuitSign = (r.lat2 >= 0 ? 1 : -1) * (r.rising ? -1 : 1);
  r.long3 = r.long2 + r.circuitSign * r.circuit;
  r.setting = SETTING[r.sign];
  r.settingAdd = Math.round(Math.abs(r.long3 * r.setting)) * Math.sign(r.long3 * r.setting);
  r.long4 = r.long3 + r.settingAdd;
  r.height = Math.round(Math.abs(r.lat1) * 2 / 3) * (r.lat1 >= 0 ? 1 : -1);
  r.arc = r.long4 + r.height;
  Object.assign(r, verdict(r.long1, r.arc, r.rising));
  return r;
}
/* 17:3-4 and 17:15-21. All arguments in arc-minutes. */
function verdict(long1, arc, rising) {
  const lo = rising ? 9 : 10, hi = rising ? 15 : 24;
  if (long1 <= lo * 60) return { seen: false, rule: `Longitude is ${lo}° or less, so it can't be seen`, ref: rising ? '17:3' : '17:4' };
  if (long1 > hi * 60) return { seen: true, rule: `Longitude is over ${hi}°, so it will certainly be seen`, ref: rising ? '17:3' : '17:4' };
  if (arc <= 540) return { seen: false, rule: 'Arc of sighting is 9° or less, so it can\'t be seen', ref: '17:15' };
  if (arc > 840) return { seen: true, rule: 'Arc of sighting is over 14°, so it can\'t be missed', ref: '17:15' };
  const band = Math.ceil(arc / 60), need = 23 - band;                  // arc 9-10 needs 13, 10-11 needs 12 ... 13-14 needs 9
  return { seen: long1 >= need * 60, need, rule: `An arc between ${band - 1}° and ${band}° needs a longitude of ${need}°`, ref: '17:' + (band + 7) };
}

/* ---------- 3. Modern astronomy ---------- */
const R = Math.PI / 180, sin = x => Math.sin(x * R), cos = x => Math.cos(x * R);
const asin = x => Math.asin(x) / R, atan2 = (y, x) => Math.atan2(y, x) / R, acos = x => Math.acos(Math.max(-1, Math.min(1, x))) / R;
const PLACE = { lat: 31.778, lon: 35.235 };        // Har HaBayis
function deltaT(y) {
  let u;
  if (y < 500) { u = y / 100; return 10583.6 - 1014.41*u + 33.78311*u**2 - 5.952053*u**3 - 0.1798452*u**4 + 0.022174192*u**5 + 0.0090316521*u**6; }
  if (y < 1600) { u = (y - 1000) / 100; return 1574.2 - 556.01*u + 71.23472*u**2 + 0.319781*u**3 - 0.8503463*u**4 - 0.005050998*u**5 + 0.0083572073*u**6; }
  if (y < 2005) { const t = [[1600,120],[1650,50],[1700,9],[1750,13],[1800,14],[1850,7],[1900,-3],[1920,21],[1950,29],[1970,40],[1990,57],[2005,65]]; const i = t.findIndex(p => y < p[0]); const a = t[i-1], b = t[i]; return a[1] + (b[1]-a[1])*(y-a[0])/(b[0]-a[0]); }
  if (y < 2050) { u = y - 2000; return 62.92 + 0.32217*u + 0.005589*u*u; }
  return -20 + 32 * ((y - 1820) / 100) ** 2 - (y < 2150 ? 0.5628 * (2150 - y) : 0);
}
/* D, M, M', F, longitude (1e-6 deg), distance (1e-3 km) */
const ML = [[0,0,1,0,6288774,-20905355],[2,0,-1,0,1274027,-3699111],[2,0,0,0,658314,-2955968],[0,0,2,0,213618,-569925],[0,1,0,0,-185116,48888],[0,0,0,2,-114332,-3149],[2,0,-2,0,58793,246158],[2,-1,-1,0,57066,-152138],[2,0,1,0,53322,-170733],[2,-1,0,0,45758,-204586],[0,1,-1,0,-40923,-129620],[1,0,0,0,-34720,108743],[0,1,1,0,-30383,104755],[2,0,0,-2,15327,10321],[0,0,1,2,-12528,0],[0,0,1,-2,10980,79661],[4,0,-1,0,10675,-34782],[0,0,3,0,10034,-23210],[4,0,-2,0,8548,-21636],[2,1,-1,0,-7888,24208],[2,1,0,0,-6766,30824],[1,0,-1,0,-5163,-8379],[1,1,0,0,4987,-16675],[2,-1,1,0,4036,-12831],[2,0,2,0,3994,-10445],[4,0,0,0,3861,-11650],[2,0,-3,0,3665,14403],[0,1,-2,0,-2689,-7003],[2,0,-1,2,-2602,0],[2,-1,-2,0,2390,10056],[1,0,1,0,-2348,6322],[2,-2,0,0,2236,-9884],[0,1,2,0,-2120,5751],[0,2,0,0,-2069,0],[2,-2,-1,0,2048,-4950],[2,0,1,-2,-1773,4130],[2,0,0,2,-1595,0],[4,-1,-1,0,1215,-3958],[0,0,2,2,-1110,0]];
const MB = [[0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],[2,0,-1,-1,46271],[2,0,0,1,32573],[0,0,2,1,17198],[2,0,1,-1,9266],[0,0,2,-1,8822],[2,-1,0,-1,8216],[2,0,-2,-1,4324],[2,0,1,1,4200],[2,1,0,-1,-3359],[2,-1,-1,1,2463],[2,-1,0,1,2211],[2,-1,-1,-1,2065],[0,1,-1,-1,-1870],[4,0,-1,-1,1828],[0,1,0,1,-1794],[0,0,0,3,-1749],[0,1,-1,1,-1565],[1,0,0,1,-1491],[0,1,1,1,-1475],[0,1,1,-1,-1410],[0,1,0,-1,-1344],[1,0,0,-1,-1335],[0,0,3,1,1107],[4,0,0,-1,1021]];
function bodies(jd) {                              // jd in UT
  const y = 2000 + (jd - 2451545) / 365.25, T = (jd + deltaT(y) / 86400 - 2451545) / 36525;
  const L0 = 280.46646 + 36000.76983*T + 0.0003032*T*T, Ms = 357.52911 + 35999.05029*T - 0.0001537*T*T;
  const C = (1.914602 - 0.004817*T - 0.000014*T*T)*sin(Ms) + (0.019993 - 0.000101*T)*sin(2*Ms) + 0.000289*sin(3*Ms);
  const om = 125.04452 - 1934.136261*T, nut = -0.004778*sin(om) - 0.000367*sin(2*L0);
  const e = 0.016708634 - 0.000042037*T, Rs = 1.000001018*(1 - e*e)/(1 + e*cos(Ms + C));
  const sunLon = L0 + C - 0.00569 + nut;
  const Lp = 218.3164477 + 481267.88123421*T - 0.0015786*T*T + T**3/538841 - T**4/65194000;
  const D = 297.8501921 + 445267.1114034*T - 0.0018819*T*T + T**3/545868 - T**4/113065000;
  const M = 357.5291092 + 35999.0502909*T - 0.0001536*T*T, Mp = 134.9633964 + 477198.8675055*T + 0.0087414*T*T + T**3/69699 - T**4/14712000;
  const F = 93.272095 + 483202.0175233*T - 0.0036539*T*T - T**3/3526000 + T**4/863310000;
  const E = 1 - 0.002516*T - 0.0000074*T*T, A1 = 119.75 + 131.849*T, A2 = 53.09 + 479264.29*T, A3 = 313.45 + 481266.484*T;
  let l = 3958*sin(A1) + 1962*sin(Lp - F) + 318*sin(A2), d = 0, b = -2235*sin(Lp) + 382*sin(A3) + 175*sin(A1 - F) + 175*sin(A1 + F) + 127*sin(Lp - Mp) - 115*sin(Lp + Mp);
  for (const t of ML) { const a = t[0]*D + t[1]*M + t[2]*Mp + t[3]*F, k = E ** Math.abs(t[1]); l += t[4]*k*sin(a); d += t[5]*k*cos(a); }
  for (const t of MB) b += t[4] * E ** Math.abs(t[1]) * sin(t[0]*D + t[1]*M + t[2]*Mp + t[3]*F);
  const eps = 23.439291 - 0.0130042*T + 0.00256*cos(om);
  const eq = (lon, lat) => ({ lon: mod(lon, 360), lat, ra: atan2(sin(lon)*cos(eps) - Math.tan(lat*R)*sin(eps), cos(lon)), dec: asin(sin(lat)*cos(eps) + cos(lat)*sin(eps)*sin(lon)) });
  const Tu = (jd - 2451545) / 36525;
  const gst = 280.46061837 + 360.98564736629*(jd - 2451545) + 0.000387933*Tu*Tu + nut*cos(eps);
  return { sun: { ...eq(sunLon, 0), dist: Rs * 149597870.7 }, moon: { ...eq(Lp + l/1e6 + nut, b/1e6), dist: 385000.56 + d/1e3 }, gst };
}
/* topocentric place, no refraction. Azimuth is from north through east, so due west is 270. */
function local(body, gst) {
  const H = gst + PLACE.lon - body.ra, p = PLACE.lat, par = 6378.14 / body.dist;
  let x = cos(body.dec)*cos(H) - par*cos(p), y = cos(body.dec)*sin(H), z = sin(body.dec) - par*sin(p);
  const n = Math.hypot(x, y, z); x /= n; y /= n; z /= n;
  return { alt: asin(x*cos(p) + z*sin(p)), az: mod(atan2(y, x*sin(p) - z*cos(p)) + 180, 360), dist: body.dist * n };
}
const skyAt = jd => { const b = bodies(jd); return { sun: local(b.sun, b.gst), moon: local(b.moon, b.gst), geo: b }; };
const crossing = (who, from, to, alt) => {          // when a setting body passes alt; bisection
  for (let i = 0; i < 34; i++) { const m = (from + to) / 2; skyAt(m)[who].alt > alt ? from = m : to = m; }
  return (from + to) / 2;
};
/* everything about the evening that begins Hebrew day rd */
function evening(rd) {
  const noon = rd - 1 + 1721424.5 + 0.5 - PLACE.lon / 360;
  const sunset = crossing('sun', noon + 0.12, noon + 0.4, -0.833);
  const at = skyAt(sunset), up = at.moon.alt > -0.833 + 0.26;
  const moonset = up ? crossing('moon', sunset, sunset + 0.4, -0.833 + 0.26) : sunset;
  const best = sunset + (moonset - sunset) * 4 / 9, s = skyAt(best);
  const arcv = s.moon.alt - s.sun.alt, arcl = sep(s.moon, s.sun);
  const sd = asin(1737.4 / s.moon.dist) * 60, W = sd * (1 - cos(arcl));
  const V = up ? arcv - (7.1651 - 6.3226*W + 0.7319*W*W - 0.1018*W**3) : -99;
  const behind = mod(s.geo.moon.lon - s.geo.sun.lon + 180, 360) - 180;   // has the moon passed the sun yet?
  const zone = !up || behind <= 0 ? 'D' : V >= 5.65 ? 'A' : V >= 2 ? 'B' : V >= -0.96 ? 'C' : 'D';
  return { sunset, moonset, lag: (moonset - sunset) * 1440, best, arcv, arcl, W, V, zone, elong: behind, lit: (1 - cos(arcl)) / 2 };
}
const sep = (a, b) => acos(sin(a.alt)*sin(b.alt) + cos(a.alt)*cos(b.alt)*cos(a.az - b.az));
/* direction from the moon to the sun as seen on the western sky: degrees clockwise from straight up. The lit edge faces this way. */
const litAngle = (m, s) => mod(atan2(sin(s.az - m.az)*cos(s.alt), cos(m.alt)*sin(s.alt) - sin(m.alt)*cos(s.alt)*cos(s.az - m.az)), 360);

const dm = min => { const a = Math.abs(Math.round(min)); return (min < 0 ? '−' : '') + Math.floor(a / 60) + '° ' + String(a % 60).padStart(2, '0') + '′'; };
const dms = s => { const a = Math.abs(Math.round(s)); return (s < 0 ? '−' : '') + Math.floor(a / 3600) + '° ' + String(Math.floor(a / 60) % 60).padStart(2, '0') + '′ ' + String(a % 60).padStart(2, '0') + '″'; };

const api = { leap, monthOrder, monthLen, monthName, prevMonth, toRD, thirtieth, rdToGreg, rdToCivil, yearLen, EPOCH, mean, rambam, verdict, SIGNS, MAZAL, MOON_T, MOON_PRINT, SUN_T, bodies, skyAt, evening, sep, litAngle, dm, dms, PLACE, mod };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Moon = api;
})(typeof window !== 'undefined' ? window : globalThis);
