"""
Skill badges: a medal with a scalloped, shell-ridged rim, a coral sprig at the
foot and the skill's symbol struck in relief. Bronze, silver and gold differ in
metal; the enamel field is the track's colour.
"""
import math

import core
from core import mat, cyl, lathe, tube, sphere, text3d, seeded

METAL = {'bronze': '#c87a3c', 'silver': '#d2d7de', 'gold': '#f0c24a'}
FIELD = {'explorer': '#3f9a5a', 'manager': '#2f7fc8', 'planner': '#7a4fb8'}


def badge(b, tier):
    metal = mat('metal', METAL[tier], rough=0.24)
    bright = mat('metal', METAL[tier], rough=0.14)
    # standing medal facing -y: build flat, then the whole set is rotated up
    rim = lathe([(0, 0), (0.95, 0), (1.0, 0.06), (0.97, 0.14), (0.9, 0.16), (0, 0.16)], metal, segs=128,
                wobble=lambda a, z: 1 + 0.03 * math.cos(20 * a), loc=(0, 0, 0), rot=(90, 0, 0))
    field = cyl(0.78, 0.04, mat('glaze', FIELD[b['track']]), loc=(0, -0.17, 0), rot=(90, 0, 0), segs=96, bev=0.01)
    ring = core.torus(0.8, 0.035, bright, loc=(0, -0.18, 0), rot=(90, 0, 0))
    sym = b['symbol']
    size = 0.78 if len(sym) == 1 else (0.6 if len(sym) == 2 else 0.44)
    text3d(sym, size, 0.06, bright, loc=(0, -0.2, 0.04), rot=(90, 0, 0), bev=0.012)
    # coral sprig across the bottom
    coral = mat('glaze', '#f0706a' if tier != 'silver' else '#f28aa0')
    rng = seeded('coral', b['id'])
    for side in (-1, 1):
        base = (side * 0.15, -0.24, -0.92)
        for k in range(3):
            a = math.radians(side * (25 + 25 * k))
            tip = (base[0] + 0.32 * math.sin(a), -0.24, base[2] + 0.25 + 0.06 * k)
            tube([base, ((base[0] + tip[0]) / 2, -0.25, (base[2] + tip[2]) / 2 + 0.03), tip], 0.035, coral, taper=[1, 0.8, 0.5])
            sphere(0.03, coral, loc=tip, segs=10)
    # a small shell at the top for the ribbon loop
    lathe([(0, 0), (0.16, 0.0), (0.14, 0.06), (0, 0.08)], bright, segs=32, wobble=lambda a, z: 1 + 0.12 * abs(math.cos(4 * a)), loc=(0, 0, 0.98), rot=(90, 0, 0))
