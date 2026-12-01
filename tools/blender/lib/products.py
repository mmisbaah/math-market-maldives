"""
The 36 market products, one builder each, all procedural.

Every builder makes its object at roughly unit size standing on z = 0; build.py
normalises and frames it. Shared pieces (a banana-leaf plate, fish, a paper
packet) live at the top so the stalls can reuse them.
"""
import math

import bmesh
import bpy
from mathutils import Vector

import core
from core import mat, box, sphere, ico, cyl, torus, lathe, prism, tube, place, subsurf, displace, bevel, seeded

# ---------------------------------------------------------------------------
# Shared pieces
# ---------------------------------------------------------------------------

LEAF = '#4f8f3a'


def banana_leaf(w=1.6, d=0.9, z=0.0, rot=0):
    """A torn rectangle of banana leaf: the island's plate and wrapping."""
    rng = seeded('leaf', w, d)
    pts = []
    n = 14
    for i in range(n):
        x = -w / 2 + w * i / (n - 1)
        pts.append((x, -d / 2 + rng.uniform(-0.03, 0.03)))
    for i in range(n):
        x = w / 2 - w * i / (n - 1)
        pts.append((x, d / 2 + rng.uniform(-0.04, 0.02)))
    o = prism(pts, depth=0.02, material=mat('leaf', LEAF), loc=(0, 0, z + 0.01), rot=(0, 0, rot), bev=0.004, name='leaf')
    # the midrib
    cyl(0.018, w * 0.98, mat('leaf', '#7fb35a'), loc=(0, 0, z + 0.025), rot=(0, 90, rot), segs=12, bev=0)
    return o


def half_lathe(profile, skin, cut, segs=64, wobble=None, name='half'):
    """A lathed fruit cut in half lengthways, lying on its cut face's edge.

    The axis runs along x; the cut face looks up (+z) and gets the `cut`
    material, the rest the `skin`.
    """
    bm = bmesh.new()
    rings = []
    for (r, z) in profile:
        if r <= 1e-6:
            rings.append([bm.verts.new((z, 0, 0))])
            continue
        ring = []
        for i in range(segs):
            a = 2 * math.pi * i / segs
            k = wobble(a, z) if wobble else 1.0
            ring.append(bm.verts.new((z, r * k * math.cos(a), r * k * math.sin(a))))
        rings.append(ring)
    for ra, rb in zip(rings, rings[1:]):
        if len(ra) == 1 and len(rb) == 1:
            continue
        if len(ra) == 1:
            for i in range(segs):
                bm.faces.new((ra[0], rb[i], rb[(i + 1) % segs]))
        elif len(rb) == 1:
            for i in range(segs):
                bm.faces.new((ra[i], rb[0], ra[(i + 1) % segs]))
        else:
            for i in range(segs):
                bm.faces.new((ra[i], ra[(i + 1) % segs], rb[(i + 1) % segs], rb[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    res = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_outer=True)
    cut_edges = [e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
    new = bmesh.ops.edgeloop_fill(bm, edges=cut_edges) if cut_edges else {'faces': []}
    for f in bm.faces:
        f.material_index = 0
    for f in new['faces']:
        f.material_index = 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = poly.material_index == 0
    o = bpy.data.objects.new(name, me)
    core.link(o)
    me.materials.append(skin)
    me.materials.append(cut)
    return o


def fish(length=1.0, back='#2d4f86', belly='#d8dee6', fin='#2b3f63', stripes=0, z=0.0, loc=(0, 0, 0), rot=0, eye=True, name='fish', tail_fork=0.6):
    """A fish lying on its side: lathed body, forked tail, fins, an eye."""
    L = length
    prof = [(0, 0), (0.06, 0.02), (0.14, 0.1), (0.19, 0.25), (0.2, 0.45), (0.17, 0.65), (0.1, 0.84), (0.045, 0.95), (0.03, 1.0)]
    prof = [(r * L, h * L) for r, h in prof]
    body = lathe(prof, mat('plastic', belly, rough=0.25), segs=40, rot=(0, 90, 0), name=name)
    body.scale = (1, 0.55, 1.0)
    body.location = (-L / 2, 0, 0)
    # the dark back as a second, slightly larger skin over the top half
    back_o = lathe([(r * 1.02, h) for r, h in prof], mat('plastic', back, rough=0.22), segs=40, rot=(0, 90, 0), name=name + '-back')
    back_o.scale = (1, 0.56, 1.0)
    back_o.location = (-L / 2, 0, 0.012 * L)
    me = back_o.data
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0.02 * L), plane_no=(0, 0, -1), clear_outer=True)
    bm.to_mesh(me)
    bm.free()
    parts = [body, back_o]
    tail = prism([(0, 0), (0.22, 0.2 * tail_fork + 0.08), (0.18, 0.0), (0.22, -0.2 * tail_fork - 0.08)], depth=0.025,
                 material=mat('plastic', fin, rough=0.3), loc=(L * 0.48, 0, 0), rot=(90, 0, 0), bev=0.006, scale=(L, L, 1))
    dors = prism([(0, 0), (0.12, 0.13), (0.22, 0.0)], depth=0.02, material=mat('plastic', fin, rough=0.3),
                 loc=(-0.08 * L, 0, 0.17 * L), rot=(90, 0, 0), bev=0.005, scale=(L, L, 1))
    parts += [tail, dors]
    if stripes:
        for i in range(stripes):
            x = -0.15 * L + i * 0.09 * L
            tube([(x - 0.05 * L, -0.105 * L, -0.03 * L), (x + 0.12 * L, -0.105 * L, -0.06 * L)], 0.008 * L, mat('plastic', '#3a4a66'))
    if eye:
        sphere(0.035 * L, mat('plastic', '#f3f3ee', rough=0.1), loc=(-0.36 * L, -0.085 * L, 0.04 * L), segs=16)
        sphere(0.022 * L, mat('plastic', '#101014', rough=0.05), loc=(-0.37 * L, -0.105 * L, 0.04 * L), segs=16)
    return parts


def paper_packet(color='#f1e3c6', w=0.7, h=1.0, d=0.12, label=None):
    """A folded paper packet standing up (seed packets, valhoamas packs)."""
    p = box((w, d, h), mat('paper', color), loc=(0, 0, h / 2), bev=0.02)
    # folded top
    box((w * 1.02, d * 0.6, 0.08), mat('paper', color), loc=(0, 0, h + 0.02), bev=0.015)
    if label:
        box((w * 0.82, 0.01, h * 0.5), mat('paper', label), loc=(0, -d / 2 - 0.004, h * 0.48), bev=0.004)
    return p


# ---------------------------------------------------------------------------
# Island Produce Stall
# ---------------------------------------------------------------------------

def kurumba():
    """King coconut, top sliced open with a straw: the island's welcome drink."""
    wob = lambda a, z: 1 + 0.05 * math.cos(3 * a)
    skin = mat('plastic', '#86b23c', rough=0.32)
    prof = [(0, 0), (0.16, 0.02), (0.32, 0.12), (0.42, 0.32), (0.44, 0.52), (0.41, 0.72), (0.34, 0.88), (0.28, 0.95), (0, 0.97)]
    lathe(prof, skin, segs=72, wobble=wob)
    # orange blush near the base
    lathe([(0, 0.0), (0.17, 0.018), (0.33, 0.1)], mat('plastic', '#d8923a', rough=0.35), segs=72, wobble=wob, loc=(0, 0, 0.004))
    # the cut top: white meat ring and the clear water
    cyl(0.285, 0.03, mat('ceramic', '#f6f1e2'), loc=(0, 0, 0.955), segs=72, bev=0.01)
    cyl(0.19, 0.02, mat('glass', '#e8f3e4'), loc=(0, 0, 0.965), segs=48, bev=0)
    # straw, striped, leaning
    st = cyl(0.028, 0.75, mat('stripes', '#f4f1ea', other='#e0526a', axis='z', count=14, rough=0.4), loc=(0.07, 0.04, 1.25), rot=(12, 14, 0), segs=20, bev=0)
    # a second, whole kurumba behind with its calyx
    lathe(prof, skin, segs=72, wobble=wob, loc=(-0.82, 0.55, 0), rot=(0, 0, 40))
    prism(core.star_points(4, 0.13, 0.06), depth=0.04, material=mat('wood', '#6e4a28'), loc=(-0.82, 0.55, 0.975), bev=0.01)


def falho():
    """Papaya: one whole, one halved showing its flesh and black seeds."""
    wob = lambda a, z: 1 + 0.035 * math.cos(5 * a)
    prof = [(0, 0), (0.12, 0.03), (0.24, 0.15), (0.3, 0.35), (0.31, 0.55), (0.26, 0.8), (0.18, 0.98), (0.1, 1.08), (0.03, 1.12), (0, 1.12)]
    # the whole one lies behind
    skin = mat('dough', '#c9b23a', dark='#5f8f2e', mottle=2.5, bump=0.1, grain=12)
    whole = lathe(prof, skin, segs=64, wobble=wob, loc=(-0.45, 0.5, 0.31), rot=(0, 90, 20))
    # the half in front, cut face up
    half = half_lathe(prof, mat('dough', '#d9a02c', dark='#7aa035', mottle=2.5, bump=0.1, grain=12), mat('flesh', '#f08a2c'), segs=96, wobble=wob)
    half.location = (-0.45, -0.25, 0.3)
    half.rotation_euler = (0, 0, math.radians(-8))
    # seed cavity: a paler ring, then a pile of glossy black seeds
    rng = seeded('papaya-seeds')
    cav = sphere(1.0, mat('flesh', '#f7b25a'), loc=(0.15, -0.27, 0.3), scale=(0.33, 0.13, 0.012), segs=32)
    cav.parent = None
    for i in range(46):
        t = rng.uniform(0.05, 0.75)
        x = -0.45 + 0.2 + t * 0.62 * 0.95
        spread = 0.1 * math.sin(math.pi * (t + 0.1)) + 0.02
        y = -0.25 + rng.uniform(-spread, spread)
        sphere(0.028, mat('glaze', '#141210'), loc=(x + 0.08, y - 0.02, 0.325 + rng.uniform(0, 0.02)), segs=12)


def mango():
    """Local mango: kidney-shaped, green blushing to red-gold."""
    prof = [(0, 0), (0.18, 0.04), (0.3, 0.18), (0.36, 0.4), (0.35, 0.62), (0.28, 0.82), (0.14, 0.96), (0, 1.0)]
    wob = lambda a, z: 1 + 0.12 * math.cos(a) * math.sin(math.pi * z)
    m = lathe(prof, mat('dough', '#e9b23a', dark='#d0553a', mottle=1.6, bump=0.04, grain=20), segs=64, wobble=wob, rot=(0, 80, 0), loc=(-0.5, 0, 0.34))
    m.scale = (1, 0.82, 1)
    cyl(0.025, 0.1, mat('wood', '#5b3a1c'), loc=(-0.52, 0, 0.36), rot=(0, 80, 0), segs=10, bev=0)
    leaf = prism([(0, 0), (0.12, 0.06), (0.32, 0.05), (0.42, 0), (0.32, -0.05), (0.12, -0.06)], 0.015, mat('leaf', '#3f8a35'), loc=(-0.62, 0.02, 0.4), rot=(0, -20, 140), bev=0.004)
    # a second mango, greener, behind
    m2 = lathe(prof, mat('dough', '#a8b83a', dark='#e0a038', mottle=1.6, bump=0.04, grain=20), segs=64, wobble=wob, rot=(0, 75, 150), loc=(0.25, 0.4, 0.33))
    m2.scale = (1, 0.82, 1)


def lime():
    """A pack of limes in a small woven tray."""
    lathe([(0, 0), (0.55, 0), (0.62, 0.14), (0.58, 0.16), (0.5, 0.04), (0, 0.04)], mat('straw', '#c9a46a', scale=22), segs=64)
    rng = seeded('limes')
    spots = [(-0.22, -0.15), (0.2, -0.18), (0.0, 0.18), (-0.25, 0.22), (0.27, 0.2)]
    for i, (x, y) in enumerate(spots):
        s = sphere(0.21, mat('dough', '#7fbf3a', dark='#4f9a2a', mottle=8, bump=0.25, grain=60), loc=(x, y, 0.2 + (0.12 if i == 2 else 0)), scale=(1.15, 1, 1), rot=(0, 0, rng.uniform(0, 180)), segs=32)
    # one cut lime in front
    h = cyl(0.19, 0.12, mat('dough', '#6fb030', dark='#4f9a2a', mottle=8, bump=0.2, grain=60), loc=(0.05, -0.55, 0.06), segs=40, bev=0.03)
    cyl(0.165, 0.02, mat('flesh', '#d8ec8a'), loc=(0.05, -0.55, 0.125), segs=40, bev=0)
    for k in range(8):
        a = 2 * math.pi * k / 8
        prism([(0, 0), (0.14 * math.cos(a - 0.3), 0.14 * math.sin(a - 0.3)), (0.14 * math.cos(a + 0.3), 0.14 * math.sin(a + 0.3))], 0.004,
              mat('flesh', '#eef7c0'), loc=(0.05, -0.55, 0.137), bev=0)


def watermelon():
    """A whole striped watermelon and a fat wedge of red flesh."""
    m = sphere(0.5, mat('stripes', '#2c5f22', other='#5e9a3a', axis='y', count=13, rough=0.35), loc=(-0.15, 0.25, 0.45), scale=(1.25, 0.95, 0.9), rot=(0, 0, 25), segs=64)
    displace(m, 0.015, 0.4)
    # a wedge: a sector of a disc, rind outside, red flesh, black seeds
    R, a0, a1 = 0.62, math.radians(-30), math.radians(30)
    pts = [(0, 0)] + [(R * math.cos(a0 + (a1 - a0) * i / 16), R * math.sin(a0 + (a1 - a0) * i / 16)) for i in range(17)]
    prism(pts, 0.2, mat('flesh', '#e2413f'), loc=(0.18, -0.35, 0.1), rot=(0, 0, 200), bev=0.02)
    pts2 = [(R * 1.07 * math.cos(a0 + (a1 - a0) * i / 16), R * 1.07 * math.sin(a0 + (a1 - a0) * i / 16)) for i in range(17)]
    pts2 += [(R * 0.98 * math.cos(a1 - (a1 - a0) * i / 16), R * 0.98 * math.sin(a1 - (a1 - a0) * i / 16)) for i in range(17)]
    prism(pts2, 0.2, mat('plastic', '#3a7a2a', rough=0.35), loc=(0.18, -0.35, 0.1), rot=(0, 0, 200), bev=0.015)
    pts3 = [(R * 1.0 * math.cos(a0 + (a1 - a0) * i / 16), R * 1.0 * math.sin(a0 + (a1 - a0) * i / 16)) for i in range(17)]
    pts3 += [(R * 0.9 * math.cos(a1 - (a1 - a0) * i / 16), R * 0.9 * math.sin(a1 - (a1 - a0) * i / 16)) for i in range(17)]
    prism(pts3, 0.205, mat('flesh', '#f2efd8'), loc=(0.18, -0.35, 0.1), rot=(0, 0, 200), bev=0.012)
    rng = seeded('wm-seeds')
    ang = math.radians(200)
    for i in range(7):
        r = rng.uniform(0.2, 0.5)
        t = rng.uniform(-0.35, 0.35)
        x, y = r * math.cos(t), r * math.sin(t)
        X = 0.18 + x * math.cos(ang) - y * math.sin(ang)
        Y = -0.35 + x * math.sin(ang) + y * math.cos(ang)
        sphere(0.022, mat('glaze', '#1a1410'), loc=(X, Y, 0.2), scale=(1.5, 1, 0.6), rot=(0, 0, math.degrees(ang + t)), segs=12)


def curryleaves():
    """A bunch of curry leaves (hikandhi) tied with a strip of coir."""
    rng = seeded('curry')
    green = mat('leaf', '#2f7d2c')
    for s in range(5):
        a = math.radians(-40 + s * 20)
        base = Vector((0, -0.45, 0.06))
        tip = base + Vector((math.sin(a) * 0.5, 0.95, 0.08 + 0.05 * s))
        tube([base, (base + tip) / 2 + Vector((0, 0, 0.05)), tip], 0.012, mat('leaf', '#5a7a2c'))
        for k in range(9):
            t = 0.25 + 0.75 * k / 9
            p = base.lerp(tip, t)
            for side in (-1, 1):
                ln = 0.15 - 0.05 * t
                prism([(0, 0), (ln * 0.5, 0.035), (ln, 0), (ln * 0.5, -0.035)], 0.01, green,
                      loc=(p.x, p.y, p.z + 0.01), rot=(rng.uniform(-8, 8), 0, math.degrees(math.pi / 2 + a) + side * 70 + rng.uniform(-6, 6)), bev=0.003)
    torus(0.06, 0.022, mat('straw', '#a87a42', scale=40), loc=(0, -0.33, 0.07), rot=(90, 0, 0))


# ---------------------------------------------------------------------------
# Island Bakery & Hedhikaa
# ---------------------------------------------------------------------------

FRIED = dict(dark='#9a5418', mottle=6, bump=0.45, grain=34)


def gulha():
    """Fish gulha: three golden fried balls on a banana leaf."""
    banana_leaf(1.4, 0.9)
    for i, (x, y) in enumerate([(-0.28, -0.08), (0.24, -0.12), (-0.02, 0.22)]):
        s = sphere(0.24, mat('dough', '#d58c2e', **FRIED), loc=(x, y, 0.24), scale=(1, 1, 0.92), segs=40)
        displace(s, 0.03, 0.25)


def masrooshi():
    """Masrooshi: a round stuffed flatbread, browned in spots, one cut open."""
    d = mat('dough', '#e8c48a', dark='#a2662a', mottle=7, bump=0.3, grain=26)
    lathe([(0, 0), (0.5, 0), (0.56, 0.05), (0.54, 0.12), (0.45, 0.16), (0.25, 0.18), (0, 0.18)], d, segs=72, loc=(-0.2, 0.15, 0))
    # two more stacked behind, and one folded open to show the tuna filling
    for k in range(2):
        lathe([(0, 0), (0.42, 0), (0.47, 0.05), (0.45, 0.11), (0.38, 0.14), (0, 0.15)], d, segs=72, loc=(0.42, 0.42 - 0.02 * k, 0.15 * k))
    half = [(0.46 * math.cos(math.pi * i / 24), 0.46 * math.sin(math.pi * i / 24)) for i in range(25)]
    prism(half, 0.14, d, loc=(0.35, -0.42, 0.07), rot=(0, 0, 200), bev=0.05)
    prism([(x * 0.85, y * 0.85) for x, y in half], 0.145, mat('flesh', '#c9a06a', grain=60), loc=(0.35, -0.44, 0.07), rot=(0, 0, 200), bev=0.01)

def bajiya():
    """Fish bajiya: crisp triangular pastries, crimped at the seams."""
    banana_leaf(1.5, 0.95)
    tri = [(0, 0.34), (-0.3, -0.18), (0.3, -0.18)]
    for i, (x, y, r) in enumerate([(-0.3, -0.05, 10), (0.28, -0.12, -25), (0.0, 0.25, 160)]):
        o = prism(tri, 0.16, mat('dough', '#d99a3a', **FRIED), loc=(x, y, 0.1), rot=(0, 0, r), bev=0.06)
        subsurf(o, 2)
        displace(o, 0.02, 0.15)
        # crimp along one edge
        a = math.radians(r)
        for k in range(6):
            t = (k + 0.5) / 6
            px, py = -0.3 + 0.6 * t, -0.2
            X = x + px * math.cos(a) - py * math.sin(a)
            Y = y + px * math.sin(a) + py * math.cos(a)
            sphere(0.035, mat('dough', '#c9822c', **FRIED), loc=(X, Y, 0.1), scale=(1, 0.6, 0.8), segs=12)


def roshi():
    """Fresh roshi: a stack of five thin flatbreads, the top one folded."""
    d = mat('dough', '#efd6a2', dark='#b98446', mottle=9, bump=0.2, grain=24)
    for i in range(5):
        c = cyl(0.5, 0.035, d, loc=(0.01 * i, -0.01 * i, 0.02 + i * 0.04), segs=64, bev=0.015)
        displace(c, 0.012, 0.3)
    # a folded one on top
    half_pts = [(0.5 * math.cos(math.pi * i / 24), 0.5 * math.sin(math.pi * i / 24)) for i in range(25)]
    prism(half_pts, 0.05, d, loc=(0.05, -0.1, 0.24), rot=(0, 0, -20), bev=0.02)


def bondibaiy():
    """Saagu bondibaiy: sago pudding in a clay cup, pearls and a cardamom pod."""
    lathe([(0, 0), (0.28, 0), (0.33, 0.04), (0.42, 0.42), (0.44, 0.48), (0.4, 0.48), (0.3, 0.08), (0, 0.08)], mat('ceramic', '#b9633a'), segs=72)
    cyl(0.405, 0.02, mat('flesh', '#f1d6c0', rough=0.25), loc=(0, 0, 0.44), segs=72, bev=0)
    rng = seeded('sago')
    for i in range(70):
        r = 0.37 * math.sqrt(rng.random())
        a = rng.uniform(0, 2 * math.pi)
        sphere(0.03, mat('glass', '#f6ebe0'), loc=(r * math.cos(a), r * math.sin(a), 0.455), segs=10)
    # a spoon resting in it
    lathe([(0, 0), (0.08, 0.0), (0.09, 0.02), (0, 0.025)], mat('metal', '#c8ccd2'), segs=24, loc=(0.1, -0.05, 0.47), rot=(0, 0, 0))
    cyl(0.02, 0.6, mat('metal', '#c8ccd2'), loc=(0.32, -0.18, 0.6), rot=(0, 62, -30), segs=12, bev=0)


def cupcake():
    """Coconut cupcake: pleated paper case, white frosting, toasted coconut."""
    wob = lambda a, z: 1 + 0.03 * math.cos(24 * a)
    lathe([(0, 0), (0.3, 0), (0.4, 0.42), (0.36, 0.42), (0.27, 0.04), (0, 0.04)], mat('paper', '#e46d8c'), segs=96, wobble=wob)
    lathe([(0, 0.4), (0.42, 0.4), (0.44, 0.48), (0.4, 0.56), (0, 0.56)], mat('dough', '#d39a52', dark='#9a5f2a', mottle=6), segs=64)
    # frosting swirl
    pts = []
    for i in range(60):
        t = i / 59
        a = t * 4.5 * math.pi
        r = 0.36 * (1 - t) + 0.04
        pts.append((r * math.cos(a), r * math.sin(a), 0.58 + 0.38 * t))
    tube(pts, 0.11, mat('glaze', '#fbf6ee'), taper=[1 - 0.6 * (i / 59) for i in range(60)])
    rng = seeded('coconut-flakes')
    for i in range(40):
        a = rng.uniform(0, 2 * math.pi)
        t = rng.uniform(0, 0.9)
        r = (0.36 * (1 - t) + 0.04) + 0.1
        box((0.06, 0.02, 0.01), mat('paper', '#f6e9d0' if i % 3 else '#d9a35a'), loc=(r * math.cos(a), r * math.sin(a), 0.6 + 0.36 * t), rot=(rng.uniform(0, 90), rng.uniform(0, 90), 0), bev=0)
    sphere(0.06, mat('glaze', '#d9263a'), loc=(0, 0, 1.0), segs=20)


# ---------------------------------------------------------------------------
# Island Agriculture & Seeds
# ---------------------------------------------------------------------------

TERRACOTTA = '#bf6a3c'


def _pot(r=0.36, h=0.5, loc=(0, 0, 0), color=TERRACOTTA):
    x, y, z = loc
    lathe([(0, 0), (r * 0.7, 0), (r, h * 0.85), (r * 1.12, h * 0.88), (r * 1.12, h), (r * 0.95, h), (r * 0.92, h * 0.9), (0, h * 0.9)],
          mat('ceramic', color), segs=64, loc=loc)
    cyl(r * 0.92, 0.03, mat('soil', '#5a3c24'), loc=(x, y, z + h * 0.88), segs=48, bev=0)


def mirus():
    """Githeyo mirus: a chilli plant in a pot, hung with red and green chillies."""
    _pot()
    rng = seeded('mirus')
    green = mat('leaf', '#3d8a34')
    tips = []
    for b in range(6):
        a = 2 * math.pi * b / 6 + rng.uniform(-0.3, 0.3)
        top = Vector((0.28 * math.cos(a), 0.28 * math.sin(a), 0.95 + rng.uniform(-0.08, 0.1)))
        tube([(0, 0, 0.45), (0.1 * math.cos(a), 0.1 * math.sin(a), 0.7), top], 0.018, mat('leaf', '#5f7f2a'))
        tips.append(top)
        for k in range(4):
            p = Vector((0, 0, 0.45)).lerp(top, 0.45 + 0.17 * k)
            prism([(0, 0), (0.08, 0.04), (0.2, 0.0), (0.08, -0.04)], 0.012, green, loc=p, rot=(rng.uniform(-20, 20), rng.uniform(-30, 10), math.degrees(a) + rng.uniform(-50, 50)), bev=0.004)
    for i, t in enumerate(tips + tips[:3]):
        a = rng.uniform(0, 2 * math.pi)
        p = t + Vector((0.06 * math.cos(a), 0.06 * math.sin(a), -0.05))
        col = '#d8262a' if i % 3 else '#4f9a2a'
        o = lathe([(0, 0), (0.03, 0.03), (0.035, 0.1), (0.02, 0.18), (0, 0.2)], mat('glaze', col), segs=16, loc=p, rot=(180 + rng.uniform(-25, 25), rng.uniform(-25, 25), 0))


def papayaseed():
    """A paper seed packet with a papaya on its face, a few seeds spilled out."""
    paper_packet('#f6e7c4', 0.72, 1.0, 0.1, label='#9fd18a')
    # papaya picture: a small half papaya as relief on the label
    sphere(0.16, mat('flesh', '#f08a2c'), loc=(0, -0.07, 0.5), scale=(0.7, 0.15, 1.1), segs=24)
    sphere(0.08, mat('glaze', '#1d1a16'), loc=(0, -0.09, 0.47), scale=(0.6, 0.2, 1.2), segs=16)
    box((0.5, 0.012, 0.08), mat('paper', '#3d8a34'), loc=(0, -0.06, 0.86), bev=0.003)
    rng = seeded('ps')
    for i in range(9):
        sphere(0.03, mat('glaze', '#191612'), loc=(0.3 + rng.uniform(-0.15, 0.25), -0.35 + rng.uniform(-0.15, 0.15), 0.03), segs=12)


def can():
    """A green metal watering can with a long spout and a rose."""
    m = mat('metal', '#3f9a62', rough=0.35)
    lathe([(0, 0), (0.36, 0), (0.38, 0.05), (0.36, 0.62), (0.3, 0.68), (0.12, 0.7), (0, 0.7)], m, segs=64)
    tube([(0.3, 0, 0.15), (0.6, 0, 0.45), (0.85, 0, 0.78)], 0.045, m)
    lathe([(0, 0), (0.06, 0.0), (0.11, 0.08), (0.11, 0.1), (0, 0.1)], mat('metal', '#d0b45a', rough=0.3), segs=32, loc=(0.86, 0, 0.78), rot=(0, 55, 0))
    tube([(-0.32, 0, 0.12), (-0.55, 0, 0.45), (-0.38, 0, 0.75), (-0.05, 0, 0.82), (0.15, 0, 0.7)], 0.04, m)


def pot():
    """A plain terracotta pot with a saucer."""
    _pot(0.42, 0.62)
    lathe([(0, 0), (0.42, 0), (0.48, 0.06), (0.45, 0.07), (0, 0.03)], mat('ceramic', '#b05f34'), segs=64, loc=(0, 0, -0.06))
    # a band of white wash, as island pots often have
    torus(0.43, 0.025, mat('ceramic', '#f1e6d4'), loc=(0, 0, 0.46))


def fertilizer():
    """A sack of island fertiliser, tied at the neck, a leaf printed on it."""
    s = lathe([(0, 0), (0.38, 0), (0.44, 0.15), (0.42, 0.6), (0.3, 0.78), (0.12, 0.84), (0.14, 0.95), (0.05, 1.0), (0, 1.0)],
              mat('straw', '#b8955a', scale=40), segs=48, wobble=lambda a, z: 1 + 0.04 * math.cos(2 * a) + 0.02 * math.sin(5 * a))
    s.scale = (1.15, 0.72, 0.85)
    cyl(0.44, 0.16, mat('cloth', '#3f8a35'), loc=(0, 0, 0.36), segs=48, bev=0.02).scale = (1.17, 0.74, 1)
    torus(0.13, 0.025, mat('straw', '#8a6a3a', scale=40), loc=(0, 0, 0.71), scale=(1.15, 0.72, 0.85))
    prism([(0, 0), (0.1, 0.1), (0.28, 0.12), (0.4, 0), (0.28, -0.12), (0.1, -0.1)], 0.01, mat('leaf', '#3d8a34'), loc=(-0.14, -0.31, 0.42), rot=(90, 30, 0), bev=0.003)
    rng = seeded('fert')
    for i in range(10):
        sphere(0.025, mat('soil', '#5b4632'), loc=(0.4 + rng.uniform(0, 0.25), -0.25 + rng.uniform(-0.15, 0.15), 0.02), segs=10)


def sapling():
    """A coconut sapling: a sprouting nut with fresh fronds."""
    lathe([(0, 0), (0.25, 0.02), (0.42, 0.15), (0.46, 0.32), (0.4, 0.48), (0.25, 0.58), (0, 0.62)], mat('straw', '#8a5a2c', scale=10), segs=48, rot=(0, 75, 0), loc=(-0.2, 0, 0.36))
    green = mat('leaf', '#4a9a3a')
    for i, (a, l, tilt) in enumerate([(0, 1.05, 18), (110, 0.9, 30), (220, 0.95, 26), (300, 0.75, 40)]):
        base = Vector((0.15, 0, 0.55))
        ang = math.radians(a)
        d = Vector((math.cos(ang) * math.sin(math.radians(tilt)), math.sin(ang) * math.sin(math.radians(tilt)), math.cos(math.radians(tilt))))
        tip = base + d * l
        tube([base, base + d * l * 0.5 + Vector((0, 0, 0.05)), tip], 0.018, mat('leaf', '#6a9a3a'))
        for k in range(8):
            p = base.lerp(tip, 0.25 + 0.7 * k / 8)
            for side in (-1, 1):
                prism([(0, 0), (0.1, 0.03), (0.28, 0), (0.1, -0.03)], 0.01, green, loc=p,
                      rot=(0, 30 - math.degrees(math.atan2(d.z, 0.5)), a + side * 75), bev=0.003)


# ---------------------------------------------------------------------------
# Island Crafts & Toys
# ---------------------------------------------------------------------------

def dhoni():
    """A wooden dhoni: curved hull with the tall prow, a mast and a lateen sail."""
    hull_c = mat('wood', '#a86a35')
    pts = []
    n = 24
    for i in range(n + 1):
        t = i / n
        x = -0.9 + 1.8 * t
        pts.append((x, 0.08 + 0.25 * (2 * t - 1) ** 6 + (0.25 * t ** 8)))
    pts += [(0.85, -0.12), (-0.75, -0.18)]
    hull = prism(pts, 0.42, hull_c, rot=(90, 0, 0), loc=(0, 0, 0.3), bev=0.05)
    hull.scale = (1, 1, 1)
    subsurf(hull, 1)
    # painted stripe and the deck
    box((1.55, 0.44, 0.03), mat('wood', '#7a4a25'), loc=(0, 0, 0.38), bev=0.01)
    box((1.6, 0.43, 0.05), mat('plastic', '#f1e9d8', rough=0.5), loc=(-0.02, 0, 0.3), bev=0.01)
    # the dhoni's high curved prow
    tube([(0.85, 0, 0.36), (1.0, 0, 0.6), (0.92, 0, 0.88)], 0.04, hull_c)
    cyl(0.025, 1.4, mat('wood', '#6e4a28'), loc=(0.0, 0, 1.05), segs=12, bev=0)
    sail = prism([(0, 0), (0.9, 0.05), (0.15, 1.05)], 0.012, mat('cloth', '#f4ede0'), loc=(-0.45, 0.02, 0.48), rot=(90, 0, 0), bev=0.004)
    tube([(-0.5, 0.03, 1.5), (0.5, 0.03, 0.5)], 0.015, mat('wood', '#6e4a28'))


def blocks():
    """Coconut-shell blocks: little stacked cubes with shell-brown faces and numbers."""
    shell = mat('wood', '#7a4e2c')
    spots = [(-0.3, -0.2, 0, 8), (0.25, -0.22, 0, -12), (0.0, 0.25, 0, 25), (-0.02, -0.02, 1, 5)]
    for i, (x, y, layer, r) in enumerate(spots):
        z = 0.2 + layer * 0.4
        box((0.4, 0.4, 0.4), shell, loc=(x, y, z), rot=(0, 0, r), bev=0.06)
        core.text3d(str(i + 1), 0.24, 0.02, mat('plastic', ['#f2c14e', '#ef6f5e', '#5fb7d4', '#8fcf6a'][i]), loc=(x, y - 0.0, z + 0.205), rot=(0, 0, r), bev=0.004)


def puzzle():
    """A coral-reef jigsaw: a few chunky pieces in reef colours, one lifted."""
    cols = ['#ef7a5e', '#5fb7d4', '#f2c14e', '#8fcf6a']
    base = [(0, 0), (0.18, 0), (0.18, 0.06), (0.24, 0.1), (0.18, 0.14), (0.18, 0.2), (0.12, 0.2), (0.1, 0.26), (0.06, 0.2), (0, 0.2)]
    base = [(x * 2.4, y * 2.4) for x, y in base]
    for i, (x, y, r, z) in enumerate([(-0.5, -0.4, 0, 0), (0.0, -0.4, 0, 0), (-0.5, 0.1, 0, 0), (0.15, 0.15, 25, 0.12)]):
        prism(base, 0.1, mat('plastic', cols[i], rough=0.4), loc=(x, y, 0.05 + z), rot=(0, 8 if z else 0, r), bev=0.02)
        # a tiny coral/fish relief on each
        sphere(0.06, mat('plastic', '#fdf4e4', rough=0.4), loc=(x + 0.2, y + 0.24, 0.11 + z), scale=(1.5, 1, 0.4), segs=16)


def top():
    """A wooden spinning top with painted bands, a string beside it."""
    lathe([(0, 0), (0.05, 0.05), (0.35, 0.38), (0.42, 0.5), (0.4, 0.58), (0.12, 0.66), (0.06, 0.66), (0.05, 0.85), (0, 0.86)],
          mat('stripes', '#d8b27a', other='#d8423a', axis='z', count=9, rough=0.45), segs=64, rot=(0, 18, 0), loc=(0, 0, 0.0))
    cyl(0.012, 0.08, mat('metal', '#bfc4ca'), loc=(0, 0, 0.0), segs=8, bev=0)
    pts = [(0.4 + 0.25 * math.cos(t * 6), -0.35 + 0.25 * math.sin(t * 6), 0.02) for t in [i / 20 for i in range(21)]]
    tube(pts, 0.015, mat('cloth', '#f2ede0'))


def bear():
    """A plush sea turtle: soft shell with patches, stubby flippers, a smile."""
    plush = mat('cloth', '#5fae7a')
    shell = sphere(0.5, mat('cloth', '#3f8a5a'), loc=(0, 0, 0.3), scale=(1.15, 1, 0.55), segs=48)
    rng = seeded('turtle')
    for i in range(7):
        a = 2 * math.pi * i / 6
        r = 0 if i == 6 else 0.3
        sphere(0.13, mat('cloth', '#9ad08a'), loc=(r * math.cos(a) * 1.1, r * math.sin(a), 0.53 - (0.05 if r else -0.02)), scale=(1, 1, 0.3), segs=20)
    sphere(0.22, plush, loc=(0.62, 0, 0.32), segs=32)
    for side in (-1, 1):
        sphere(0.045, mat('plastic', '#121214', rough=0.1), loc=(0.78, side * 0.1, 0.4), segs=16)
        sphere(0.2, plush, loc=(0.35, side * 0.5, 0.12), scale=(1.3, 0.55, 0.3), rot=(0, 0, side * 30), segs=24)
        sphere(0.14, plush, loc=(-0.4, side * 0.38, 0.1), scale=(1.2, 0.55, 0.3), rot=(0, 0, -side * 30), segs=24)
    torus(0.06, 0.012, mat('plastic', '#2a1e1a'), loc=(0.82, 0, 0.3), rot=(90, 0, 90), scale=(1, 1, 0.5))


def shellcraft():
    """Cowrie-shell craft: glossy cowries strung in a ring with a coir knot."""
    rng = seeded('cowrie')
    n = 12
    for i in range(n):
        a = 2 * math.pi * i / n
        x, y = 0.55 * math.cos(a), 0.55 * math.sin(a)
        s = sphere(0.12, mat('glaze', ['#f3e7cf', '#e8c99a', '#f6efe2'][i % 3]), loc=(x, y, 0.08), scale=(1.4, 1, 0.75), rot=(0, 0, math.degrees(a) + 90), segs=24)
        # the cowrie's toothed slit
        box((0.22, 0.012, 0.02), mat('plastic', '#8a6a4a'), loc=(x, y, 0.165), rot=(0, 0, math.degrees(a) + 90), bev=0.004)
    torus(0.55, 0.012, mat('straw', '#a87a42', scale=40), loc=(0, 0, 0.08))
    sphere(0.16, mat('glaze', '#f1d8b8'), loc=(0, 0, 0.12), scale=(1.4, 1, 0.8), segs=32)
    tube([(0.55, 0, 0.08), (0.8, -0.1, 0.03), (0.95, 0.05, 0.02)], 0.02, mat('straw', '#a87a42', scale=40))


# ---------------------------------------------------------------------------
# Ocean & Fishery Supply
# ---------------------------------------------------------------------------

def roanu():
    """Coir rope (roanu): a thick coil of twisted coconut fibre."""
    c = mat('straw', '#a8743a', scale=30)
    pts = []
    for i in range(160):
        t = i / 159
        a = t * 2 * math.pi * 3.2
        r = 0.5 - 0.0 * t
        pts.append((r * math.cos(a), r * math.sin(a), 0.07 + 0.11 * (i // 50)))
    tube(pts, 0.065, c)
    tube([(0.5, 0, 0.4), (0.75, -0.2, 0.2), (0.95, -0.35, 0.06)], 0.065, c)
    torus(0.07, 0.03, c, loc=(0.97, -0.36, 0.06), rot=(90, 0, 30))


def tuna():
    """Skipjack (kalhubila): dark blue back, silver belly with its dark stripes."""
    fish(1.6, back='#24406e', belly='#d6dbe3', fin='#22324e', stripes=4)


def yellowfin():
    """A yellowfin chunk: a block of deep red loin with a strip of skin."""
    banana_leaf(1.4, 0.95)
    o = box((0.8, 0.5, 0.36), mat('flesh', '#a8202a', grain=18), loc=(0, 0, 0.2), rot=(0, 0, 12), bev=0.12)
    subsurf(o, 2)
    displace(o, 0.04, 0.3)
    # the pale bands of the muscle across the cut face
    for k in range(4):
        tube([(-0.32 + 0.2 * k, -0.27, 0.06), (-0.28 + 0.2 * k, -0.27, 0.22), (-0.34 + 0.2 * k, -0.25, 0.36)], 0.012, mat('flesh', '#d86a6a'))

def reel():
    """A fishing line reel: spool of blue line, handle and foot."""
    m = mat('metal', '#c4c9cf', rough=0.3)
    cyl(0.5, 0.1, m, loc=(0, -0.22, 0.6), rot=(90, 0, 0), segs=64, bev=0.02)
    cyl(0.5, 0.1, m, loc=(0, 0.22, 0.6), rot=(90, 0, 0), segs=64, bev=0.02)
    cyl(0.4, 0.36, mat('plastic', '#3a8ad6', rough=0.3), loc=(0, 0, 0.6), rot=(90, 0, 0), segs=64, bev=0.01)
    tube([(0, -0.28, 0.6), (0.2, -0.32, 0.75), (0.35, -0.34, 0.95)], 0.03, m)
    cyl(0.07, 0.18, mat('plastic', '#2a2a2e', rough=0.4), loc=(0.37, -0.42, 0.97), rot=(90, 0, 0), segs=24, bev=0.01)
    box((0.7, 0.18, 0.06), m, loc=(0, 0, 0.03), bev=0.02)
    box((0.08, 0.1, 0.2), m, loc=(0, 0, 0.14), bev=0.02)


def compass():
    """A brass compass: domed glass, a red and white needle."""
    b = mat('metal', '#c9a24a', rough=0.25)
    lathe([(0, 0), (0.55, 0), (0.6, 0.05), (0.6, 0.2), (0.55, 0.24), (0, 0.22)], b, segs=96)
    cyl(0.5, 0.02, mat('ceramic', '#f4efe2'), loc=(0, 0, 0.21), segs=96, bev=0)
    for k in range(4):
        box((0.04, 0.14, 0.01), mat('plastic', '#2a2a2e'), loc=(0.38 * math.cos(k * math.pi / 2), 0.38 * math.sin(k * math.pi / 2), 0.225), rot=(0, 0, k * 90 + 90), bev=0)
    prism([(0, 0.36), (0.06, 0), (0, -0.04), (-0.06, 0)], 0.02, mat('glaze', '#d8262a'), loc=(0, 0, 0.24), rot=(0, 0, -30), bev=0.004)
    prism([(0, -0.36), (0.06, 0), (0, 0.04), (-0.06, 0)], 0.02, mat('glaze', '#f4f4f0'), loc=(0, 0, 0.24), rot=(0, 0, -30), bev=0.004)
    sphere(0.5, mat('glass', '#eef6ff'), loc=(0, 0, 0.18), scale=(1, 1, 0.22), segs=48)
    torus(0.1, 0.035, b, loc=(0, 0.6, 0.12), rot=(90, 0, 0))


def hat():
    """A fisherman's sun hat: a wide woven brim and a band."""
    s = mat('straw', '#e0c07a', scale=18)
    lathe([(0, 0.36), (0.3, 0.36), (0.36, 0.1), (0.75, 0.04), (0.82, 0.0), (0.8, -0.02), (0.36, 0.06), (0.28, 0.32), (0, 0.32)], s, segs=96,
          wobble=lambda a, z: 1 + 0.02 * math.cos(3 * a))
    torus(0.345, 0.04, mat('cloth', '#2f5f8f'), loc=(0, 0, 0.14), scale=(1, 1, 1.4))


# ---------------------------------------------------------------------------
# Masveringe Fish Market
# ---------------------------------------------------------------------------

def tunaloin():
    """Tuna loin cut: two thick ruby steaks on a banana leaf, a lime wedge."""
    banana_leaf(1.5, 1.0)
    for i, (x, y, r) in enumerate([(-0.25, -0.05, 10), (0.3, 0.12, -14)]):
        pts = [(0.38 * math.cos(a) * (1 + 0.15 * math.cos(2 * a)), 0.26 * math.sin(a)) for a in [2 * math.pi * k / 40 for k in range(40)]]
        prism(pts, 0.16, mat('flesh', '#c22a34', grain=20), loc=(x, y, 0.1), rot=(0, 0, r), bev=0.04)
        # the darker blood line and the pale ring of fat
        prism([(p[0] * 0.25, p[1] * 0.6) for p in pts], 0.165, mat('flesh', '#7a1820'), loc=(x + 0.03, y, 0.1), rot=(0, 0, r), bev=0.01)
    cyl(0.12, 0.06, mat('flesh', '#d8ec8a'), loc=(0.45, -0.32, 0.05), segs=32, bev=0.02)


def reeffish():
    """A red reef fish (a snapper), bright and fresh, on crushed ice."""
    rng = seeded('ice')
    for i in range(26):
        ico(0.08, mat('glass', '#e8f6ff'), loc=(rng.uniform(-0.8, 0.8), rng.uniform(-0.35, 0.35), 0.04), rot=(rng.uniform(0, 90), rng.uniform(0, 90), 0), sub=1, smooth=False)
    parts = fish(1.6, back='#c8343a', belly='#f2a08a', fin='#d84a3a', stripes=0, tail_fork=0.35)
    for p in parts:
        p.location.z += 0.2


def valhoamas():
    """Valhoamas: dark smoked tuna pieces, tied in a banana-leaf parcel."""
    banana_leaf(1.4, 1.0)
    rng = seeded('valhoa')
    for i in range(5):
        o = box((0.36, 0.18, 0.16), mat('dough', '#5a2e18', dark='#2a140a', mottle=8, bump=0.5, grain=30), loc=(-0.3 + 0.15 * i, rng.uniform(-0.25, 0.2), 0.1 + 0.03 * (i % 2)), rot=(rng.uniform(-8, 8), 0, rng.uniform(-40, 40)), bev=0.05)
        displace(o, 0.02, 0.1)
    # a folded leaf parcel behind, tied with coir
    p = box((0.7, 0.45, 0.3), mat('leaf', '#5f8f3a'), loc=(0.15, 0.45, 0.16), rot=(0, 0, -8), bev=0.08)
    torus(0.27, 0.02, mat('straw', '#a87a42', scale=40), loc=(0.15, 0.45, 0.16), rot=(0, 90, -8), scale=(1, 0.8, 0.6))


def lobster():
    """A spiny lobster: segmented tail, long antennae, orange-red with spines."""
    shell = mat('glaze', '#d8502e')
    dark = mat('glaze', '#9a2e1c')
    # carapace
    sphere(0.32, shell, loc=(0.35, 0, 0.25), scale=(1.4, 0.95, 0.75), segs=40)
    # tail segments
    for k in range(5):
        cyl(0.26 - 0.03 * k, 0.16, shell if k % 2 == 0 else dark, loc=(-0.12 - 0.15 * k, 0, 0.22 - 0.02 * k), rot=(0, 90, 0), segs=32, bev=0.04)
    fan = prism([(0, 0), (-0.25, 0.25), (-0.3, 0), (-0.25, -0.25)], 0.04, dark, loc=(-0.85, 0, 0.13), bev=0.02)
    # antennae
    for side in (-1, 1):
        tube([(0.75, side * 0.12, 0.35), (1.2, side * 0.35, 0.55), (1.7, side * 0.55, 0.3)], 0.025, dark, taper=[1, 0.6, 0.2])
        for k in range(4):
            tube([(0.3 - 0.13 * k, side * 0.22, 0.15), (0.32 - 0.13 * k, side * 0.48, 0.05), (0.26 - 0.13 * k, side * 0.62, 0.0)], 0.022, dark)
        sphere(0.05, mat('plastic', '#121214', rough=0.1), loc=(0.72, side * 0.12, 0.42), segs=16)
    rng = seeded('spines')
    for i in range(14):
        a = rng.uniform(-1.2, 1.2)
        lathe([(0, 0), (0.025, 0), (0, 0.09)], dark, segs=8, loc=(0.25 + rng.uniform(-0.2, 0.3), 0.3 * math.sin(a), 0.25 + 0.2 * math.cos(a)), rot=(math.degrees(-a) * 0.8, 0, 0))


def icebox():
    """An ice box: white body, blue lid and handle, a fish tail peeping out."""
    box((1.2, 0.75, 0.7), mat('plastic', '#f4f6f8', rough=0.35), loc=(0, 0, 0.35), bev=0.08)
    box((1.26, 0.8, 0.16), mat('plastic', '#2f7fc8', rough=0.3), loc=(0, 0, 0.77), rot=(0, -6, 0), bev=0.06)
    box((0.5, 0.12, 0.08), mat('plastic', '#25649c', rough=0.3), loc=(0, 0, 0.88), rot=(0, -6, 0), bev=0.03)
    box((1.22, 0.02, 0.1), mat('plastic', '#2f7fc8', rough=0.3), loc=(0, -0.38, 0.25), bev=0.01)
    prism([(0, 0), (0.2, 0.18), (0.16, 0.0), (0.2, -0.18)], 0.025, mat('plastic', '#24406e'), loc=(0.55, 0, 0.82), rot=(90, -25, 0), bev=0.006)


def rod():
    """A fishing rod: cork grip, reel seat, line guides, a float on the line."""
    tube([(-0.95, 0, 0.12), (0.0, 0, 0.55), (0.9, 0, 0.95)], 0.025, mat('plastic', '#2a2a30', rough=0.25), taper=[1.4, 0.9, 0.35])
    cyl(0.055, 0.45, mat('straw', '#c99a62', scale=50), loc=(-0.78, 0, 0.2), rot=(0, 66, 0), segs=24, bev=0.01)
    cyl(0.12, 0.08, mat('metal', '#c4c9cf'), loc=(-0.5, 0.0, 0.25), rot=(90, 0, 0), segs=32, bev=0.01)
    for k in range(4):
        t = 0.25 + 0.2 * k
        x = -0.95 + 1.85 * t
        torus(0.03, 0.006, mat('metal', '#c4c9cf'), loc=(x, 0, 0.12 + 0.83 * t - 0.04), rot=(0, 90, 0))
    tube([(0.9, 0, 0.95), (0.95, 0, 0.55), (0.98, 0, 0.25)], 0.004, mat('plastic', '#eef2f6'))
    sphere(0.06, mat('glaze', '#e83a2e'), loc=(0.98, 0, 0.22), scale=(1, 1, 1.3), segs=20)
    sphere(0.045, mat('glaze', '#f6f4ee'), loc=(0.98, 0, 0.3), segs=20)


PRODUCTS = {
    'kurumba': kurumba, 'papaya': falho, 'mango': mango, 'lime': lime, 'watermelon': watermelon, 'curryleaves': curryleaves,
    'gulha': gulha, 'masrooshi': masrooshi, 'bajiya': bajiya, 'roshi': roshi, 'bondibaiy': bondibaiy, 'cupcake': cupcake,
    'mirus': mirus, 'papayaseed': papayaseed, 'can': can, 'pot': pot, 'fertilizer': fertilizer, 'sapling': sapling,
    'dhoni': dhoni, 'blocks': blocks, 'puzzle': puzzle, 'top': top, 'bear': bear, 'shellcraft': shellcraft,
    'roanu': roanu, 'tuna': tuna, 'yellowfin': yellowfin, 'reel': reel, 'compass': compass, 'hat': hat,
    'tunaloin': tunaloin, 'reeffish': reeffish, 'valhoamas': valhoamas, 'lobster': lobster, 'icebox': icebox, 'rod': rod,
}


def build(pid):
    PRODUCTS[pid]()
