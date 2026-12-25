"""The courtyard of Beis Yaazek, modelled and rendered in Blender, once for each hour the court has left.
pip install bpy, then: python art/courtyard.py OUTDIR [frames like 0,3,7] [width] [samples]
The design is imagined. The Mishnah (Rosh Hashanah 2:5) says only that it was a large courtyard where they made great feasts."""
import bpy, math, random, sys, os
out = sys.argv[1]; frames = [int(v) for v in (sys.argv[2] if len(sys.argv) > 2 else '0,1,2,3,4,5,6,7').split(',')]
W = int(sys.argv[3]) if len(sys.argv) > 3 else 1600; SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 96
random.seed(613); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; col = S.collection

def mat(name, rgb, rough=.85, brick=None, noise=.25, bump=.3, scale=3.0, emit=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Emission Color'].default_value = (*rgb, 1); b.inputs['Emission Strength'].default_value = emit; b.inputs['Base Color'].default_value = (*rgb, 1); return m
    tc = n.new('ShaderNodeTexCoord'); nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 9; l.new(tc.outputs['Object'], nz.inputs['Vector'])
    base = n.new('ShaderNodeRGB'); base.outputs[0].default_value = (*rgb, 1); src = base.outputs[0]; h = nz.outputs[0]
    if brick:                                                  # courses of stone: box-mapped through UV
        bk = n.new('ShaderNodeTexBrick'); bk.inputs['Color1'].default_value = (*rgb, 1); bk.inputs['Color2'].default_value = (*[c * .74 for c in rgb], 1); bk.inputs['Mortar'].default_value = (*[c * .4 for c in rgb], 1)
        bk.inputs['Scale'].default_value = 1; bk.inputs['Brick Width'].default_value = brick[0]; bk.inputs['Row Height'].default_value = brick[1]; bk.inputs['Mortar Size'].default_value = .012; bk.inputs['Mortar Smooth'].default_value = .4
        l.new(tc.outputs['UV'], bk.inputs['Vector']); src = bk.outputs['Color']
        mm = n.new('ShaderNodeMath'); mm.operation = 'MULTIPLY_ADD'; l.new(bk.outputs['Fac'], mm.inputs[0]); mm.inputs[1].default_value = -1.2; l.new(nz.outputs[0], mm.inputs[2]); h = mm.outputs[0]
    mr = n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .3; mr.inputs['From Max'].default_value = .7; mr.inputs['To Min'].default_value = 1 - noise; mr.inputs['To Max'].default_value = 1 + noise; l.new(nz.outputs[0], mr.inputs['Value'])
    vm = n.new('ShaderNodeVectorMath'); vm.operation = 'SCALE'; l.new(src, vm.inputs[0]); l.new(mr.outputs[0], vm.inputs['Scale']); l.new(vm.outputs[0], b.inputs['Base Color'])
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .04; l.new(h, bp.inputs['Height']); l.new(bp.outputs[0], b.inputs['Normal']); return m

STONE = mat('stone', (.66, .47, .27), brick=(.95, .42)); FLOOR = mat('floor', (.52, .38, .24), .7, brick=(1.25, .85), noise=.3); TRIM = mat('trim', (.76, .59, .38), .75, noise=.14, bump=.18); PLASTER = mat('plaster', (.58, .42, .26), noise=.2)
WOOD = mat('wood', (.20, .095, .04), .55, noise=.4, scale=7); CLAY = mat('clay', (.52, .19, .075), .7, noise=.2); RUG = mat('rug', (.30, .025, .03), .95, noise=.3, scale=14, bump=.5); LINEN = mat('linen', (.80, .72, .58), .95, noise=.07, scale=9, bump=.2)
BLUE = mat('blue', (.05, .10, .28), .95, noise=.2, scale=9); BARK = mat('bark', (.17, .115, .07), noise=.5, scale=9, bump=1); LEAF = mat('leaf', (.13, .19, .075), .6, noise=.45, scale=2); BREAD = mat('bread', (.62, .33, .11), .8); POM = mat('pom', (.42, .03, .03), .35); DARK = mat('dark', (.05, .035, .025)); FLAME = mat('flame', (1, .42, .10), emit=60); HILL = mat('hill', (.36, .33, .20), noise=.5, scale=.25)

def mesh(name, v, f, m, smooth=False):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new(name, me); col.objects.link(o); me.materials.append(m)
    if smooth: me.shade_smooth()
    return o
def uv(o):                                                     # box mapping in metres, so that courses run level on every face
    me = o.data; u = me.uv_layers.new(name='uv') if not me.uv_layers else me.uv_layers[0]
    for p in me.polygons:
        a = max(range(3), key=lambda i: abs(p.normal[i]))
        for li in p.loop_indices:
            q = o.matrix_world @ me.vertices[me.loops[li].vertex_index].co; u.data[li].uv = ((q.y, q.z), (q.x, q.z), (q.x, q.y))[a]
def box(x0, x1, y0, y1, z0, z1, m, bev=.0):
    o = mesh('box', [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3
    uv(o); return o
def lathe(x, y, z, prof, m, n=28):
    v = [(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n), z + h) for r, h in prof for i in range(n)]
    f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(prof) - 1) for i in range(n)]; return mesh('lathe', v, f, m, True)
def arcade(a0, a1, n, h, spring, thick, place, m=STONE):
    """a wall from a0 to a1 with n round arches; place(along, across, up) puts it in the court"""
    w = (a1 - a0) / n; r = w / 2 - .32; N = 20
    for i in range(n):
        c = a0 + w * (i + .5); arc = [(c - r * math.cos(math.pi * k / N), spring + r * math.sin(math.pi * k / N)) for k in range(N + 1)]
        v, f = [], []
        for d in (0, thick):
            for (p, q) in arc: v += [place(p, d, q), place(p, d, h)]
        L = 2 * (N + 1)
        for k in range(N): a = 2 * k; f += [(a, a + 2, a + 3, a + 1), (L + a, L + a + 1, L + a + 3, L + a + 2), (a, L + a, L + a + 2, a + 2)]
        uv(mesh('arch', v, f, m))
        vv, ff = [], []                                        # a raised moulding round the arch
        for (p, q) in arc: s = 1 + .2 / r; vv += [place(p, -.07, q), place(c + (p - c) * s, -.07, spring + (q - spring) * s), place(c + (p - c) * s, .02, spring + (q - spring) * s)]
        for k in range(N): a = 3 * k; ff += [(a, a + 3, a + 4, a + 1), (a + 1, a + 4, a + 5, a + 2)]
        mesh('mould', vv, ff, TRIM)
    for i in range(n + 1):                                     # piers: a column in front of a block that carries the wall
        c = a0 + w * i; lo, hi = max(a0, c - .32), min(a1, c + .32); v = [place(p, d, q) for p in (lo, hi) for d in (0, thick) for q in (spring, h)]
        uv(mesh('pier', v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m))
        x, y, _ = place(min(max(c, a0 + .3), a1 - .3), thick / 2, 0)
        lathe(x, y, 0, [(.0, 0), (.40, 0), (.40, .16), (.34, .22), (.36, .28), (.27, .36), (.245, spring * .6), (.23, spring - .42), (.27, spring - .38), (.27, spring - .33), (.24, spring - .3), (.38, spring - .1), (.42, spring - .08), (.42, spring)], TRIM)
    v = [place(p, d, q) for p in (a0, a1) for d in (-.14, thick) for q in (h, h + .2)]; mesh('cornice', v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], TRIM)

X, Y = 7.2, 15.5
box(-30, 30, -14, 30, -.3, 0, FLOOR)
arcade(-X, X, 5, 4.7, 2.55, .7, lambda a, d, z: (a, Y + d, z)); arcade(1, Y, 5, 4.7, 2.55, .7, lambda a, d, z: (-X - d, a, z)); arcade(1, Y, 5, 4.7, 2.55, .7, lambda a, d, z: (X + d, a, z))
box(-X - 4, X + 4, Y + 3.6, Y + 4.1, 0, 7.7, PLASTER); box(-X - 4.1, -X - 3.6, -4, Y + 4, 0, 5, PLASTER); box(X + 3.6, X + 4.1, -4, Y + 4, 0, 6.6, PLASTER)
box(-X - 3.7, X + 3.7, Y + .6, Y + 3.7, 4.75, 4.9, PLASTER); box(-X - 3.7, -X - .6, -4, Y + 4, 4.75, 4.9, PLASTER); box(X + .6, X + 3.7, -4, Y + 4, 4.75, 4.9, PLASTER)
# an upper storey to the north, set back, and a parapet
box(-4.6, X + 4, Y + 1.5, Y + 4, 4.9, 7.9, STONE); box(-4.75, X + 4.1, Y + 1.38, Y + 4.1, 7.9, 8.1, TRIM)
for x in (-3.2, -.6, 2.0, 4.6, 7.2): box(x - .38, x + .38, Y + 1.42, Y + 1.6, 5.6, 7.0, DARK); box(x - .52, x + .52, Y + 1.36, Y + 1.5, 5.44, 5.6, TRIM); box(x - .52, x + .52, Y + 1.36, Y + 1.5, 7.0, 7.16, TRIM)
box(-X - .1, X + .1, Y + .05, Y + .3, 4.9, 5.35, STONE)
# the town beyond
for i in range(26): x = random.uniform(-34, 34); y = random.uniform(24, 50); h = random.uniform(4, 9.5); box(x - random.uniform(1.5, 3.5), x + random.uniform(1.5, 3.5), y, y + 4, 0, h + (y - 24) * .10, random.choice([PLASTER, STONE]))
hv = [(x * 8 - 200, 95 + y * 14, (11 + 6 * math.sin(x * .21 + 1) + 3 * math.sin(x * .53)) * math.sin(min(1, y / 5) * math.pi / 2)) for y in range(8) for x in range(51)]; mesh('hill', hv, [(y * 51 + x, y * 51 + x + 1, (y + 1) * 51 + x + 1, (y + 1) * 51 + x) for y in range(7) for x in range(50)], HILL, True)

# the court's place: two steps, three seats, a canopy
box(-3.3, 3.3, 11.4, 15.0, 0, .2, TRIM, .02); box(-2.9, 2.9, 11.9, 15.0, .2, .42, TRIM, .02); box(-1.0, 1.0, 6.4, 11.35, 0, .02, RUG); box(-1.12, 1.12, 6.3, 11.4, 0, .012, BLUE); box(-2.3, 2.3, 12.1, 14.4, .42, .44, RUG)
def seat(x, y, z, big):
    w = .42 if big else .36; h = 1.75 if big else 1.4
    for sx in (-1, 1):
        for yy in (y - .32, y + .32): box(x + sx * w - .045, x + sx * w + .045, yy - .045, yy + .045, z, z + (h if yy > y else .82), WOOD, .012)
        box(x + sx * w - .055, x + sx * w + .055, y - .4, y + .34, z + .80, z + .87, WOOD, .015)
    box(x - w, x + w, y - .36, y + .36, z + .42, z + .5, WOOD, .012); box(x - w + .05, x + w - .05, y - .33, y + .28, z + .5, z + .6, BLUE, .04)
    for k in range(4): box(x - w, x + w, y + .30, y + .34, z + .72 + k * (h - .75) / 4, z + .72 + k * (h - .75) / 4 + (h - .75) / 4 - .05, WOOD, .01)
seat(0, 13.4, .44, True); seat(-1.5, 13.4, .44, False); seat(1.5, 13.4, .44, False)
for sx in (-1, 1):
    for y in (12.0, 14.8): lathe(sx * 2.75, y, .42, [(.06, 0), (.06, 3.0), (.10, 3.05), (.0, 3.2)], WOOD, 12)
n = 24; cv = [(-2.95 + 5.9 * i / n, 11.7 + 3.4 * j / n, 3.42 - .30 * math.sin(math.pi * i / n) * (.5 + .5 * math.sin(math.pi * j / n)) + .25 * j / n) for j in range(n + 1) for i in range(n + 1)]
q = lambda i, j: j * (n + 1) + i
for k, m in ((0, LINEN), (1, RUG)): mesh('canopy', cv, [(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)) for i in range(n) for j in range(n) if (i // 3) % 2 == k], m, True)
for k, m in ((0, LINEN), (1, RUG)):
    v = [(-2.95 + 5.9 * i / n, 11.69, cv[i][2] - d * (.34 + .10 * abs(math.sin(math.pi * i / 3)))) for d in (0, 1) for i in range(n + 1)]; mesh('fringe', v, [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n) if (i // 3) % 2 == k], m)
# two stools for the witnesses
for x in (-.55, .55):
    box(x - .27, x + .27, 8.6, 9.08, .44, .51, WOOD, .015)
    for a in (-.21, .21):
        for b in (8.66, 9.02): box(x + a - .035, x + a + .035, b - .035, b + .035, .02, .45, WOOD, .01)

def jar(x, y, z, s, m=CLAY): lathe(x, y, z, [(r * s, h * s) for r, h in ((0, 0), (.13, 0), (.2, .12), (.3, .35), (.31, .52), (.24, .72), (.11, .84), (.1, .95), (.15, 1.0), (.13, 1.0), (.08, .93), (.08, .8))], m)
def ball(x, y, z, r, m, f=1): lathe(x, y, z, [(r * math.sin(math.pi * k / 10), r * f * (1 - math.cos(math.pi * k / 10))) for k in range(11)], m, 16)
def bowl(x, y, z, r, m): lathe(x, y, z, [(0, .0), (r * .4, .0), (r * .8, r * .25), (r, r * .55), (r * .95, r * .55), (r * .72, r * .28), (0, r * .12)], m)
# the feast, down both sides
for sx in (-1, 1):
    x = sx * 4.5; box(x - .62, x + .62, 3.6, 11.2, .70, .78, WOOD, .02); box(x - .5, x + .5, 3.45, 11.35, .785, .80, LINEN)
    for y in (4.2, 7.4, 10.6): box(x - .45, x + .45, y - .06, y + .06, 0, .7, WOOD, .02)
    for e in (3.45, 11.35): box(x - .5, x + .5, e - .006, e + .006, .42, .80, LINEN)
    for b in (-1.05, 1.05): box(x + b - .19, x + b + .19, 3.8, 11.0, .40, .47, WOOD, .015); [box(x + b - .15, x + b + .15, y - .05, y + .05, 0, .4, WOOD) for y in (4.4, 7.4, 10.4)]
    y = 4.0
    while y < 11:
        k = random.random(); dx = random.uniform(-.12, .12)
        if k < .3: jar(x + dx, y, .8, random.uniform(.34, .46))
        elif k < .6: bowl(x + dx, y, .8, .25, CLAY); [ball(x + dx + .11 * math.cos(a), y + .11 * math.sin(a), .87, .068, POM) for a in (0, 1.3, 2.6, 3.9, 5.2)]
        else: [ball(x + dx + random.uniform(-.13, .13), y + random.uniform(-.13, .13), .8 + .07 * j, .16, BREAD, .32) for j in range(3)]
        for s in (-1, 1): bowl(x + s * .4, y + random.uniform(-.1, .1), .8, .12, random.choice([CLAY, TRIM]))
        y += random.uniform(.5, .72)
for (x, y, s) in ((-6.5, 3.3, 1.15), (-5.95, 2.7, .85), (-6.6, 2.3, .95), (6.55, 3.6, 1.2), (6.1, 2.8, .8), (3.75, 14.6, 1.0), (4.35, 14.85, .8), (-3.8, 14.7, 1.05)): jar(x, y, 0, s)
# an olive tree in a stone ring
tx, ty = 5.2, 13.0; tx = -5.4; lathe(tx, ty, 0, [(1.05, 0), (1.05, .42), (.85, .42), (.85, .3), (0, .33)], TRIM, 40)
def limb(p, d, r, L, depth):
    steps = 6; pts = [p]
    for i in range(steps): d = [d[k] + random.uniform(-.22, .22) for k in range(3)]; q_ = math.sqrt(sum(c * c for c in d)); d = [c / q_ for c in d]; p = [p[k] + d[k] * L / steps for k in range(3)]; pts.append(p)
    v = [(q[0] + r * (1 - .5 * i / steps) * (1 + .18 * math.sin(3 * a + i)) * math.cos(a), q[1] + r * (1 - .5 * i / steps) * (1 + .18 * math.sin(3 * a + i)) * math.sin(a), q[2]) for i, q in enumerate(pts) for a in [2 * math.pi * k / 12 for k in range(12)]]
    mesh('limb', v, [(i * 12 + k, i * 12 + (k + 1) % 12, i * 12 + 12 + (k + 1) % 12, i * 12 + 12 + k) for i in range(steps) for k in range(12)], BARK, True)
    if depth == 0: TIPS.append(pts[-1]); TIPS.append(pts[3]); return
    for i in range(3): a = 2.1 * i + random.random(); limb(pts[-1], [d[0] * .4 + math.cos(a) * .75, d[1] * .4 + math.sin(a) * .75, .62], r * .5, L * .72, depth - 1)
TIPS = []; limb([tx, ty, .3], [.08, 0, 1], .24, 1.7, 2); lv, lf = [], []
for t in TIPS:
    for _ in range(620):
        g = [random.gauss(0, .33) for _ in range(3)]; c = [t[0] + g[0], t[1] + g[1], t[2] + g[2] * .7 + .1]; a, b = random.uniform(0, 6.283), random.uniform(-.7, .7); u = (math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b)); w = (-math.sin(a), math.cos(a), random.uniform(-.6, .6)); i = len(lv)
        lv += [tuple(c[k] - u[k] * .065 for k in range(3)), tuple(c[k] + w[k] * .014 for k in range(3)), tuple(c[k] + u[k] * .065 for k in range(3)), tuple(c[k] - w[k] * .014 for k in range(3))]; lf.append((i, i + 1, i + 2, i + 3))
mesh('leaves', lv, lf, LEAF)
# oil lamps, for the last hour and the night
LAMPS = []
for (x, y, z) in [(-X + .1, 3.9 + 2.9 * i, 2.1) for i in range(4)] + [(X - .1, 3.9 + 2.9 * i, 2.1) for i in range(4)] + [(-4.5, 5.1, .8), (-4.5, 9.2, .8), (4.5, 5.6, .8), (4.5, 9.0, .8), (-3.05, 11.65, .2), (3.05, 11.65, .2), (-2.9, Y + 1.8, 2.6), (0, Y + 1.8, 2.6), (2.9, Y + 1.8, 2.6)]:
    if z == .2: lathe(x, y, z, [(.16, 0), (.05, .06), (.045, 1.1), (.13, 1.16)], WOOD, 14); z = 1.36
    elif z == 2.1: box(min(x, x * 1.02), max(x, x * 1.02), y - .05, y + .05, 2.02, 2.08, WOOD)
    bowl(x, y, z, .10, CLAY); o = mesh('flame', [(x + r * math.cos(a), y + r * math.sin(a), z + .06 + h) for r, h in ((.0, 0), (.021, .03), (.014, .07), (0, .12)) for a in [2 * math.pi * k / 8 for k in range(8)]], [(i * 8 + k, i * 8 + (k + 1) % 8, i * 8 + 8 + (k + 1) % 8, i * 8 + 8 + k) for i in range(3) for k in range(8)], FLAME)
    L = bpy.data.lights.new('lamp', 'POINT'); L.color = (1, .50, .20); L.shadow_soft_size = .05; lo = bpy.data.objects.new('lamp', L); lo.location = (x, y, z + .2); col.objects.link(lo); LAMPS += [(o, lo)]

cam = bpy.data.cameras.new('c'); cam.lens = 25; co = bpy.data.objects.new('c', cam); co.location = (.9, -1.6, 2.7); co.rotation_euler = (math.radians(87.5), 0, math.radians(3.2)); col.objects.link(co); S.camera = co
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; n_ = w.node_tree.nodes; sky = n_.new('ShaderNodeTexSky'); sky.sky_type = 'MULTIPLE_SCATTERING'; sky.sun_disc = True; w.node_tree.links.new(sky.outputs[0], n_['Background'].inputs[0])
S.render.engine = 'CYCLES'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 6; S.cycles.sample_clamp_indirect = 4; S.render.resolution_x = W; S.render.resolution_y = int(W * .625); S.render.image_settings.file_format = 'JPEG'; S.render.image_settings.quality = 82
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.render.use_persistent_data = True
# hours used -> sun height, its bearing round to the west, exposure, lamplight in watts
DAY = [(50, 188, -4.75, 0), (43, 208, -4.65, 0), (34, 224, -4.5, 0), (25, 236, -4.2, 0), (16, 245, -3.7, 0), (8, 252, -3.0, 3), (1.6, 257, -1.6, 7), (-7.5, 262, 1.7, 5)]
for f in frames:
    el, az, ex, lamp = DAY[f]; sky.sun_elevation = math.radians(el); sky.sun_rotation = math.radians(az); S.view_settings.exposure = ex
    for o, lo in LAMPS: o.hide_render = not lamp; lo.hide_render = not lamp; lo.data.energy = lamp * (1 if ex > 0 else 2 ** (-ex) * .5)
    FLAME.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 12 * 2 ** -ex
    S.render.filepath = os.path.join(out, f'court-{f}.jpg'); bpy.ops.render.render(write_still=True)
