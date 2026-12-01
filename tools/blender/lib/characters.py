"""
The six shopkeepers and customers as rounded toy figures, in modest island
dress, each with three expressions: neutral, happy and thinking.

The figure faces the camera (-y). Every expression of a character is built
from the same parts in the same place, so the three renders line up and the
game can swap them without the figure jumping.
"""
import math

from mathutils import Vector

import core
from core import mat, box, sphere, cyl, torus, lathe, prism, tube

HEAD_Z = 1.42
HEAD_R = 0.4

PEOPLE = {
    'aminath': dict(skin='#b67c52', dress='#2fa0a0', trim='#f2c14e', scarf='#e8607a', kind='scarf', prop='basket'),
    'moosa': dict(skin='#9c6644', shirt='#4f9a4a', sarong='#3a5a8a', hair='#1e1612', kind='farmer', prop='sprout'),
    'ibrahim': dict(skin='#8e5a3a', shirt='#f4f4f0', jacket='#22355e', hair='#1e1612', kind='captain', prop='rope'),
    'mariyam': dict(skin='#c08a5e', dress='#e07a3a', trim='#f2c14e', scarf='#f4ead8', kind='baker', prop='roshi'),
    'hawwa': dict(skin='#a8714a', dress='#6a4fa0', trim='#f2c14e', scarf='#3a7ab8', kind='teacher', prop='book'),
    'hassan': dict(skin='#c99468', shirt='#5f9ad8', coat='#f6f6f2', hair='#1e1612', kind='doctor', prop='flask'),
}


def arc(center, rx, rz, a0, a1, n=12, y=0.0):
    cx, cy, cz = center
    return [(cx + rx * math.cos(a0 + (a1 - a0) * i / (n - 1)), cy + y, cz + rz * math.sin(a0 + (a1 - a0) * i / (n - 1))) for i in range(n)]


def face(p, expr):
    """Eyes, brows, mouth and cheeks on the front of the head."""
    skin = mat('skin', p['skin'])
    ink = mat('plastic', '#1a1210', rough=0.15)
    shine = mat('emit', '#ffffff', strength=2.0)
    fy = -HEAD_R * 0.93
    ez = HEAD_Z + 0.05
    for side in (-1, 1):
        ex = side * 0.15
        if expr == 'happy':
            # closed, smiling eyes: little upturned arcs
            tube(arc((ex, fy - 0.01, ez - 0.01), 0.065, 0.05, math.radians(20), math.radians(160), 10), 0.017, ink)
        else:
            look = (0.02, 0.035) if expr == 'thinking' else (0.0, 0.0)
            sphere(0.062, ink, loc=(ex + look[0], fy + 0.02, ez + look[1]), scale=(0.85, 0.5, 1.1), segs=24)
            sphere(0.018, shine, loc=(ex + look[0] - 0.02, fy - 0.01, ez + look[1] + 0.03), segs=10)
        # brows
        lift = 0.06 if (expr == 'thinking' and side > 0) else 0.0
        tilt = -0.02 if (expr == 'thinking' and side < 0) else 0.0
        tube([(ex - 0.06, fy + 0.01, ez + 0.12 + tilt + lift * 0.6), (ex, fy - 0.0, ez + 0.14 + lift), (ex + 0.06, fy + 0.01, ez + 0.12 + lift * 0.6 - tilt)], 0.012, mat('plastic', p.get('hair', '#2a1a12'), rough=0.5))
        # cheeks
        sphere(0.055, mat('skin', '#e88a8a'), loc=(side * 0.24, fy + 0.07, ez - 0.1), scale=(1.2, 0.4, 0.8), segs=16)
    mz = HEAD_Z - 0.13
    if expr == 'happy':
        # an open smile
        half = [(0.11 * math.cos(math.pi + math.pi * i / 16), 0.09 * math.sin(math.pi + math.pi * i / 16)) for i in range(17)]
        prism(half, 0.03, mat('plastic', '#7a1e22', rough=0.3), loc=(0, fy + 0.03, mz + 0.03), rot=(90, 0, 0), bev=0.008)
        sphere(0.04, mat('plastic', '#e86a6a', rough=0.3), loc=(0, fy + 0.025, mz - 0.025), scale=(1.2, 0.5, 0.6), segs=12)
    elif expr == 'thinking':
        torus(0.03, 0.012, ink, loc=(0.06, fy + 0.02, mz), rot=(90, 0, 0))
    else:
        tube(arc((0, fy + 0.0, mz + 0.05), 0.07, 0.04, math.radians(200), math.radians(340), 10), 0.013, ink)
    # nose
    sphere(0.03, skin, loc=(0, fy - 0.02, ez - 0.06), segs=12)


def arms(p, expr, sleeve, hold=None):
    """Arms in the pose for the expression; returns where the free hand is."""
    skin = mat('skin', p['skin'])
    sh_z = 0.98
    hands = {}
    for side in (-1, 1):
        sx = side * 0.33
        if expr == 'thinking' and side > 0:
            # hand to the chin
            pts = [(sx, 0, sh_z), (sx + 0.12, -0.18, sh_z - 0.12), (0.12, -0.36, HEAD_Z - 0.3)]
        elif expr == 'happy' and side > 0:
            # a cheerful wave
            pts = [(sx, 0, sh_z), (sx + 0.22, -0.05, sh_z + 0.2), (sx + 0.28, -0.08, sh_z + 0.5)]
        else:
            pts = [(sx, 0, sh_z), (sx + side * 0.1, -0.1, sh_z - 0.28), (sx + side * 0.05, -0.22, sh_z - 0.5)]
        tube(pts, 0.085, sleeve, taper=[1.0, 0.9, 0.8])
        hand = Vector(pts[-1])
        sphere(0.085, skin, loc=hand, segs=20)
        hands[side] = hand
    return hands


def scarf_head(p):
    """A headscarf framing the face: the scarf is the head, the face sits in front."""
    sc = mat('cloth', p['scarf'])
    # the scarf sits further back than the head, so the face shows through an oval opening
    sphere(HEAD_R * 1.1, sc, loc=(0, 0.11, HEAD_Z + 0.03), scale=(1, 1, 1.04), segs=48)
    sphere(HEAD_R, mat('skin', p['skin']), loc=(0, 0, HEAD_Z), segs=48)
    # drape over the shoulders
    lathe([(0.0, 0), (0.42, 0.0), (0.5, 0.08), (0.36, 0.3), (0.2, 0.42), (0, 0.45)], sc, segs=48, loc=(0, 0.02, 0.86))


def bare_head(p, hair_style='short'):
    sphere(HEAD_R, mat('skin', p['skin']), loc=(0, 0, HEAD_Z), segs=48)
    hair = mat('plastic', p['hair'], rough=0.55)
    h = sphere(HEAD_R * 1.04, hair, loc=(0, 0.06, HEAD_Z + 0.08), scale=(1, 0.95, 0.85), segs=48)
    for side in (-1, 1):
        sphere(0.08, mat('skin', p['skin']), loc=(side * HEAD_R * 0.98, 0.02, HEAD_Z - 0.02), scale=(0.5, 0.8, 1), segs=16)


def dress_body(p, color, trim=None, apron=None):
    lathe([(0, 0), (0.46, 0.0), (0.47, 0.05), (0.4, 0.5), (0.34, 0.85), (0.24, 1.02), (0, 1.04)], mat('cloth', color), segs=64)
    if trim:
        torus(0.2, 0.03, mat('metal', trim, rough=0.3), loc=(0, -0.02, 1.0), scale=(1, 1, 0.6))
        torus(0.465, 0.025, mat('metal', trim, rough=0.3), loc=(0, 0, 0.05))
    if apron:
        prism([(-0.28, 0), (0.28, 0), (0.24, 0.62), (-0.24, 0.62)], 0.02, mat('cloth', apron), loc=(0, -0.43, 0.12), rot=(90 - 8, 0, 0), bev=0.006)
        box((0.22, 0.02, 0.14), mat('cloth', '#e8dcc8'), loc=(0, -0.47, 0.42), rot=(-8, 0, 0), bev=0.01)


def man_body(p, shirt, lower, coat=None, jacket=None):
    # legs/sarong
    lathe([(0, 0), (0.36, 0.0), (0.37, 0.05), (0.35, 0.5), (0, 0.52)], mat('stripes', lower, other=core_shade(lower), axis='z', count=8, cloth=True) if p['kind'] == 'farmer' else mat('cloth', lower), segs=48)
    for side in (-1, 1):
        sphere(0.13, mat('plastic', '#3a2a20', rough=0.5), loc=(side * 0.15, -0.12, 0.05), scale=(1, 1.4, 0.5), segs=16)
    top = coat or jacket or shirt
    lathe([(0, 0.45), (0.38, 0.45), (0.4, 0.6), (0.36, 0.9), (0.24, 1.03), (0, 1.05)], mat('cloth', top), segs=48)
    if coat or jacket:
        # the shirt showing at the open front
        prism([(-0.1, 0), (0.1, 0), (0.0, -0.45)], 0.02, mat('cloth', shirt), loc=(0, -0.36, 1.0), rot=(90 - 12, 0, 0), bev=0.005)
        for k in range(3):
            sphere(0.025, mat('metal', '#d9b04a' if jacket else '#c8ccd2', rough=0.3), loc=(0.12, -0.39, 0.62 + 0.12 * k), segs=10)


def core_shade(h):
    r, g, b = (int(h.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4))
    return '#%02x%02x%02x' % (int(r * 0.6), int(g * 0.6), int(b * 0.6))


def glasses():
    m = mat('metal', '#2a2a30', rough=0.3)
    for side in (-1, 1):
        torus(0.085, 0.012, m, loc=(side * 0.15, -HEAD_R * 0.98, HEAD_Z + 0.05), rot=(90, 0, 0))
    tube([(-0.065, -HEAD_R * 1.0, HEAD_Z + 0.06), (0.065, -HEAD_R * 1.0, HEAD_Z + 0.06)], 0.01, m)


def prop(kind, at):
    x, y, z = at
    if kind == 'basket':
        lathe([(0, 0), (0.14, 0), (0.18, 0.14), (0.16, 0.15), (0.12, 0.03), (0, 0.03)], mat('straw', '#c9a46a', scale=30), segs=32, loc=(x, y - 0.05, z - 0.18))
        torus(0.13, 0.015, mat('straw', '#a8844a', scale=30), loc=(x, y - 0.05, z - 0.04), rot=(90, 0, 0))
        for k in range(3):
            sphere(0.05, mat('glaze', ['#e8452e', '#f2b33a', '#7fbf3a'][k]), loc=(x - 0.06 + 0.06 * k, y - 0.05, z - 0.03), segs=12)
    elif kind == 'sprout':
        lathe([(0, 0), (0.08, 0), (0.1, 0.12), (0, 0.12)], mat('ceramic', '#bf6a3c'), segs=24, loc=(x, y - 0.06, z - 0.1))
        prism([(0, 0), (0.06, 0.03), (0.14, 0), (0.06, -0.03)], 0.01, mat('leaf', '#5fae3a'), loc=(x, y - 0.06, z + 0.05), rot=(0, -30, 90), bev=0.003)
    elif kind == 'rope':
        torus(0.1, 0.035, mat('straw', '#a8743a', scale=30), loc=(x, y - 0.06, z - 0.08), rot=(70, 0, 0))
    elif kind == 'roshi':
        cyl(0.16, 0.03, mat('dough', '#efd6a2', dark='#b98446', mottle=9), loc=(x, y - 0.1, z + 0.02), rot=(70, 0, 0), segs=32, bev=0.01)
    elif kind == 'book':
        box((0.22, 0.06, 0.28), mat('plastic', '#d8423a', rough=0.5), loc=(x, y - 0.06, z - 0.02), rot=(0, 0, 10), bev=0.015)
        box((0.2, 0.065, 0.26), mat('paper', '#fbf6e8'), loc=(x + 0.01, y - 0.06, z - 0.02), rot=(0, 0, 10), bev=0.005)
    elif kind == 'flask':
        lathe([(0, 0), (0.08, 0.0), (0.09, 0.03), (0.03, 0.16), (0.03, 0.24), (0, 0.24)], mat('glass', '#e8f6ff'), segs=24, loc=(x, y - 0.08, z - 0.08))
        lathe([(0, 0), (0.075, 0.0), (0.06, 0.06), (0, 0.06)], mat('emit', '#4fd88a', strength=1.5), segs=24, loc=(x, y - 0.08, z - 0.075))


def figure(cid, expr):
    p = PEOPLE[cid]
    kind = p['kind']
    if kind in ('scarf', 'baker', 'teacher'):
        dress_body(p, p['dress'], trim=p.get('trim'), apron='#fbf8f0' if kind == 'baker' else None)
        scarf_head(p)
        sleeve = mat('cloth', p['dress'])
    else:
        man_body(p, p['shirt'], p.get('sarong', '#3a3a48'), coat=p.get('coat'), jacket=p.get('jacket'))
        bare_head(p)
        sleeve = mat('cloth', p.get('coat') or p.get('jacket') or p['shirt'])
    face(p, expr)
    if kind in ('teacher', 'doctor'):
        glasses()
    if kind == 'farmer':
        hat = mat('straw', '#e0c07a', scale=18)
        lathe([(0, 0.0), (0.68, 0.0), (0.7, 0.02), (0.3, 0.06), (0.28, 0.24), (0, 0.26)], hat, segs=64, loc=(0, 0.02, HEAD_Z + 0.26), rot=(-6, 0, 0))
    if kind == 'captain':
        cyl(0.42, 0.18, mat('cloth', '#f6f6f2'), loc=(0, 0.04, HEAD_Z + 0.36), segs=48, r2=0.46, bev=0.03)
        prism([(0.34 * math.cos(math.pi + math.pi * i / 16), 0.2 * math.sin(math.pi + math.pi * i / 16)) for i in range(17)],
              0.03, mat('plastic', '#121418', rough=0.2), loc=(0, -0.2, HEAD_Z + 0.28), rot=(-10, 0, 0), bev=0.01)
        sphere(0.05, mat('metal', '#d9b04a', rough=0.25), loc=(0, -0.38, HEAD_Z + 0.38), scale=(1.3, 0.4, 1), segs=16)
        # neat short beard
        sphere(0.16, mat('plastic', p['hair'], rough=0.6), loc=(0, -0.22, HEAD_Z - 0.33), scale=(1.15, 0.6, 0.45), segs=24)
    hands = arms(p, expr, sleeve)
    hold = hands[-1]
    prop(p['prop'], tuple(hold))


FRAME_CENTER = (0.0, 0.0, 1.05)
FRAME_SCALE = 2.55
