/* Sky of zmanim: the page. Directions are unit vectors [east, north, up]; times are Julian dates in UT. */
{
'use strict';
const M = window.Moon, Z = window.Zman, Air = window.Air, D = window.SKY, $ = i => document.getElementById(i), R = Math.PI / 180, MIN = Z.MIN;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mod = M.mod;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- places, clocks and dates ---------- */
const PLACES = [['Yerushalayim', 31.778, 35.235, 'Asia/Jerusalem', 754], ['Bnei Brak', 32.084, 34.834, 'Asia/Jerusalem', 35], ['London', 51.573, -0.2, 'Europe/London', 60], ['Manchester', 53.51, -2.26, 'Europe/London', 80], ['Gateshead', 54.955, -1.606, 'Europe/London', 80],
  ['Antwerp', 51.21, 4.42, 'Europe/Brussels', 10], ['Paris', 48.88, 2.38, 'Europe/Paris', 45], ['New York', 40.63, -73.98, 'America/New_York', 12], ['Lakewood', 40.09, -74.21, 'America/New_York', 20], ['Toronto', 43.72, -79.43, 'America/Toronto', 180], ['Los Angeles', 34.06, -118.35, 'America/Los_Angeles', 70],
  ['Johannesburg', -26.15, 28.08, 'Africa/Johannesburg', 1650], ['Melbourne', -37.87, 145, 'Australia/Melbourne', 40], ['Vilna', 54.687, 25.28, 'Europe/Vilnius', 130], ['Bavel (Baghdad)', 33.31, 44.37, 'Asia/Baghdad', 35],
  ['The Kotel plaza', 31.7767, 35.2338, 'Asia/Jerusalem', 741, 'kotel'], ['Caesarea beach', 32.5116, 34.8962, 'Asia/Jerusalem', 2, 'caesarea'], ['The top of Masada', 31.3157, 35.3546, 'Asia/Jerusalem', 56, 'masada'],
  ['Mount Carmel', 32.7628, 35.0179, 'Asia/Jerusalem', 492, 'carmel'], ['Teveria, by the Kineret', 32.7868, 35.5438, 'Asia/Jerusalem', 0, 'teveria'], ['Tzippori', 32.7526, 35.2795, 'Asia/Jerusalem', 278, 'tzippori'], ['Har HaZeisim', 31.7791, 35.245, 'Asia/Jerusalem', 811, 'zeisim'], ['Sartava', 32.0961, 35.462, 'Asia/Jerusalem', 360, 'sartava'],
  ['Tromsø, in the Arctic', 69.65, 18.96, 'Europe/Oslo', 10], ['The South Pole', -90, 180, 'Antarctica/McMurdo', 0]];
const SET = -.833, far = () => Math.abs(M.PLACE.lat) > 62, POLE = PLACES.findIndex(p => p[1] === -90), TROMSO = POLE - 1;
const S = { rd: 0, t: 0, place: 0, tab: 'day', day: 'hours', sug: 'bein2', mil: 18, from: 'gra', dl: 'mor', month: 'old', y: 5787, m: 10, az: 180, alt: 25, fov: 120, figs: true, mazal: true, road: false, quiz: null,
  sh: { day: ['gra', 'ma72'], alos: ['m72', 'd161'], mish: ['d11'], tzeis: ['d7', 'd85'], rt: ['m72'] }, klo: 3, klc: 'rema', cloud: 0, elev: 0, hi: false, open: false };
const TABS = ['home', 'day', 'month', 'sug', 'court', 'rambam', 'test', 'free'], inCourt = () => S.tab === 'court' || S.tab === 'rambam';
const cloud = () => S.quiz || inCourt() ? 0 : S.cloud, elev = () => S.quiz || inCourt() ? 0 : S.elev === 'city' ? (PLACES[S.place] || [])[4] || 0 : S.elev;
/* real land: each view is a file of heights and colours, fetched when first needed (made from satellite data; see README) */
const VIEWS = {}, LOOK = { kotel: [80, 15, 82, 'shkiah', -70], caesarea: [285, 9, 70, 'shkiah', -9], masada: [105, 5, 62, 'netz', 14], carmel: [270, 5, 75, 'shkiah', -8], teveria: [90, 7, 66, 'netz', 22], tzippori: [255, 6, 75, 'shkiah', -8], zeisim: [22, 5, 62, 'shkiah', 48, 1], sartava: [221, 6, 66, 'shkiah', 48, 1] };
window.addView = (k, v) => { VIEWS[k] = v; v.min = Math.min(...v.ridge) / 100; seenMemo.clear(); if (z && z.stops) z.stops = null; stripDirty = dirty = true; if (typeof paint === 'function' && S.tab !== 'test' && S.rd) paint(); };
const need = k => { if (!k || VIEWS[k] || need[k]) return; need[k] = 1; const e = document.createElement('script'); e.src = 'views/' + k + '.js'; e.onerror = () => { need[k] = 0; say('That view didn\'t load, so the ground is plain.'); }; document.head.append(e); };
const scene = () => S.quiz || real ? null : VIEWS[(PLACES[S.place] || [])[5]] || null;
const ridgeAt = (v, az) => { const x = mod(az, 360) / 360 * v.ridge.length, i = Math.floor(x), n = v.ridge.length; return (v.ridge[i % n] * (1 - x + i) + v.ridge[(i + 1) % n] * (x - i)) / 100; };
const seenMemo = new Map();
/* when the sun's edge first clears the land here, and when it is last seen */
function seenHere(place = S.place, rd = S.rd) {
  const p = PLACES[place], v = p && VIEWS[p[5]]; if (!v) return null; const key = place + ':' + rd; if (seenMemo.has(key)) return seenMemo.get(key);
  const keep = [M.PLACE.lat, M.PLACE.lon]; M.PLACE.lat = p[1]; M.PLACE.lon = p[2]; const d = Z.day(rd), dl = Math.max(0, -v.min);
  const up = t => { const s = M.skyAt(t).sun; return s.alt + Z.refract(s.alt, dl) + .267 - ridgeAt(v, s.az); };
  const find = (a, b) => { const n = Math.sign(b - a); let t = a; while ((b - t) * n > 0 && up(t) < 0) t += n * 2 * MIN; let lo = t - n * 2 * MIN; for (let i = 0; i < 9; i++) { const m = (lo + t) / 2; up(m) < 0 ? lo = m : t = m; } return t; };
  const o = { first: find(d.netz0 - 20 * MIN, d.chatzos), last: find(d.shkiah0 + 20 * MIN, d.chatzos), netz: d.netz0, shkiah: d.shkiah0 }; [M.PLACE.lat, M.PLACE.lon] = keep; seenMemo.set(key, o); return o;
}
let low = 0;                                             // how many degrees the horizon has dropped, from height
let z, fmt;
const ms = jd => (jd - 2440587.5) * 864e5, jdOf = t => t / 864e5 + 2440587.5;
const parts = jd => { const o = {}; for (const p of fmt.formatToParts(new Date(ms(jd)))) o[p.type] = p.value; return o; };
const clock = jd => { if (!jd) return 'not today'; const p = parts(jd); return p.hour + ':' + p.minute; };
const gregRD = (y, m, d) => 719163 + Date.UTC(y, m - 1, d) / 864e5;
const heb = rd => { let y = M.rdToGreg(rd).y + 3761; while (M.toRD(y, 7, 1) > rd) y--; for (const m of M.monthOrder(y)) { const a = M.toRD(y, m, 1); if (rd < a + M.monthLen(y, m)) return { y, m, d: rd - a + 1 }; } };
const hebName = h => `${h.d} ${M.monthName(h.y, h.m)} ${h.y}`;
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Shabbos'];
let path = [];
function loadDay(rd) {
  S.rd = rd; low = Z.dip(elev()); z = Z.day(rd, { height: elev(), hours: S.hi }); path = []; z.stops = null;
  for (let i = 0; i <= 144; i++) path.push(sunV(z.night0 + (z.night - z.night0) * i / 144));
  const g = M.rdToGreg(rd); $('date').value = `${g.y}-${String(g.m).padStart(2, '0')}-${String(g.d).padStart(2, '0')}`; stripDirty = true;
}
let stripDirty = true;
const ZONES = (() => { try { return Intl.supportedValuesOf('timeZone'); } catch { return []; } })();
const zoneOk = k => { try { new Intl.DateTimeFormat('en-GB', { timeZone: k }); return !!k; } catch { return false; } };
/* the zone for a typed latitude and longitude. The lookup splits Yehudah and Shomron off from Israel's clock; here they keep it */
const zoneAt = (la, lo) => { let k = ''; try { k = tzlookup(la, lo); } catch {} if (k === 'Asia/Hebron' || k === 'Asia/Gaza') k = 'Asia/Jerusalem'; return zoneOk(k) ? k : 'UTC'; };
let chosen = '';                                         // a zone the user picked over the one found
function setPlace(i, lat, lon, pickZone = '') {
  S.place = i; const p = PLACES[i];
  M.PLACE.lat = p ? p[1] : lat; M.PLACE.lon = p ? p[2] : lon;
  chosen = !p && zoneOk(pickZone) ? pickZone : ''; const tz = p ? p[3] : chosen || zoneAt(lat, lon);
  if (!p) { $('lat').value = +lat; $('lon').value = +lon; $('zone').innerHTML = [...new Set([tz, ...ZONES])].sort().map(k => `<option${k === tz ? ' selected' : ''}>${k}</option>`).join(''); }
  fmt = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'short', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' });
  if (S.wx && S.wx.rows) S.wx = null; need(p && p[5]); $('place').value = i; $('where').hidden = !!p; if (S.rd) loadDay(S.rd);
}
function setT(t) {                                      // a "day" here runs from chatzos halayla to chatzos halayla
  let rd = S.rd; if (Math.abs(t - (Z.midnight(rd) + .5 - M.PLACE.lon / 360)) > 1.5) rd = Math.floor(t + M.PLACE.lon / 360 - 1721424.5);
  if (rd !== S.rd) loadDay(rd);
  while (t > z.night) loadDay(S.rd + 1);
  while (t < z.night0) loadDay(S.rd - 1);
  S.t = t; dirty = true;
}

/* ---------- directions ---------- */
const dir = (az, alt) => { const c = Math.cos(alt * R); return [Math.sin(az * R) * c, Math.cos(az * R) * c, Math.sin(alt * R)]; };
const azalt = v => [mod(Math.atan2(v[0], v[1]) / R, 360), Math.asin(clamp(v[2], -1, 1)) / R];
const seen = p => dir(p.az, p.alt + Z.refract(p.alt, low));
const sunV = t => seen(M.skyAt(t).sun), moonV = t => seen(M.skyAt(t).moon);
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
const unit = a => { const n = Math.hypot(...a) || 1; return a.map(x => x / n); };
const lift = v => { const [a, h] = azalt(v); return dir(a, h + Z.refract(h, low)); };

/* ---------- camera: stereographic, so circles in the sky stay circles ---------- */
const gl = $('gl').getContext('webgl', { antialias: false }), ov = $('ov'), onTop = ov.getContext('2d'), behind = $('st').getContext('2d');
let g = onTop;                                           // stars, sun and moon go on `behind`, under the clouds; lines and names on top
let W = 1, H = 1, dpr = 1, K = 1, cam = { r: [1, 0, 0], u: [0, 0, 1], f: [0, 1, 0] }, phone = null;
function aim() {
  if (phone && phone.f) cam = phone;
  else { const f = dir(S.az, S.alt), r = [Math.cos(S.az * R), -Math.sin(S.az * R), 0]; cam = { r, f, u: cross(r, f) }; }
  K = real ? Math.max(W, H) / 2 / Math.tan(Math.min(S.fov, 150) * R / 2) : Math.max(W, H) / 2 / (2 * Math.tan(S.fov * R / 4));
}
let real = null;                                         // the camera or a photo behind the sky: a lens sees flat perspective
function proj(v) { const c = dot(v, cam.f); if (c < (real ? .08 : -.75)) return null; const k = real ? K / c : 2 * K / (1 + c); return [W / 2 + dot(v, cam.r) * k, H / 2 - dot(v, cam.u) * k, c]; }
const inView = p => p && p[0] > -40 && p[0] < W + 40 && p[1] > -40 && p[1] < H + 40;

/* ---------- the colour of the sky, by the height of the sun ---------- */
const TINT = [[-18, '05060f', '080a18', '0d1022', '10101f'], [-12, '080b1f', '0f1431', '1c2146', '3a2f4c'], [-8, '0d1435', '1c2655', '3f3c6c', '9a5250'], [-4, '1b2a5e', '3b4b88', '7d6d95', 'ec8248'], [-.8, '31508e', '6883b5', 'b7a7b6', 'ffb464'], [5, '3570bb', '74a4d6', 'b9d1e6', 'ffe3ad'], [25, '2a69bb', '64a0da', 'aed1ec', 'fff3d6']]
  .map(r => [r[0], ...r.slice(1).map(h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255))]);
function tint(alt) { let i = 1; while (i < TINT.length - 1 && TINT[i][0] < alt) i++; const a = TINT[i - 1], b = TINT[i], f = clamp((alt - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3, 4].map(k => a[k].map((x, j) => x + (b[k][j] - x) * f)); }
const css = c => `rgb(${c.map(x => Math.round(x * 255))})`;
/* faintest star the eye might catch, by the sun's height: a rough estimate */
const LIMIT = [[-18, 6], [-12, 4.8], [-8.5, 3.2], [-7, 2.2], [-6, 1.3], [-4, -.2], [-1, -3], [1, -6], [90, -7]];
const limit = alt => { if (alt <= -18) return 6; const i = LIMIT.findIndex(x => x[0] >= alt), a = LIMIT[i - 1], b = LIMIT[i]; return a[1] + (b[1] - a[1]) * (alt - a[0]) / (b[0] - a[0]); };

function build(gl) {
  let U = null; if (!gl) return U;
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', FS = `precision highp float;
uniform vec2 res;uniform float K,sh,night,open,low,cl,ct,cv,ca;uniform vec3 r,u,f,sun,zen,mid,hor,glo,gp,gc;
float n3(vec3 p){vec3 i=floor(p),w=fract(p);w=w*w*(3.-2.*w);
#define H(o) fract(sin(dot(i+o,vec3(12.9,78.2,37.7)))*43758.5)
return mix(mix(mix(H(vec3(0,0,0)),H(vec3(1,0,0)),w.x),mix(H(vec3(0,1,0)),H(vec3(1,1,0)),w.x),w.y),mix(mix(H(vec3(0,0,1)),H(vec3(1,0,1)),w.x),mix(H(vec3(0,1,1)),H(vec3(1,1,1)),w.x),w.y),w.z);}
void main(){vec2 p=(gl_FragCoord.xy-res*.5)/K;float q=dot(p,p),c=(4.-q)/(4.+q);p*=(1.+c)*.5;vec3 d=normalize(r*p.x+u*p.y+f*c);
 float up=d.z+low,h=abs(up),a=dot(normalize(d.xy+1e-5),normalize(sun.xy+1e-5)),s=dot(d,sun);
 if(cl>0.){if(up<=0.){gl_FragColor=vec4(0.);return;}
  vec3 q3=vec3(d.xy/(d.z+.17)*1.5+vec2(ct,ct*.4),ct*.6);float n=0.,m=.52;for(int i=0;i<5;i++){n+=m*n3(q3);q3=q3*2.03+7.;m*=.5;}
  float L=dot(mix(mid,hor,.5),vec3(.3,.5,.2)),w=pow(max(.5+.5*a,0.),5.)*exp(-h*3.),A;vec3 c;
  if(cl>1.5){c=vec3(L)*vec3(.80,.84,.90)*(.52+.62*n)+glo*w*.10+vec3(L)*.45*exp(-pow(acos(clamp(s,-1.,1.))/.22,2.))*smoothstep(-.01,.12,sh);A=.985;}
  else{A=smoothstep(cv,cv+.16,n)*ca;c=mix(vec3(L)*1.22+.02,vec3(L)*.74,smoothstep(.52,.85,n))+glo*w*.45*(1.-smoothstep(.1,.4,sh));}
  A*=smoothstep(0.,.015,up);gl_FragColor=vec4(min(c,vec3(1.))*A,A);return;}
 vec3 col=mix(hor,mid,smoothstep(0.,.3,h));col=mix(col,zen,smoothstep(.2,.95,h));
 float day=smoothstep(-.07,.2,sh);
 float w=pow(max(.5+.5*a,0.),mix(5.,9.,day))*exp(-h*mix(5.5,3.5,day));
 col=mix(col,glo,clamp(w*mix(1.,.55,day),0.,1.));
 col+=glo*(1.-smoothstep(.0,.55,acos(clamp(s,-1.,1.))))*.32*smoothstep(-.12,.05,sh);
 float dusk=smoothstep(-.115,-.03,sh)*(1.-smoothstep(-.005,.06,sh)),e=max(-a,0.),top=clamp(-sh*1.6,0.,.3);
 col=mix(col,vec3(.80,.50,.58),dusk*e*.62*exp(-pow((h-top-.1)/.085,2.)));
 col=mix(col,vec3(.20,.26,.47),dusk*e*.7*(1.-smoothstep(top-.04,top+.05,h)));
 if(night>0.){float b=dot(d,gp),m=exp(-b*b*30.)*(.45+.55*max(dot(d,gc),0.));float k=n3(d*7.)*.6+n3(d*17.)*.4;col+=vec3(.30,.31,.42)*m*night*(.25+k)*smoothstep(.0,.25,h)*.75;}
 if(up<0.){vec3 grd=mix(vec3(.040,.035,.075),vec3(.17,.17,.16),smoothstep(-.1,.25,sh));grd+=glo*w*.10;col=mix(grd,col*.30+grd*.5,open*.5);col*=1.-.35*smoothstep(0.,.8,h);}
 col=mix(col,mix(hor,glo,w)*.92,(1.-smoothstep(0.,.012,h))*.5);
 col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)/200.;gl_FragColor=vec4(col,1.);}`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P);
  if (gl.getProgramParameter(P, gl.LINK_STATUS)) {
    gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'p');
    gl.vertexAttribPointer(gl.getAttribLocation(P, 'p'), 2, gl.FLOAT, false, 0, 0); U = {}; for (const k of ['res', 'K', 'sh', 'night', 'open', 'low', 'cl', 'ct', 'cv', 'ca', 'r', 'u', 'f', 'sun', 'zen', 'mid', 'hor', 'glo', 'gp', 'gc']) U[k] = gl.getUniformLocation(P, k);
  }
  if (U) U.prog = gl.getParameter(gl.CURRENT_PROGRAM); return U;
}
const cgl = $('cl').getContext('webgl', { antialias: false }); let sky = build(gl), veil = build(cgl);
/* a phone may take the graphics away, for example in the background, and give them back empty */
for (const [id, off, on] of [['gl', () => { sky = null; }, () => { sky = build(gl); }], ['cl', () => { veil = null; }, () => { LU = null; for (const k in VIEWS) VIEWS[k].tex = null; veil = build(cgl); }]]) {
  $(id).addEventListener('webglcontextlost', e => { e.preventDefault(); off(); dirty = true; }); $(id).addEventListener('webglcontextrestored', () => { on(); dirty = true; });
}

const LFS = `precision highp float;
uniform vec2 res;uniform float K,dusk,over,wall,px,far;uniform vec3 r,u,f,sun,mid,hor,glo,nearc;uniform sampler2D A,N,H;
float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),w=fract(p);w=w*w*(3.-2.*w);return mix(mix(hs(i),hs(i+vec2(1,0)),w.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),w.x),w.y);}
float rg(float i){vec4 t=texture2D(H,vec2((mod(i,2048.)+.5)/2048.,.5));return (t.r*65280.+t.g*255.)/100.-90.;}
void main(){vec2 p=(gl_FragCoord.xy-res*.5)/K;float q=dot(p,p),c=(4.-q)/(4.+q);p*=(1.+c)*.5;vec3 d=normalize(r*p.x+u*p.y+f*c);
 float x=mod(atan(d.x,d.y)/6.2831853,1.)*2048.,al=degrees(asin(clamp(d.z,-1.,1.))),i=floor(x),rd=mix(rg(i),rg(i+1.),x-i),be=rd-al,cov=clamp(be/px+.5,0.,1.);
 if(cov<=0.){gl_FragColor=vec4(0.);return;}
 vec2 t=vec2((x+.5)/2048.,(sqrt(max(be,0.)/90.)*319.+.5)/320.);if(wall>.5)t.y=(al>-20.?(45.-al)/65.*.85:.85+(-20.-al)/70.*.15)*1023./1024.+.5/1024.;vec3 a=texture2D(A,t).rgb,n=texture2D(N,t).rgb;a*=a;
 bool wet=wall<.5&&n.b>.5;float dist=pow(10.,(wet?n.b-.54:n.b)/.45*5.3);vec3 nn=normalize(vec3(-(n.r-.5)*2.,-(n.g-.5)*2.,1.));
 vec3 S=normalize(sun);float sh=S.z;vec3 sc=mix(vec3(1.5,.62,.28),vec3(1.25,1.18,1.05),smoothstep(.0,.35,sh))*smoothstep(-.012,.05,sh)*(1.-over);
 vec3 amb=mix(mid,hor,.4)*(.42+.25*over)+vec3(.012,.014,.022);float lamp=0.;
 if(d.z<-.002){vec2 g=d.xy/-d.z;float k=1.-smoothstep(20.,120.,length(g));if(wall<.5)a*=1.+k*.35*(ns(g*1.3)+.6*ns(g*5.)-.8);}
 if(wall>.5){vec2 w=vec2(.98481,.17365),l=vec2(-.17365,.98481),e=n.rg*2.-1.;nn=vec3(e,sqrt(max(0.,1.-dot(e,e))));dist=n.b*n.b*160.;vec3 Q=d*dist;float D=dot(Q.xy,w),X=dot(Q.xy,l),dw=dot(d.xy,w),dl=dot(d.xy,l);
  if(nn.z>.8&&abs(Q.z+1.7)<.9)dist=1.7/-min(d.z,-.004);else if(dw>.1&&D>31.&&40./dw*dl<29.4&&40./dw*d.z>-1.55)dist=40./dw;else if(dl>.05&&D<39.&&abs(X-30.)<1.5)dist=30./dl;else if(dl>.05&&D<39.&&abs(X-33.)<1.2)dist=33./dl;Q=d*dist;D=dot(Q.xy,w);X=dot(Q.xy,l);float Sd=dot(S.xy,w),Sl=dot(S.xy,l),m,y,o=1.;
  if(Sd>.001&&D<39.4){m=(40.-D)/Sd;y=X+m*Sl;if(y>-80.&&y<31.)o*=smoothstep(-.25,.25,(Q.z+m*S.z-17.3)/(.6+m*.01));}
  if(Sl>.001&&X<29.4){m=(30.-X)/Sl;y=D+m*Sd;if(y>-26.&&y<40.)o*=smoothstep(-.25,.25,(Q.z+m*S.z-11.)/(.6+m*.01));}
  if(Sd<-.001){if(D>-56.){m=(D+60.)/-Sd;o*=smoothstep(-.25,.25,(Q.z+m*S.z-7.5)/(.6+m*.01));}if(D>-98.){m=(D+103.)/-Sd;o*=smoothstep(-.25,.25,(Q.z+m*S.z-23.)/(.6+m*.01));}}
  sc*=o;amb+=vec3(.10,.07,.035)*smoothstep(-.02,.3,sh)*(1.-over*.6);lamp=.35+.9*exp(-pow((40.-D)/26.,2.));}
 vec3 col=a*(amb*1.5+sc*max(dot(nn,S),0.));
 if(wall>.5)col+=a*vec3(1.25,.86,.48)*(1.-dusk)*lamp*(.35+.6*abs(nn.x));
 if(wet){vec3 R=vec3(d.xy,abs(d.z));float fr=mix(.35,.92,pow(1.-abs(d.z),14.)),da=acos(clamp(dot(normalize(R.xy),normalize(S.xy+1e-5)),-1.,1.)),sp=ns(vec2(atan(d.x,d.y)*900.,-60./(d.z-.0015)));
  col=mix(vec3(.015,.05,.075)*(.3+mid*3.),mix(hor,mid,.35)*.85,fr);col+=glo*exp(-da*da*18.)*.35*smoothstep(-.1,.02,sh)*(1.-over);col+=sc*exp(-da*da*160.)*(.25+1.3*sp*sp)*smoothstep(-.012,.01,sh);}
 float w2=pow(max(.5+.5*dot(normalize(d.xy),normalize(S.xy+1e-5)),0.),5.);vec3 hz=mix(hor,glo,w2*.7);col=sqrt(max(col,0.));col=mix(col,hz*.93,(1.-exp(-dist/(wet?far*.73:far)))*(far<30000.?.96:.85));
 gl_FragColor=vec4(min(col,vec3(1.))*cov,cov);}`;
let LU = null;
function paintLand(c, v, sun, T, alt, cl) {
  if (!LU) { const sh = (t, s) => { const o = c.createShader(t); c.shaderSource(o, s); c.compileShader(o); if (!c.getShaderParameter(o, c.COMPILE_STATUS)) console.error(c.getShaderInfoLog(o)); return o; };
    const p = c.createProgram(); c.attachShader(p, sh(c.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); c.attachShader(p, sh(c.FRAGMENT_SHADER, LFS)); c.bindAttribLocation(p, 0, 'p'); c.linkProgram(p);
    LU = { p }; for (const k of ['res', 'K', 'dusk', 'over', 'wall', 'px', 'far', 'r', 'u', 'f', 'sun', 'mid', 'hor', 'glo', 'A', 'N', 'H']) LU[k] = c.getUniformLocation(p, k); }
  if (!v.tex) { const tex = () => { const t = c.createTexture(); c.bindTexture(c.TEXTURE_2D, t); for (const [a, b] of [[c.TEXTURE_WRAP_S, c.CLAMP_TO_EDGE], [c.TEXTURE_WRAP_T, c.CLAMP_TO_EDGE], [c.TEXTURE_MIN_FILTER, c.LINEAR], [c.TEXTURE_MAG_FILTER, c.LINEAR]]) c.texParameteri(c.TEXTURE_2D, a, b); return t; };
    c.pixelStorei(c.UNPACK_FLIP_Y_WEBGL, false); const pic = (src, px) => { const t = tex(); c.texImage2D(c.TEXTURE_2D, 0, c.RGBA, 1, 1, 0, c.RGBA, c.UNSIGNED_BYTE, new Uint8Array(px)); const im = new Image(); im.onload = () => { if (!c.isTexture(t)) return; c.bindTexture(c.TEXTURE_2D, t); c.texImage2D(c.TEXTURE_2D, 0, c.RGB, c.RGB, c.UNSIGNED_BYTE, im); dirty = true; }; im.src = src; return t; };
    const b = new Uint8Array(v.ridge.length * 4); v.ridge.forEach((q, i) => { const n = q + 9000; b[i * 4] = n >> 8; b[i * 4 + 1] = n & 255; b[i * 4 + 3] = 255; });
    v.tex = [pic(v.a, [150, 140, 115, 255]), pic(v.n, [128, 128, 70, 255])]; const t = tex(); c.texParameteri(c.TEXTURE_2D, c.TEXTURE_MIN_FILTER, c.NEAREST); c.texParameteri(c.TEXTURE_2D, c.TEXTURE_MAG_FILTER, c.NEAREST); c.texImage2D(c.TEXTURE_2D, 0, c.RGBA, v.ridge.length, 1, 0, c.RGBA, c.UNSIGNED_BYTE, b); v.tex.push(t); }
  c.useProgram(LU.p); c.viewport(0, 0, c.canvas.width, c.canvas.height); v.tex.forEach((t, i) => { c.activeTexture(c.TEXTURE0 + i); c.bindTexture(c.TEXTURE_2D, t); c.uniform1i(LU['ANH'[i]], i); });
  c.uniform2f(LU.res, c.canvas.width, c.canvas.height); const k = K * c.canvas.width / W; c.uniform1f(LU.K, k); c.uniform1f(LU.px, 1 / k / R); c.uniform1f(LU.dusk, clamp((alt + 6) / 7, 0, 1)); c.uniform1f(LU.over, cl > 1 ? 1 : cl * .3); c.uniform1f(LU.far, air ? Math.min(90000, Air.reach(air)) : 52000); c.uniform1f(LU.wall, v === VIEWS.kotel ? 1 : 0);
  const q = { r: cam.r, u: cam.u, f: cam.f, sun, mid: T[1], hor: T[2], glo: T[3] }; for (const n in q) c.uniform3fv(LU[n], q[n]);
  c.enable(c.BLEND); c.blendFunc(c.ONE, c.ONE_MINUS_SRC_ALPHA); c.drawArrays(c.TRIANGLES, 0, 3);
}
/* ---------- stars, figures and mazalos ---------- */
const starV = []; for (let i = 0; i < D.stars.length; i += 4) starV.push(Z.vec(D.stars[i], D.stars[i + 1]));
const starC = b => b < 0 ? '#b9ccff' : b < .3 ? '#dbe5ff' : b < .8 ? '#fff8ea' : b < 1.3 ? '#ffe3b8' : '#ffc896';
const figs = Object.entries(D.lines).map(([k, ls]) => [k, ls.map(l => { const o = []; for (let i = 0; i < l.length; i += 2) o.push(Z.vec(l[i], l[i + 1])); return o; })]);
const ZOD = ['Ari', 'Tau', 'Gem', 'Cnc', 'Leo', 'Vir', 'Lib', 'Sco', 'Sgr', 'Cap', 'Aqr', 'Psc'];
const zodV = ZOD.map(k => { const f = figs.find(x => x[0] === k)[1].flat(), s = [0, 0, 0]; for (const v of f) v.forEach((x, i) => s[i] += x); return unit(s); });
const WAND = { mer: ['Mercury', 'כוכב', -.2], ven: ['Venus', 'נוגה', -4], mar: ['Mars', 'מאדים', .6], jup: ['Jupiter', 'צדק', -2.2], sat: ['Saturn', 'שבתאי', .7] };

/* the signal fires: direction, height, name, and whether the hills hide it. Worked out from the terrain heights */
const FIRE = { zeisim: [[30.1, -.8, 'Sartava, 41 km|behind the hills', 1], [12.6, .27, 'A fire on a hill|between them, 23 km']], sartava: [[210.2, .47, 'Har HaZeisim, 41 km|behind the hills', 1], [230.4, 1.63, 'A fire on a hill|between them, 20 km']] };
/* ---------- drawing ---------- */
let boxes = [], show = {}, dirty = true, now = {};
function text(s, x, y, o = {}) {
  if (S.tab === 'home') return false;
  g.font = `${o.w || 600} ${o.s || 15}px ${o.he ? "'Frank Ruhl Libre',serif" : 'Assistant,sans-serif'}`; g.textAlign = o.al || 'center'; g.textBaseline = 'middle';
  const w = g.measureText(s).width, l = o.al === 'left' ? x : o.al === 'right' ? x - w : x - w / 2, b = [l - 3, y - 9, l + w + 3, y + 9];
  if (!o.force && (b[0] < 0 || b[2] > W || b[1] < 0 || b[3] > H || boxes.some(q => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]))) return false;
  boxes.push(b); g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeStyle = 'rgba(12,9,32,.72)'; g.strokeText(s, x, y); g.fillStyle = o.c || '#fff'; g.fillText(s, x, y); return true;
}
function line(vs, col, wd, dash, low = .45) {            // the part under the horizon is drawn fainter
  g.strokeStyle = col; g.setLineDash(dash || []); let last = null, was = null;
  const flush = d => { g.globalAlpha = d ? low : 1; g.lineWidth = wd; g.stroke(); };
  g.beginPath();
  for (const v of vs) { const p = proj(v), d = hid(v); if (!p || (last && Math.hypot(p[0] - last[0], p[1] - last[1]) > W * 1.2)) { if (last) flush(was); g.beginPath(); last = null; if (!p) continue; }
    if (last && d !== was) { g.lineTo(p[0], p[1]); flush(was); g.beginPath(); g.moveTo(p[0], p[1]); } else last ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); last = p; was = d; }
  if (last) flush(was); g.globalAlpha = 1; g.setLineDash([]);
}
let land = null, hz = 0;                                  // this frame's view, and how far its horizon drops
const hid = v => { if (!land) return v[2] < -Math.sin(low * R); const [a, h] = azalt(v); return h < ridgeAt(land, a); };
const built = v => land === VIEWS.kotel && hid(v);       // behind a building, not under the ground
const dotAt = (p, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); };
function skyline(v, r) {                                 // clip a disc to what stands above the horizon
  const [a] = azalt(v), p = proj(dir(a - 1, -hz)), q = proj(dir(a + 1, -hz)); if (!p || !q) return;
  const t = Math.atan2(q[1] - p[1], q[0] - p[0]); g.translate(p[0], p[1]); g.rotate(t); g.beginPath(); g.rect(-9999, -9999, 19998, 9999); g.clip(); g.rotate(-t); g.translate(-p[0], -p[1]);
}
function disc(p, r, lit, ang, dark) {
  if (dark > .02) { g.globalAlpha *= 1; g.fillStyle = `rgba(70,72,104,${dark})`; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fill(); }
  g.save(); g.translate(p[0], p[1]); g.rotate(ang); g.fillStyle = '#fff3d2'; g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); g.ellipse(0, 0, Math.abs(1 - 2 * lit) * r, r, 0, Math.PI / 2, -Math.PI / 2, lit < .5); g.fill(); g.restore();
}
function drawMoon(v, s, r, a = 1, dk) {
  const p = proj(v); if (!p) return null; const e = Math.acos(clamp(dot(v, s), -1, 1)), q = proj(unit(v.map((x, i) => x + .03 * (s[i] - x * dot(v, s)))));
  g.save(); g.globalAlpha = v[2] < 0 ? a * .55 : a;
  if (e < .1) { g.strokeStyle = 'rgba(225,228,255,.8)'; g.lineWidth = 1.2; g.setLineDash([3, 3]); g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.stroke(); g.setLineDash([]); }   // dark moon: an outline only
  disc(p, r, e < .1 ? 0 : Math.max(.05, (1 - Math.cos(e)) / 2), q ? Math.atan2(q[1] - p[1], q[0] - p[0]) : 0, dk ?? clamp((-now.sunAlt - 7) / 25, 0, .45)); g.restore(); return p;
}
const size = deg => Math.max(deg * R * K, S.tab === 'month' || inCourt() ? 15 : 11);
/* the air as the weather has it, or null when none is set */
const airAt = (t = S.t) => { const w = S.quiz || inCourt() ? null : S.wx; if (!w) return null; return w.rows ? Air.at(w.rows, (t - 2440587.5) * 86400) : { p: 1013 * Math.exp(-((PLACES[S.place] || [])[4] || 0) / 8400), ...Air.PRESET[w.kind][1] }; };
let air = null;
function weatherTint(T, a, alt) {                       // haze greys the blue and thickens the low sky; the glow takes the sun's own colour
  const k = clamp(a.aod / .9, 0, .85), c = Air.colour(a, Math.max(.5, alt)), day = clamp((alt + 8) / 10, 0, 1), dusty = a.dust ? [.80, .66, .46] : [.74, .74, .73], mean = T[2].reduce((x, y) => x + y) / 3, b = Math.max(...c);
  T[0] = T[0].map((v, i) => v + (T[1][i] - v) * k * .8); T[1] = T[1].map((v, i) => v + (dusty[i] * mean * 1.12 - v) * k * day); T[2] = T[2].map((v, i) => v + (dusty[i] * mean * 1.2 - v) * k * day * .9);
  const f = clamp(1 - alt / 14, 0, 1) * .65 * (1 - k * .75), dim = 1 - .55 * k; T[3] = T[3].map((v, i) => (v + (c[i] / b - v) * f) * dim);
}
function draw() {
  dirty = false; air = airAt(); aim(); boxes = [[0, 0, 270, 106]]; if (small.matches || isFull()) boxes.push([W - 62, 0, W, 210]); boxes.push([0, H - $('bar').offsetHeight + 22, W, H]);     // keep names off the clock
  const b = M.skyAt(S.t), sun = seen(b.sun), moon = seen(b.moon), alt = b.sun.alt, L = Z.toLocal(b.geo.gst), P = Z.mul(L, Z.precess(S.t)), T = tint(alt); if (air) weatherTint(T, air, alt);
  tone(alt); now = { sun, moon, sunAlt: alt, L, P, moonAlt: b.moon.alt, planets: {} };
  land = scene(); hz = land ? Math.max(low, -land.min + .02) : low; const veiled = land && hid(dir(...((a, h) => [a, h + .25])(...azalt(sun))));
  const paintSky = (c, u, cl) => { c.viewport(0, 0, c.canvas.width, c.canvas.height); c.uniform2f(u.res, c.canvas.width, c.canvas.height);
    const f = { K: K * c.canvas.width / W, sh: Math.sin(alt * R), night: clamp((-alt - 10) / 7, 0, 1), open: 1, low: Math.sin(hz * R), cl, ct: (S.t % 1) * 9, cv: air ? .74 - .5 * Air.cover(air) : .47, ca: air && air.low + air.mid < .12 ? .5 : .95 }; for (const k in f) c.uniform1f(u[k], f[k]);
    const v = { r: cam.r, u: cam.u, f: cam.f, sun, zen: T[0], mid: T[1], hor: T[2], glo: T[3], gp: Z.app(P, Z.vec(192.86, 27.13)), gc: Z.app(P, Z.vec(266.4, -29)) }; for (const k in v) c.uniform3fv(u[k], v[k]); c.drawArrays(c.TRIANGLES, 0, 3); };
  if (sky && !real) paintSky(gl, sky, 0);
  const cv = air ? Air.cover(air) : 0, cl = real ? 0 : air ? cv > .88 ? 2 : cv > .05 ? 1 : 0 : cloud(); $('cl').hidden = !(cl || land) || !veil; if ((cl || land) && veil) { cgl.clearColor(0, 0, 0, 0); cgl.clear(cgl.COLOR_BUFFER_BIT); cgl.disable(cgl.BLEND); if (cl) { cgl.useProgram(veil.prog); paintSky(cgl, veil, cl); } if (land) paintLand(cgl, land, sun, T, alt, cl); }
  for (g of [behind, onTop]) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); }
  g = behind;
  if (!sky && !real) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, css(T[0])); q.addColorStop(1, css(T[2])); g.fillStyle = q; g.fillRect(0, 0, W, H); }
  const lim = limit(alt), under = .22;
  if (S.figs || show.signs) { const a = clamp((lim - 2) / 2.5, 0, 1); if (a > .02 || show.signs) for (const [k, ls] of figs) { const zod = ZOD.includes(k); if (!zod && !S.figs) continue; const al = show.signs && zod ? 1 : a * (zod ? .75 : .32); if (al < .02) continue; g.save();
    for (const l of ls) line(l.map(v => Z.app(P, v)), zod ? `rgba(255,214,150,${al})` : `rgba(170,185,240,${al})`, zod ? 1.4 : 1, null, .35); g.restore(); } }
  for (let i = 0; i < starV.length; i++) { const mg = D.stars[i * 4 + 2]; if (mg > lim + .3) break; const v = Z.app(P, starV[i]), p = proj(v); if (!inView(p)) continue; const a = clamp((lim + .3 - mg) / .9, 0, 1) * (v[2] < 0 ? under : clamp(.35 + v[2] * 4, .35, 1)); g.globalAlpha = a; dotAt(p, clamp(2.9 - mg * .47, .7, 3.6), starC(D.stars[i * 4 + 3])); }
  g.globalAlpha = 1;
  const y = M.rdToGreg(S.rd).y; if (y >= 1800 && y <= 2050) for (const k in WAND) now.planets[k] = lift(Z.app(P, Z.planet(D.planets, k, S.t)));

  g = onTop;
  if (show.suns) for (const [a, n] of show.suns) { const h = land ? ridgeAt(land, a) : 0, p = proj(dir(a, h + .3)); if (!inView(p)) continue; line([dir(a, h - 1.5), dir(a, h + 7)], 'rgba(255,214,120,.9)', 2, null, 1); dotAt(p, 8, '#ffd678'); const q = proj(dir(a, h + 9)); text(n, q[0], q[1], { s: 15, c: '#ffeab8', w: 700, force: 1 }); }
  if (show.marks) for (const [a, n] of show.marks) { line([dir(a, -3), dir(a, 14)], '#ff927c', 2, [6, 5], 1); const p = proj(dir(a, 16)); if (inView(p)) text(n, p[0], p[1], { s: 14, c: '#ffc4b6', force: 1 }); }
  // great circles
  const ring = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n * 360));
  const eV = (l, la) => lift(Z.app(L, Z.ecl(l, la, S.t)));
  if (S.road || show.road || show.signs) line(ring(180, l => eV(l, 0)), 'rgba(255,205,110,.95)', 2, [2, 6]);
  if (show.moonroad) { const nd = mod(125.0445 - 1934.13626 * (S.t - 2451545) / 36525, 360); line(ring(180, l => eV(l, 5.145 * Math.sin((l - nd) * R))), 'rgba(225,228,255,.95)', 2, [9, 6]);
    for (const [l, s] of [[nd, 'Head, הראש'], [nd + 180, 'Tail, הזנב']]) { const p = proj(eV(l, 0)); if (inView(p)) { dotAt(p, 6, '#ff927c'); text(s, p[0], p[1] - 17, { force: 1, c: '#ffc4b6' }); } } }
  if (show.signs) for (let i = 0; i < 12; i++) { line([eV(i * 30, -8), eV(i * 30, 0), eV(i * 30, 8)], '#ff927c', 2); const p = proj(eV(i * 30 + 15, -9)); if (inView(p)) text('חלק ' + M.MAZAL[i], p[0], p[1], { he: 1, s: 16, c: '#ffb7a7' }); }
  if (show.meridian) { line(ring(60, a => dir(180, -90 + a / 2)).concat(ring(60, a => dir(0, 90 - a / 2))), 'rgba(255,255,255,.75)', 1.5, [3, 5]); const p = proj(dir(M.PLACE.lat > 0 ? 180 : 0, 12)); if (inView(p)) text('the meridian', p[0], p[1], { c: '#fff' }); }
  const deg = show.deg ? show.deg() : [];
  for (const d of deg) { line(ring(120, a => dir(a, -d.d)), d.c, 1.6, [6, 5], .95); const p = proj(dir(S.az - S.fov * .27, -d.d)); if (inView(p)) text(d.n, p[0], p[1] - 9, { s: 15, c: d.c }); }
  if (deg.length && alt < -1) { const [a, d] = azalt(sun); line([dir(a, 0), dir(a, d / 2), dir(a, d)], '#fff', 2.5, null, 1); const p = proj(dir(a + 2, d / 2)); if (inView(p)) text((-alt).toFixed(1) + '°', p[0] + 8, p[1], { al: 'left', s: 18, w: 700, force: 1 }); }
  // horizon and compass
  if (!land) line(ring(180, a => dir(a, .02 - low)), 'rgba(255,255,255,.5)', real ? 2 : 1);
  if (low && !land) { line(ring(180, a => dir(a, 0)), '#ff927c', 1.4, [7, 6], 1); const p = proj(dir(S.az + S.fov * .2, 0)); if (S.fov < 60 && inView(p)) text('sea-level horizon', p[0], p[1] - 12, { s: 14, c: '#ffc4b6' }); }
  if (M.PLACE.lat < -89.9) { for (const [n, lo] of [['0°, London', 0], ['Yerushalayim', 35.2], ['90° E', 90], ['180°', 180], ['New York', -74]]) { const p = proj(dir(lo - M.PLACE.lon, -2.2)); if (inView(p)) { text('North', p[0], p[1] + 8, { s: 16, w: 700, c: '#ffeab8' }); text('towards ' + n, p[0], p[1] + 28, { s: 14, c: '#e6dff5' }); } } }
  else [['צפון', 'North'], ['', 'NE'], ['מזרח', 'East'], ['', 'SE'], ['דרום', 'South'], ['', 'SW'], ['מערב', 'West'], ['', 'NW']].forEach(([h, e], i) => { const p = proj(dir(i * 45, -2.2)); if (!inView(p)) return; if (h) { text(h, p[0], p[1] + 8, { he: 1, s: 22, w: 700, c: '#ffeab8' }); text(e, p[0], p[1] + 28, { s: 14, c: '#e6dff5' }); } else text(e, p[0], p[1] + 8, { s: 14, c: '#c9bee2' }); });

  // the sun's road for the day, with its hours
  const asked = S.quiz && !S.quiz.done && S.quiz.qs[S.quiz.n].kind;
  if ((S.tab === 'day' && !show.bend) || asked === 'time') { line(path, 'rgba(255,214,120,.95)', 2.2, null, .5);
    const on = asked ? ['gra'] : show.all ? S.sh.day : S.sh.day.slice(0, 1);
    on.forEach((k, n) => { const q = z.count[k], c = SH.day.o[k][2]; if (q) for (let h = 0; h <= 12; h++) { const p = proj(sunV(q.at(h))); if (inView(p)) { dotAt(p, 4.6, c); if (n < 2 && h && (h < 12 || n)) text(h, p[0], p[1] + (n ? 15 : -15), { s: 15, c }); } } }); }
  if (show.ghosts) for (const [i, q] of show.ghosts.entries()) { const p = drawMoon(q.v, q.s, 10, .95, .35); if (inView(p)) text('night ' + (i + 1), p[0], p[1] + 21, { s: 14 }); }
  // wandering stars, sun, moon
  for (const v of [sun, moon]) { const p = proj(v), r = size(.267) + 2; if (p) boxes.push([p[0] - r, p[1] - r, p[0] + r, p[1] + r]); }
  for (const k in now.planets) { const v = now.planets[k], p = proj(v), [n, h, mg] = WAND[k]; if (!inView(p) || built(v) || (mg > lim + .3 && S.tab !== 'free')) continue; g.globalAlpha = v[2] < 0 ? .4 : 1; g = behind; g.globalAlpha = v[2] < 0 ? .4 : 1; dotAt(p, 4, k === 'mar' ? '#ffae8a' : '#fff4d8'); g = onTop; if (cl < 2 || S.tab === 'free') text(`${n}  ${h}`, p[0] + 9, p[1], { al: 'left', s: 14, c: '#ffe9c4' }); g.globalAlpha = 1; }
  const p = proj(sun), rs = size(.267);
  if (p) { g.save(); if (land ? veiled : alt < -.85 - low) { g.globalAlpha = .75; g.strokeStyle = '#ffd678'; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], rs, 0, 7); g.stroke(); g.globalAlpha = .25; dotAt(p, rs, '#ffd678'); }
    else { g.restore(); g = behind; g.save(); g.save(); if (alt < 3) skyline(sun, rs); const q = g.createRadialGradient(p[0], p[1], rs * .5, p[0], p[1], rs * 5); const sh = Math.max(0, alt + Z.refract(alt)), sc = air && Air.colour(air, sh), rg = sc ? sc.map(x => Math.round(x * 255)).join() : ''; q.addColorStop(0, sc ? `rgba(${rg},${.75 * Air.strong(air, sh)})` : 'rgba(255,240,190,.75)'); q.addColorStop(1, sc ? `rgba(${rg},0)` : 'rgba(255,220,150,0)'); if (!show.bend) { g.fillStyle = q; g.beginPath(); g.arc(p[0], p[1], rs * 5, 0, 7); g.fill(); } dotAt(p, rs, show.bend ? '#fffef4' : sc ? `rgba(${rg},${Air.strong(air, sh)})` : alt < 6 ? '#fff4d0' : '#fffbe6'); if (show.bend) { g.strokeStyle = '#b0601c'; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], rs, 0, 7); g.stroke(); } g.restore(); } g.restore(); g = onTop;
    if (inView(p) && !show.bend && (S.tab !== 'month' || S.fov < 100 || alt < 0)) text(land && veiled && alt > -.85 ? (land === VIEWS.kotel ? 'Sun, out of sight' : 'Sun, behind the hills') : cl > 1 && alt > -.85 ? 'Sun, behind cloud' : air && alt > -.85 && Air.strong(air, alt + Z.refract(alt)) < .06 ? 'Sun, lost in the haze' : 'Sun', p[0], p[1] + rs + 12, { s: 14, c: '#ffe3a6' }); }
  if (!hid(moon)) g = behind; const mp = drawMoon(moon, sun, size(.26)); g = onTop; if (inView(mp) && !show.ghosts) text('Moon', mp[0], mp[1] + size(.26) + 11, { s: 14, c: '#fff3d2' });
  if (S.tab === 'day' && !show.bend) { const at = stops().filter(q => q.k === S.day); at.forEach((q, i) => { const p = proj(sunV(q.t)); if (inView(p)) { g.strokeStyle = q.c; g.lineWidth = 2.5; g.beginPath(); g.arc(p[0], p[1], 9, 0, 7); g.stroke(); if (Math.abs(q.t - S.t) < MIN || at.length < 3) text(q.s || q.n, p[0], p[1] - 31, { w: 700, s: 16, c: q.c }); } }); }
  if ((S.mazal && lim > 2.6 && cl < 2) || show.signs) zodV.forEach((v, i) => { const w = Z.app(P, v), p = proj(w); if (!inView(p) || built(w)) return; g.globalAlpha = w[2] < 0 ? .5 : 1; text(M.MAZAL[i], p[0], p[1], { he: 1, s: 19, w: 700, c: '#ffd696' }); g.globalAlpha = 1; });
  if (lim > -.5 && cl < 2) for (const i in D.names) { const mg = D.stars[i * 4 + 2]; if (mg > lim) continue; const v = Z.app(P, starV[i]), p = proj(v); if (v[2] < .02 || !inView(p) || built(v)) continue; text(D.names[i], p[0] + 8, p[1] - 1, { al: 'left', s: 13, c: '#d6dcf7' }); }
  if (S.figs && lim > 4 && cl < 2) for (const k in D.labels) { if (ZOD.includes(k)) continue; const l = D.labels[k], v = Z.app(P, Z.vec(l[1], l[2])), p = proj(v); if (v[2] > .05 && inView(p)) text(l[0], p[0], p[1], { s: 13, c: '#98a4d8' }); }
  if (show.bend) { const v = dir(b.sun.az, alt), q = proj(v), w = size(.267); if (p && q) { g.strokeStyle = '#ffa08c'; g.lineWidth = 2.5; g.setLineDash([7, 5]); g.beginPath(); g.arc(q[0], q[1], w, 0, 7); g.stroke(); g.setLineDash([]); text('Where you see it', p[0], p[1] - w - 16, { force: 1, s: 17, w: 700, c: '#ffeab8' }); text('Where it really is', q[0], q[1] + w + 18, { force: 1, s: 17, w: 700, c: '#ffa08c' }); } }
  if (show.fires && land) for (const [a, h, n, far] of FIRE[PLACES[S.place][5]] || []) { const now2 = performance.now() / 1000, u = still || far ? 0 : now2 * 2.2, v = dir(a + Math.sin(u) * .5, h + (far ? 0 : .35 + Math.sin(u * 2) * .22)), q = proj(v); if (!inView(q)) continue;
    if (far) { line([dir(a, h), dir(a, ridgeAt(land, a) + 2.4)], '#ffa08c', 2, [5, 5], 1); const e = proj(dir(a, ridgeAt(land, a) + 3.4)); n.split('|').forEach((s, i) => text(s, e[0], e[1] - 16 + i * 18, { force: 1, s: 15, w: 700, c: '#ffc4b6' })); continue; }
    const f = still ? 1 : .85 + .15 * Math.sin(now2 * 17) * Math.sin(now2 * 7.3), gr = g.createRadialGradient(q[0], q[1], 1, q[0], q[1], 26 * f); gr.addColorStop(0, 'rgba(255,238,170,1)'); gr.addColorStop(.18, 'rgba(255,170,60,.95)'); gr.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = gr; g.beginPath(); g.arc(q[0], q[1], 26 * f, 0, 7); g.fill(); const e = proj(dir(a, h - 1.6)); n.split('|').forEach((s, i) => text(s, e[0], e[1] + 8 + i * 18, { force: 1, s: 15, w: 700, c: '#ffd9a0' })); if (!still) dirty = true; }
  // the words over the sky
  const q = parts(S.t), nite = z.shkiah && S.t > z.shkiah, h = heb(S.rd + (nite ? 1 : 0)), dk = z.netz && (nite || S.t < z.netz);
  $('clock').textContent = S.quiz && S.quiz.hide ? '' : q.hour + ':' + q.minute;
  $('when').textContent = S.quiz && S.quiz.hide ? '' : `${dk ? 'Night of ' : ''}${hebName(h)}, ${q.weekday} ${q.day} ${q.month} ${q.year}`;
  $('sunis').textContent = S.quiz && S.quiz.hide ? '' : alt > -.833 - low ? `Sun ${Math.max(0, alt + Z.refract(alt)).toFixed(0)}° up` : `Sun ${(-alt).toFixed(1)}° below the horizon`;
  $('time').style.visibility = asked === 'edge' && S.quiz.hide ? 'hidden' : '';
  if (document.activeElement !== $('time') || !dragT) $('time').value = Math.round((S.t - z.night0) / MIN); strip(); hopText(); sugDraw();
}
let dragT = false;
function strip() {
  if (!stripDirty) return; stripDirty = false; const c = $('strip'), w = c.clientWidth, h = 28, x = c.getContext('2d'); c.width = w * dpr; c.height = h * dpr; x.scale(dpr, dpr);
  const len = z.night - z.night0; $('time').max = Math.round(len / MIN);
  for (let i = 0; i < w; i += 3) { const q = tint(Z.sunAlt(z.night0 + len * i / w)), a = Z.sunAlt(z.night0 + len * i / w); x.fillStyle = css(a < 0 && a > -12 ? q[3].map((v, j) => v * .55 + q[1][j] * .45) : q[1]); x.fillRect(i, 0, 4, h); }
  if (S.quiz && S.quiz.hide) { if (S.quiz.qs[S.quiz.n].kind === 'edge') x.clearRect(0, 0, w, h); return; }
  const at = t => 3 + (w - 6) * (t - z.night0) / len; x.fillStyle = '#fff'; x.strokeStyle = 'rgba(10,8,32,.8)'; x.font = '600 13px Assistant,sans-serif'; x.textAlign = 'center'; x.lineWidth = 3;
  for (const q of stops()) { x.fillStyle = q.c; x.fillRect(at(q.t) - .75, 0, 2, 9); }
  x.fillStyle = '#fff';
  for (const [k, n] of [['netz', 'Netz'], ['chatzos', 'Chatzos'], ['shkiah', 'Shkiah']]) if (z[k]) { x.strokeText(n, at(z[k]), 23); x.fillText(n, at(z[k]), 23); }
}

/* ---------- moving about ---------- */
let fly = null, playing = false, last = 0, live = false, hold = null;
function go(o) {
  if (phone) { if (o.t) setT(o.t); return; }
  const a = { t: S.t, az: S.az, alt: S.alt, fov: S.fov }, b = { ...a, ...o }; b.az = a.az + mod(b.az - a.az + 180, 360) - 180;
  if (still || Math.abs(b.t - a.t) > 1.2) { setT(b.t); a.t = b.t; if (still) { Object.assign(S, { az: b.az, alt: b.alt, fov: b.fov }); fly = null; dirty = true; return; } }
  fly = { a, b, s: performance.now(), d: Math.abs(b.t - a.t) > .1 ? 1900 : 1300 }; dirty = true;
}
function frame(n) {
  const dt = Math.min(100, n - last); last = n;
  if (fly) { const u = clamp((n - fly.s) / fly.d, 0, 1), e = u * u * (3 - 2 * u), f = fly; for (const k of ['az', 'alt', 'fov']) S[k] = f.a[k] + (f.b[k] - f.a[k]) * e; if (f.a.t !== f.b.t) setT(u === 1 ? f.b.t : f.a.t + (f.b.t - f.a.t) * e); dirty = true; if (u === 1) fly = null; }
  else if (hold && n - hold.at > 300) setT(S.t + hold.d * dt / 1000 * MIN * Math.min(60, 8 + (n - hold.at) / 60));
  else if (live && n - (frame.live || 0) > 1000) { frame.live = n; setT(jdOf(Date.now())); }
  else if (playing) setT(S.t + dt / 1000 * 20 * MIN);   // twenty minutes of sky each second
  if (dirty) draw(); if (S.rd !== frame.rd) { frame.rd = S.rd; if (S.tab !== 'test') paint(); }
}
/* one bad frame must not stop the sky: ask for the next one first, and start again on clean canvases */
let slips = 0;
function loop(n) { requestAnimationFrame(loop); try { frame(n); } catch (e) { if (slips++ < 5) console.error(e); fly = null; hold = null; stop(); resize(); dirty = slips < 50; } }
function resize() { const b = $('sky').getBoundingClientRect(); W = b.width; H = b.height; dpr = Math.min(2, devicePixelRatio || 1); ov.width = W * dpr; ov.height = H * dpr; const q = Math.min(1.5, dpr); for (const k of ['gl', 'cl']) { $(k).width = W * q; $(k).height = H * q; } $('st').width = W * dpr; $('st').height = H * dpr; dirty = stripDirty = true; }
const ro = new ResizeObserver(resize); ro.observe($('sky'));
const zoom = k => { S.fov = clamp(S.fov * k, 4, 210); fly = null; dirty = true; };
{ const el = $('sky'), pts = new Map(); let gap = 0, tap = null;
  el.addEventListener('pointerdown', e => { if (e.target.closest('button,input,label')) return; pts.set(e.pointerId, [e.clientX, e.clientY]); try { el.setPointerCapture(e.pointerId); } catch {} fly = null; gap = 0; tap = pts.size === 1 ? [e.clientX, e.clientY, e.timeStamp] : null; });
  el.addEventListener('pointermove', e => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / d); gap = d; return; }
    const k = 1 / K / R; if (phone) { phone.off += dx * k; dirty = true; return; } S.az = mod(S.az - dx * k / Math.max(.35, Math.cos(S.alt * R)), 360); S.alt = clamp(S.alt + dy * k, -89, 89); dirty = true; });
  const up = e => { pts.delete(e.pointerId); gap = 0; if (tap && e.type === 'pointerup' && isFull() && e.timeStamp - tap[2] < 400 && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 9) $('app').classList.toggle('bare'); tap = null; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
  el.addEventListener('keydown', e => { const s = S.fov / 14, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key]; if (m) { e.preventDefault(); fly = null; S.az = mod(S.az + m[0], 360); S.alt = clamp(S.alt + m[1], -89, 89); dirty = true; } else if (e.key === '+' || e.key === '=') zoom(.8); else if (e.key === '-') zoom(1.25); }); }
/* full screen: the page's own, and the browser's too where it is allowed */
const isFull = () => $('app').classList.contains('full'), small = matchMedia('(max-width:560px),(max-width:860px) and (orientation:portrait),(max-height:520px)');
function settle2() { const c = small.matches, f = isFull(), near = (!c || f || S.tab === 'test' || inCourt()) && S.tab !== 'home'; const h = S.tab === 'home'; $('dt').hidden = !(c || h) || inCourt() || S.tab === 'test'; $('app').classList.toggle('wide', inCourt()); $('app').classList.toggle('home', h); (near ? $('ctl') : $('dtb')).prepend($('step')); (c || h ? $('dtb') : $('ctl')).append($('set'), $('where')); $('app').style.setProperty('--bar', $('bar').offsetHeight + 'px'); dirty = true; }
let fullY = 0;
function full(on) {
  if (on === isFull()) return; if (on) fullY = scrollY; $('app').classList.toggle('full', on); $('app').classList.remove('bare'); document.documentElement.style.overflow = on ? 'hidden' : ''; $('full').setAttribute('aria-pressed', on); label('full', on ? 'Leave full screen' : 'Full screen'); settle2();
  if (on) { say('Tap the sky to hide the buttons. Tap again to bring them back.', 4500); try { const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); if (p) p.catch(() => {}); } catch {} }
  else { scrollTo(0, fullY); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
}
$('full').onclick = () => full(!isFull());
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) full(false); }); addEventListener('keydown', e => { if (e.key === 'Escape') full(false); });
small.addEventListener('change', settle2); new ResizeObserver(() => $('app').style.setProperty('--bar', $('bar').offsetHeight + 'px')).observe($('bar'));
$('zin').onclick = () => zoom(.75); $('zout').onclick = () => zoom(1.33);
$('time').addEventListener('pointerdown', () => dragT = true); addEventListener('pointerup', () => dragT = false);
$('time').oninput = e => { fly = null; stop(); setT(clamp(z.night0 + e.target.value * MIN, z.night0 + 1e-6, z.night - 1e-6)); };
const label = (id, s) => { const b = $(id), e = b.querySelector('span'); if (e) e.textContent = s; b.setAttribute('aria-label', s); };
const played = on => { $('playi').setAttribute('d', on ? 'M8 5v14M16 5v14' : 'M8 5l11 7-11 7z'); $('play').setAttribute('aria-pressed', on); $('play').setAttribute('aria-label', on ? 'Pause' : 'Play'); };
const stop = () => { playing = live = false; played(false); };
$('play').onclick = () => { if (playing) return stop(); fly = null; playing = true; played(true); };
$('now').onclick = () => { if (lent) lent.t = null; stop(); fly = null; setT(jdOf(Date.now())); live = true; };
for (const [id, d] of [['less', -1], ['more', 1]]) {      // a tap is five minutes; holding runs on, faster and faster
  const b = $(id), end = e => { if (!hold) return; const q = performance.now() - hold.at < 300 && e.type === 'pointerup'; hold = null; if (q) setT(S.t + d * 5 * MIN); };
  b.addEventListener('pointerdown', e => { stop(); fly = null; hold = { d, at: performance.now() }; try { b.setPointerCapture(e.pointerId); } catch {} });
  b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end); b.addEventListener('contextmenu', e => e.preventDefault());
  b.addEventListener('click', e => { if (!e.detail) { stop(); fly = null; setT(S.t + d * 5 * MIN); } });
}
/* from one zman to the next */
const around = t => { const l = stops(); return [l.filter(q => q.t < t - MIN / 6).pop(), l.find(q => q.t > t + MIN / 6)]; };
function hopText() {
  if (S.tab === 'home') homeNow(); const m = S.tab === 'month', q = S.tab === 'test'; $('hop').hidden = q || inCourt(); $('set').hidden = $('now').hidden = inCourt() || q; $('where').hidden = inCourt() || q || !!PLACES[S.place]; const d = `${PLACES[S.place] ? PLACES[S.place][0] : 'Your place'}, ${$('date').value ? parts(S.t).day + ' ' + parts(S.t).month + (parts(S.t).year === parts(jdOf(Date.now())).year ? '' : ' ' + parts(S.t).year) : ''}`; if ($('dts').textContent !== d) $('dts').textContent = d; if (q || inCourt()) return;
  const [a, b] = m ? [] : around(fly ? fly.b.t : S.t), put = (id, x, y) => { const e = $(id); if (e.dataset.v === x + y) return; e.dataset.v = x + y; e.querySelector('small').textContent = x; e.querySelector('b').textContent = y; e.setAttribute('aria-label', x + ', ' + y); };
  if (m) { put('prev', 'Back', 'Night before'); put('next', 'On to', 'The next night'); return; }
  put('prev', a ? 'Back, ' + clock(a.t) : 'Back', a ? a.n : 'Yesterday'); put('next', b ? 'On to, ' + clock(b.t) : 'On to', b ? b.n : 'Tomorrow');
}
function hop(d) {
  stop(); const t = fly ? fly.b.t : S.t;
  if (S.tab === 'month') { let rd = S.rd + (t > z.chatzos ? 1 : 0) + d; show = { road: true }; go(moonAt(goodNight(rd), null, 75)); const h = heb(rd); if (h.m !== S.m || h.y !== S.y) { S.m = h.m; S.y = h.y; paint(); } document.querySelectorAll('[data-night]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.night === rd)); return; }
  let q = around(t)[d > 0 ? 1 : 0]; if (!q) { const l = stopsOf(Z.day(S.rd + d, { height: elev(), hours: S.hi })); q = d > 0 ? l[0] : l[l.length - 1]; }
  if (S.tab === 'day') step(DAY, q.k, 'bar', q.t); else go({ t: q.t });
}
$('prev').onclick = () => hop(-1); $('next').onclick = () => hop(1);
$('date').onchange = e => { const [y, m, d] = e.target.value.split('-').map(Number); if (!(y >= 1800 && y < 2100)) return; if (lent) lent.t = null; const rd = gregRD(y, m, d), f = S.t - z.chatzos; stop(); fly = null; loadDay(rd); setT(clamp(z.chatzos + f, z.night0 + 1e-6, z.night - 1e-6)); };
{ const o = f => PLACES.map((p, i) => f(p) ? `<option value="${i}">${p[0]}</option>` : '').join(''); $('place').innerHTML = `<optgroup label="Views of the land">${o(p => p[5])}</optgroup><optgroup label="Open horizon">${o(p => !p[5] && Math.abs(p[1]) < 66)}</optgroup><optgroup label="Ends of the earth">${o(p => Math.abs(p[1]) > 66)}</optgroup><optgroup label="Anywhere"><option value="99">Somewhere else</option></optgroup>`; }
/* Lessons, the court and the quiz borrow the sky. The user's own place comes back when they leave, with the date as well if that was moved,
   and only a place they chose themselves is ever saved */
let lent = null;
const home = () => lent || { place: S.place, lat: M.PLACE.lat, lon: M.PLACE.lon, zone: chosen };
const lend = (by, date) => { if (!lent) lent = { by, place: S.place, lat: M.PLACE.lat, lon: M.PLACE.lon, zone: chosen, t: null }; if (date && lent.t === null) lent.t = S.t; };
const standAt = (i, la, lo, zn) => { const f = S.t - z.chatzos; setPlace(i, la, lo, zn); setT(clamp(z.chatzos + f, z.night0 + 1e-6, z.night - 1e-6)); };
const giveBack = () => { if (!lent) return; const l = lent; lent = null; stop(); fly = null; if (l.t === null) standAt(l.place, l.lat, l.lon, l.zone); else { setPlace(l.place, l.lat, l.lon, l.zone); setT(l.t); } };
/* stand at a view, at an hour that suits it */
function visit(k, stay, borrow) { const i = PLACES.findIndex(p => p[5] === k), l = LOOK[k]; if (S.tab === 'sug' || borrow) { lend('step', borrow); standAt(i); paint(); setSky(); } else moved(i); if (stay) return; stop(); const t = (z[l[3]] || z.chatzos) + l[4] * MIN; go({ t, az: k === 'kotel' || l[5] ? l[0] : sunAz(t), alt: l[1], fov: innerWidth < 700 ? l[2] * .8 : l[2] }); }
const moved = (i, la, lo, zn) => { lent = null; standAt(i, la, lo, zn); if (S.tab !== 'test') paint(); setSky(); keep(); if (S.tab === 'home') { lend('home', true); homeSky(); hopText(); } };
const own = () => moved(99, clamp(+$('lat').value || 0, -90, 90), clamp(+$('lon').value || 0, -180, 180));
$('place').onchange = e => { const i = +e.target.value; if (i === 99) own(); else if (PLACES[i][5] && S.tab !== 'home') visit(PLACES[i][5]); else moved(i); }; $('lat').onchange = $('lon').onchange = own;
$('zone').onchange = e => moved(99, M.PLACE.lat, M.PLACE.lon, e.target.value);

/* pointing the phone */
let msgT; const say = (s, t = 9000) => { $('msg').textContent = s; $('msg').hidden = false; clearTimeout(msgT); msgT = setTimeout(() => $('msg').hidden = true, t); };
if (matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window) $('point').hidden = false;
let abs = false;
function turned(e) {
  if (!phone || e.alpha == null || e.beta == null) return; if (e.type === 'deviceorientationabsolute') abs = true; else if (abs) return;
  let a = e.alpha; if (e.webkitCompassHeading != null && e.webkitCompassHeading >= 0) { const o = mod(360 - e.webkitCompassHeading - a + 180, 360) - 180; phone.fix = phone.fix == null ? o : phone.fix + (mod(o - phone.fix + 180, 360) - 180) * .03; a += phone.fix; }
  a = (a - phone.off) * R; const b = e.beta * R, c = e.gamma * R, sA = Math.sin(a), cA = Math.cos(a), sB = Math.sin(b), cB = Math.cos(b), sG = Math.sin(c), cG = Math.cos(c);
  const x = [cA*cG - sA*sB*sG, sA*cG + cA*sB*sG, -cB*sG], y = [-sA*cB, cA*cB, sB], n = [cA*sG + sA*sB*cG, sA*sG - cA*sB*cG, cB*cG], o = ((screen.orientation && screen.orientation.angle) || window.orientation || 0) * R;
  let f = n.map(v => -v), u = x.map((v, i) => v * Math.sin(o) + y[i] * Math.cos(o));
  if (phone.f) { f = unit(f.map((v, i) => v * .25 + phone.f[i] * .75)); u = u.map((v, i) => v * .25 + phone.u[i] * .75); }
  const r = unit(cross(f, u)); Object.assign(phone, { f, r, u: cross(r, f) }); if (!phone.got) { phone.got = true; S.fov = Math.min(S.fov, 75); say('Hold the phone up to the sky. If it is a little off, drag sideways until the sun or moon lines up.'); } dirty = true;
}
function unpoint() { if (phone && phone.f) [S.az, S.alt] = azalt(phone.f); phone = null; removeEventListener('deviceorientationabsolute', turned); removeEventListener('deviceorientation', turned); $('point').setAttribute('aria-pressed', false); label('point', 'Point my phone'); dirty = true; }
$('point').onclick = async () => {
  if (phone) return unpoint();
  if (real && real.kind === 'photo') unreal();
  const no = 'This view can\'t read the phone\'s motion sensors. Open the page in the phone\'s own browser (Safari or Chrome) and try again. Dragging works everywhere.';
  try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) { if (await DeviceOrientationEvent.requestPermission() !== 'granted') return say(no); } } catch { return say(no); }
  phone = { off: 0 }; abs = false; addEventListener('deviceorientationabsolute', turned); addEventListener('deviceorientation', turned); $('point').setAttribute('aria-pressed', true); label('point', 'Stop pointing');
  setTimeout(async () => { if (!phone || phone.got) return; unpoint(); try { const p = window.claude && await Promise.race([window.claude.use('permissions'), new Promise(r => setTimeout(r, 2500))]); if (p && p.request) await p.request(['motion']); } catch {} say(no); }, 1500);
};

/* ---------- the shitos ---------- */
const C = ['#ffeab8', '#ffa08c', '#c3a6ff', '#7edccb', '#93bcff'];
const SH = {
  day: { n: 'Counting the twelve hours', o: { gra: ['Gra', 'Gra', C[0]], ma72: ['Magen Avraham, 72 min', 'Magen Avraham', C[1]], ma90: ['Magen Avraham, 90 min', 'Mag. Avraham 90', C[2]], ma16: ['Magen Avraham, 16.1°', 'Mag. Avraham 16.1°', C[3]] } },
  alos: { n: 'Alos', o: { m72: ['72 min', '72 min', C[0]], z72: ['72 min zmaniyos', '72 zmaniyos', C[4]], m90: ['90 min', '90 min', C[2]], d161: ['16.1°', '16.1°', C[1], 16.1], d198: ['19.8°', '19.8°', C[3], 19.8] } },
  mish: { n: 'Misheyakir', o: { d115: ['11.5°', '11.5°', C[1], 11.5], d11: ['11°', '11°', C[0], 11], d102: ['10.2°', '10.2°', C[3], 10.2] } },
  tzeis: { n: 'Tzeis hakochavim', o: { d7: ['Medium stars, 7.1°', 'medium stars', C[1], 7.083], d85: ['Small stars, 8.5°', 'small stars', C[0], 8.5] } },
  rt: { n: 'Rabbeinu Tam', o: { m72: ['72 min', '72 min', C[0]], z72: ['72 min zmaniyos', '72 zmaniyos', C[4]], d161: ['16.1°', '16.1°', C[1], 16.1] } }
};
const BY = { alos: 'alosBy', mish: 'mishBy', tzeis: 'tzeisBy', rt: 'rtBy' };
/* every zman switched on, in order: time, the lesson it belongs to, name, colour */
const cur = () => z;
function stopsOf(z) {
  const l = [], add = (t, k, n, c, s) => t && l.push({ t, k, n, c: c || '#fff', s });
  for (const [g, n] of [['alos', 'Alos'], ['mish', 'Misheyakir'], ['tzeis', 'Tzeis'], ['rt', 'Rabbeinu Tam']]) for (const k of S.sh[g]) { const o = SH[g].o[k]; add(z[BY[g]][k], g, `${n}, ${o[1]}`, o[2], o[1]); }
  for (const k of S.sh.day) { const q = z.count[k], o = SH.day.o[k]; if (q) for (const [h, s, n] of [[3, 'shema', 'Shema'], [4, 'tef', 'Shacharis'], [6.5, 'min', 'Mincha gedola'], [9.5, 'min', 'Mincha ketana'], [10.75, 'plag', 'Plag']]) add(q.at(h), s, S.sh.day.length > 1 ? `${n}, ${o[1]}` : n, o[2], s === 'min' ? n : o[1]); }
  const sn = z === cur() && scene() ? seenHere() : null; if (sn) { add(sn.first, 'netz', 'Sun first seen here', '#ffa08c', 'first seen here'); if (scene() !== VIEWS.kotel) add(sn.last, 'shk', 'Sun last seen here', '#ffa08c', 'last seen here'); }
  add(z.netz, 'netz', 'Netz'); add(z.chatzos, 'chatz', 'Chatzos'); add(z.shkiah, 'shk', 'Shkiah'); add(z.shkiah && z.shkiah + 12 * MIN, 'bein', 'Bein hashmashos'); add(z.night - 1e-5, 'night', 'Chatzos halayla');
  return l.filter(q => q.t > z.night0 && q.t < z.night).sort((a, b) => a.t - b.t);
}
const stops = () => z.stops || (z.stops = stopsOf(z));
const span = k => { const t = stops().filter(q => q.k === k).map(q => clock(q.t)); return !t.length ? 'not today' : t.length > 2 ? `${t[0]} to ${t[t.length - 1]}` : t.join(', '); };
const chips = (g, lab) => `${lab ? `<p class="lab">${lab}</p>` : ''}<div class="chips sh">${Object.entries(SH[g].o).map(([k, o]) => `<button data-sh="${g}:${k}" aria-pressed="${S.sh[g].includes(k)}" style="--c:${o[2]}"><i></i>${o[0]}</button>`).join('')}</div>`;
const boxes2 = l => `<div class="pair">${l.map(([n, v, c]) => `<div>${n}<b${c ? ` style="color:${c}"` : ''}>${v}</b></div>`).join('')}</div>`;
const times = g => boxes2(S.sh[g].map(k => { const o = SH[g].o[k]; return [o[0], clock(z[BY[g]][k]), o[2]]; }));
const hoursAt = (h, n) => boxes2(S.sh.day.map(k => [(n ? n + ', ' : '') + SH.day.o[k][0], z.count[k] ? clock(z.count[k].at(h)) : 'not today', SH.day.o[k][2]]));
const degs = g => () => S.sh[g].map(k => SH[g].o[k]).filter(o => o[3]).map(o => ({ d: o[3], n: o[0].replace(/^.*, /, ''), c: o[2] }));
const missing = g => S.sh[g].some(k => !z[BY[g]][k]) ? none : '';
const CLOUD = ['Clear sky', 'Passing clouds', 'Overcast'];
const cloudChips = () => `<div class="chips sh">${CLOUD.map((n, i) => `<button data-cloud="${i}" aria-pressed="${S.cloud === i}">${n}</button>`).join('')}${hosted ? `<button data-wxget aria-pressed="${!!(S.wx && S.wx.rows)}">Live weather</button>` : ''}</div>`;
const heightChips = () => { const c = (PLACES[S.place] || [])[4]; return `<div class="chips sh"><button data-elev="0" aria-pressed="${!S.elev}">Sea level</button>${c ? `<button data-elev="city" aria-pressed="${S.elev === 'city'}">${PLACES[S.place][0]}, about ${c} m</button>` : ''}<button data-elev="280" aria-pressed="${S.elev === 280}">Tzippori, about 280 m</button><label class="lab" for="elev" style="display:flex;align-items:center;gap:8px;margin:0">Metres <input id="elev" type="number" min="0" max="8000" step="10" value="${elev()}"></label></div><div class="chips sh"><button data-hi aria-pressed="${S.hi}">Count the hours from this height too</button></div>`; };
const viewChips = (l = Object.keys(LOOK).filter(k => !LOOK[k][5] || S.tab === 'free')) => `<div class="chips sh">${l.map(k => { const p = PLACES.find(q => q[5] === k); return `<button data-view="${k}" aria-pressed="${PLACES[S.place] === p}">${p[0]}</button>`; }).join('')}</div>`;
const panel = () => `<details class="opts" ${S.open ? 'open' : ''}><summary>Shitos<i>, clouds and height</i></summary>${Object.keys(SH).map(g => chips(g, SH[g].n)).join('')}<p class="lab">Kiddush levana opens and closes</p><div class="chips sh">${[['klo', 3, 'After 3 days'], ['klo', 7, 'After 7 days'], ['klc', 'rema', 'Rema, half the month'], ['klc', 'sa', 'Mechaber, 15 days']].map(([k, v, n]) => `<button data-kset="${k}:${v}" aria-pressed="${S[k] === v}">${n}</button>`).join('')}</div><p class="lab">Clouds</p>${cloudChips()}<p class="lab">Your height above the horizon</p>${heightChips()}</details>`;
const auto = {};                                         // a lesson can bring its own clouds or height, and takes them away again
function setSky() { label('cloudb', S.wx ? 'Weather on' : CLOUD[S.cloud]); $('basis').textContent = scene() && !elev() ? 'Times are for a flat horizon at sea level, except “sun first seen here” and “last seen here”' : elev() ? `Netz and shkiah are for ${elev()} m above a flat horizon` : 'Times are for a flat horizon at sea level'; dirty = true; }
function setElev(v) { S.elev = v; loadDay(S.rd); setSky(); }
function keep() { try { localStorage.setItem('sky-prefs', JSON.stringify({ sh: S.sh, klo: S.klo, klc: S.klc, elev: auto.elev ? 0 : S.elev, hi: S.hi, place: home().place, lat: home().lat, lon: home().lon, zone: home().zone })); } catch {} }
$('cloudb').onclick = () => { if (S.wx) { S.wx = null; S.cloud = 0; } else S.cloud = (S.cloud + 1) % 3; if (small.matches) say(CLOUD[S.cloud], 1600); auto.cloud = 0; setSky(); if (S.tab !== 'test') paint(); };

/* ---------- the real sky, behind the drawn one ---------- */
let stream = null;
const lens = (w, h, deg) => { const k = Math.max(w, h) * Math.max(W / w, H / h) / 2 / Math.tan(deg * R / 2); S.fov = 2 * Math.atan(Math.max(W, H) / 2 / k) / R; };
function blend() { const a = real ? $('mix').value / 100 : 1; $('gl').style.display = real ? 'none' : ''; $('st').style.opacity = a; const x = $('mix').value / 100; for (const k of ['cam', 'photo']) $(k).style.opacity = 1 - x * .85; $('blend').hidden = !real; dirty = true; }
function unreal() { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; if (real && real.url) URL.revokeObjectURL(real.url); real = null; $('cam').hidden = $('photo').hidden = true; $('cam').srcObject = null; S.fov = 95; $('msg').hidden = true; $('real').setAttribute('aria-pressed', false); blend(); }
$('mix').oninput = blend; $('unreal').onclick = unreal;
$('real').onclick = async () => {
  if (real) return unreal();
  const no = 'The camera isn\'t available here. It never is inside the Claude app, so open the page in your phone\'s browser. Or use a photo instead: Look, then Use a photo.';
  if (!phone && !$('point').hidden) await $('point').onclick();
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } }, audio: false }); } catch { stream = null; return say(no); }
  const v = $('cam'); v.srcObject = stream; v.hidden = false; try { await v.play(); } catch {}
  real = { kind: 'cam' }; stop(); fly = null; show = {}; setT(jdOf(Date.now())); live = true; if (!phone) { const [a, b] = azalt(now.sunAlt > -12 ? now.sun : now.moon); S.az = a; S.alt = clamp(b, 5, 70); }
  lens(v.videoWidth || W, v.videoHeight || H, 65); $('real').setAttribute('aria-pressed', true); blend(); say(`This is the camera, with the sky for ${PLACES[S.place] ? PLACES[S.place][0] : 'your place'} right now drawn over it. Check the place is yours. Drag and pinch until the horizon and the sun or moon line up.`, 12000);
};
/* when and with what lens a JPEG was taken, from its EXIF block */
function exif(buf) {
  const d = new DataView(buf), o = {}; if (d.byteLength < 12 || d.getUint16(0) !== 0xFFD8) return o; let p = 2;
  try { while (p < d.byteLength - 10) { const m = d.getUint16(p), n = d.getUint16(p + 2); if (m === 0xFFE1 && d.getUint32(p + 4) === 0x45786966) {
    const t = p + 10, le = d.getUint16(t) === 0x4949, u2 = q => d.getUint16(q, le), u4 = q => d.getUint32(q, le);
    const dirAt = q => { for (let i = 0, c = u2(q); i < c; i++) { const e = q + 2 + i * 12, tag = u2(e); if (tag === 0x8769) dirAt(t + u4(e + 8)); if (tag === 0xA405) o.f = u2(e + 8); if (tag === 0x9003) { let s = ''; for (let j = 0; j < 19; j++) s += String.fromCharCode(d.getUint8(t + u4(e + 8) + j)); o.at = s; } } };
    dirAt(t + u4(t + 4)); return o; } if ((m & 0xFF00) !== 0xFF00) break; p += 2 + n; } } catch {}
  return o;
}
function wallTime(y, mo, d, H2, m) { const w = Date.UTC(y, mo - 1, d, H2, m); let t = w; const M3 = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Sept: 8, Oct: 9, Nov: 10, Dec: 11 }; for (let i = 0; i < 2; i++) { const p = parts(jdOf(t)); t += w - Date.UTC(+p.year, M3[p.month], +p.day, +p.hour, +p.minute); } return jdOf(t); }
async function usePhoto(file) {
  if (!file) return; const x = exif(await file.slice(0, 262144).arrayBuffer()), url = URL.createObjectURL(file), im = $('photo');
  im.onerror = () => { URL.revokeObjectURL(url); say('This browser can\'t show that picture. Try a JPEG.'); };
  im.onload = () => {
    if (real) unreal(); if (phone) unpoint(); real = { kind: 'photo', url }; im.hidden = false; stop(); fly = null; show = {};
    const q = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)/.exec(x.at || ''); if (q && +q[1] > 1990) setT(wallTime(...q.slice(1).map(Number)));
    const b = M.skyAt(S.t), up = b.sun.alt > -12 || b.moon.alt < 0 ? b.sun : b.moon; S.az = up.az; S.alt = clamp(up.alt, 4, 70); lens(im.naturalWidth, im.naturalHeight, x.f ? 2 * Math.atan(18 / x.f) / R : 65);
    $('real').setAttribute('aria-pressed', true); blend(); paint(); say((q ? `Taken at ${q[4]}:${q[5]}, so the sky is set to that time in ${PLACES[S.place] ? PLACES[S.place][0] : 'your place'}. ` : 'This photo doesn\'t say when it was taken, so set the time and date yourself. ') + 'Drag and pinch until the horizon and the sun or moon line up, then slide between real and drawn.', 14000);
  };
  im.src = url;
}
/* what you saw with your own eyes, against the shitos */
const SEEN = [['light', 'First light in the east', 'alos'], ['face', 'I can recognise someone', 'mish'], ['up', 'The sun is up', 'netz'], ['gone', 'The sun has gone', 'shk'], ['red', 'The red has gone', 'tzeis'], ['three', 'Three medium stars', 'tzeis'], ['small', 'Three small stars', 'tzeis']];
let log = []; try { log = JSON.parse(localStorage.getItem('sky-log') || '[]').filter(q => q && isFinite(q.t) && SEEN.some(s => s[0] === q.w)); } catch {}
const saveLog = () => { try { localStorage.setItem('sky-log', JSON.stringify(log)); } catch {} };
function saw(w) { const q = SEEN.find(s => s[0] === w); let best = null; const cand = q[2] === 'netz' ? [['netz', z.netz]] : q[2] === 'shk' ? [['shkiah', z.shkiah]] : [...Object.keys(SH[q[2]].o).map(k => [SH[q[2]].o[k][0], z[BY[q[2]]][k]]), ...(q[2] === 'tzeis' ? [['Rabbeinu Tam, 72 min', z.rtBy.m72]] : [])]; for (const [n, t] of cand) if (t && (!best || Math.abs(t - S.t) < Math.abs(best[1] - S.t))) best = [n, t];
  const p = parts(S.t); log.unshift({ w, t: S.t, d: now.sunAlt, when: `${p.day} ${p.month} ${p.year}, ${p.hour}:${p.minute}`, at: PLACES[S.place] ? PLACES[S.place][0] : 'own place', near: best && [best[0], Math.round((S.t - best[1]) / MIN)] }); log = log.slice(0, 60); saveLog(); paint(); }
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const realPanel = () => `<h2 style="margin-bottom:8px">Check it against the real sky</h2><p>Put the real sky behind this one. The camera shows it live. A photo uses the time it was taken, and stays on your device. Line them up, then slide between real and drawn.</p>
  <div class="chips"><button class="main" data-real>${real && real.kind === 'cam' ? 'Close the camera' : 'Use the camera'}</button><label class="file">Use a photo<input id="pic-file" type="file" accept="image/*"></label></div>
  <p class="lab">Or go outside and tap what you see. It is noted at the time shown on the sky, so press Now first.</p><div class="chips">${SEEN.map(q => `<button data-saw="${q[0]}">${q[1]}</button>`).join('')}</div>
  ${log.length ? `<ul class="log">${log.map((q, i) => `<li><span><b>${SEEN.find(s => s[0] === q.w)[1]}</b>, ${esc(q.when)}, ${esc(q.at)}. Sun ${q.d < -.85 ? (-q.d).toFixed(1) + '° down' : 'up'}.${q.near ? ` Closest: ${esc(q.near[0])}, ${q.near[1] ? `${Math.abs(q.near[1])} min ${q.near[1] > 0 ? 'before this' : 'after this'}` : 'the same minute'}.` : ''}</span><button data-unsaw="${i}" aria-label="Remove">Remove</button></li>`).join('')}</ul>` : ''}
  <p>The sun, moon and star <em>places</em> here are calculated, and should match to a fraction of a degree. The colours, the clouds and how early each star shows are my drawing, so those are what to check.</p>`;

const landNote = e => { const q = scene() && seenHere(); if (!q) return ''; const kot = scene() === VIEWS.kotel, t = e ? q.last : q.first, d = Math.round((t - (e ? q.shkiah : q.netz)) / MIN); if (kot && e) return ''; return `<p><b>From where you are standing,</b> the sun is ${e ? 'last' : 'first'} seen at <b>${clock(t)}</b>, ${d ? `${Math.abs(d)} minutes ${d > 0 ? 'after' : 'before'}` : 'the same minute as'} the flat-horizon time. ${kot ? 'The wall hides it until then. Step back and it comes sooner.' : d ? 'The hills make the difference.' : ''}</p>`; };

const bentAt = am => { const c = z.chatzos, s = am ? -1 : 1; let hi = c, lo = c + s * .5; for (let i = 0; i < 26; i++) { const m = (hi + lo) / 2, a = Z.sunAlt(m); a + Z.refract(a) > .27 ? hi = m : lo = m; } return hi; };

/* ---------- the weather ---------- */
const iso = rd => { const q = M.rdToGreg(rd); return `${q.y}-${String(q.m).padStart(2, 0)}-${String(q.d).padStart(2, 0)}`; };
const wxUrls = () => Air.urls(M.PLACE.lat, M.PLACE.lon, iso(S.rd - 1), iso(S.rd + 1)), today = () => Math.floor(jdOf(Date.now()) - 1721424.5);
const hosted = !window.claude && /^https?:$/.test(location.protocol);
let wxNote = '', wxPaste = false, busy = false;
async function getWx(b) {
  const d = S.rd - today(); if (d < -60 || d > 13) { wxNote = 'Weather is only there for the last two months and the next two weeks. Press Now to come back to today.'; return paint(); }
  busy = false; b.disabled = true; b.textContent = 'Getting the weather…'; const at = [S.place, S.rd].join(), get = async (u, again) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 12000); try { const r = await fetch(u, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (r.ok) return await r.json(); if (!again) { await new Promise(q => setTimeout(q, 2500)); return get(u, true); } busy = true; return null; } catch { return null; } finally { clearTimeout(t); } };
  const l = await Promise.all(wxUrls().map(u => get(u))), rows = Air.read(...l); if (at !== [S.place, S.rd].join()) return paint();
  if (rows) { S.wx = { rows }; wxNote = ''; wxPaste = false; } else if (busy) wxNote = 'The weather service answered, but it is too busy or can\'t help just now. Try again in a minute.'; else { wxPaste = true; wxNote = 'This page couldn\'t reach the weather service.' + (window.claude ? ' Inside Claude it isn\'t allowed to.' : '') + ' You can bring the reading over by hand instead.'; } setSky(); paint();
}
function pasteWx() {
  const s = $('wxt').value, l = []; let dep = 0, st = -1; for (let i = 0; i < s.length; i++) { if (s[i] === '{' && !dep++) st = i; else if (s[i] === '}' && dep && !--dep) { try { l.push(JSON.parse(s.slice(st, i + 1))); } catch {} } }
  const rows = Air.read(...l); if (!rows) { wxNote = 'That doesn\'t look like a weather reading. Copy the whole page of the first link.'; return paint(); }
  S.wx = { rows }; if (!airAt(z.netz || z.chatzos)) { S.wx = null; wxNote = 'That reading is for a different date. Open the first link again.'; } else { wxNote = ''; wxPaste = false; } setSky(); paint();
}
const share = x => x >= .1 ? `${Math.round(x * 100)}% of the midday sun` : x >= .01 ? `${(x * 100).toFixed(1)}% of the midday sun` : x > 1e-7 ? `1/${Number((1 / x).toPrecision(2)).toLocaleString('en')} of the midday sun` : 'too dim to see';
function wxPanel() {
  const n = scene() ? seenHere().first : z.netz, a = n && airAt(n); let o = `<p>The sun rises at the same moment whatever the weather. What changes is how much of its light gets to you. At netz it comes through about forty times as much air as from overhead, so a little haze goes a long way.</p>`;
  o += `<div class="chips"><button class="main" data-wxget>Get the weather for ${PLACES[S.place] ? PLACES[S.place][0] : 'this place'}</button></div>${wxNote ? `<p>${wxNote}</p>` : ''}`;
  if (wxPaste) { const u = wxUrls(); o += `<p>1. Open <a href="${u[0]}" target="_blank" rel="noopener">the weather</a> and copy the whole page. 2. If you like, do the same for <a href="${u[1]}" target="_blank" rel="noopener">the haze</a>. 3. Paste both here.</p><label for="wxt" class="lab">The reading</label><textarea id="wxt" autocomplete="off" spellcheck="false"></textarea><div class="chips"><button data-wxuse>Use it</button></div>`; }
  o += `<p class="lab">Or try a kind of morning</p><div class="chips sh">${Object.entries(Air.PRESET).map(([k, v]) => `<button data-wx="${k}" aria-pressed="${!!S.wx && S.wx.kind === k}">${v[0]}</button>`).join('')}${S.wx ? '<button data-wx="">Off</button>' : ''}</div>`;
  if (!n) return o + none; if (S.wx && !a) return o + '<p>The reading doesn\'t reach this date. Get it again.</p>'; if (!a) return o;
  const cv = Air.cover(a), pc = x => Math.round(x * 100) + '%', clean = Air.PRESET.crisp[1], h = t => { const q = Z.sunAlt(t); return Math.max(0, q + Z.refract(q)); };
  if (S.wx.rows) o += `<p><b>${a.fog ? 'Fog' : cv > .88 ? 'Overcast' : cv > .5 ? 'Mostly cloudy' : cv > .05 ? 'Some cloud' : 'Clear'} at netz, ${a.t.toFixed(0)}°C.</b> Cloud: low ${pc(a.low)}, middle ${pc(a.mid)}, high ${pc(a.high)}. Haze: ${a.aod < .08 ? 'very little' : a.aod < .2 ? 'light' : a.aod < .45 ? 'moderate' : 'heavy'}${a.dust ? ', with dust' : ''}${a.known ? '' : ' (a guess, no haze reading)'}.</p>`;
  o += `<div class="sunrow">${[1, 10, 20, 40].map(m => { const t = n + m * MIN, q = airAt(t) || a, k = h(t), c = Air.colour(q, k, [.36, .33, .4]); return `<button data-go2="${t}" data-az="${sunAz(t)}" data-alt="${Math.max(9, k)}" data-fov="60"><i style="--c:${css(c)}"></i><span><b>${clock(t)}, ${m === 1 ? 'first light of the sun' : m + ' minutes on'}</b>${share(Air.bright(q, k))}</span></button>`; }).join('')}</div>`;
  const k = h(n + 10 * MIN), cmp = Air.bright(a, k) / Air.bright({ p: a.p, ...clean }, k), rate = (Z.sunAlt(z.netz0 + 2 * MIN) - Z.sunAlt(z.netz0)) / 2, sec = Math.round(-.5667 * (Air.bend(a) - 1) / rate * 60);
  o += `<p>${cv > .88 ? 'With this much cloud you probably won\'t see the sun at all. These are the figures if it finds a gap. ' : cv > .3 ? 'A cloud may well be in the way. These are the figures for a gap. ' : ''}${cmp > .85 ? 'That is about as bright as a clean morning.' : `Ten minutes after netz you get ${cmp < .01 ? 'less than a hundredth' : 'about ' + (cmp < .1 ? (cmp * 100).toFixed(0) : Math.round(cmp * 20) * 5) + '%'} of a clean morning's sunlight${a.aod > .3 ? ', and it is redder' : ''}.`}</p><p>The air's temperature and pressure change its bending too. Today that would move the netz you see about ${Math.abs(sec) < 2 ? 'not at all' : Math.abs(sec) + ' seconds ' + (sec < 0 ? 'earlier' : 'later')}. The times on this page stay with average air, and layers of warm and cold air near the ground can matter more.</p>`.replace('about not at all', 'hardly at all');
  return o + `<p>Brightness here is my estimate from the haze, not a measurement. Don't stare at the sun, even a dim red one.</p>${S.wx.rows ? '<p class="src">Weather by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0), haze from Copernicus CAMS</p>' : ''}`;
}

/* ---------- the lessons ---------- */
const sf = (n, u) => `<a href="https://www.sefaria.org/${u}" target="_blank" rel="noopener">${n}</a>`;
const OC = (n, s) => sf(`Orach Chaim ${n}:${s}`, `Shulchan_Arukh%2C_Orach_Chayim.${n}.${s}`), KH = (c, h, h2) => sf(`Kiddush HaChodesh ${c}:${h}${h2 ? '–' + h2 : ''}`, `Mishneh_Torah%2C_Sanctification_of_the_New_Month.${c}.${h}`), MB = (n, s) => sf(`Mishnah Berurah ${n}:${s}`, `Mishnah_Berurah.${n}.${s}`), BT = (m, d) => sf(`${m} ${d}`, `${{ Shabbos: 'Shabbat', Berachos: 'Berakhot' }[m] || m.replace(/ /g, '_')}.${d}`);
const src = (...a) => `<p class="src">${a.join(', ')}</p>`;
const two = (a, b, c = '') => `<div class="pair"><div class="${c}">${a[0]}<b>${a[1]}</b></div><div class="${c}">${b[0]}<b>${b[1]}</b></div></div>`;
const GM = '#ffeab8', RM = '#ffb0a0';
const sunAz = t => M.skyAt(t).sun.az, noonAz = () => sunAz(z.chatzos), hm = d => { const m = Math.round(d / MIN); return m < 60 ? m + ' minutes' : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`; };
const none = '<p>The sun doesn\'t get that far down here on this date, so by degrees this moment never comes. It happens in northern summers, and near the poles it can last for weeks. Try Yerushalayim, or another date.</p>';
const look = (t, alt, fov, daz = 0) => ({ t, az: t ? sunAz(t) + daz : S.az, alt, fov });
const DAY = [
 { k: 'hours', n: 'Twelve hours', he: 'שעות זמניות', tm: () => z.hour ? hm(z.hour) + ' each' : '', show: { all: 1 }, go: () => ({ t: z.netz ? z.g(2) : z.chatzos, az: noonAz(), alt: 22, fov: 165 }),
   b: () => `<p>The gold line is the sun's whole journey today, including the part under your feet. Whatever the season, the day is cut into twelve equal hours. The beads mark them. Turn a shita on or off to see where its day begins and ends.</p>${chips('day')}${boxes2(S.sh.day.map(k => ['An hour, ' + SH.day.o[k][0], z.count[k] ? (z.count[k].hour / MIN).toFixed(1) + ' min' : 'not today', SH.day.o[k][2]]))}<p>So “three hours” in the Gemara is a place on this arc, not a time on a clock. Change the date and watch the arc grow or shrink.</p>${src(OC(233, 1) + ' (Rema)', MB(233, 4))}` },
 { k: 'alos', n: 'Alos hashachar', he: 'עלות השחר', tm: () => span('alos'), show: { deg: degs('alos') }, go: t => look(t || z.alosBy[S.sh.alos[0]], 2, 85),
   b: () => `<p>First light. Rabbi Yehuda says a person walks four mil between alos and sunrise. How long is a mil? At 18 minutes, four make 72. Others hold 22½, and four make 90.</p>${chips('alos')}${times('alos')}${missing('alos')}<p>And where do the degrees come from? In Yerushalayim in Nisan and Tishrei, when day and night are equal, the sun is 16.1° down 72 minutes before sunrise, and 19.8° down 90 minutes before. Degrees ask for the same darkness everywhere. Minutes ask for the same walk. “Zmaniyos” stretches the minutes with the length of the day.</p>${src(BT('Pesachim', '94a'), OC(459, 2), sf('Biur Halacha 459:2', 'Biur_Halacha.459.2'))}` },
 { k: 'mish', n: 'Misheyakir', he: 'משיכיר', tm: () => span('mish'), show: { deg: degs('mish') }, go: t => look(t || z.mishBy[S.sh.mish[0]], 6, 85),
   b: () => `<p>Light enough to recognise a slight acquaintance from four amos away, or to tell techeiles from white. The morning Shema can be said from now.</p>${chips('mish')}${times('mish')}${missing('mish')}<p>The Gemara gives no number for this. It is a test of the eye, so luchos differ. These are three common choices.</p>${src(OC(58, 1), sf('Mishnah Berachos 1:2', 'Mishnah_Berakhot.1.2'))}` },
 { k: 'netz', n: 'Netz hachamah', he: 'הנץ החמה', tm: () => clock(z.netz), show: {}, go: t => look(t || z.netz, 9, 60),
   b: () => landNote() + `<p>The sun's edge breaks the horizon. The vasikin timed the end of Shema for this moment, so they could begin the Amidah with the sunrise itself.</p><p>A surprise: the sun you see now hasn't risen yet. Air bends its light upwards, so its true place is still about 0.8° below the horizon.</p>${src(OC(58, 1), OC(89, 1))}` },
 { k: 'shema', n: 'Last time for Shema', he: 'סוף זמן קריאת שמע', tm: () => span('shema'), show: { all: 1 }, go: q => { const t = q || z.shema || z.chatzos; return { t, az: sunAz(t) + (mod(noonAz() - sunAz(t) + 180, 360) - 180) / 2 - 12 * Math.sign(M.PLACE.lat), alt: 20, fov: 140 }; },
   b: () => `<p>The end of the third hour, a quarter of the day, because that is when princes get up. But when does the day begin?</p>${chips('day')}${hoursAt(3)}<p>Everyone counts three beads. The Gra's day runs from netz to shkiah. The Magen Avraham's starts at alos and ends an equal time after sunset, so his third hour comes sooner. How much sooner depends on which alos you give him.</p>${src(OC(58, 1), MB(58, 4))}` },
 { k: 'tef', n: 'Last time for Shacharis', he: 'סוף זמן תפילה', tm: () => span('tef'), show: { all: 1 }, go: q => { const t = q || z.tefillah || z.chatzos; return { t, az: noonAz() - 25 * Math.sign(M.PLACE.lat), alt: 22, fov: 140 }; },
   b: () => `<p>The end of the fourth hour, a third of the day. Rabbi Yehuda learns it from the morning tamid, which could be brought until then. If you missed it you may still daven until chatzos, though without the reward of davening on time.</p>${chips('day')}${hoursAt(4)}${src(OC(89, 1), BT('Berachos', '26b'))}` },
 { k: 'chatz', n: 'Chatzos', he: 'חצות היום', tm: () => clock(z.chatzos), show: { meridian: true }, go: () => ({ t: z.chatzos, az: noonAz(), alt: 28, fov: 130 }),
   b: () => { const p = parts(z.chatzos), o = (+p.hour * 60 + +p.minute) - 720; return `<p>The sun crosses the meridian, the line running from due north to due south overhead. It is as high as it will get today, and shadows are at their shortest: ${M.skyAt(z.chatzos).sun.alt.toFixed(0)}° up.</p><p>Today that is ${o ? Math.abs(o) + ' minutes ' + (o > 0 ? 'after' : 'before') + ' twelve' : 'exactly at twelve'} on the clock. The Gemara says that at five hours the sun is in the east and at seven it is in the west, with the hour between directly above.</p>${src(BT('Pesachim', '94a'))}`; } },
 { k: 'min', n: 'Mincha gedola and ketana', he: 'מנחה גדולה וקטנה', tm: () => span('min'), show: { all: 1 }, go: t => ({ t: t || z.gedola || z.chatzos, az: noonAz() + 25 * Math.sign(M.PLACE.lat), alt: 22, fov: 140 }),
   b: () => `<p>Mincha gedola comes half an hour after chatzos, at 6½ hours, once the sun has clearly started down. The main time, mincha ketana, begins at 9½ hours.</p>${chips('day')}${hoursAt(6.5, 'Gedola')}${hoursAt(9.5, 'Ketana')}<p>Chatzos barely moves between the shitos, because they all stretch the day evenly at both ends.</p>${src(OC(233, 1), MB(233, 4))}` },
 { k: 'plag', n: 'Plag hamincha', he: 'פלג המנחה', tm: () => span('plag'), show: { all: 1 }, go: t => look(t || z.plag || z.chatzos, 16, 95),
   b: () => `<p>“Plag” means half. From mincha ketana to the end of the day is 2½ hours, and this is halfway: 1¼ hours before the end, at 10¾.</p>${chips('day')}${hoursAt(10.75)}<p>For Rabbi Yehuda, Mincha ends here and Maariv can begin. For the Chachamim, Mincha lasts until night. The halachah lets you follow either, as long as you are consistent. It is also the earliest you can bring in Shabbos.</p>${src(OC(233, 1), OC(261, 2) + ' (Rema)')}` },
 { k: 'shk', n: 'Shkiah', he: 'שקיעת החמה', tm: () => clock(z.shkiah), show: {}, go: t => look(t || z.shkiah, 9, 60),
   b: () => landNote(1) + `<p>The last edge of the sun goes. According to the Gra and many Rishonim, bein hashmashos begins at once, and from here on it may already be night.</p><p>That is why candles are lit before this point and not at it.</p>${src(MB(261, 23))}` },
 { k: 'bein', n: 'Bein hashmashos', he: 'בין השמשות', tm: () => z.shkiah ? clock(z.shkiah + 12 * MIN) : '', show: {}, go: () => look(z.shkiah && z.shkiah + 12 * MIN, 12, 110, 180),
   b: () => `<p>You are now facing <b>east</b>, away from the sunset. The dark blue band low down is the earth's own shadow rising, with a pink glow above it.</p><p>The Gemara says bein hashmashos lasts “as long as the eastern face is reddened”. Abaye looked east, as you are now. Rava told him it means the side that <em>makes</em> the east red, so look west.</p><div class="nav" style="margin:0 0 12px"><button data-face="0">Look west, like Rava</button><button data-face="180">Look east, like Abaye</button></div><p>Rabbah gives its length as three quarters of a mil, about a quarter of an hour, and Rav Yosef two thirds. The Mishnah Berurah adds that this was measured in Bavel in Nisan and Tishrei. Further north it lasts much longer.</p>${src(sf('Shabbos 34b–35a', 'Shabbat.34b-35a'), MB(261, 23))}` },
 { k: 'tzeis', n: 'Tzeis hakochavim', he: 'צאת הכוכבים', tm: () => span('tzeis'), show: { deg: degs('tzeis') }, go: t => look(t || z.tzeisBy[S.sh.tzeis[0]], 12, 120),
   b: () => `<p>“One star, day. Two, bein hashmashos. Three, night.” Rabbi Yosei adds: not big stars that show by day, nor small ones that only come out at night, but medium ones.</p>${chips('tzeis')}${times('tzeis')}${missing('tzeis')}<p>After Shabbos we wait for three <em>small</em> stars close together. The degrees are later estimates of when each kind comes out. Hold + 5 min and watch them appear. How bright a star must be to show is only my estimate, so check it outside: Look around has a place to note what you see.</p>${src(BT('Shabbos', '35b'), OC(293, 2))}` },
 { k: 'rt', n: 'Rabbeinu Tam', he: 'רבינו תם', tm: () => span('rt'), show: { deg: degs('rt') }, go: t => look(t || z.rtBy[S.sh.rt[0]], 14, 120),
   b: () => `<p>Rabbeinu Tam noticed a contradiction. In Shabbos, night comes ¾ of a mil after sunset. In Pesachim, the same Rabbi Yehuda says the stars come out <em>four</em> mil after sunset.</p><p>His answer: there are two sunsets. The first is when the sun leaves our sight, and it is still day. The second is 3¼ mil later, when it has passed through the “thickness of the sky”. Only then does bein hashmashos begin, and night falls at four mil, 72 minutes.</p>${chips('rt')}${times('rt')}${missing('rt')}${src(sf('Tosafos, Shabbos 35a', 'Tosafot_on_Shabbat.35a.1'), OC(261, 2), MB(261, 20))}` },
 { k: 'night', n: 'Chatzos halayla', he: 'חצות הלילה', tm: () => clock(z.night), show: { meridian: true }, go: t => ({ t: t || z.night - 1e-5, az: M.PLACE.lat > 0 ? 0 : 180, alt: -22, fov: 150 }),
   b: () => `<p>Look down through the earth. The sun is at the bottom of its circle, due ${M.PLACE.lat > 0 ? 'north' : 'south'}, ${(-Z.sunAlt(z.night)).toFixed(0)}° under your feet. The night is half gone.</p><p>The Chachamim say the evening Shema should be said by now. Rabban Gamliel allows it until alos, and says the Chachamim agree: they said “until chatzos” to keep people from putting it off.</p>${src(sf('Mishnah Berachos 1:1', 'Mishnah_Berakhot.1.1'))}` },
 { k: 'cloud', n: 'A cloudy day', he: 'יום המעונן', tm: () => '', show: {}, go: t => look(t || (z.shkiah ? z.shkiah - 25 * MIN : z.chatzos), 14, 90),
   b: () => `<p>Clouds change nothing in the times. The sun is where the gold line says it is. What you lose is every <em>sign</em>: the edge of the sun, the colour in the east, the stars.</p>${cloudChips()}<div class="chips"><button data-at="before">Before shkiah</button><button data-at="stars">When three stars should show</button></div>
   <p>So what do you do? Rava told his servant: on a clear day, light when the sun is on the treetops. On a cloudy one, watch the roosters settle on their beams, or the ravens in the fields.</p><p>People did get it wrong. Once the sky filled with cloud, the congregation thought it was night and said Maariv of motzei Shabbos. Then the clouds cleared and the sun came out. And in the Beis HaMikdash, moonlight spread by cloud was once taken for dawn.</p><p>After Shabbos on a cloudy night, wait until you have no doubt left.</p><p>The moon has its own rule. Through thin cloud, if you can see it and enjoy its light, you may say Kiddush Levana. Through thick cloud, you may not.</p>${src(BT('Shabbos', '35b'), OC(261, 3), BT('Berachos', '27b'), BT('Yoma', '28b'), OC(293, 2), MB(426, 3))}` },
 { k: 'high', n: 'Up high', he: 'גובה המקום', tm: () => '', show: {}, go: t => ({ ...look(t || z.shkiah0 || z.chatzos, .4, 15) }),
   b: () => { const d = z.netz && z.netz0 ? (z.netz0 - z.netz) / MIN : 0; return `<p>Climb, and the horizon drops. The dashed line is the horizon at sea level, where the sun has just gone. The solid one is yours, and you can still see it.</p>${heightChips()}${boxes2([['Netz, sea level', clock(z.netz0), C[1]], ['Netz, up here', clock(z.netz), C[0]], ['Shkiah, sea level', clock(z.shkiah0), C[1]], ['Shkiah, up here', clock(z.shkiah), C[0]]])}<p class="lab">Or stand somewhere real</p>${viewChips()}<p>${elev() ? `From ${elev()} m the horizon is ${low.toFixed(2)}° lower, so the day gains ${d.toFixed(1)} minutes at each end.` : 'Pick a height to see the difference.'} That holds only where nothing blocks the view. Hills on the horizon do the opposite.</p><p>Rabbi Yosei said, “May my portion be with those who bring in Shabbos in Teveria and see it out in Tzippori.” Rashi explains: Teveria lies deep, so it grows dark early. Tzippori sits on a mountaintop, where the light lasts.</p><p>Whether luchos should count height, and for which zmanim, is disputed. So the hours stay on sea level unless you switch that on. Alos and tzeis by degrees don't move at all.</p><p>The Rambam says it of the moon too: from a high mountain you can see a tiny crescent that no one in a valley would.</p>${src(BT('Shabbos', '118b'), KH(18, 1), MB(58, 7))}`; } },
 { k: 'bend', n: 'The sun you see', he: 'השמש הנראית', tm: () => '', flat: 1, show: { bend: 1 }, go: () => { const t = bentAt(); return { t, az: sunAz(t), alt: .1, fov: 4.6 }; },
   b: () => { const c = z.chatzos, f = a => { let hi = c, lo = c + .5; for (let i = 0; i < 26; i++) { const m = (hi + lo) / 2; Z.sunAlt(m) > a ? hi = m : lo = m; } return hi; }, air0 = z.shkiah0, dry = z.shkiah0 && f(-.267); return `${lent ? '<p>You have been moved to Yerushalayim for this one, where the horizon is flat.</p>' : ''}<p>The whole sun is sitting on the horizon. But it isn't there. It has already gone down, all of it, and the dashed ring is where it really is.</p><p>Light bends as it comes down through the air, because the air gets thicker lower down. At the horizon it bends by a little more than the width of the sun. So the picture is lifted, and you go on seeing the sun after it has set. In the morning you see it before it has risen.</p>${dry ? boxes2([['Shkiah, as you see it', clock(air0), C[0]], ['If there were no air', clock(dry), C[1]]]) + `<p>The air adds about ${((air0 - dry) / MIN).toFixed(1)} minutes at each end of today.</p>` : none}<p>The usual netz and shkiah go by the sun you see, so they already include an average amount of bending. Real air varies, most of all near the horizon, so the true moment can be off by a minute or more.</p><div class="nav" style="margin:0 0 12px"><button data-bend="1">In the evening</button><button data-bend="0">In the morning</button></div>`; } },
 { k: 'wx', n: 'Weather at netz', he: 'מזג האוויר בנץ', tm: () => '', show: {}, go: () => { const n = scene() ? seenHere().first : z.netz; return look(n && n + 12 * MIN, 9, 60); }, b: () => wxPanel() },
];

/* the month */
const mo = {};
function month() {                                       // everything about the chosen month, worked out once
  const key = S.y + '-' + S.m; if (mo.key === key) return mo;
  const a = Z.molad(S.y, S.m), conj = Z.phase(a.jd, 0), rc = M.toRD(S.y, S.m, 1);
  Object.assign(mo, { key, molad: a, conj, rc, full: Z.phase(conj + 14.8, 180), half: Z.phase(conj + 7.4, 90), len: M.monthLen(S.y, S.m) }); return mo;
}
const inYer = f => { const p = [M.PLACE.lat, M.PLACE.lon]; M.PLACE.lat = 31.778; M.PLACE.lon = 35.235; try { return f(); } finally { [M.PLACE.lat, M.PLACE.lon] = p; } };
const dusk = (rd, m = 40) => { const q = Z.day(rd); return (q.shkiah || q.chatzos) + m * MIN; };
const moonAt = (t, alt, fov) => { const p = M.skyAt(t).moon; return { t, az: p.az, alt: alt ?? clamp(p.alt, 8, 60), fov }; };
function goodNight(rd) {                                 // a time on the night that begins Hebrew day rd when the moon is up
  const t0 = dusk(rd - 1, 35); let best = null;
  for (let t = t0; t < t0 + .6; t += 10 * MIN) { const p = M.skyAt(t); if (p.sun.alt > -4) { if (t > t0) break; continue; } if (p.moon.alt > 14) return t; if (!best || p.moon.alt > best[1]) best = [t, p.moon.alt]; }
  return best ? best[0] : t0;
}
const oldMoon = c => { for (let rd = Math.floor(c - 1721424.5); ; rd--) { const q = Z.day(rd), t = Z.at(q.chatzos, -7, false) || q.netz - 40 * MIN; if (c - t > 1 && M.skyAt(t).moon.alt > 4 || c - t > 4) return t; } };
const firstMoon = c => { for (let rd = Math.floor(c - 1721424.5); ; rd++) { const e = M.evening(rd + 1); if ('AB'.includes(e.zone) || e.best - c > 4) return { rd: rd + 1, ...e }; } };
const slope = t => { const v = Z.app(Z.toLocal(M.bodies(t).gst), Z.ecl(0, 90, t)); return 90 - Math.abs(90 - Math.acos(clamp(v[2], -1, 1)) / R); };
const longD = jd => { const p = parts(jd); return `${p.weekday} ${p.day} ${p.month}, ${p.hour}:${p.minute}`; };
const kl = () => { const a = month().molad.jd; return { three: a + 3, seven: a + 7, rema: a + Z.MONTH / 2, sa: a + 15 }; };
const yerNote = () => lent && lent.place && !S.place ? ' You have been moved to Yerushalayim for this one.' : '';
const MONTH = [
 { k: 'old', n: 'The old moon', he: 'הלבנה הישנה', show: {}, go: () => moonAt(oldMoon(month().conj), 10, 60),
   b: () => `<p>Just before dawn, in the <b>east</b>. This is one of the last sights of the old month's moon: a thin crescent rising ahead of the sun. Then it vanishes for about two days, one before it meets the sun and one after.</p><p>So a crescent before sunrise is always an old moon. A new one shows only in the west, after sunset. In the Mishnah, witnesses claimed to have seen both on one day. Rabban Gamliel still accepted them. The Rambam explains that only the evening sighting counts, and what they saw that morning was a cloud.</p>${src(KH(1, 3), sf('Mishnah Rosh Hashanah 2:8', 'Mishnah_Rosh_Hashanah.2.8'), KH(2, 6))}` },
 { k: 'molad', n: 'The molad', he: 'המולד', show: {}, go: () => { const t = month().conj; return { t, az: sunAz(t), alt: clamp(M.skyAt(t).sun.alt, -60, 70), fov: 45 }; },
   b: () => { const q = month(), a = q.molad, d = (a.jd - q.conj) * 24, h = Math.floor(a.h); return `<p>The moon catches up with the sun and passes it. Its lit side faces wholly away from us, so there is nothing to see. The faint disc beside the sun is the moon.</p><div class="pair"><div>The real meeting<b>${longD(q.conj)}</b></div><div>The molad, on this clock<b>${longD(a.jd)}</b></div></div><p>The molad announced in shul is an <em>average</em>: exactly 29 days, 12 hours and 793 parts after the last one. This month's is ${DAYS[a.dow]}, ${h} hours and ${a.parts} parts, counted from 6 pm the evening before. The moon really speeds up and slows down, so this time the molad comes ${Math.abs(d).toFixed(1)} hours ${d > 0 ? 'after' : 'before'} the true meeting.</p>${src(KH(6, 1), KH(6, 3))}`; } },
 { k: 'new', n: 'The new crescent', he: 'ראיית הלבנה', yer: 1, show: { road: true }, go: () => { const f = firstMoon(month().conj); return { ...moonAt(f.best, 14, 55), az: M.skyAt(f.best).sun.az }; },
   b: () => { const q = month(), r = [0, 1].map(o => inYer(() => M.rambam(M.thirtieth(S.y, S.m) + o))); return `<p>The west, minutes after sunset.${yerNote()} This is what the witnesses were looking for, and it sets soon after the sun.</p>${two(['Night of the 30th, by the Rambam', r[0].seen ? 'Can be seen' : 'Can\'t be seen'], ['The night after', r[1].seen ? 'Can be seen' : 'Can\'t be seen'])}<p>If it was seen on the night of the 30th and the court accepted the witnesses, that day was Rosh Chodesh and the old month had 29 days. If not, the old month had 30. Nobody needs to look on the 31st night, because no month is longer than that.</p><p>A cloudy evening settled it the same way: no sighting, so 30 days. Height helps, and a crescent hidden from the valley may show from a mountain. Try both with the Clouds button and the height setting.</p><p>The Rambam's verdict comes from the moon's distance from the sun and its height, which you can see here. ${COURT('Work through his sums, or judge the witnesses yourself, in Beis Yaazek')}.</p>${src(KH(1, 3), KH(18, 1), KH(18, 5))}`; } },
 { k: 'run', n: 'Thirteen degrees a day', he: 'מהלך הירח', show: { road: true, ghosts: 1 }, prep: () => { const f = firstMoon(month().conj); show = { road: true, ghosts: [] }; for (let i = 0; i < 7; i++) { const t = dusk(f.rd - 1 + i); show.ghosts.push({ v: moonV(t), s: sunV(t) }); } }, go: () => { const f = firstMoon(month().conj), t = dusk(f.rd - 1); return { t, az: (sunAz(t) + (M.PLACE.lat > 0 ? 180 : 360)) / 2, alt: 26, fov: 135 }; },
   b: () => `<p>The moon at the same time on seven evenings, 40 minutes after sunset. Each night it is higher, further from the sun, and fuller.</p><p>The Rambam gives its average pace as 13° 10′ 35″ a day against the stars. The sun goes the same way at 59′ 8″. The difference, about 12° 11′ a day, is how fast the moon pulls ahead. Going all the way round and meeting the sun again takes 29½ days, and that is a month.</p>${src(KH(14, 1), KH(12, 1))}` },
 { k: 'half', n: 'The bowstring', he: 'כיתר', show: { road: true }, go: () => moonAt(goodNight(Math.floor(month().half + M.PLACE.lon / 360 - 1721424.5) + 1), null, 75),
   b: () => `<p>Half lit, a quarter of the way round. The bright edge always points at the sun, even when the sun is under the ground. Follow the dotted line, the sun's road, down to the west and you will find it.</p><p>Until when may one bless the new moon? “Until its flaw is filled.” One opinion takes that as seven days, when the moon is like a bow with its string pulled straight. Neharde'a says sixteen, when it is round like a sieve.</p>${src(BT('Sanhedrin', '41b'), BT('Sanhedrin', '42a'))}` },
 { k: 'kl', n: 'Kiddush levana', he: 'קידוש לבנה', show: {}, go: () => moonAt(goodNight(month().rc + 9), null, 75),
   b: () => { const k = kl(); return `<p>The window for the blessing, counted from the molad. The gold line under the little moons above marks the nights between the opening and closing you choose.</p><div class="chips sh">${[['klo', 3, 'After 3 days'], ['klo', 7, 'After 7 days'], ['klc', 'rema', 'Rema'], ['klc', 'sa', 'Mechaber']].map(([a, v, n]) => `<button data-kset="${a}:${v}" aria-pressed="${S[a] === v}">${n}</button>`).join('')}</div><div class="pair"><div>Opens after 3 days<b>${longD(k.three)}</b></div><div>Opens after 7 days<b>${longD(k.seven)}</b></div><div>Closes, Rema<b>${longD(k.rema)}</b></div><div>Closes, Mechaber<b>${longD(k.sa)}</b></div></div><p>The Shulchan Aruch waits seven days. Most Acharonim allow it after three, when people already enjoy the light. It ends after 15 full days, or for the Rema at half of 29 days, 12 hours and 793 parts, the midpoint of the month.</p><p>“Whoever blesses the month in its time, it is as if he greets the Shechinah.”</p>${src(OC(426, 3), OC(426, 4), MB(426, 20), BT('Sanhedrin', '42a'))}`; } },
 { k: 'full', n: 'Full moon', he: 'מילוי הלבנה', show: { road: true }, go: () => { const f = month().full, rd = Math.floor(f + M.PLACE.lon / 360 - 1721424.5), q = [rd - 1, rd, rd + 1].map(r => Z.day(r)).filter(q => q.shkiah).sort((a, b) => Math.abs(a.shkiah - f) - Math.abs(b.shkiah - f))[0], t = (q || Z.day(rd)).shkiah || f; return { t: t + 12 * MIN, az: sunAz(t + 12 * MIN) + 180, alt: 14, fov: 95 }; },
   b: () => `<p>Just after sunset. As the sun goes down on one side, the moon comes up on the other, straight across the sky.</p><div class="nav" style="margin:0 0 12px"><button data-face="180">Moon rising</button><button data-face="0">Sun setting</button></div><p> That is why a full moon is up all night, and why the nights of Pesach and Sukkos are bright.</p><p>So why isn't there an eclipse every month, with the earth in between? The next step has the answer.</p>${src(KH(16, 1) + ', Touger\'s notes')}` },
 { k: 'roads', n: 'Two roads', he: 'הראש והזנב', show: { road: true, moonroad: true }, go: () => ({ t: Z.day(Math.floor(month().full - 1721424.5)).night - 1e-4, az: M.PLACE.lat > 0 ? 180 : 0, alt: 32, fov: 150 }),
   b: () => `<p>The gold dots are the sun's road. The white dashes are the moon's. They are tilted against each other by up to 5°, and cross at two points the Rambam calls the Head and the Tail. The Head is where the moon crosses to the north.</p><p>An eclipse needs a new or full moon close to one of those crossings. Usually the moon passes above or below. The crossings themselves drift backwards by about 3′ a day.</p><p>This tilt also changes when a new crescent is seen. A northern moon sets later and is easier to catch.</p>${src(KH(16, 1, 2), KH(16, 9))}` },
 { k: 'seas', n: 'Nisan and Tishrei', he: 'ניסן ותשרי', yer: 1, show: { road: true }, go: () => season(S.sea || 1), 
   b: () => { const a = [1, 7].map(m => inYer(() => { const f = firstMoon(Z.phase(Z.molad(S.y, m).jd, 0)); return slope(f.sunset); })); return `<p>Why is a Nisan moon easy to see and a Tishrei moon hard?${yerNote()} Compare the slope of the sun's road at sunset.</p><div class="nav" style="margin:0 0 12px"><button data-sea="1" aria-pressed="${(S.sea || 1) === 1}">Nisan ${S.y}</button><button data-sea="7" aria-pressed="${S.sea === 7}">Tishrei ${S.y}</button></div>${two(['Slope in Nisan', a[0].toFixed(0) + '°'], ['Slope in Tishrei', a[1].toFixed(0) + '°'])}<p>In Nisan the road stands almost upright, so every degree the moon gains lifts it straight up from the horizon. In Tishrei the road leans over, and the moon slides sideways and sets quickly.</p><p>The Rambam builds this into his sums. In Pisces and Aries he adds a sixth to the moon's distance. In Virgo and Libra he takes away a third.</p>${src(KH(17, 12))}`; } },
 { k: 'maz', n: 'The mazalos', he: 'המזלות', show: { signs: true }, go: () => ({ t: S.t && Z.sunAlt(S.t) < -12 ? S.t : Z.day(S.rd).night - 1e-4, az: M.PLACE.lat > 0 ? 180 : 0, alt: 34, fov: 140 }),
   b: () => `<p>The sun's road is divided into twelve mazalos of 30° each, starting from Taleh. The Rambam gives every position this way. The rose marks and names (חלק) show the divisions.</p><p>But look at the star pictures in gold: they don't sit in their own divisions. The Rambam knew this. The names fitted in the time of the Mabul, he writes, and the stars have been moving slowly ever since, taking about seventy years for what the sun covers in a day.</p><p>Today the picture of Taleh lies mostly in the division of Shor.</p>${src(sf('Yesodei HaTorah 3:6–7', 'Mishneh_Torah%2C_Foundations_of_the_Torah.3.6'), KH(11, 7, 9))}` }
];
const COURT = t => `<a href="#court">${t}</a>`, workOut = () => `<button data-work="${S.y}:${S.m}">Work it out by the Rambam</button>`;
function season(m) { S.sea = m; const f = firstMoon(Z.phase(Z.molad(S.y, m).jd, 0)), t = f.sunset + 22 * MIN; return { t, az: sunAz(t) - 8, alt: 20, fov: 75 }; }

const moonSvg = (lit, wax) => { const r = 10, e = Math.abs(1 - 2 * lit) * r, big = lit > .5; return `<svg viewBox="-12 -12 24 24" aria-hidden="true"><circle r="10" fill="#4a4470"/><path transform="${wax ? '' : 'scale(-1 1)'}" d="M0 -10A10 10 0 0 1 0 10A${e.toFixed(2)} 10 0 0 ${big ? 1 : 0} 0 -10" fill="#ffeab8"/></svg>`; };
const polarNote = () => { if (z.netz0 && z.shkiah0) return ''; const a = M.skyAt(z.chatzos).sun.alt, b = M.skyAt(z.night).sun.alt; return `<p class="q">${a > SET && b > SET ? 'The sun never sets here today, so there is no netz, no shkiah and no tzeis.' : a < SET && b < SET ? 'The sun never rises here today.' : 'The sun crosses the horizon only once here today.'} <button data-polar="why" style="margin-top:8px">What do you do then?</button></p>`; };
/* days of the year with no setting, and with no rising */
function polarYear() { const key = M.PLACE.lat + ',' + M.rdToGreg(S.rd).y; if (polarYear.k === key) return polarYear.v; const y = M.rdToGreg(S.rd).y, a = gregRD(y, 1, 1), n = gregRD(y + 1, 1, 1) - a; let up = 0, down = 0; for (let i = 0; i < n; i++) { const c = Z.midnight(a + i) + .5 - M.PLACE.lon / 360; if (M.skyAt(c + .5).sun.alt > SET && M.skyAt(c).sun.alt > SET) up++; else if (M.skyAt(c).sun.alt < SET && M.skyAt(c + .5).sun.alt < SET) down++; } polarYear.k = key; return polarYear.v = [up, down]; }
function polarGo(k) {
  const y = M.rdToGreg(S.rd).y, pole = k[0] === 'p'; lend('step', true); setPlace(pole ? POLE : TROMSO);
  let t; if (k === 'p1') { let a = Z.midnight(gregRD(y, 9, 5)), b = Z.midnight(gregRD(y, 10, 5)); for (let i = 0; i < 30; i++) { const m = (a + b) / 2; Z.sunAlt(m) > SET ? b = m : a = m; } t = b + 60 * MIN; }
  else { const q = Z.day(gregRD(y, ...(k === 't1' ? [6, 21] : k === 't2' ? [12, 21] : [12, 21]))); t = k === 't1' ? q.night - 1e-4 : q.chatzos; }
  setT(t); return { t, az: sunAz(t), alt: k === 'p2' ? 16 : 7, fov: k === 'p1' ? 60 : 105 };
}
function moons() {
  const q = month(), k = kl(); let h = '';
  for (let d = 1; d <= q.len; d++) { const t = Z.midnight(q.rc + d - 2) + .74 - M.PLACE.lon / 360, e = Z.elong(t), night = [t, t + .45]; h += `<button data-night="${q.rc + d - 1}" class="${night[1] > (S.klo === 7 ? k.seven : k.three) && night[0] < k[S.klc] ? 'kl' : ''}" aria-label="Night of ${d} ${M.monthName(S.y, S.m)}">${moonSvg((1 - Math.cos(e * R)) / 2, e < 180 === M.PLACE.lat >= 0)}${d}</button>`; }
  return `<div class="mon"><button data-mon="-1" aria-label="Month before">‹</button><b>${M.monthName(S.y, S.m)} ${S.y}</b><button data-mon="1" aria-label="Month after">›</button></div><div class="moons">${h}</div>`;
}
const listing = (A, cur, tm) => `<ul class="list">${A.map((q, i) => `<li class="${q.k === cur ? 'on' : ''}" id="s-${q.k}"><button class="row" data-step="${q.k}" aria-expanded="${q.k === cur}"><span><b>${q.n}</b> <span lang="he" dir="rtl">${q.he}</span></span><i>${tm ? q.tm() : ''}</i></button>${q.k === cur ? `<div class="say">${q.b()}<div class="nav">${i ? `<button data-step="${A[i - 1].k}">Back</button>` : ''}${A[i + 1] ? `<button class="main" data-step="${A[i + 1].k}">Next: ${A[i + 1].n}</button>` : ''}</div></div>` : ''}</li>`).join('')}</ul>`;
const FIND = [['sun', 'Sun', 'חמה'], ['moon', 'Moon', 'לבנה'], ['mer', 'Mercury', 'כוכב'], ['ven', 'Venus', 'נוגה'], ['mar', 'Mars', 'מאדים'], ['jup', 'Jupiter', 'צדק'], ['sat', 'Saturn', 'שבתאי']];
/* ---------- home ---------- */
const TITLE = { home: ['Sky of zmanim', 'רקיע הזמנים'], day: ['The day', 'היום'], month: ['The month', 'החודש'], sug: ['Sugyos', 'סוגיות'], court: ['The court', 'בית יעזק'], rambam: ['The Rambam\'s calculation', 'חשבון הרמב״ם'], test: ['Quiz', 'חידון'], free: ['Look around', 'שאו מרום עיניכם'] }, UNDER = { rambam: 'month', test: 'home', free: 'home' };
const DOORS = [['day', 'The day', 'From alos to chatzos, one zman at a time'], ['month', 'The month', 'The molad, the new crescent, kiddush levana'], ['court', 'The court', ''], ['sug', 'Sugyos', 'Bein hashmashos, the date line, the signal fires'], ['free', 'Look around', 'Stand at the Kotel, Masada and six more places']];
function homeHtml() {
  return `<p class="nowl" id="nowl"></p><button class="main" data-tab="day">Follow the sun today</button>
   <div class="doors">${DOORS.map(([k, n, p]) => `<button data-tab="${k}"${k === 'free' ? ' data-stand="kotel"' : ''}><img src="views/door-${k}.jpg" alt="" width="480" height="300"><b>${n}</b><span>${p || Rambam.where()}</span></button>`).join('')}</div>
   <div class="more"><button data-tab="test">Test yourself</button><button data-tab="rambam">The Rambam's calculation</button></div>`;
}
function homeNow() {
  const e = $('nowl'); if (!e) return; const b = around(S.t)[1], h = `<b>${clock(S.t)}</b> in ${PLACES[S.place] ? PLACES[S.place][0].replace(/^The K/, 'the K') : 'your place'}. ${b ? `Next is ${b.n}, at ${clock(b.t)}.` : ''}`; if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
}
function homeSky() { stop(); setT(jdOf(Date.now())); live = true; const a = M.skyAt(S.t), up = a.sun.alt > -9, o = up ? a.sun : a.moon.alt > 5 ? a.moon : { az: noonAz() }; show = {}; go({ t: S.t, az: o.az + (small.matches ? 0 : 18), alt: small.matches ? 2 : clamp((o.alt || 20) * .4, 2, 14), fov: small.matches ? 95 : 100 }); live = true; }
/* the page takes its colours from the sky: blue by day, rose at dusk, ink at night, and the stone of the courtyard in the court */
const TONE = { day: ['#123258', '#0b2342', '#1d4572', '#4272a6', '#c9dbf0'], dusk: ['#3a1f35', '#29142a', '#55304c', '#865370', '#efcfd6'], night: ['#0e1331', '#080b20', '#1b2350', '#3f4a88', '#bdc6ea'], stone: ['#33241a', '#221710', '#4c3829', '#80664a', '#e2d0b8'] };
let toned = ''; function tone(alt) {
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), day = clamp((alt + 1) / 9, 0, 1), dark = clamp((-alt - 6) / 7, 0, 1), c = S.tab === 'court' ? TONE.stone : TONE.dusk.map((q, i) => { const a = hex(q), b = hex((day ? TONE.day : TONE.night)[i]), k = Math.round((day || dark) * 24) / 24; return '#' + a.map((v, j) => Math.round(v + (b[j] - v) * k).toString(16).padStart(2, '0')).join(''); });
  const k = c.join(); if (k === toned) return; toned = k; ['bg', 'deep', 'lift', 'line', 'soft'].forEach((n, i) => document.documentElement.style.setProperty('--' + n, c[i])); const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = c[1];
}
function paint() {
  const up = UNDER[S.tab], T = TITLE[S.tab]; document.querySelectorAll('.tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === (up || S.tab))); $('body').hidden = inCourt();
  $('ttl').firstChild.data = T[0]; $('ttl').lastChild.textContent = T[1]; $('heads').hidden = S.tab === 'court'; $('heads').classList.toggle('sub', !!up); $('up').hidden = !up; if (up) { $('up').dataset.tab = up; $('up').textContent = '‹ ' + (up === 'home' ? 'Home' : TITLE[up][0]); } $('pan').innerHTML = ['day', 'month', 'sug', 'free'].includes(S.tab) ? panel() : ''; for (const k of ['court', 'rambam']) $('p-' + k).hidden = S.tab !== k; if (inCourt()) return $('body').innerHTML = '';
  $('body').innerHTML = S.tab === 'home' ? homeHtml() : S.tab === 'day' ? polarNote() + listing(DAY, S.day, true) : S.tab === 'month' ? moons() + listing(MONTH, S.month) : S.tab === 'sug' ? listing(SUG, S.sug) : S.tab === 'test' ? quizHtml() :
    `<p class="lab">Stand here</p>${viewChips()}<p>The land is real: its shape and colour come from satellites. The Kotel plaza is a model, built in Blender from its general layout.</p>` + realPanel() + `<h2 style="margin:26px 0 8px">Look around</h2><p>Drag the sky, pinch or scroll to zoom, and use the buttons under the sky to move the time. The ground is see-through, so you can follow the sun and moon under it.</p>
     <p class="lab">The seven moving lights of the Gemara, ${BT('Shabbos', '156a')}. Go to:</p><div class="chips">${FIND.map(f => `<button data-find="${f[0]}">${f[1]} <span lang="he">${f[2]}</span></button>`).join('')}</div>
     <p class="lab">The twelve mazalos</p><div class="chips">${M.MAZAL.map((n, i) => `<button data-zod="${i}" lang="he">${n}</button>`).join('')}</div>
     <p class="lab">Directions</p><div class="chips">${[['North star', 'n'], ['North', 0], ['East', 90], ['South', 180], ['West', 270], ['Straight up', 'u']].map(f => `<button data-dir="${f[1]}">${f[0]}</button>`).join('')}</div>
     <p class="lab">Show</p><div class="chips">${[['figs', 'Star pictures'], ['mazal', 'Mazal names'], ['road', 'The sun\'s road']].map(f => `<button data-tog="${f[0]}" aria-pressed="${S[f[0]]}">${f[1]}</button>`).join('')}</div>
     <p>The sun and moon are drawn bigger than life so you can see their shape. Zoom right in and they shrink to their true size, half a degree. Planets are shown for the years 1800 to 2050.</p>`;
}
function step(A, k, scroll, at) {
  const q = A.find(x => x.k === k) || A[0]; if (real) unreal(); giveBack();
  if (auto.cloud && q.k !== 'cloud') S.cloud = auto.cloud = 0; if (auto.elev && q.k !== 'high') { auto.elev = 0; setElev(0); }
  if (q.k === 'cloud' && !S.cloud) { S.cloud = 2; auto.cloud = 1; } if (q.k === 'high' && !S.elev && !scene()) { auto.elev = 1; setElev((PLACES[S.place] || [])[4] > 100 ? 'city' : 754); } setSky(); S[A === DAY ? 'day' : A === SUG ? 'sug' : 'month'] = q.k; stop(); show = { ...q.show };
  if (((q.yer || (A === MONTH && far())) && S.place) || (q.flat && (PLACES[S.place] || [])[5])) { lend('step'); standAt(0); if (A === MONTH && !q.yer) say('Moved to Yerushalayim for this one. This far from the equator the moon can stay up, or stay away, for days.', 5000); }
  if (q.prep) q.prep(); let o = q.go(at); if (!o.t) o = { t: z.chatzos, az: noonAz(), alt: 25, fov: 120 }; go(o); frame.rd = S.rd; paint(); dirty = true; if (q.k === 'wx' && hosted && !S.wx && Math.abs(S.rd - today()) < 13) { const b = $('body').querySelector('.say [data-wxget]'); if (b) getWx(b); }
  if (scroll) { const e = $('s-' + q.k); e.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }); if (scroll !== 'bar') e.querySelector('.row').focus({ preventScroll: true }); }
}
const courtSky = {
  west(t, az, soft) { const p = PLACES[S.place][5]; if (S.place) setPlace(0); if (real) unreal(); stop(); show = { marks: [[az, 'sun set here']] }; if (soft) { fly = null; setT(t); return; } const m = yerMoon(t); setSky(); go({ t, az: az + clamp(mod(m.az - az + 180, 360) - 180, -40, 40) / 2, alt: 9, fov: innerWidth < 700 ? 46 : 60 }); if (p) dirty = true; },
  fires(rd) { const l = LOOK.zeisim; stop(); setPlace(PLACES.findIndex(p => p[5] === 'zeisim')); show = { fires: true }; setSky(); go({ t: Z.day(rd).shkiah0 + 48 * MIN, az: l[0], alt: l[1], fov: innerWidth < 700 ? l[2] * .8 : l[2] }); },
  clock: t => { const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }); return f.format(new Date((t - 2440587.5) * 864e5 + 3e4)); },
  cover() { $('app').classList.toggle('sitting', S.tab === 'court' && Rambam.sitting()); },
  month(y, m) { S.y = y; S.m = m; tab.m = 1; to('month'); }, top() { small.matches ? scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }) : $('side').scrollTop = 0; }
};
const yerMoon = t => inYer(() => M.skyAt(t).moon);
const to = t => { tab(t); courtSky.top(); try { history.replaceState(null, '', '#' + t); } catch {} };
function tab(t, first) { const was = S.quiz, court = t === 'court' || t === 'rambam'; if (!(court && lent && lent.by === 'court')) giveBack(); if (court || t === 'test' || t === 'home') lend(court ? 'court' : t, true); S.tab = t; settle2(); S.quiz = null; if (real) unreal(); if (auto.cloud) S.cloud = auto.cloud = 0; if (auto.elev) { auto.elev = 0; S.elev = 0; } if (was || t !== 'test') loadDay(S.rd); setSky(); show = {}; stripDirty = true; if (t === 'day') step(DAY, S.day); else if (t === 'sug') step(SUG, S.sug); else if (t === 'month') { if (!first && !tab.m) { const h = heb(S.rd); S.y = h.y; S.m = h.m; tab.m = 1; } step(MONTH, S.month); } else if (t === 'home') { homeSky(); paint(); hopText(); } else { if (t === 'test') quizStart(); paint(); if (inCourt()) { hopText(); Rambam.open(t, courtSky); } } courtSky.cover(); dirty = true; }

/* ---------- sugyos ---------- */
const RS = (n, u) => sf(n, u), mil = () => S.mil * MIN, dayStart = () => (z.shkiah0 || z.chatzos + .25) + (S.from === 'rt' ? 3.25 * mil() : 0);
const pickRow = (k, l) => `<div class="chips sh">${l.map(([v, n]) => `<button data-opt="${k}:${v}" aria-pressed="${S[k] === v}">${n}</button>`).join('')}</div>`;
/* bein hashmashos by each opinion, in mil after it starts: [name, doubt from, doubt to] */
const BEIN = [['Rabbi Yehuda, as Rabba has it', 0, .75], ['Rabbi Yehuda, as Rav Yosef has it', 1 / 12, .75], ['Rabbi Nechemya', 0, .5], ['Rabbi Yosei', .74, .76]];
function beinBars() {
  const s = z.shkiah0, a = dayStart(), end = a + mil() * 1.05, x = t => clamp((t - s) / (end - s) * 100, 0, 100);
  return `<div class="bars" id="bars" data-s="${s}" data-e="${end}">${BEIN.map(([n, p, q]) => { const f = a + p * mil(), t = a + q * mil(); return `<button data-go2="${t}"><span>${n}: night from ${clock(t)}</span><span class="t"><i class="now"></i><i class="d" style="left:0;width:${x(f)}%"></i><i class="h" style="left:${x(f)}%;width:${Math.max(1.2, x(t) - x(f))}%"></i></span></button>`; }).join('')}</div><p class="key"><i style="background:#5d86c9"></i>day &nbsp; <i style="background:#ffd678"></i>doubt &nbsp; <i style="background:#101436;outline:1px solid #6b6f9c"></i>night &nbsp; The white line is now. <span id="starn"></span></p>`;
}
const LINES = { mor: ['Baal HaMaor, Kuzari: 90° east', 125.235], ci: ['Chazon Ish: 90°, round the coast', 125.235], tuk: ['Rav Tukachinsky: 180°', -144.765], civ: ['The civil line', 180] };
/* land the Chazon Ish keeps with the west although it lies past 90°: the mainland of Asia, and Australia. Boxes, so only rough */
const joined = (lo, la) => { const l = mod(lo, 360); return l > 125.2 && (la > 53 && l < 191 && la > 59 || la > 43 && la <= 59 && l < 141 || la > 34 && la <= 43 && l < 130.5 || la > 59 && l < 191 || la < -10.5 && la > -39.5 && l < 154); };
/* which day it is by the halachic count at a place, given where the line runs; a day starts at sunset */
function dayAt(t, lo, la, k = S.dl, dec = M.bodies(t).sun.dec) {
  const L = mod(LINES[k][1], 360); let l = mod(lo, 360); if (l > L && !(k === 'ci' && joined(lo, la))) l -= 360;
  const loc = t + l / 360 - 1721424.5, n = Math.floor(loc), h = (loc - n) * 24, c = clamp(-Math.tan(la * R) * Math.tan(dec * R), -1, 1), set = 12 + Math.acos(c) / R / 15; return n + (h >= set ? 1 : 0);
}
let mapDirty = true;
function worldMap() {
  const c = $('map'); if (!c) return; const w = 760, h = 400, x = c.getContext('2d'), X = lo => mod(lo + 40, 360) / 360 * w, Y = la => (80 - la) / 140 * h, dec = M.bodies(S.t).sun.dec, gst = M.bodies(S.t), sunLo = mod(gst.sun.ra - gst.gst, 360);
  const at = []; const shab = rd => mod(rd, 7) === 6, col = rd => { const d = mod(rd, 7); return d === 6 ? '#c9983c' : d === 5 ? '#3c4a96' : d === 0 ? '#5b3a86' : d % 2 ? '#2f5f7d' : '#35507f'; };
  for (let i = 0; i < w; i += 5) for (let j = 0; j < h; j += 5) { const lo = i / w * 360 - 40 + 1, la = 80 - j / h * 140 - .9; x.fillStyle = col(dayAt(S.t, lo, la, S.dl, dec)); x.fillRect(i, j, 5, 5); }
  x.fillStyle = 'rgba(255,255,255,.26)'; x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1;
  for (const p of window.WORLD) for (const off of [-360, 0, 360]) { x.beginPath(); for (let i = 0; i < p.length; i += 2) { const a = (p[i] + 40 + off) / 360 * w, b = Y(p[i + 1]); i ? x.lineTo(a, b) : x.moveTo(a, b); } x.closePath(); x.fill(); x.stroke(); }
  x.fillStyle = 'rgba(4,5,20,.42)'; for (let i = 0; i < w; i += 5) for (let j = 0; j < h; j += 5) { const lo = i / w * 360 - 39, la = 79.1 - j / h * 140; if (Math.sin(la * R) * Math.sin(dec * R) + Math.cos(la * R) * Math.cos(dec * R) * Math.cos((lo - sunLo) * R) < -.0145) x.fillRect(i, j, 5, 5); }
  x.strokeStyle = '#ff927c'; x.lineWidth = 4; x.beginPath(); const L = X(LINES[S.dl][1]); if (S.dl === 'ci') { for (const [la, lo] of [[80, 191], [59, 191], [59, 141], [43, 141], [43, 130.5], [34, 130.5], [34, 125.2], [-10.5, 125.2], [-10.5, 154], [-39.5, 154], [-39.5, 125.2], [-60, 125.2]]) x.lineTo(X(lo), Y(la)); } else { x.moveTo(L, 0); x.lineTo(L, h); } x.stroke();
  x.font = '700 30px Assistant,sans-serif'; x.textAlign = 'center'; x.lineWidth = 6; x.strokeStyle = 'rgba(8,8,30,.85)';
  const tx = (s, a, b, cl) => { x.fillStyle = cl; x.strokeText(s, a, b); x.fillText(s, a, b); };
  const j = [X(35.235), Y(31.78)]; x.beginPath(); x.arc(...j, 5, 0, 7); x.fillStyle = '#fff'; x.fill(); tx('Yerushalayim', j[0], j[1] - 14, '#fff');
  const sx = X(sunLo), sy = Y(dec); x.beginPath(); x.arc(sx, sy, 9, 0, 7); x.fillStyle = '#ffd678'; x.fill();
  // name each stretch of the equator by its day
  let a = 0; const g2 = i => dayAt(S.t, i / w * 360 - 39, -2, S.dl, dec); for (let i = 5; i <= w; i += 5) if (i === w || g2(i) !== g2(a)) { if (i - a > 110) tx(DAYS[mod(g2(a), 7)], (a + i) / 2, h - 40, '#fff'); a = i; }
  const T = $('towns'); if (T) T.innerHTML = [['Yerushalayim', 35.2, 31.8], ['Tokyo', 139.7, 35.7], ['Melbourne', 145, -37.8], ['Auckland', 174.8, -36.9], ['Honolulu', -157.9, 21.3], ['New York', -74, 40.6]].map(([n, lo, la]) => { const r = dayAt(S.t, lo, la); return `<div>${n}<b class="sm" ${shab(r) ? 'style="color:#ffd678"' : ''}>${DAYS[mod(r, 7)]}</b></div>`; }).join('');
}
let sugT = 0;
function sugDraw() {
  if (S.tab !== 'sug') return; const b = $('bars'); if (b) { const p = b.dataset, f = (S.t - p.s) / (p.e - p.s); b.querySelectorAll('.now').forEach(e => { e.style.left = clamp(f, 0, 1) * 100 + '%'; e.style.opacity = f < 0 || f > 1 ? 0 : 1; }); const l = limit(now.sunAlt); let n = 0; for (let i = 0; i < starV.length && D.stars[i * 4 + 2] <= l; i++) if (Z.app(now.P, starV[i])[2] > .1) n++; $('starn').textContent = now.sunAlt > 0 ? '' : `By my estimate, ${n === 0 ? 'no stars show' : n === 1 ? 'one star shows' : n > 60 ? 'more than 60 stars show' : n + ' stars show'} yet.`; }
  if ($('map') && (mapDirty || Math.abs(S.t - sugT) > MIN * 4)) { mapDirty = false; sugT = S.t; worldMap(); }
}
/* the coming Shabbos, or this one, and its moments in Yerushalayim */
const shabbos = () => { const rd = S.rd + mod(6 - S.rd, 7), at = (r, h) => r + 1721424.5 + h / 24 - 35.235 / 360; return { rd, dusk: inYer(() => Z.day(rd - 1).shkiah0), noon: inYer(() => Z.chatzos(rd)), end: inYer(() => Z.day(rd).shkiah0) }; };
/* how far the moon has run from the sun one day after they met, month by month through the year */
const runs = () => { if (runs.y === S.y) return runs.l; runs.y = S.y; return runs.l = M.monthOrder(S.y).map(m => { const c = Z.phase(Z.molad(S.y, m).jd, 0); return { m, c, deg: Z.elong(c + 1) }; }); };
const yearSuns = () => { const y = M.rdToGreg(S.rd).y; return [[6, 21, 'Tammuz'], [3, 20, 'Nisan, Tishrei'], [12, 21, 'Teves']].map(([m, d, n]) => { const q = Z.day(gregRD(y, m, d)); return q.netz0 ? { n, rise: sunAz(q.netz0), set: sunAz(q.shkiah0) } : null; }).filter(Boolean); };
const SUG = [
 { k: 'bein2', n: 'When is it night?', he: 'איזהו בין השמשות', show: {}, go: () => ({ ...look((z.shkiah0 || z.chatzos) + 4 * MIN, 12, 95) }),
   b: () => `<p>The end of Bameh Madlikin. Between day and night there is a stretch of doubt. How long is it? Tap an opinion to go to where its night begins.</p>
   <p class="lab">How long is a mil?</p>${pickRow('mil', [[18, '18 minutes'], [22.5, '22½'], [24, '24']])}<p class="lab">When does it start?</p>${pickRow('from', [['gra', 'At sunset (Gra)'], ['rt', '3¼ mil later (Rabbeinu Tam)']])}${beinBars()}
   <p><b>Rabba and Rav Yosef</b> both report Shmuel, and are a twelfth of a mil apart. Rabba: the doubt begins at sunset, while the east is still red. Rav Yosef: that is still day, and the doubt waits until the lower sky darkens. They agree on the end, when the upper sky is as dark as the lower.</p>
   <div class="chips"><button data-face="0">Look west, like Rava</button><button data-face="180">Look east, like Abaye</button></div><p>Rava's sign was a window. The sun shines in through the west and reddens the wall opposite.</p>
   <p><b>Rabbi Nechemya:</b> half a mil. Rabbi Chanina gives a way to feel it: leave the sun on the top of the Carmel, go down, immerse in the sea and come up.</p>${viewChips(['carmel', 'caesarea'])}
   <p><b>Rabbi Yosei:</b> the blink of an eye. And it comes only after Rabbi Yehuda's is over, so kohanim can still immerse during Rabbi Yehuda's.</p>
   <p><b>Tosafos asks:</b> here night comes ¾ of a mil after sunset. In Pesachim the same Rabbi Yehuda says four mil. Rabbeinu Tam answers that there are two sunsets. Four mil runs from the start of the first. Ours is the last ¾, once the sun has gone right through the sky's thickness. Switch the start above and see how dark it gets.</p>${src(BT('Shabbos', '34b'), BT('Shabbos', '35a'), RS('Tosafos', 'Tosafot_on_Shabbat.35a.1'))}` },
 { k: 'tevtz', n: 'In at Teveria, out at Tzippori', he: 'מכניסי שבת בטבריא', show: {}, go: () => ({ ...look((z.shkiah0 || z.chatzos) - 12 * MIN, 9, 80) }), prep: () => { need('teveria'); need('tzippori'); },
   b: () => { const i = PLACES.findIndex(p => p[5] === 'teveria'), a = seenHere(i), b = seenHere(i + 1); return `<p>“May my portion be with those who bring in Shabbos in Teveria and see it out in Tzippori.” Rashi: Teveria lies deep and darkens while it is still day. Tzippori sits on a mountaintop, and when the sun sinks a great light still shows there.</p>${viewChips(['teveria', 'tzippori'])}${a && b ? `${boxes2([['Teveria, sun goes behind the hill', clock(a.last), C[1]], ['Tzippori, sun last seen', clock(b.last), C[0]]])}<p>That is ${Math.round((b.last - a.last) / MIN)} minutes apart on this date, though the towns are only about 25 km apart. It comes from the real shape of the hills, for one spot by the lake and one on the hilltop.</p>` : '<p>Loading the hills…</p>'}<p>The praise is for adding to Shabbos at both ends.</p>${src(BT('Shabbos', '118b'), RS('Rashi', 'Rashi_on_Shabbat.118b.7'))}`; } },
 { k: 'forty', n: 'Forty mil a day', he: 'עשרה פרסאות ביום', show: { all: 1 }, go: () => ({ t: z.netz0 ? z.g(5) : z.chatzos, az: noonAz(), alt: 18, fov: 175 }),
   b: () => { const h = z.hour || .5 / 12; return `<p>How far does an average person walk in a day? Ten parsaos, which is forty mil. This is where the length of a mil, and so alos and tzeis, come from. The question is which “day” the forty fill.</p>${boxes2([['All 40, netz to shkiah', '18 min a mil', C[0]], ['32, with 4 before and 4 after', '22½ min a mil', C[2]], ['30, with 5 before and 5 after', '24 min a mil', C[1]]].map(q => q))}<p>Twelve hours is 720 minutes. Divide by 40, 32 or 30 and you have the three lengths. Rabbi Yehuda's count is four mil from alos to netz. Ulla and Rava said five, and the Gemara refutes them.</p>
   <div class="chips"><button data-opt="mil:18" aria-pressed="${S.mil === 18}">18</button><button data-opt="mil:22.5" aria-pressed="${S.mil === 22.5}">22½</button><button data-opt="mil:24" aria-pressed="${S.mil === 24}">24</button><button data-go2="${(z.netz0 || z.chatzos) - 4 * mil()}" data-az="${sunAz((z.netz0 || z.chatzos) - 4 * mil())}" data-alt="4">Go to 4 mil before netz: ${clock((z.netz0 || z.chatzos) - 4 * mil())}</button></div>
   <p>Rava turned the walk into a picture of the sky. While you walk those early mil, the sun is passing through the thickness of the rakia, so dawn's share of the day is the rakia's share of the world.</p>${src(BT('Pesachim', '94a'), RS('Biur Halacha 459:2', 'Biur_Halacha.459.2'))}`; } },
 { k: 'under', n: 'Where does the sun go at night?', he: 'חכמי ישראל וחכמי אומות העולם', show: {}, go: () => { const t = z.night - 1e-4, s = M.skyAt(t).sun; return { t, az: s.az, alt: Math.max(-70, s.alt), fov: 110 }; },
   b: () => `<p>The Sages of Israel said: by day the sun travels below the rakia, and at night above it. The sages of the nations said: at night it travels below the earth. Rebbi said, “Their words appear more correct than ours.” His proof: springs are cold by day and warm at night.</p><p>You are looking down through the ground at the sun now, ${(-Z.sunAlt(z.night - 1e-4)).toFixed(0)}° beneath the horizon at chatzos halayla.</p>
   <p>The second dispute is about the stars. Is the wheel fixed and do the mazalos move, or does the wheel turn and carry them? Rebbi's sign: we have never found the Agalah in the south, nor the Akrav in the north. Look for yourself, and press Play.</p><div class="chips"><button data-go2="${z.night - 1e-4}" data-az="0" data-alt="32" data-fov="95">The Agalah, in the north</button><button data-akrav>The Akrav, in the south</button></div><p>Rav Acha bar Yaakov answers that this proves nothing. A wheel can turn round a fixed point, like a door on its hinge. In this sky that point is by the North Star.</p>${src(BT('Pesachim', '94b'))}` },
 { k: 'city', n: 'Squaring the city by the sun', he: 'לרבעה ברבוע עולם', show: {}, prep: () => { show.suns = yearSuns().map(q => [q.rise, q.n]); show.marks = [[45, 'NE corner'], [135, 'SE corner']]; }, go: () => ({ t: z.netz0 ? z.netz0 + 6 * MIN : z.chatzos, az: 90, alt: 14, fov: 125 }),
   b: () => { const s = yearSuns(), f = x => x.toFixed(0) + '°'; return `<p>To measure techum Shabbos you square the city to the four winds. How do you find them? The Agalah is north and the Akrav south. Rabbi Yosei adds: if you can't, use the sun. Where it rises and sets on the longest day is the face of the north, on the shortest day the face of the south, and in Nisan and Tishrei it rises mid-east and sets mid-west.</p><div class="chips"><button data-winds="0">Sunrises</button><button data-winds="1">Sunsets</button></div>
   ${s.length ? boxes2([['Sunrise in Tammuz', f(s[0].rise)], ['Sunrise in Teves', f(s[s.length - 1].rise)]]) : ''}<p>Rav Mesharshiya objects: the sun has never risen at the north-east corner, nor at the south-east. Here he can be checked. East is 90° and the corners are 45° and 135°. ${PLACES[S.place] && Math.abs(M.PLACE.lat) < 40 ? 'The sun stops well short of both.' : 'This far north it comes nearer to them. Try Yerushalayim or Bavel.'}</p>${src(BT('Eruvin', '56a'))}`; } },
 { k: 'line', n: 'The date line', he: 'צריך שיהא לילה ויום מן החדש', show: {}, go: () => { const t = shabbos().noon; return { t, az: noonAz(), alt: 25, fov: 120 }; },
   b: () => { const q = shabbos(), first = q.dusk - (mod(LINES[S.dl][1], 360) - 35.235) / 360; return `<p>“If the molad was before midday, it will be seen close to sunset.” And: “The night and the day must both be of the new month.” But if the molad is at noon, the night has already gone. How can the whole of it be new?</p><p><b>The Baal HaMaor:</b> somewhere it has not yet begun. At noon on Shabbos in Yerushalayim, it is sunset a quarter of the world to the east, and there Shabbos is only now coming in. A full night and day of Shabbos still lie ahead, all after the molad. So the week must begin its journey at Yerushalayim, go west, and reach the far east last, 18 hours later. That edge is the date line.</p>
   <canvas class="map" id="map" width="760" height="400" role="img" aria-label="World map coloured by which day it is"></canvas><p class="key"><i style="background:#c9983c"></i>Shabbos &nbsp; <i style="background:#3c4a96"></i>Friday &nbsp; <i style="background:#5b3a86"></i>Sunday &nbsp; The red line is where the day changes over. Dark is night.</p>
   <div class="chips"><button data-go2="${first}">Shabbos starts at the line</button><button data-go2="${q.dusk}">Yerushalayim lights</button><button data-go2="${q.noon}">The Gemara's noon</button><button data-go2="${q.end}">Yerushalayim's Shabbos ends</button><button data-go2="${first + 1.96}">Shabbos last seen</button></div>
   <p class="lab">Where is the line?</p>${pickRow('dl', Object.entries(LINES).map(([k, v]) => [k, v[0]]))}<div class="pair" id="towns"></div>
   <p>The Kuzari teaches the same 18 hours. The Chazon Ish follows them, but won't let the line cut through a landmass, so it goes round the coast. Rav Tukachinsky puts it opposite Yerushalayim. Others accept the civil line. Watch Japan, New Zealand and Hawaii as you switch.</p><p>Rashi reads the Gemara with no date line at all: it only says when a new moon is big enough to see.</p><p>My coast is rough, and the civil line is drawn straight. If you are travelling there, ask a rav which days to keep.</p>${src(BT('Rosh Hashanah', '20b', 'Rosh_Hashanah'), RS('Baal HaMaor', 'HaMaor_HaKatan_on_Rosh_Hashanah.5a'), RS('Kuzari 2:20', 'Kuzari.2.20'))}`; } },
 { k: 'long', n: 'By a long road or a short one', he: 'פעמים שבא בארוכה', show: { road: true, ghosts: 1 }, prep: () => runShow(S.run || 0), go: () => runGo(S.run || 0),
   b: () => { const l = [...runs()].sort((a, b) => b.deg - a.deg), f = l[0], s = l[l.length - 1]; return `<p>Witnesses said they saw the old moon in the morning and the new one that evening. Rabbi Yochanan ben Nuri called them false. Rabban Gamliel accepted them, with a tradition from his father's father: “Sometimes it comes by a long road and sometimes by a short one.”</p><p>It is so. The moon doesn't keep one speed. Here is how far it gets from the sun in its first full day, in ${S.y}:</p>${boxes2([['Fastest, ' + M.monthName(S.y, f.m), f.deg.toFixed(1) + '°', C[0]], ['Slowest, ' + M.monthName(S.y, s.m), s.deg.toFixed(1) + '°', C[1]]])}<div class="chips"><button data-run="0" aria-pressed="${!S.run}">Follow the fast month</button><button data-run="1" aria-pressed="${S.run === 1}">Follow the slow one</button></div><p>Each ghost is one evening further on. In a fast month they are spread wider.</p>
   <p>Still, the Gemara says the moon is covered for 24 hours, and the Rambam says about two days. So how could they have seen both in one day? The commentaries take that up.</p>${src(BT('Rosh Hashanah', '25a', 'Rosh_Hashanah'), BT('Rosh Hashanah', '20b'), KH(1, 3))}`; } },
 { k: 'polar', n: 'Where the sun won\'t set', he: 'סמוך לקוטב', show: {}, go: () => { const p = S.place; return p === POLE || p === TROMSO ? { t: S.t, az: sunAz(S.t), alt: 8, fov: 105 } : polarGo('t1'); },
   b: () => { const [u, d] = polarYear(); return `<p>${S.place === POLE ? 'You are at the South Pole. Here the sun doesn\'t climb and drop each day. It goes round and round level with the horizon, with one netz and one shkiah in the whole year. Whichever way you face is north.' : S.place === TROMSO ? 'You are in Tromsø, Norway, inside the Arctic Circle. In midsummer the sun dips at midnight but never reaches the horizon. In midwinter it never comes up, though there is some light at midday.' : ''} Press play and watch it go round.</p>
   <div class="chips">${[['t1', 'Arctic, midsummer midnight'], ['t2', 'Arctic, midwinter noon'], ['p1', 'South Pole, the year\'s netz'], ['p2', 'South Pole, midsummer']].map(([k, n]) => `<button data-polar="${k}">${n}</button>`).join('')}</div>
   ${two(['Never sets, this year', u + ' days'], ['Never rises, this year', d + ' days'])}
   <p><b>So when is Shabbos?</b> The Tiferes Yisrael wrote in Danzig, and asked it about a Jew who sails with the whalers to near the “Nordpol”, where it is day for months on end.</p>
   <p>His answer: the sun still marks the days. It goes round all four sides in 24 hours, and each time round is one day. If you arrive on a Sunday, the seventh time round is Shabbos.</p>
   <p>But where does the circle begin? Friday evening in Europe is still Friday morning in America, and up there you see the same sun as both. He suggests keeping the hours of the place you left, by an accurate clock. So a Jew from America and a Jew from Europe, standing side by side, would each keep his own Shabbos.</p>
   <p>He compares it to the Gemara's man lost in the desert who has forgotten which day it is. Rav Huna says he counts six days and keeps the seventh. That is why, he says, there would be no punishment there for getting it wrong. And one still davens Shacharis and Maariv, whatever the sky looks like.</p>
   <p>Danzig itself troubled him more. In June and July it never gets properly dark there, so when is the time for Shema and tzitzis? He leaves that open.</p><p>This is one view. Later poskim take other approaches, which I haven't brought here, so anyone travelling there should ask a rav.</p>${src(sf('Tiferes Yisrael, Boaz, Berachos 1:3', 'Boaz_on_Mishnah_Berakhot.1.3'), BT('Shabbos', '69b'))}`; } },
 { k: 'fire', n: 'The signal fires', he: 'משיאין משואות', show: { fires: 1 }, prep: () => { need('zeisim'); need('sartava'); lend('step', true); const k = (PLACES[S.place] || [])[5]; if (k !== 'zeisim' && k !== 'sartava') setPlace(PLACES.findIndex(p => p[5] === 'zeisim')); },
   go: () => { const f = fireNight(), l = LOOK[PLACES[S.place][5]]; return { t: Z.day(f.rd).shkiah0 + 48 * MIN, az: l[0], alt: l[1], fov: innerWidth < 700 ? l[2] * .8 : l[2] }; },
   b: () => { const f = fireNight(); return `<p>How did Bavel know when the month began? Fires. They tied long poles of cedar, reeds, pine and flax, climbed the mountain, lit them, and waved them to and fro and up and down, until they saw the next man doing the same on the second mountain.</p><p>From Har HaZeisim to <b>Sartava</b>, to Gerofina, to Chavran, to Beis Baltin. There he went on waving until he saw the whole golah before him like one great fire. Rav Yosef: that is Pumbedisa, where everyone took a torch up to the roof.</p>${viewChips(['zeisim', 'sartava'])}
   <p><b>Can you see one from the other?</b> I checked with satellite heights, and no. Hills about halfway stand more than 100 metres too high. A fire on a hill between them would pass it on, and there are hills that see both. I have drawn one.</p><p>The Gemara has something that may fit. Rabbi Shimon ben Elazar adds more places: Charim, Kayar, Geder and their neighbours. Some say they were <b>in between</b>. Others say they were on another side of Eretz Yisrael.</p><p>Rabbi Yochanan gives eight parsaos between each two. That is 32 mil, about 31 to 37 km. This line is 41 km, if Sartava is the peak that has that name today.</p>
   <p><b>Which night?</b> Only when the month before had 29 days, and on the night after the 30th. You are at the start of the ${f.d}${f.d === 2 ? 'nd' : 'rd'} of ${M.monthName(f.y, f.m)}.${f.d === 3 ? ' Rosh Chodesh was on Friday, so they waited until after Shabbos.' : ''} No fire meant a full month. It ended when the Kusim lit false fires, and messengers went out instead.</p><p>The fires are drawn much bigger than they would look. Nobody is sure where Gerofina was.</p>${src(BT('Rosh Hashanah', '22b'), BT('Rosh Hashanah', '23a'), BT('Rosh Hashanah', '23b'))}`; } }
];
/* the coming night for fires: the month before had 29 days; after Shabbos if Rosh Chodesh is a Friday */
function fireNight() { let { y, m } = heb(S.rd - 3); for (let i = 0; i < 14; i++) { const o = M.monthOrder(y), j = o.indexOf(m); if (o[j + 1]) m = o[j + 1]; else { y++; m = 7; } const [py, pm] = M.prevMonth(y, m); if (M.monthLen(py, pm) === 29) { const rd = M.thirtieth(y, m), w = mod(rd, 7) === 5 ? 1 : 0; return { y, m, rd: rd + w, d: 2 + w }; } } }
const runOf = i => { const l = [...runs()].sort((a, b) => b.deg - a.deg); return i ? l[l.length - 1] : l[0]; };
function runShow(i) { const c = runOf(i).c, f = firstMoon(c); show = { road: true, ghosts: [] }; for (let j = 0; j < 6; j++) { const t = dusk(f.rd - 1 + j); show.ghosts.push({ v: moonV(t), s: sunV(t) }); } }
function runGo(i) { const f = firstMoon(runOf(i).c), t = dusk(f.rd - 1); return { t, az: sunAz(t) + (M.PLACE.lat > 0 ? -45 : 45), alt: 28, fov: 125 }; }

/* ---------- the quiz ---------- */
const ASK = [['netz', 'Netz', 'the sun\'s first edge'], ['shema', 'Last time for Shema (Gra)', 'the third bead'], ['tefillah', 'Last time for Shacharis (Gra)', 'the fourth bead'], ['chatzos', 'Chatzos', 'halfway, the sixth bead'], ['gedola', 'Mincha gedola', 'half an hour past the sixth bead'], ['ketana', 'Mincha ketana', '9½ hours'], ['plag', 'Plag hamincha', '10¾ hours, just before the eleventh bead'], ['shkiah', 'Shkiah', 'the sun\'s last edge'], ['alos72', 'Alos, 72 minutes', '72 minutes before netz'], ['tzeis', 'Tzeis, medium stars', 'the sun 7.1° down']];
const pick = a => a[Math.floor(Math.random() * a.length)];
function quizStart() { const p = [...ASK].sort(() => Math.random() - .5).slice(0, 4).map(a => ({ kind: 'time', a })); S.quiz = { n: 0, got: 0, qs: [p[0], p[1], { kind: 'edge' }, p[2], { kind: 'kl' }, p[3]], done: false }; quizNext(); }
function quizNext() {
  const Q = S.quiz, q = Q.qs[Q.n]; Q.res = null; show = {}; stop(); if (!q) { Q.done = true; Q.hide = false; stripDirty = true; paint(); dirty = true; return; }
  const d = gregRD(new Date().getFullYear(), 1, 1) + Math.floor(Math.random() * 360); fly = null;
  if (q.kind === 'time') { Q.hide = true; setPlace(pick([0, 0, 2, 7, 12])); loadDay(d); if (!z[q.a[0]]) { setPlace(0); } setT(z.chatzos + (Math.random() - .5) * .3); go({ t: S.t, az: noonAz(), alt: 20, fov: 165 }); }
  if (q.kind === 'edge') { Q.hide = true; setPlace(0); const h = heb(d), c = Z.phase(Z.molad(h.y, h.m).jd, 0); q.old = Math.random() < .5; const t = q.old ? oldMoon(c) : firstMoon(c).best; setT(t); go({ ...moonAt(t, 14, 55), t }); }
  if (q.kind === 'kl') { Q.hide = false; setPlace(0); const h = heb(d); q.w = pick(['early', 'yes', 'yes', 'late']); q.m = Z.molad(h.y, h.m); q.h = h; const n = Math.floor(q.m.jd - 1721424.5) + { early: 2, yes: 8 + Math.floor(Math.random() * 5), late: 17 }[q.w]; const t = goodNight(n + 1); q.d = t - q.m.jd; q.ans = q.d < 3 ? 'early' : q.d > Z.MONTH / 2 ? 'late' : 'yes'; setT(t); go(moonAt(t, null, 75)); }
  stripDirty = true; dirty = true; paint();
}
const mark = (ok, s) => { const Q = S.quiz; Q.res = [ok, s]; Q.got += ok; Q.hide = false; stripDirty = true; dirty = true; paint(); };
function quizHtml() {
  const Q = S.quiz; if (!Q) return '';
  if (Q.done) return `<div class="q"><span class="big">${Q.got} of 6</span><h2>${Q.got === 6 ? 'You could read the day off the sky' : Q.got > 3 ? 'Good eye' : 'Another walk through the day will help'}</h2><div class="nav"><button class="main" data-quiz="again">Six more</button><button data-tab="day">Back to the day</button></div></div>`;
  const q = Q.qs[Q.n], r = Q.res, end = r ? `<p><b>${r[0] ? 'Right.' : 'Not quite.'}</b> ${r[1]}</p><button class="main" data-quiz="next">${Q.n < 5 ? 'Next question' : 'See how you did'}</button>` : '';
  const top = `<p class="lab">Question ${Q.n + 1} of 6, ${Q.got} right so far</p>`;
  if (q.kind === 'time') return `${top}<div class="q"><h2>Bring the sun to ${q.a[1].replace(/^Last/, 'the last')}</h2><p>You are in ${PLACES[S.place][0]}, on ${parts(z.chatzos).day} ${parts(z.chatzos).month}. Use the minus and plus buttons under the sky, or tap the bar, until the sun is in the right place. Hold a button to run on. The clock is hidden. Anything within 10 minutes counts.</p>${end || '<button class="main" data-quiz="lock">It\'s there</button>'}</div>`;
  if (q.kind === 'edge') return `${top}<div class="q"><h2>Old moon or new?</h2><p>You are in Yerushalayim, and the sun is just below the horizon. Look around, then decide. Should you run and tell the court?</p>${end || '<div class="nav"><button data-edge="0">New moon, run</button><button data-edge="1">Old moon, stay home</button></div>'}</div>`;
  return `${top}<div class="q"><h2>Kiddush levana tonight?</h2><p>The molad was ${longD(q.m.jd)}. The sky shows the time now. Open it at 3 days, and close it where the Rema does.</p>${end || '<div class="nav"><button data-kl="early">Too early</button><button data-kl="yes">Yes</button><button data-kl="late">Too late</button></div>'}</div>`;
}

document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) to(b.dataset.tab); });
$('side').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.tab) { to(d.tab); if (d.stand) visit(d.stand, false, true); } else if (d.work) { const [y, m, off] = d.work.split(':'); Rambam.load(+y, +m, off); to('rambam'); }
  else if (d.step) step(S.tab === 'day' ? DAY : S.tab === 'sug' ? SUG : MONTH, d.step, true);
  else if (d.sh) { const [a, k] = d.sh.split(':'), l = S.sh[a], on = l.includes(k); if (on && l.length === 1) return say('At least one has to stay on. Switch another on first.', 4000); S.sh[a] = Object.keys(SH[a].o).filter(x => x === k ? !on : l.includes(x)); again(b); }
  else if (d.kset) { const [a, v] = d.kset.split(':'); S[a] = a === 'klo' ? +v : v; again(b); }
  else if (d.cloud) { S.cloud = +d.cloud; S.wx = null; auto.cloud = 0; setSky(); again(b); }
  else if (d.elev) { auto.elev = 0; setElev(d.elev === 'city' ? 'city' : +d.elev); again(b); }
  else if ('hi' in d) { S.hi = !S.hi; loadDay(S.rd); again(b); }
  else if (d.at) { stop(); go(look(d.at === 'stars' ? z.tzeis || z.rt || z.night - 1e-5 : (z.shkiah || z.chatzos) - 25 * MIN, 14, 90)); }
  else if ('real' in d) $('real').onclick().then(paint);
  else if ('wxget' in d) getWx(b); else if ('wxuse' in d) pasteWx();
  else if ('wx' in d) { S.wx = d.wx ? { kind: d.wx } : null; S.cloud = 0; wxNote = ''; setSky(); again(b); }
  else if (d.polar === 'why') { S.sug = 'polar'; to('sug'); $('s-polar').scrollIntoView({ block: 'start' }); }
  else if (d.polar) { stop(); go(polarGo(d.polar)); paint(); }
  else if (d.bend) { stop(); const t = bentAt(d.bend === '0'); go({ t, az: sunAz(t), alt: .1, fov: 4.6 }); }
  else if (d.run) { S.run = +d.run; stop(); runShow(S.run); go(runGo(S.run)); paint(); }
  else if (d.winds) { const w = +d.winds, y = yearSuns(); show = { suns: y.map(q => [w ? q.set : q.rise, q.n]), marks: w ? [[315, 'NW corner'], [225, 'SW corner']] : [[45, 'NE corner'], [135, 'SE corner']] }; stop(); go({ t: w ? (z.shkiah0 || z.chatzos) - 6 * MIN : (z.netz0 || z.chatzos) + 6 * MIN, az: w ? 270 : 90, alt: 14, fov: 125 }); }
  else if ('akrav' in d) { stop(); const v = zodV[7]; let best = null; const a0 = S.rd; for (let j = 0; j < 365; j += 5) { const q = Z.day(a0 + j), t = q.night, w = Z.app(Z.mul(Z.toLocal(M.skyAt(t).geo.gst), Z.precess(t)), v), e = Math.abs(azalt(w)[0] - 180); if (!best || e < best[0]) best = [e, t - 1e-4, azalt(w)]; } go({ t: best[1], az: 180, alt: 25, fov: 95 }); }
  else if (d.view) { if (d.at2) visit(d.view, true); else visit(d.view); if (S.tab === 'free') $('side').scrollTop = 0; }
  else if (d.go2) { stop(); go({ t: +d.go2, ...(d.az ? { az: +d.az, alt: +d.alt || 10, fov: +d.fov || 85 } : {}) }); }
  else if (d.opt) { const [a, v] = d.opt.split(':'); S[a] = isNaN(v) ? v : +v; again(b); }
  else if (d.saw) saw(d.saw); else if (d.unsaw) { log.splice(+d.unsaw, 1); saveLog(); paint(); }
  else if (d.face) go({ az: sunAz(S.t) + +d.face, alt: 12, fov: 110 });
  else if (d.sea) { go(season(+d.sea)); frame.rd = S.rd; paint(); }
  else if (d.mon) { const o = M.monthOrder(S.y), i = o.indexOf(S.m) + +d.mon, y = S.y, m = S.m; if (o[i]) S.m = o[i]; else { S.y += +d.mon; const p = M.monthOrder(S.y); S.m = +d.mon > 0 ? p[0] : p[p.length - 1]; } if (S.y < 5561 || S.y > 5858) { S.y = y; S.m = m; return; } step(MONTH, S.month); $('body').querySelector(`[data-mon="${d.mon}"]`).focus(); }
  else if (d.night) { show = { road: true }; stop(); const t = goodNight(+d.night); go(moonAt(t, null, 75)); frame.rd = S.rd; document.querySelectorAll('[data-night]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
  else if (d.find) { const v = d.find === 'sun' ? now.sun : d.find === 'moon' ? now.moon : now.planets[d.find]; if (!v) return say('Planets are only shown for 1800 to 2050.'); const [az, alt] = azalt(v); go({ az, alt, fov: 55 }); if (alt < 0) say(`${b.firstChild.textContent.trim()} is below the horizon now, so you are looking through the ground.`, 5000); }
  else if (d.zod) { const [az, alt] = azalt(Z.app(now.P, zodV[d.zod])); go({ az, alt, fov: 65 }); if (alt < 0) say('That mazal is below the horizon now, so you are looking through the ground.', 5000); else if (now.sunAlt > -8) say('It is there, but daylight hides the stars. Move the time to night.', 5000); }
  else if (d.dir) { if (d.dir === 'n') { const [az, alt] = azalt(Z.app(now.P, Z.vec(37.95, 89.26))); go({ az, alt, fov: 60 }); } else if (d.dir === 'u') go({ alt: 88, fov: 130 }); else go({ az: +d.dir, alt: 20, fov: 100 }); }
  else if (d.tog) { S[d.tog] = !S[d.tog]; b.setAttribute('aria-pressed', S[d.tog]); dirty = true; }
  else if (d.quiz === 'again') { quizStart(); } else if (d.quiz === 'next') { S.quiz.n++; quizNext(); }
  else if (d.quiz === 'lock') { const a = S.quiz.qs[S.quiz.n].a, off = Math.round((S.t - z[a[0]]) / MIN), t = z[a[0]]; mark(Math.abs(off) <= 10, `${off ? `You were ${hm(Math.abs(off) * MIN)} ${off > 0 ? 'late' : 'early'}.` : 'To the minute.'} It is ${a[2]}: ${clock(t)} in ${PLACES[S.place][0]} on this date.`); go({ t }); }
  else if (d.edge) { const q = S.quiz.qs[S.quiz.n]; mark((d.edge === '1') === q.old, q.old ? 'You were facing east before dawn. A crescent there is the old month\'s last.' : 'You were facing west after sunset. That is where the new month shows itself.'); }
  else if (d.kl) { const q = S.quiz.qs[S.quiz.n]; mark(d.kl === q.ans, `It is ${q.d.toFixed(1)} days since the molad. The window runs from 3 days to ${(Z.MONTH / 2).toFixed(1)}.`); }
});
/* redraw after a switch, keeping the focus and the scroll where they were */
function again(b) { z.stops = null; stripDirty = dirty = true; keep(); const key = Object.entries(b.dataset)[0], inOpts = !!b.closest('.opts'), y = $('side').scrollTop, wy = scrollY; paint(); $('side').scrollTop = y; scrollTo(0, wy); const e = [...$('side').querySelectorAll('#pan button,#body button')].find(x => key[0] in x.dataset && x.dataset[key[0]] === key[1] && !!x.closest('.opts') === inOpts); if (e) e.focus({ preventScroll: true }); mapDirty = true; }
$('side').addEventListener('toggle', e => { if (e.target.matches && e.target.matches('.opts')) S.open = e.target.open; }, true);
$('side').addEventListener('change', e => { if (e.target.id === 'elev') { auto.elev = 0; setElev(clamp(+e.target.value || 0, 0, 8000)); keep(); paint(); } if (e.target.id === 'pic-file') usePhoto(e.target.files[0]); });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.includes(h) && h !== S.tab) { tab(h); courtSky.top(); } });

/* ---------- start ---------- */
function start(d) {
  const h = location.hash.slice(1), t = jdOf(Date.now()); let pr = d && d.prefs; if (!pr) try { pr = JSON.parse(localStorage.getItem('sky-prefs')); } catch {}
  if (pr && pr.sh) { for (const k in SH) { const l = (pr.sh[k] || []).filter(x => SH[k].o[x]); if (l.length) S.sh[k] = l; } if (pr.klo === 7) S.klo = 7; if (pr.klc === 'sa') S.klc = 'sa'; S.elev = pr.elev === 'city' ? 'city' : clamp(+pr.elev || 0, 0, 8000); S.hi = !!pr.hi; }
  if (pr && pr.place === 99 && isFinite(pr.lat) && isFinite(pr.lon)) { $('lat').value = pr.lat; $('lon').value = pr.lon; setPlace(99, pr.lat, pr.lon, pr.zone); } else setPlace(pr && PLACES[pr.place] ? pr.place : 0);
  loadDay(Math.floor(t - 1721424.5)); setT(t); const a = heb(S.rd); S.y = a.y; S.m = a.m;
  if (d && d.t && isFinite(d.t)) { if (d.place === 99) { $('lat').value = d.lat; $('lon').value = d.lon; } setPlace(PLACES[d.place] ? d.place : d.place === 99 ? 99 : 0, d.lat, d.lon, d.zone); for (const k of ['day', 'month', 'sug', 'y', 'm', 'figs', 'mazal', 'road']) if (d[k] !== undefined) S[k] = d[k]; tab.m = 1; setT(d.t); if (d.rambam) Rambam.restore(d.rambam); tab(TABS.includes(d.tab) ? d.tab : 'day'); if (d.tab !== 'test' && !inCourt()) { fly = null; setT(d.t); Object.assign(S, { az: d.az, alt: d.alt, fov: d.fov }); } }
  else { tab.m = 1; tab(TABS.includes(h) ? h : 'home', true); if (S.tab === 'day') { fly = null; Object.assign(S, DAY[0].go()); setT(S.t); } }
  resize(); requestAnimationFrame(loop); if (document.fonts) document.fonts.ready.then(() => { dirty = stripDirty = true; });
}
window.__sky = { S, home, resize, get lent() { return lent; }, zoneOf: () => fmt.resolvedOptions().timeZone, full, airAt, getWx, pasteWx, wxPanel, fireNight, get air() { return air; }, SH, hop, stops: () => stops(), usePhoto, exif, wallTime, get real() { return real; }, get K() { return K; }, proj, sunV, setElev, DAY, MONTH, SUG, visit, seenHere, dayAt, VIEWS, PLACES, step, tab, get z() { return z; }, get show() { return show; }, get now() { return now; }, settle() { if (fly) { const b = fly.b; fly = null; Object.assign(S, { az: b.az, alt: b.alt, fov: b.fov }); setT(b.t); } draw(); }, turned, setPlace, setT, loadDay, get cam() { return cam; }, fake() { phone = { off: 0 }; }, month, firstMoon, slope };
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ rambam: Rambam.snap(), ...home(), t: lent && lent.t !== null ? lent.t : S.t, tab: S.tab, day: S.day, month: S.month, y: S.y, m: S.m, az: S.az, alt: S.alt, fov: S.fov, sug: S.sug, figs: S.figs, mazal: S.mazal, road: S.road, prefs: { sh: S.sh, klo: S.klo, klc: S.klc, elev: auto.elev ? 0 : S.elev, hi: S.hi, ...home() } }));
hot && hot.ready ? hot.ready(start) : start((hot && hot.data) || {});
}
