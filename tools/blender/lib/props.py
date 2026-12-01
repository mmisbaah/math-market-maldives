"""
Things children handle in the game: play money, the market scale, fruit slices
for fractions, sharing trays, the basket, and two small effects (a coin burst
and a bobbing dhoni).
"""
import math

import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

import core
from core import mat, box, sphere, cyl, torus, lathe, prism, tube, seeded, text3d

# ---------------------------------------------------------------------------
# Money: stylised rufiyaa. Real colours and numbers, no state imagery.
# ---------------------------------------------------------------------------

def coin(c):
    metal = mat('metal', c['color'], rough=0.28)
    face = mat('metal', c['color'], rough=0.4)
    scallop = c['id'] == 'c2'
    wob = (lambda a, z: 1 + 0.035 * math.cos(12 * a)) if scallop else None
    r = 0.5 if c['value'] >= 1 else (0.44 if c['value'] >= 0.5 else 0.4)
    lathe([(0, 0), (r, 0), (r * 1.01, 0.04), (r, 0.09), (0, 0.09)], metal, segs=96, wobble=wob)
    torus(r * 0.9, 0.018, mat('metal', c['color'], rough=0.2), loc=(0, 0, 0.09), scale=(1, 1, 0.6))
    text3d(c['label'], r * (0.95 if len(c['label']) == 1 else 0.7), 0.025, mat('metal', c['color'], rough=0.18), loc=(0, r * 0.12, 0.09), bev=0.006)
    text3d(c['unit'], r * 0.32, 0.02, mat('metal', c['color'], rough=0.18), loc=(0, -r * 0.5, 0.09), bev=0.004)


def note(n):
    col = n['color']
    light = core.mix_rgb(core.hexrgb(col), (1, 1, 1, 1), 0.72)
    paper = mat('paper', col)
    box((2.0, 1.0, 0.02), paper, loc=(0, 0, 0.01), bev=0.01)
    # lighter panel and a wavy guilloche band: a pattern, not an emblem
    box((1.84, 0.84, 0.004), mat('paper', light), loc=(0, 0, 0.022), bev=0.002)
    for k in range(5):
        pts = [(-0.85 + 1.7 * i / 30, -0.3 + 0.03 * k + 0.05 * math.sin(i * 0.6 + k), 0.026) for i in range(31)]
        tube(pts, 0.006, mat('paper', col))
    # a simple island motif: a sun over three waves
    sphere(0.12, mat('paper', col), loc=(0.45, 0.12, 0.026), scale=(1, 1, 0.05), segs=24)
    for k in range(3):
        pts = [(0.25 + 0.4 * i / 12, 0.0 - 0.06 * k + 0.02 * math.sin(i * 1.1), 0.026) for i in range(13)]
        tube(pts, 0.01, mat('paper', col))
    v = str(n['value'])
    size = 0.42 if len(v) <= 2 else (0.33 if len(v) == 3 else 0.27)
    ink = mat('paper', core_dark(col))
    text3d(v, size, 0.006, ink, loc=(-0.48, 0.12, 0.026), bev=0.002)
    text3d(v, size * 0.45, 0.004, ink, loc=(0.72, -0.3, 0.026), bev=0.001)
    text3d('MVR', 0.12, 0.004, ink, loc=(-0.48, -0.25, 0.026), bev=0.001)


def core_dark(h):
    r, g, b = (int(h.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4))
    return '#%02x%02x%02x' % (int(r * 0.42), int(g * 0.42), int(b * 0.42))


# ---------------------------------------------------------------------------
# Market scale: the body, and the needle as its own layer the game rotates
# ---------------------------------------------------------------------------

DIAL = Vector((0, -0.42, 1.25))
DIAL_R = 0.52
DEG_PER_KG = 30.0


def scale_body(max_kg=10):
    red = mat('plastic', '#d8423a', rough=0.35)
    lathe([(0, 0), (0.75, 0), (0.78, 0.06), (0.7, 0.16), (0, 0.16)], red, segs=64)
    box((0.9, 0.7, 1.4), red, loc=(0, 0, 0.85), bev=0.18)
    # the dial: face, rim, ticks, numbers
    cyl(DIAL_R + 0.07, 0.08, mat('metal', '#d8dce2', rough=0.25), loc=DIAL + Vector((0, 0.04, 0)), rot=(90, 0, 0), segs=96, bev=0.02)
    cyl(DIAL_R, 0.02, mat('ceramic', '#fbf8ef'), loc=DIAL + Vector((0, -0.01, 0)), rot=(90, 0, 0), segs=96, bev=0)
    ink = mat('plastic', '#2a2a30', rough=0.4)
    for k in range(max_kg * 2 + 1):
        a = math.radians(k * DEG_PER_KG / 2)
        big = k % 2 == 0
        L = 0.09 if big else 0.05
        r0 = DIAL_R - 0.03
        x0, z0 = r0 * math.sin(a), r0 * math.cos(a)
        x1, z1 = (r0 - L) * math.sin(a), (r0 - L) * math.cos(a)
        tube([(DIAL.x + x0, DIAL.y - 0.025, DIAL.z + z0), (DIAL.x + x1, DIAL.y - 0.025, DIAL.z + z1)], 0.009 if big else 0.005, ink)
        if big:
            kg = k // 2
            rn = DIAL_R - 0.21
            text3d(str(kg), 0.12, 0.004, mat('plastic', '#141418', rough=0.4), loc=(DIAL.x + rn * math.sin(a), DIAL.y - 0.025, DIAL.z + rn * math.cos(a)), rot=(90, 0, 0), bev=0.0)
    text3d('kg', 0.08, 0.004, mat('plastic', '#d8423a'), loc=(DIAL.x, DIAL.y - 0.025, DIAL.z - 0.22), rot=(90, 0, 0), bev=0)
    sphere(0.045, mat('metal', '#2a2a30', rough=0.3), loc=DIAL + Vector((0, -0.05, 0)), scale=(1, 0.5, 1), segs=16)
    # glass over the dial
    sphere(DIAL_R, mat('glass', '#f4fbff'), loc=DIAL + Vector((0, -0.02, 0)), scale=(1, 0.12, 1), segs=48)
    # the pan
    cyl(0.06, 0.25, mat('metal', '#c8ccd2'), loc=(0, 0, 1.65), segs=16, bev=0)
    lathe([(0, 0), (0.7, 0.0), (0.85, 0.12), (0.83, 0.14), (0.68, 0.03), (0, 0.03)], mat('metal', '#d8dce2', rough=0.2), segs=96, loc=(0, 0, 1.76))


def scale_needle():
    red = mat('glaze', '#d8262a')
    prism([(-0.022, -0.06), (0.022, -0.06), (0.008, DIAL_R - 0.06), (-0.008, DIAL_R - 0.06)], 0.012, red,
          loc=DIAL + Vector((0, -0.06, 0)), rot=(90, 0, 0), bev=0.002)


def projected(points):
    """Where world points land in the frame, as 0..1 from the top-left."""
    s = bpy.context.scene
    out = []
    for p in points:
        v = world_to_camera_view(s, s.camera, Vector(p))
        out.append([round(v.x, 4), round(1 - v.y, 4)])
    return out


# ---------------------------------------------------------------------------
# Fruit slices: a round cross-section cut into n wedges, each its own render
# ---------------------------------------------------------------------------

def _sector(r0, r1, t0, t1, n=24):
    """Ring sector from clockwise angles t0..t1 (radians, 0 = up), as an outline."""
    outer = [(r1 * math.sin(t0 + (t1 - t0) * i / n), r1 * math.cos(t0 + (t1 - t0) * i / n)) for i in range(n + 1)]
    if r0 <= 1e-6:
        return [(0, 0)] + outer
    inner = [(r0 * math.sin(t1 - (t1 - t0) * i / n), r0 * math.cos(t1 - (t1 - t0) * i / n)) for i in range(n + 1)]
    return outer + inner


def slice_wedge(fruit, n, i):
    t0, t1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
    mid = (t0 + t1) / 2
    gap = 0.025
    off = Vector((gap * math.sin(mid), gap * math.cos(mid), 0))
    pad = 0.012 / max(0.3, (t1 - t0))
    a0, a1 = t0 + pad * 0.0, t1
    if fruit == 'watermelon':
        layers = [(0.0, 0.8, '#e8423f', 'flesh', 0.16), (0.8, 0.88, '#f4f0d8', 'flesh', 0.15), (0.88, 1.0, '#3a7a2a', 'plastic', 0.14)]
    else:
        layers = [(0.22, 0.86, '#f0862a', 'flesh', 0.16), (0.86, 1.0, '#a8b83a', 'plastic', 0.14), (0.0, 0.22, '#f7b25a', 'flesh', 0.13)]
    for r0, r1, col, kind, h in layers:
        o = prism(_sector(r0, r1, a0 + 0.012, a1 - 0.012), h, mat(kind, col), loc=(off.x, off.y, h / 2), bev=0.01)
    rng = seeded('slice', fruit, n, i)
    if fruit == 'watermelon':
        for k in range(max(2, int(10 / n * 2))):
            r = rng.uniform(0.35, 0.68)
            t = rng.uniform(t0 + 0.12, t1 - 0.12) if t1 - t0 > 0.3 else mid
            sphere(0.035, mat('glaze', '#1a1410'), loc=(off.x + r * math.sin(t), off.y + r * math.cos(t), 0.165), scale=(0.6, 1.2, 0.4), rot=(0, 0, -math.degrees(t)), segs=12)
    else:
        for k in range(max(3, int(24 / n))):
            r = rng.uniform(0.04, 0.2)
            t = rng.uniform(t0 + 0.05, t1 - 0.05)
            sphere(0.03, mat('glaze', '#141210'), loc=(off.x + r * math.sin(t), off.y + r * math.cos(t), 0.14), segs=12)


def board():
    """The wooden chopping board the slices lie on."""
    cyl(1.25, 0.08, mat('wood', '#b07a46'), loc=(0, 0, -0.04), segs=96, bev=0.03)


# ---------------------------------------------------------------------------
# Trays and the basket
# ---------------------------------------------------------------------------

def tray():
    """A round woven tray, seen from above-ish: items are laid on it by the game."""
    lathe([(0, 0), (0.9, 0.0), (1.0, 0.12), (0.97, 0.15), (0.88, 0.05), (0, 0.05)], mat('straw', '#d4ac6a', scale=26), segs=96)
    torus(0.985, 0.03, mat('straw', '#a87a42', scale=40), loc=(0, 0, 0.13))


def basket(fill):
    """A woven market basket, empty (0) to heaped full (4)."""
    lathe([(0, 0), (0.55, 0), (0.75, 0.55), (0.72, 0.57), (0.52, 0.04), (0, 0.04)], mat('straw', '#c9a46a', scale=22), segs=96)
    torus(0.74, 0.04, mat('straw', '#a8844a', scale=30), loc=(0, 0, 0.56))
    tube([(-0.72, 0, 0.56), (-0.6, 0, 1.15), (0, 0, 1.4), (0.6, 0, 1.15), (0.72, 0, 0.56)], 0.04, mat('straw', '#a8844a', scale=30))
    rng = seeded('basket')
    cols = ['#e8452e', '#f2b33a', '#7fbf3a', '#e86a2e', '#86b23c', '#d8262a', '#f2d33a', '#e8452e']
    placed = 0
    rings = [(0.2, 6, 0.18), (0.35, 7, 0.36), (0.25, 6, 0.52), (0.12, 4, 0.66)]
    for lv in range(fill):
        r, count, z = rings[lv]
        for k in range(count):
            a = 2 * math.pi * k / count + lv
            sphere(0.17, mat('glaze', cols[placed % len(cols)]), loc=(r * math.cos(a), r * math.sin(a), z + 0.05), segs=24)
            placed += 1


# ---------------------------------------------------------------------------
# Effects
# ---------------------------------------------------------------------------

def coin_burst(frame, frames):
    """Gold coins flying up and out from the counter, spinning, then gone."""
    t = frame / (frames - 1)
    rng = seeded('burst')
    gold = mat('metal', '#e8b83a', rough=0.22)
    for k in range(9):
        a = 2 * math.pi * k / 9 + rng.uniform(-0.2, 0.2)
        speed = rng.uniform(0.9, 1.3)
        r = 0.15 + 1.2 * t * speed
        z = 0.2 + 2.2 * t * speed - 2.4 * t * t
        if t > 0.92:
            continue
        sp = rng.uniform(0, 360) + 720 * t
        cyl(0.16, 0.035, gold, loc=(r * math.cos(a), r * math.sin(a) * 0.6, z), rot=(sp, 30, 0), segs=32, bev=0.01)
    # a bright sparkle at the start
    if t < 0.4:
        for k in range(6):
            a = 2 * math.pi * k / 6
            L = 0.3 + 1.0 * t
            prism([(0, 0), (0.03, 0.03), (0, L), (-0.03, 0.03)], 0.01, mat('emit', '#fff2b0', strength=4.0 * (1 - t / 0.4)),
                  loc=(0, 0, 0.3), rot=(90, 0, math.degrees(a)), bev=0)


def dhoni_frame(frame, frames):
    """The toy dhoni bobbing on a tiny wave: frames loop."""
    import products as P
    from stalls import group_from
    t = 2 * math.pi * frame / frames
    root, made = group_from(P.dhoni, 2.0, loc=(0, 0, 0.12 + 0.04 * math.sin(t)))
    root.rotation_euler = (0, math.radians(4 * math.sin(t)), math.radians(180))
    # a little curl of wave under it
    for k in range(3):
        sphere(0.5, mat('glaze', '#3fc8d8'), loc=(-0.8 + 0.8 * k + 0.15 * math.sin(t + k), 0, 0.02), scale=(1.2, 0.5, 0.18), segs=24)
