/* Zmanim, the molad, and the frames that turn star positions into directions. Needs engine.js. Browser: window.Zman; node: module.exports. */
(function (root) {
'use strict';
const M = typeof module !== 'undefined' && module.exports ? require('./engine.js') : root.Moon, { mod } = M;
const R = Math.PI / 180, sin = x => Math.sin(x * R), cos = x => Math.cos(x * R);
const MIN = 1 / 1440, SET = -0.833;                    // the sun's top edge on a flat sea horizon, with standard refraction
const midnight = rd => rd + 1721424.5;                 // Julian date of 0:00 on day rd, before any longitude or time zone
const sunAlt = jd => M.skyAt(jd).sun.alt;

function chatzos(rd) {                                  // the sun on the meridian
  let t = midnight(rd) + 0.5 - M.PLACE.lon / 360;
  for (let i = 0; i < 4; i++) { const b = M.bodies(t); t -= (mod(b.gst + M.PLACE.lon - b.sun.ra + 180, 360) - 180) / 360.9856; }
  return t;
}
/* when the sun stands at altitude alt, before or after chatzos t0. null if it never does */
function at(t0, alt, after) {
  let hi = t0, lo = t0 + (after ? 0.5 : -0.5);
  if (sunAlt(hi) < alt || sunAlt(lo) > alt) return null;
  for (let i = 0; i < 30; i++) { const m = (hi + lo) / 2; sunAlt(m) > alt ? hi = m : lo = m; }
  return (hi + lo) / 2;
}
/* how far the sea horizon drops, in degrees, seen from h metres up */
const dip = h => h > 0 ? Math.acos(6356.9 / (6356.9 + h / 1000)) / R : 0;
/* every zman of civil day rd at M.PLACE, as Julian dates (UT). From a height, netz and shkiah are those of the lower horizon;
   the hours and the fixed minutes follow them only if o.hours is set */
function day(rd, o = {}) {
  const z = { rd, chatzos: chatzos(rd) }, c = z.chatzos, D = dip(o.height || 0), am = d => at(c, -d, false), pm = d => at(c, -d, true);
  z.netz0 = at(c, SET, false); z.shkiah0 = at(c, SET, true);
  z.netz = D ? at(c, SET - D, false) : z.netz0; z.shkiah = D ? at(c, SET - D, true) : z.shkiah0;
  z.alos161 = am(16.1); z.misheyakir = am(11); z.tzeis = pm(7 + 5 / 60); z.tzeis85 = pm(8.5);
  z.night = (c + chatzos(rd + 1)) / 2;                  // chatzos halayla after this day
  z.night0 = (c + chatzos(rd - 1)) / 2;
  const b0 = o.hours ? z.netz : z.netz0, b1 = o.hours ? z.shkiah : z.shkiah0, up = b0 && b1, h = up ? (b1 - b0) / 12 : 0;
  z.count = {}; const cnt = (k, f, t) => { if (f && t) z.count[k] = { from: f, to: t, hour: (t - f) / 12, at: n => f + n * (t - f) / 12 }; };
  if (up) { cnt('gra', b0, b1); cnt('ma72', b0 - 72 * MIN, b1 + 72 * MIN); cnt('ma90', b0 - 90 * MIN, b1 + 90 * MIN); cnt('ma16', z.alos161, pm(16.1)); }
  const m = (t, n) => up ? t + n : null;
  z.alosBy = { m72: m(b0, -72 * MIN), z72: m(b0, -1.2 * h), m90: m(b0, -90 * MIN), d161: z.alos161, d198: am(19.8) };
  z.mishBy = { d115: am(11.5), d11: z.misheyakir, d102: am(10.2) };
  z.tzeisBy = { d7: z.tzeis, d85: z.tzeis85 };
  z.rtBy = { m72: m(b1, 72 * MIN), z72: m(b1, 1.2 * h), d161: pm(16.1) };
  if (up) {
    z.alos72 = z.alosBy.m72; z.rt = z.rtBy.m72; z.hour = h; z.hourMA = z.count.ma72.hour; z.g = z.count.gra.at; z.ma = z.count.ma72.at;
    Object.assign(z, { shema: z.g(3), shemaMA: z.ma(3), tefillah: z.g(4), tefillahMA: z.ma(4), gedola: z.g(6.5), ketana: z.g(9.5), plag: z.g(10.75), plagMA: z.ma(10.75) });
  }
  return z;
}
/* the average molad (KH 6:3, 6:8), counted from 2-5-204. The hours run from 6 pm; taken as Yerushalayim mean time */
const MONTH = 765433 / 25920;                            // 29 days 12 hours 793 parts
function molad(y, m) {
  const n = Math.floor((235 * y - 234) / 19) + M.monthOrder(y).indexOf(m), parts = 5 * 1080 + 204 + n * 765433;
  const d = Math.floor(parts / 25920), p = parts - d * 25920, rd = -1373427 + d;
  return { jd: midnight(rd) - 0.25 + p / 25920 - 35.235 / 360, dow: mod(rd, 7), h: Math.floor(p / 1080), parts: p % 1080 };
}
const elong = jd => { const b = M.bodies(jd); return mod(b.moon.lon - b.sun.lon, 360); };
/* the moment near jd when the moon is `deg` ahead of the sun */
function phase(jd, deg) { for (let i = 0; i < 8; i++) jd -= (mod(elong(jd) - deg + 180, 360) - 180) / 12.19; return jd; }

const mul = (a, b) => a.map((_, i) => { const r = Math.floor(i / 3) * 3, c = i % 3; return a[r] * b[c] + a[r + 1] * b[c + 3] + a[r + 2] * b[c + 6]; });
/* equator and equinox of J2000 to those of date (Meeus ch. 21) */
function precess(jd) {
  const T = (jd - 2451545) / 36525, z1 = (2306.2181 * T + 0.30188 * T * T + 0.017998 * T ** 3) / 3600, z2 = (2306.2181 * T + 1.09468 * T * T + 0.018203 * T ** 3) / 3600, th = (2004.3109 * T - 0.42665 * T * T - 0.041833 * T ** 3) / 3600;
  const a = cos(z1), b = sin(z1), c = cos(z2), d = sin(z2), e = cos(th), f = sin(th);
  return [a*c*e - b*d, -b*c*e - a*d, -c*f, a*d*e + b*c, -b*d*e + a*c, -d*f, a*f, -b*f, e];
}
/* equator of date to east, north, up at M.PLACE */
function toLocal(gst) {
  const s = gst + M.PLACE.lon, p = M.PLACE.lat;
  return [-sin(s), cos(s), 0, -sin(p) * cos(s), -sin(p) * sin(s), cos(p), cos(p) * cos(s), cos(p) * sin(s), sin(p)];
}
const vec = (lon, lat) => [cos(lat) * cos(lon), cos(lat) * sin(lon), sin(lat)];
const app = (m, v) => [m[0]*v[0] + m[1]*v[1] + m[2]*v[2], m[3]*v[0] + m[4]*v[1] + m[5]*v[2], m[6]*v[0] + m[7]*v[1] + m[8]*v[2]];
const ecl = (lon, lat, jd) => { const e = 23.439291 - 0.0130042 * (jd - 2451545) / 36525, v = vec(lon, lat); return [v[0], v[1] * cos(e) - v[2] * sin(e), v[1] * sin(e) + v[2] * cos(e)]; };
/* a planet's direction on the J2000 equator; el is the table in sky-data.js */
function planet(el, k, jd) {
  const T = (jd - 2451545) / 36525;
  const pos = q => { const [a0, e0, i0, L0, W0, N0, da, de, di, dL, dW, dN] = el[q];
    const a = a0 + da*T, e = e0 + de*T, i = i0 + di*T, L = L0 + dL*T, W = W0 + dW*T, N = N0 + dN*T, m = mod(L - W, 360) * R;
    let E = m; for (let j = 0; j < 9; j++) E -= (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E));
    const x = a * (Math.cos(E) - e), y = a * Math.sqrt(1 - e*e) * Math.sin(E), w = W - N;
    const u = x*cos(w) - y*sin(w), v = x*sin(w) + y*cos(w);
    return [u*cos(N) - v*cos(i)*sin(N), u*sin(N) + v*cos(i)*cos(N), v*sin(i)]; };
  const p = pos(k), q = pos('ter'), d = p.map((x, i) => x - q[i]), n = Math.hypot(...d), e = 23.43928;
  return [d[0]/n, (d[1]*cos(e) - d[2]*sin(e))/n, (d[1]*sin(e) + d[2]*cos(e))/n];
}
/* what refraction adds to a true altitude, in degrees; fades out below a horizon that is `low` degrees down */
const refract = (h, low = 0) => { const r = x => 1.02 / Math.tan((x + 10.3 / (x + 5.11)) * R) / 60, e = -0.9 - low; return h > -0.9 ? r(h) : h > e ? r(-0.9) : h > e - 2.1 ? r(-0.9) * (h - e + 2.1) / 2.1 : 0; };
const api = { MIN, MONTH, midnight, sunAlt, at, chatzos, day, dip, molad, phase, elong, mul, precess, toLocal, vec, app, ecl, planet, refract };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Zman = api;
})(typeof window !== 'undefined' ? window : globalThis);
