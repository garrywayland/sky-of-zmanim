"""The Kotel plaza, modelled in Blender and rendered as a full circle from where the page stands, 40 m from the wall.
python art/kotel.py OUTDIR [width] [samples]   then   python art/kotel-pack.py OUTDIR views/kotel.js
It is lit evenly from everywhere, so the picture holds only stone colour and soft corners. The page adds the sun, its shadows and the lamps.
The number and rough height of the courses follow the real wall. Everything else is drawn from its general layout, not surveyed."""
import bpy, math, random, sys, os
out = sys.argv[1]; W = int(sys.argv[2]) if len(sys.argv) > 2 else 4096; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 48
random.seed(29); R = random; bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; col = S.collection; G = -1.7
E_, N_ = .98481, .17365
def P(d, x, z): return (d * E_ - x * N_, d * N_ + x * E_, z)      # d metres towards the wall, x metres north along it, z from the eye

def mat(name, noise=.25, scale=1.2, rgb=None, fine=.12):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0
    if rgb: c = n.new('ShaderNodeRGB'); c.outputs[0].default_value = (*rgb, 1); c = c.outputs[0]
    else: c = n.new('ShaderNodeVertexColor'); c.layer_name = 'c'; c = c.outputs[0]
    tc = n.new('ShaderNodeNewGeometry'); f = None
    for sc, am in ((scale, noise), (scale * 9, fine)):
        nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = sc; nz.inputs['Detail'].default_value = 7; l.new(tc.outputs['Position'], nz.inputs['Vector'])
        mr = n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .3; mr.inputs['From Max'].default_value = .7; mr.inputs['To Min'].default_value = 1 - am; mr.inputs['To Max'].default_value = 1 + am; l.new(nz.outputs[0], mr.inputs['Value'])
        v = n.new('ShaderNodeVectorMath'); v.operation = 'SCALE'; l.new(c, v.inputs[0]); l.new(mr.outputs[0], v.inputs['Scale']); c = v.outputs[0]
    l.new(c, b.inputs['Base Color']); return m
STONE, LEAF, PLAIN = mat('stone'), mat('leaf', .4, 3), mat('plain', .08, 2, fine=.04)

class Mesh:                                                      # many small pieces gathered into one object, each with its own colour
    def __init__(s, m): s.v, s.f, s.c, s.m = [], [], [], m
    def add(s, v, f, c): k = len(s.v); s.v += v; s.f += [tuple(i + k for i in q) for q in f]; s.c += [c] * len(f)
    def box(s, d0, d1, x0, x1, z0, z1, c): s.add([P(d, x, z) for d in (d0, d1) for x in (x0, x1) for z in (z0, z1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], c)
    def done(s):
        me = bpy.data.meshes.new('m'); me.from_pydata(s.v, [], s.f); a = me.color_attributes.new('c', 'FLOAT_COLOR', 'CORNER')
        for p in me.polygons:
            for i in p.loop_indices: a.data[i].color = (*s.c[p.index], 1)
        me.materials.append(s.m); o = bpy.data.objects.new('m', me); col.objects.link(o)
        import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); return o
def tone(c, a=.12): k = 1 + R.uniform(-a, a); w = R.uniform(-.03, .03); return (c[0] * k * (1 + w), c[1] * k, c[2] * k * (1 - w))
LIME, PALE, PAVE = (.60, .47, .30), (.66, .55, .39), (.55, .46, .34)

def ashlar(M, at, x0, x1, z0, courses, base, rough=.03, holes=()):
    """a wall of single blocks: a sunk joint, a dressed margin and a boss. at(x, out, z) places it"""
    z = z0
    for h, L, boss in courses:
        x = x0 - R.uniform(0, L)
        while x < x1:
            w = L * R.uniform(.62, 1.5); a, b = max(x, x0), min(x + w, x1); x += w; bits = [(a, b)]
            for q in holes:                                      # cut the block back to the edge of an opening
                if z + h * .5 > q[2] and z + h * .5 < q[3]: bits = [e for p in bits for e in ((p[0], min(p[1], q[0])), (max(p[0], q[1]), p[1])) if e[1] > e[0]] if any(p[0] < q[1] and p[1] > q[0] for p in bits) else bits
            for a, b in bits:
                if b - a < .06: continue
                j, m, o = .018, min(.085, h * .14, (b - a) * .2), R.uniform(-rough, rough); c = tone(base, .17); rings = [(j, -.09), (j, o), (j + m, o), (j + m + .03, o + boss * R.uniform(.5, 1.2))]
                v = []; f = []
                for i, (e, d) in enumerate(rings): v += [at(a + e, d, z + e), at(b - e, d, z + e), at(b - e, d, z + h - e), at(a + e, d, z + h - e)]
                for i in range(3): f += [(i * 4 + k, i * 4 + (k + 1) % 4, i * 4 + 4 + (k + 1) % 4, i * 4 + 4 + k) for k in range(4)]
                f.append((12, 13, 14, 15)); M.add(v, f, c)
        z += h
    return z

# the wall: seven great courses, four smaller, then small stone to the top
K = Mesh(STONE); wall = lambda x, o, z: P(40 - o, x, z)
top = ashlar(K, wall, -41, 30, G, [(1.1, 2.5, .05)] * 7 + [(.9, 1.7, .035)] * 4 + [(.44, .68, .015)] * 17, LIME); K.box(40.05, 41.6, -41, 30, G, top - .02, (.10, .08, .06)); K.box(39.8, 41.8, -41, 30, top, top + .3, PALE)
for i in range(60): x = -41 + i * 1.2; K.box(40, 41.4, x, x + .8, top + .3, top + .95, tone(PALE))
K.done()
def bush(M, d, x, z, r, n, flat=.5):
    for _ in range(n):
        p = [R.gauss(0, r * .45) for _ in range(3)]; a, b = R.uniform(0, 6.28), R.uniform(-.8, .8); s = R.uniform(.05, .10) * (1 + r * .5); c0 = (d + p[0] * flat, x + p[1], z + p[2]); u = (math.cos(a) * math.cos(b) * s, math.sin(a) * math.cos(b) * s, math.sin(b) * s); w = (-math.sin(a) * s * .5, math.cos(a) * s * .5, R.uniform(-.5, .5) * s)
        M.add([P(*[c0[k] - u[k] for k in range(3)]), P(*[c0[k] + w[k] for k in range(3)]), P(*[c0[k] + u[k] for k in range(3)]), P(*[c0[k] - w[k] for k in range(3)])], [(0, 1, 2, 3)], tone(R.choice([(.13, .20, .07), (.17, .24, .09), (.10, .15, .06)]), .25))
V = Mesh(LEAF)
for x, z, r in ((-31, 9.5, .9), (-22.5, 7.2, 1.2), (-19, 12.6, .6), (-9.5, 9.8, 1.4), (-1, 6.9, .7), (3.5, 11.2, 1.0), (11.5, 7.6, 1.3), (17, 10.4, .8), (23.5, 8.2, 1.0)): bush(V, 39.7, x, z, r, int(900 * r * r))

# the ground: big pavers, with the lower prayer floor in front
F = Mesh(STONE); d = -64
while d < 40:
    h = 1.3; x = -46 - R.random()
    while x < 34: w = R.uniform(1.1, 2.3); F.add([P(d + .012, x + .012, G), P(d + h - .012, x + .012, G), P(d + h - .012, x + w - .012, G), P(d + .012, x + w - .012, G)], [(0, 1, 2, 3)], tone(PAVE, .12)); x += w
    d += h
F.add([P(-140, -140, G - .02), P(60, -140, G - .02), P(60, 140, G - .02), P(-140, 140, G - .02)], [(0, 1, 2, 3)], (.30, .25, .18)); F.done()

# the partition, the railing round the prayer floor, lecterns, tables and chairs
Q = Mesh(PLAIN); WOOD, WHITE, IRON, TAN = (.24, .14, .07), (.75, .74, .70), (.10, .10, .11), (.55, .42, .27)
for i in range(13): d = 16.4 + i * 1.86; Q.box(d, d + 1.8, -11.04, -10.96, G + .12, G + 1.95, tone(TAN, .05)); Q.box(d - .03, d + .03, -11.07, -10.93, G, G + 2.05, WOOD); [Q.box(d + .2 + k * .48, d + .24 + k * .48, -11.06, -10.94, G + .2, G + 1.9, WOOD) for k in range(4)]
for x0, x1 in ((-41, -26), (-23, -11), (-11, 8), (11, 30)):
    for z in (.55, 1.0): Q.box(16.0, 16.06, x0, x1, G + z, G + z + .05, IRON)
    x = x0
    while x <= x1: Q.box(15.98, 16.08, x - .03, x + .03, G, G + 1.08, IRON); x += 1.5
for _ in range(26):                                              # lecterns
    d, x = R.uniform(24, 38), R.choice([R.uniform(-8, 28), R.uniform(-8, 28), R.uniform(-38, -14)]); Q.box(d - .16, d + .16, x - .2, x + .2, G, G + .06, WOOD); Q.box(d - .05, d + .05, x - .05, x + .05, G, G + 1.05, WOOD); Q.add([P(d - .2, x - .27, G + 1.02), P(d - .2, x + .27, G + 1.02), P(d + .2, x + .27, G + 1.22), P(d + .2, x - .27, G + 1.22), P(d + .2, x - .27, G + 1.16), P(d + .2, x + .27, G + 1.16)], [(0, 1, 2, 3), (3, 2, 5, 4)], tone(WOOD, .3))
for _ in range(64):                                              # plastic chairs
    d, x = R.uniform(18, 37), R.choice([R.uniform(-9, 28), R.uniform(-39, -13)]); b = R.choice([-1, 1]); c = tone(WHITE, .05); Q.box(d - .22, d + .22, x - .22, x + .22, G + .42, G + .46, c); Q.box(d + b * .2 - .02, d + b * .2 + .02, x - .22, x + .22, G + .46, G + .86, c); [Q.box(d + i * .19 - .02, d + i * .19 + .02, x + j * .19 - .02, x + j * .19 + .02, G, G + .42, c) for i in (-1, 1) for j in (-1, 1)]
for d, x in ((29, 4), (31, 15), (27, 21), (30, -20)): Q.box(d - .45, d + .45, x - 1, x + 1, G + .78, G + .83, (.14, .20, .38)); Q.box(d - .4, d + .4, x - .95, x + .95, G, G + .78, (.12, .17, .33))
for x in range(-40, 31, 2): 
    if R.random() < .75:                                         # folded notes in the joints
        for _ in range(5): y = x + R.uniform(-1, 1); z = G + R.choice([1.1, 1.1, 2.2]) + R.uniform(-.02, .02); Q.box(39.90, 39.97, y, y + R.uniform(.02, .06), z, z + .03, WHITE)
for x in (-36, 27): Q.box(13, 13.14, x - .07, x + .07, G, G + 8.5, IRON); Q.box(12.9, 13.5, x - .4, x + .4, G + 8.5, G + 8.8, IRON)

# buildings: walls of stone with real openings, stacked on terraces
B = Mesh(STONE); D = Mesh(PLAIN)
def block(d0, d1, x0, x1, z0, z1, c=None, win=True, faces='dDxX', arch=False, step=3.3):
    c = c or tone(PALE, .12); B.box(d0 + .25, d1 - .25, x0 + .25, x1 - .25, z0, z1 - .05, (.07, .055, .045)); H = z1 - z0; n = max(1, round(H / .5)); cs = [(H / n, 1.0, .012)] * n
    for f in faces:
        a0, a1 = (x0, x1) if f in 'dD' else (d0, d1); at = {'d': lambda a, o, z: P(d0 - o, a, z), 'D': lambda a, o, z: P(d1 + o, a, z), 'x': lambda a, o, z: P(a, x0 - o, z), 'X': lambda a, o, z: P(a, x1 + o, z)}[f]; hs = []
        if win:
            m = max(1, int((a1 - a0) / step)); fl = max(1, int(H / 3.4))
            for i in range(m):
                for k in range(fl):
                    if R.random() < .12: continue
                    u = a0 + (i + .5) * (a1 - a0) / m; ww = 1.15 if arch and k == 0 else .5; zz = z0 + round((k * H / fl + (.02 if arch and k == 0 else 1.1)) / (H / n)) * H / n; hs.append((u - ww, u + ww, zz, zz + (5 if arch and k == 0 else 3) * H / n))
        ashlar(B, at, a0, a1, z0, cs, c, .012, hs)
        for q in hs:                                             # reveals, a lintel or an arch, glass
            v = [at(p, o, z) for o in (.02, -.24) for p, z in ((q[0], q[2]), (q[1], q[2]), (q[1], q[3]), (q[0], q[3]))]; B.add(v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], tone(c, .05)); D.add([at(q[0], -.2, q[2]), at(q[1], -.2, q[2]), at(q[1], -.2, q[3]), at(q[0], -.2, q[3])], [(0, 1, 2, 3)], R.choice([(.05, .06, .08), (.07, .07, .08), (.10, .07, .05)]))
            r = (q[1] - q[0]) / 2; mid = (q[0] + q[1]) / 2; N = 10; arc = [(mid - s * math.cos(math.pi * i / N), q[3] - .02 + s * .75 * math.sin(math.pi * i / N)) for s in (r, r + .24) for i in range(N + 1)]; B.add([at(p, .06, z) for p, z in arc], [(i, i + 1, i + N + 2, i + N + 1) for i in range(N)], tone(PALE, .06)); D.add([at(p, .045, z) for p, z in arc[:N + 1]], [tuple(range(N + 1))], (.05, .055, .07))
    B.box(d0 - .1, d1 + .1, x0 - .1, x1 + .1, z1, z1 + .28, tone(PALE, .08)); B.box(d0 + .3, d1 - .3, x0 + .3, x1 - .3, z1 + .1, z1 + .12, (.5, .45, .37))
    for e in ((d0, d0 + .25, x0, x1), (d1 - .25, d1, x0, x1), (d0, d1, x0, x0 + .25), (d0, d1, x1 - .25, x1)): B.box(*e, z1 + .28, z1 + 1.0, tone(c, .05))
# north: the long arched building that meets the wall
block(8, 40.4, 30, 42, G, G + 10.5, tone(PALE, .04), arch=True, faces='xd', step=4.0); block(16, 40.4, 33, 46, G + 10.5, G + 15, faces='xd'); block(-26, 8, 31.5, 44, G, G + 8, arch=True, faces='xd', step=3.8); block(-20, 2, 36, 50, G + 8, G + 14.5, faces='xdD')
# south: the ramp to the gate on its posts, and the old wall line beyond
for i in range(24): d = 2 + i * 1.62; z = G + 1.2 + i * .30; Q.box(d, d + 1.6, -46.5, -43.2, z, z + .25, WOOD); Q.box(d, d + 1.6, -43.25, -43.15, z + .25, z + 1.3, tone(TAN, .08)); Q.box(d, d + 1.6, -46.7, -43.0, z + 2.8, z + 2.95, tone(TAN, .1)); [Q.box(d, d + .12, -43.3, -43.15, G if i % 3 == 0 else z, z + 2.8, WOOD) for _ in (0,)]
block(-10, 34, -62, -52, G - 1, G + 5.5, faces='X', win=False); block(4, 44, -80, -66, G + 1, G + 8, faces='XdD'); block(-30, -2, -70, -49, G, G + 7, faces='XD'); K2 = Mesh(STONE); ashlar(K2, wall, -80, -41.2, G, [(1.0, 2.2, .04)] * 9 + [(.6, .9, .02)] * 12, LIME); K2.box(40.1, 41.5, -80, -41.2, G, G + 16.1, (.1, .08, .06)); K2.done()
# west: steps up, then the Jewish Quarter in terraces
for i in range(12): B.box(-46 - i * .42 - 60, -46 - i * .42, -20, 12, G + i * .17, G + (i + 1) * .17, tone(PALE, .05))
for row, (d, z0) in enumerate(((-60, 0), (-74, 5), (-88, 10.5), (-103, 16), (-118, 21))):
    x = -78 + R.uniform(0, 5)
    while x < 72: w = R.uniform(8, 15); h = R.uniform(6.5, 11.5); block(d - 11, d + R.uniform(-2.5, 1.5), x, x + w - R.uniform(0, 1.4), G + z0 - 3, G + z0 + h, faces='D' if row > 1 else 'DxX'); x += w
B.done(); D.done(); Q.done()
def dome(d, x, z, r, c): M = Mesh(PLAIN); n, k = 28, 9; M.add([P(d + r * math.sin(a) * math.cos(b), x + r * math.sin(a) * math.sin(b), z + r * math.cos(a)) for a in [math.pi / 2 * i / k for i in range(k + 1)] for b in [2 * math.pi * j / n for j in range(n)]], [(i * n + j, i * n + (j + 1) % n, i * n + n + (j + 1) % n, i * n + n + j) for i in range(k) for j in range(n)], c); M.done()
dome(-108, -8, G + 30, 6.5, (.66, .63, .56)); BB = Mesh(STONE); BB.box(-116, -100, -16, 0, G + 16, G + 30, PALE); BB.done()
for d, x, h, r in ((-40, 22, 5.5, 2.1), (-43, -30, 6, 2.4), (-50, 30, 6.5, 2.2), (-34, -40, 5, 1.9), (43.5, -14, top + 1.5, 3.4), (44, 8, top + 1.9, 4.2), (43.5, 21, top + 1.3, 3.0)):
    z = G if d < 40 else top; T = Mesh(LEAF); n = 7; hh = h if d < 40 else h - top; T.add([P(d + (.22 if k else .15) * math.cos(6.28 * i / n), x + .2 * math.sin(6.28 * i / n), z + k * hh) for k in (0, 1) for i in range(n)], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], (.16, .11, .07)); T.done()
    for _ in range(7): bush(V, d + R.gauss(0, r * .45), x + R.gauss(0, r * .45), z + hh + R.gauss(.3, r * .22), r * .8, 1500 if d < 40 else 3200, 1)
V.done()

cam = bpy.data.cameras.new('c'); cam.type = 'PANO'; cam.panorama_type = 'EQUIRECTANGULAR'; co = bpy.data.objects.new('c', cam); co.rotation_euler = (math.pi / 2, 0, 0); col.objects.link(co); S.camera = co
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1
S.render.engine = 'CYCLES'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 3; S.render.film_transparent = True; S.render.resolution_x = W; S.render.resolution_y = W // 2; S.render.use_border = True; S.render.border_min_x = 0; S.render.border_max_x = 1; S.render.border_min_y = 0; S.render.border_max_y = .72
S.view_settings.view_transform = 'Raw'; L = S.view_layers[0]; L.use_pass_normal = True; L.use_pass_z = True
S.render.image_settings.media_type = 'MULTI_LAYER_IMAGE'; S.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; S.render.image_settings.color_depth = '16'; S.render.filepath = os.path.join(out, 'kotel.exr'); bpy.ops.render.render(write_still=True)
