"""
Market stalls and the upgrade layers that sit on them.

Every stall shares one structure (counter, posts, thatched cadjan roof) and one
locked camera, so an upgrade rendered once lines up with all six stalls. When an
upgrade layer is rendered, the structure is still in the scene as a holdout: it
hides the parts of the upgrade that would be behind it and renders as
transparent, so the layer composites over any stall exactly.
"""
import math

import bpy
from mathutils import Vector

import core
from core import mat, box, sphere, cyl, torus, lathe, prism, tube, seeded, subsurf

# stall colour accents, one per shop
ACCENT = {
    'fruit': '#3f9a5a', 'bakery': '#d98a2e', 'garden': '#4f8a3a', 'toy': '#d8506a', 'ocean': '#2f7fb8', 'fish': '#2a6f9a',
}

W, D, H = 3.2, 1.1, 1.0       # counter
POST_H = 2.7
ROOF_Z = POST_H

# The locked camera every stall and layer is rendered from.
STALL_SIZE = (1024, 768)
STALL_FRAME = (Vector((0.0, -0.3, 1.85)), 5.3, 0.0)
STALL_VIEW = dict(elev=16, azim=-22)


def group_from(fn, size, loc=(0, 0, 0), rot=0.0):
    """Run a builder, then shrink what it made to `size` (largest side) at `loc`."""
    before = set(bpy.data.objects)
    fn()
    bpy.context.view_layer.update()
    made = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in made if o.type in {'MESH', 'CURVE', 'FONT'}]
    root = bpy.data.objects.new('grp', None)
    core.link(root)
    for o in made:
        if o.parent is None:
            o.parent = root
    lo, hi = core.bounds(meshes)
    k = size / max(hi - lo)
    c = (lo + hi) / 2
    root.scale = (k, k, k)
    root.rotation_euler = (0, 0, math.radians(rot))
    # rotate the centre offset with the group
    cx, cy = c.x * k, c.y * k
    a = math.radians(rot)
    rx, ry = cx * math.cos(a) - cy * math.sin(a), cx * math.sin(a) + cy * math.cos(a)
    root.location = (loc[0] - rx, loc[1] - ry, loc[2] - lo.z * k)
    bpy.context.view_layer.update()
    return root, made


def structure(accent='#3f9a5a'):
    """The shared stall: returns its objects, for use as a holdout in layers."""
    made = []
    wood = mat('wood', '#9a6a3a')
    dark = mat('wood', '#6e4626')
    # counter: wooden top, painted front panel with planks
    made.append(box((W, D, 0.12), wood, loc=(0, 0, H - 0.06), bev=0.03))
    made.append(box((W - 0.1, D - 0.15, H - 0.12), dark, loc=(0, 0.05, (H - 0.12) / 2), bev=0.02))
    for k in range(6):
        x = -W / 2 + 0.05 + (W - 0.1) * (k + 0.5) / 6
        made.append(box(((W - 0.1) / 6 - 0.03, 0.04, H - 0.18), mat('plastic', accent, rough=0.55), loc=(x, -D / 2 + 0.06, (H - 0.12) / 2 + 0.01), bev=0.012))
    # posts
    for sx in (-1, 1):
        for sy in (-1, 1):
            made.append(cyl(0.07, POST_H, wood, loc=(sx * (W / 2 - 0.08), sy * (D / 2 - 0.08) + (0.0 if sy > 0 else 0.0), POST_H / 2), segs=16, bev=0.01))
    # back shelf
    made.append(box((W - 0.3, 0.32, 0.06), wood, loc=(0, D / 2 - 0.2, 1.65), bev=0.015))
    # cadjan roof: two sloped mats of woven palm, a ridge, ragged front fringe
    thatch = mat('straw', '#c8a462', scale=16)
    for side in (-1, 1):
        o = box((W + 0.6, 1.05, 0.09), thatch, loc=(0, side * 0.46, ROOF_Z + 0.32), rot=(-side * 32, 0, 0), bev=0.03)
        made.append(o)
    made.append(cyl(0.07, W + 0.65, mat('straw', '#a8844a', scale=20), loc=(0, 0, ROOF_Z + 0.62), rot=(0, 90, 0), segs=16, bev=0.01))
    rng = seeded('fringe')
    for k in range(26):
        x = -W / 2 - 0.25 + (W + 0.5) * k / 25
        made.append(prism([(-0.07, 0), (0.07, 0), (0, -0.22 - rng.uniform(0, 0.08))], 0.03, thatch,
                          loc=(x, -0.9, ROOF_Z + 0.06), rot=(58, 0, rng.uniform(-6, 6)), bev=0.005))
    return made


def display(shop_products, accent):
    """The shop's goods: on the counter in front, and on the back shelf."""
    import products as P
    front = shop_products[:4]
    back = shop_products[4:] + shop_products[:1]
    for i, pid in enumerate(front):
        x = -W / 2 + 0.45 + (W - 0.9) * i / max(1, len(front) - 1)
        group_from(P.PRODUCTS[pid], 0.62, loc=(x, -0.08, H), rot=-15 + 10 * i)
    for i, pid in enumerate(back):
        x = -W / 2 + 0.6 + (W - 1.2) * i / max(1, len(back) - 1)
        group_from(P.PRODUCTS[pid], 0.42, loc=(x, D / 2 - 0.2, 1.68), rot=10)
    # price tags on little sticks
    for i in range(len(front)):
        x = -W / 2 + 0.45 + (W - 0.9) * i / max(1, len(front) - 1)
        box((0.18, 0.012, 0.11), mat('paper', '#fbf6e8'), loc=(x + 0.18, -D / 2 + 0.02, H + 0.06), rot=(-10, 0, 0), bev=0.004)


def stall(shop):
    accent = ACCENT.get(shop['id'], '#3f9a5a')
    structure(accent)
    display(shop['products'], accent)


# ---------------------------------------------------------------------------
# Upgrade layers
# ---------------------------------------------------------------------------

def _awning(a, b):
    """A striped canopy hanging forward from the roof's front edge, scalloped."""
    m = mat('stripes', a, other=b, axis='x', count=3.2, cloth=True)
    o = box((W + 0.5, 1.0, 0.03), m, loc=(0, -1.2, ROOF_Z - 0.05), rot=(-22, 0, 0), bev=0.01)
    for k in range(14):
        x = -W / 2 - 0.2 + (W + 0.4) * (k + 0.5) / 14
        col = a if k % 2 == 0 else b
        half = [(0.13 * math.cos(math.pi + math.pi * i / 12), 0.13 * math.sin(math.pi + math.pi * i / 12)) for i in range(13)]
        prism(half, 0.025, mat('cloth', col), loc=(x, -1.66, ROOF_Z - 0.24), rot=(90 - 22, 0, 0), bev=0.004)
    # two thin poles holding it out
    for sx in (-1, 1):
        cyl(0.03, ROOF_Z - 0.2, mat('wood', '#7a5030'), loc=(sx * (W / 2 + 0.15), -1.6, (ROOF_Z - 0.2) / 2), segs=12, bev=0)


def awning_red():
    _awning('#d8423a', '#f6efe2')


def awning_mint():
    _awning('#4fbfa0', '#f6efe2')


def sign_gold():
    """A painted wooden board above the roof, framed in gold, with a palm on it."""
    gold = mat('metal', '#d9b04a', rough=0.22)
    box((1.9, 0.08, 0.6), mat('wood', '#2f6f8a'), loc=(0, -0.55, ROOF_Z + 0.95), rot=(-8, 0, 0), bev=0.03)
    for (sx, sz, x, z) in [(2.0, 0.07, 0, 0.3), (2.0, 0.07, 0, -0.3), (0.07, 0.6, 1.0, 0), (0.07, 0.6, -1.0, 0)]:
        box((sx, 0.1, sz), gold, loc=(x, -0.6, ROOF_Z + 0.95 + z), rot=(-8, 0, 0), bev=0.02)
    # palm emblem: trunk and fronds in relief, a sun
    tube([(-0.1, -0.66, ROOF_Z + 0.72), (-0.05, -0.66, ROOF_Z + 0.95), (0.05, -0.66, ROOF_Z + 1.12)], 0.035, gold)
    for a in (-60, -25, 15, 50, 85):
        r = math.radians(a)
        tube([(0.05, -0.67, ROOF_Z + 1.12), (0.05 + 0.18 * math.cos(r), -0.67, ROOF_Z + 1.12 + 0.12 * math.sin(r) + 0.05), (0.05 + 0.3 * math.cos(r), -0.67, ROOF_Z + 1.05 + 0.1 * math.sin(r))], 0.022, mat('metal', '#e6c25a', rough=0.25))
    sphere(0.11, mat('metal', '#f0c84a', rough=0.2), loc=(0.6, -0.65, ROOF_Z + 1.02), scale=(1, 0.3, 1), segs=24)
    for sx in (-0.7, 0.7):
        cyl(0.03, 0.6, gold, loc=(sx, -0.5, ROOF_Z + 0.55), segs=10, bev=0)


def mascot_parrot():
    """A bright parrot on a perch at the front-left corner of the counter."""
    x, y, z = -(W / 2 - 0.12), -(D / 2 - 0.05), H + 0.32
    cyl(0.03, 0.32, mat('wood', '#7a5030'), loc=(x, y, H + 0.16), segs=10, bev=0)
    red, green, blue, yellow = mat('glaze', '#d8302e'), mat('glaze', '#3f9a3a'), mat('glaze', '#2f6fc8'), mat('glaze', '#f2c03a')
    cyl(0.1, 0.06, mat('wood', '#7a5030'), loc=(x, y, z), segs=16, bev=0.01)
    body = sphere(0.17, red, loc=(x, y - 0.02, z + 0.25), scale=(0.9, 0.85, 1.3), rot=(10, 0, 0), segs=32)
    sphere(0.13, red, loc=(x, y - 0.08, z + 0.5), segs=32)
    # wing, tail
    sphere(0.12, green, loc=(x + 0.13, y, z + 0.27), scale=(0.4, 0.8, 1.3), rot=(10, 0, 0), segs=24)
    sphere(0.06, blue, loc=(x + 0.15, y + 0.05, z + 0.14), scale=(0.5, 0.8, 1.2), segs=16)
    prism([(0, 0), (0.07, -0.4), (-0.07, -0.4)], 0.03, blue, loc=(x, y + 0.12, z + 0.12), rot=(-160, 0, 0), bev=0.01)
    # beak and eyes
    lathe([(0, 0), (0.05, 0.01), (0.03, 0.07), (0, 0.09)], mat('plastic', '#f0e6c8', rough=0.3), segs=16, loc=(x, y - 0.2, z + 0.48), rot=(110, 0, 0))
    for side in (-1, 1):
        sphere(0.03, mat('ceramic', '#fbfbf6'), loc=(x + side * 0.08, y - 0.16, z + 0.55), segs=12)
        sphere(0.016, mat('plastic', '#121212', rough=0.05), loc=(x + side * 0.085, y - 0.185, z + 0.55), segs=10)
    sphere(0.05, yellow, loc=(x, y - 0.13, z + 0.38), scale=(1, 0.5, 0.8), segs=12)


def _hibiscus(loc, col):
    x, y, z = loc
    for k in range(5):
        a = 2 * math.pi * k / 5
        sphere(0.07, mat('cloth', col), loc=(x + 0.06 * math.cos(a), y + 0.06 * math.sin(a), z), scale=(1.2, 0.8, 0.25), rot=(0, 0, math.degrees(a)), segs=16)
    cyl(0.01, 0.1, mat('glaze', '#f2c03a'), loc=(x, y, z + 0.05), segs=8, bev=0)


def plant_flower():
    """Two flower boxes of red and pink hibiscus at the foot of the counter."""
    rng = seeded('hibiscus')
    for sx in (-1, 1):
        cx = sx * (W / 2 - 0.55)
        box((0.9, 0.28, 0.26), mat('wood', '#7a5030'), loc=(cx, -D / 2 - 0.22, 0.13), bev=0.02)
        for k in range(10):
            p = Vector((cx + rng.uniform(-0.38, 0.38), -D / 2 - 0.22 + rng.uniform(-0.08, 0.08), 0.32 + rng.uniform(0, 0.1)))
            prism([(0, 0), (0.08, 0.04), (0.18, 0), (0.08, -0.04)], 0.01, mat('leaf', '#3f8a35'), loc=p, rot=(rng.uniform(-30, 30), rng.uniform(-30, 30), rng.uniform(0, 360)), bev=0.003)
        for k in range(5):
            _hibiscus((cx - 0.32 + 0.16 * k, -D / 2 - 0.3 + rng.uniform(-0.03, 0.03), 0.42 + rng.uniform(0, 0.08)), '#e0303e' if k % 2 else '#f06aa0')


def lamp_festive():
    """A string of festival lanterns across the front of the roof."""
    pts = []
    for k in range(13):
        t = k / 12
        pts.append((-W / 2 - 0.2 + (W + 0.4) * t, -1.0, ROOF_Z - 0.02 - 0.18 * math.sin(math.pi * t)))
    tube(pts, 0.008, mat('plastic', '#3a2a1a'))
    cols = ['#e8452e', '#f2b33a', '#e8452e', '#3fae6a', '#f2b33a', '#e8452e']
    for k in range(6):
        t = (k + 0.5) / 6
        x = -W / 2 - 0.2 + (W + 0.4) * t
        z = ROOF_Z - 0.02 - 0.18 * math.sin(math.pi * t) - 0.2
        lathe([(0, 0), (0.08, 0.02), (0.14, 0.12), (0.14, 0.2), (0.08, 0.3), (0, 0.32)], mat('emit', cols[k], strength=2.5), segs=24, loc=(x, -1.0, z - 0.14))
        cyl(0.05, 0.03, mat('metal', '#c9a24a'), loc=(x, -1.0, z + 0.19), segs=12, bev=0)
        cyl(0.05, 0.03, mat('metal', '#c9a24a'), loc=(x, -1.0, z - 0.15), segs=12, bev=0)


LAYERS = {
    'awning_red': awning_red, 'awning_mint': awning_mint, 'sign_gold': sign_gold,
    'mascot_parrot': mascot_parrot, 'plant_flower': plant_flower, 'lamp_festive': lamp_festive,
}


def layer(uid):
    """One upgrade over a holdout stall."""
    core.holdout(structure())
    LAYERS[uid]()


# ---------------------------------------------------------------------------
# Small stall icons (the stall picker) and track icons
# ---------------------------------------------------------------------------

# icon colours, chosen apart from each other so the six read differently at a glance
ICON_ACCENT = {
    'fruit': '#3fae4a', 'bakery': '#e8962e', 'garden': '#8a6a3a', 'toy': '#d8506a', 'ocean': '#2f6fc8', 'fish': '#1fa8a0',
}


def stall_icon(shop):
    """A tiny stall: coloured roof and counter, one big signature product on top."""
    import products as P
    accent = ICON_ACCENT.get(shop['id'], '#3f9a5a')
    box((1.6, 0.8, 0.7), mat('plastic', accent, rough=0.5), loc=(0, 0, 0.35), bev=0.05)
    box((1.7, 0.85, 0.08), mat('wood', '#9a6a3a'), loc=(0, 0, 0.74), bev=0.02)
    for sx in (-1, 1):
        cyl(0.05, 1.5, mat('wood', '#9a6a3a'), loc=(sx * 0.75, 0.3, 0.75), segs=12, bev=0)
    roof = mat('stripes', accent, other='#f6efe2', axis='x', count=3.5, cloth=True)
    box((1.9, 0.9, 0.06), roof, loc=(0, 0.05, 1.55), rot=(-18, 0, 0), bev=0.02)
    signature = {'fruit': 'kurumba', 'bakery': 'cupcake', 'garden': 'mirus', 'toy': 'dhoni', 'ocean': 'compass', 'fish': 'reeffish'}[shop['id']]
    group_from(P.PRODUCTS[signature], 1.7, loc=(0.1, -0.75, 0.0), rot=-10)


def track_icon(tid):
    if tid == 'explorer':
        # a seedling sprouting from half a coconut shell
        lathe([(0, 0), (0.3, 0.02), (0.45, 0.15), (0.5, 0.35), (0.46, 0.36), (0.4, 0.18), (0.25, 0.06), (0, 0.05)], mat('straw', '#7a4e2c', scale=12), segs=64)
        cyl(0.44, 0.04, mat('soil', '#5a3c24'), loc=(0, 0, 0.32), segs=48, bev=0)
        tube([(0, 0, 0.32), (0.03, 0, 0.6), (0, 0, 0.85)], 0.025, mat('leaf', '#5fae3a'))
        for side in (-1, 1):
            prism([(0, 0), (0.15, 0.08), (0.36, 0.0), (0.15, -0.08)], 0.015, mat('leaf', '#6fc04a'), loc=(0, 0, 0.82), rot=(0, -25, 90 + side * 90), bev=0.005)
    elif tid == 'manager':
        # a packed carton of produce
        box((1.0, 0.7, 0.55), mat('paper', '#c99a5a'), loc=(0, 0, 0.275), bev=0.03)
        for side in (-1, 1):
            box((1.0, 0.35, 0.02), mat('paper', '#d8ac6a'), loc=(0, side * 0.5, 0.62), rot=(side * -50, 0, 0), bev=0.01)
        cols = ['#e8452e', '#f2b33a', '#7fbf3a', '#e86a2e', '#d8262a', '#f2d33a']
        for k in range(6):
            sphere(0.16, mat('glaze', cols[k]), loc=(-0.3 + 0.3 * (k % 3), -0.15 + 0.3 * (k // 3), 0.6), segs=24)
    else:
        # a clipboard with a rising bar chart
        box((0.9, 0.06, 1.15), mat('wood', '#a87a4a'), loc=(0, 0, 0.6), rot=(-12, 0, 0), bev=0.03)
        box((0.78, 0.02, 1.0), mat('paper', '#fbf8ef'), loc=(0, -0.04, 0.58), rot=(-12, 0, 0), bev=0.005)
        box((0.3, 0.08, 0.1), mat('metal', '#c4c9cf'), loc=(0, -0.05, 1.18), rot=(-12, 0, 0), bev=0.02)
        for k, (h, c) in enumerate([(0.25, '#5fb7d4'), (0.45, '#8fcf6a'), (0.65, '#f2b33a')]):
            box((0.16, 0.05, h), mat('glaze', c), loc=(-0.22 + 0.22 * k, -0.08 - 0.0, 0.22 + h / 2 + 0.02 * k), rot=(-12, 0, 0), bev=0.015)
