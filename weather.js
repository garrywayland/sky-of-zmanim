/* What the air does to a low sun: rough physics, for a picture and not a forecast. Browser: window.Air; node: module.exports.
   A state of the air is { low, mid, high: cloud, 0 to 1; aod: haze (aerosol optical depth at 550 nm); dust; t: °C; p: hPa; vis: metres } */
(function (root) {
'use strict';
const R = Math.PI / 180, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const RGB = [.62, .54, .45], RAY = RGB.map(l => .0088 * l ** -4.05), OZ = [.036, .028, .001];
/* how many times the overhead thickness the light crosses, for a layer this many km deep */
const mass = (alt, km) => { const s = Math.sin(Math.max(0, alt) * R), q = 6371 / km; return q * (Math.sqrt(s * s + 2 / q + 1 / q / q) - s); };
/* haze throws much of the light only a little aside, so it still reaches the eye from around the sun: count just over half of it as lost */
const HALO = .55;
/* the share of red, green and blue sunlight that gets through, from a sun seen at this height */
function beam(a, alt) {
  const h = Math.max(0, alt), m = 1 / (Math.sin(h * R) + .50572 * (h + 6.07995) ** -1.6364), mh = mass(h, 2) * HALO, mo = mass(h, 45);
  return RGB.map((l, i) => Math.exp(-RAY[i] * m * (a.p || 1013) / 1013 - OZ[i] * mo - a.aod * (l / .55) ** (a.dust ? -.4 : -1.3) * mh));
}
const lum = c => .25 * c[0] + .65 * c[1] + .1 * c[2];
const MIDDAY = lum(beam({ aod: .05 }, 90));
const bright = (a, alt) => lum(beam(a, alt)) / MIDDAY;   // beside a midday sun in clean air
/* how plainly the disc stands out, 0 to 1, and the colour an eye might give it against the sky behind */
const strong = (a, alt) => clamp((Math.log10(Math.max(bright(a, alt), 1e-12)) + 6.5) / 3, 0, 1);
function colour(a, alt, back) {
  const c = beam(a, alt), x = Math.max(...c, 1e-30), g = clamp((Math.log10(Math.max(bright(a, alt), 1e-12)) + 3.6) / 2.4, 0, 1), W = [1, .97, .86];
  const o = c.map((v, i) => { const h = Math.max((v / x) ** .42, [1, .42, .2][i]); return h + (W[i] - h) * g; }), v = strong(a, alt); return back ? o.map((y, i) => back[i] + (y - back[i]) * v) : o;
}
const cover = a => a.fog ? 1 : 1 - (1 - a.low) * (1 - a.mid) * (1 - .6 * a.high);
/* bending of light on the horizon, beside the average used for the times (10 °C, 1010 hPa) */
const bend = a => (a.p / 1010) * (283 / (273 + a.t));
/* metres after which the land fades */
const reach = a => a.fog ? 250 : Math.min(1 / (a.aod / 2500 + 1.2e-5), a.vis && a.vis < 20000 ? a.vis / 3.9 * 1.6 : 1e9);
const PRESET = { crisp: ['Crisp, after rain', { low: 0, mid: 0, high: 0, aod: .04, t: 12 }], usual: ['Ordinary clear day', { low: 0, mid: 0, high: .1, aod: .14, t: 18 }], hazy: ['Hazy', { low: 0, mid: 0, high: 0, aod: .4, t: 24, vis: 9000 }], dust: ['Dusty sharav', { low: 0, mid: 0, high: .2, aod: 1.2, t: 32, dust: 1, vis: 3500 }], patch: ['Broken cloud', { low: .45, mid: .1, high: 0, aod: .12, t: 14 }], low: ['Low cloud', { low: .97, mid: .3, high: 0, aod: .12, t: 12 }] };

/* Open-Meteo: two free readings, no key. Only a rounded place and the dates are sent */
function urls(lat, lon, from, to) {
  const q = `latitude=${lat.toFixed(1)}&longitude=${lon.toFixed(1)}&start_date=${from}&end_date=${to}&timeformat=unixtime&hourly=`;
  return ['https://api.open-meteo.com/v1/forecast?' + q + 'temperature_2m,surface_pressure,cloud_cover_low,cloud_cover_mid,cloud_cover_high,visibility,weather_code', 'https://air-quality-api.open-meteo.com/v1/air-quality?' + q + 'aerosol_optical_depth,dust'];
}
/* one or both replies, joined into rows by the hour. null if there is no weather in them */
function read(...js) {
  const by = new Map(); let wx = false;
  for (const j of js) { const h = j && j.hourly; if (!h || !Array.isArray(h.time)) continue; if (h.temperature_2m) wx = true;
    h.time.forEach((t, i) => { if (typeof t === 'string') t = Date.parse(t + 'Z') / 1000; if (!isFinite(t)) return; const r = by.get(t) || { u: t }; for (const k in h) if (k !== 'time' && typeof h[k][i] === 'number') r[k] = h[k][i]; by.set(t, r); }); }
  const l = [...by.values()].filter(r => r.temperature_2m !== undefined).sort((a, b) => a.u - b.u); return wx && l.length ? l : null;
}
const state = r => { const c = k => clamp((r['cloud_cover_' + k] || 0) / 100, 0, 1), v = r.visibility, aod = r.aerosol_optical_depth;
  return { low: c('low'), mid: c('mid'), high: c('high'), t: r.temperature_2m, p: r.surface_pressure || 1013, vis: v, fog: r.weather_code === 45 || r.weather_code === 48 || v < 1000, code: r.weather_code, aod: aod >= 0 ? aod : v && v < 20000 ? clamp(3.9 / v * 1500, .1, 2) : .14, dust: r.dust > 80 && aod > .3 ? 1 : 0, known: aod >= 0 }; };
/* the air at a moment (unix seconds), between two hourly rows. null outside the reading */
function at(rows, u) {
  let i = rows.findIndex(r => r.u > u); if (i < 1) return null; const a = rows[i - 1], b = rows[i]; if (b.u - a.u > 4 * 3600) return null; const f = (u - a.u) / (b.u - a.u), x = state(a), y = state(b), o = { ...(f < .5 ? x : y) };
  for (const k of ['low', 'mid', 'high', 't', 'p', 'aod', 'vis']) if (isFinite(x[k]) && isFinite(y[k])) o[k] = x[k] + (y[k] - x[k]) * f; return o;
}
const api = { mass, beam, bright, strong, colour, cover, bend, reach, PRESET, urls, read, at };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Air = api;
})(typeof window !== 'undefined' ? window : globalThis);
