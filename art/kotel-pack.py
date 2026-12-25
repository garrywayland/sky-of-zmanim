"""Turns the render from kotel.py into the three things the page reads: a skyline, stone colour, and which way each point faces.
python art/kotel-pack.py DIR views/kotel.js      (pip install OpenEXR pillow numpy)"""
import OpenEXR, numpy as np, io, base64, json, sys
from PIL import Image
f = OpenEXR.File(sys.argv[1] + '/kotel.exr'); ch = {k: v.pixels for p in f.parts for k, v in p.channels.items()}
C = ch['ViewLayer.Combined'].astype(np.float32); D = ch['ViewLayer.Depth.Z'].astype(np.float32); N = np.stack([ch['ViewLayer.Normal.' + a] for a in 'XYZ'], -1).astype(np.float32); h, w = D.shape
C, D, N = (np.roll(q, -w // 2, 1) for q in (C, D, N))                                  # column 0 looks north
al = 90 - (np.arange(h) + .5) / h * 180; a = C[..., 3]; rgb = C[..., :3] / np.maximum(a, 1e-3)[..., None]
low = np.argmax(np.minimum.accumulate(a[::-1], 0) < .5, 0); top = h - low; edge = al[np.clip(top, 0, h - 1)] + .5 * 180 / h  # solid from the ground up
RW = 2048; ridge = edge.reshape(RW, -1).mean(1) if w >= RW else np.repeat(edge, RW // w)
TW, TH = min(4096, w), min(1024, h // 2); t = np.arange(TH) / (TH - 1); want = np.where(t < .85, 45 - t / .85 * 65, -20 - (t - .85) / .15 * 70)  # heights from 45 degrees down, finest above the ground
good = a > .6                                                                          # carry the last stone upward, so that no sky colour bleeds into an edge
for y in range(h - 2, -1, -1): m = ~good[y]; rgb[y, m] = rgb[y + 1, m]; N[y, m] = N[y + 1, m]; D[y, m] = D[y + 1, m]
row = np.repeat(np.clip((90 - want) / 180 * h - .5, 0, h - 1.001)[:, None], TW, 1); i = row.astype(int); k = (row - i)[..., None]; x = (np.arange(TW) * w // TW)[None]
pick = lambda q: q[i, x] * (1 - k) + q[i + 1, x] * k
A = np.sqrt(np.clip(pick(rgb), 0, 1)); n = N[i, x]; n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-4); d = np.sqrt(np.clip(D[i, x], 0, 160) / 160)
B = np.concatenate([n[..., :2] * .5 + .5, d[..., None]], -1)
def url(q, s, ql): b = io.BytesIO(); im = Image.fromarray((np.clip(q, 0, 1) * 255 + .5).astype(np.uint8)); im = im.resize(s, Image.LANCZOS) if s != im.size else im; im.save(b, 'WEBP', quality=ql, method=6); im.save(sys.argv[1] + f'/tex{ql}.png'); return 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
s = 'addView(\'kotel\',' + json.dumps({'ridge': [int(round(v * 100)) for v in ridge], 'a': url(A, (TW, TH), 74), 'n': url(B, (TW // 2, TH // 2), 88)}, separators=(',', ':')) + ');\n'; open(sys.argv[2], 'w').write(s); print(len(s))
