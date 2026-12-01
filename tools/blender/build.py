"""
Render the Math Market Maldives art set. Reads only tools/blender/items.json.

    /opt/bpyenv/bin/python tools/blender/build.py <job>[,<job>] [--only key,key] [--samples N]

Jobs: products, icons, stalls, layers, backdrops, home, characters, money,
scale, slices, trays, basket, effects, badges, promo, all. Raw renders go to
tools/blender/out/raw/; finalize.py then scales, compresses and writes
public/art/ and src/art-manifest.json.
"""
import argparse
import json
import math
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, 'lib'))

import bpy  # noqa: E402
import core  # noqa: E402
from core import reset, rig, normalize, render  # noqa: E402

RAW = os.path.join(HERE, 'out', 'raw')
ITEMS = json.load(open(os.path.join(HERE, 'items.json')))
MASTER = ITEMS['sizes']['master']


def out(*parts):
    p = os.path.join(RAW, *parts)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    return p


def done(path, t0):
    print(f'  {os.path.relpath(path, RAW)}  {time.time() - t0:.1f}s', flush=True)


def wanted(args, *keys):
    return not args.only or any(k in args.only for k in keys)


def job_products(args):
    import products
    for it in ITEMS['products']:
        if not wanted(args, it['id'], it['shop']):
            continue
        t0 = time.time()
        reset(samples=args.samples or 64, size=(MASTER, MASTER))
        products.build(it['id'])
        normalize()
        rig(elev=34)
        p = out('products', f"{it['id']}.png")
        render(p)
        done(p, t0)


SHOPS = {s['id']: s for s in ITEMS['shops']}


def job_icons(args):
    """Stall picker icons and the three learning-track icons."""
    import stalls
    for shop in ITEMS['shops']:
        if not wanted(args, 'stall-' + shop['id']):
            continue
        t0 = time.time()
        reset(samples=args.samples or 64, size=(MASTER, MASTER))
        stalls.stall_icon(shop)
        normalize()
        rig(elev=24)
        p = out('icons', f"stall-{shop['id']}.png")
        render(p)
        done(p, t0)
    for tr in ITEMS['tracks']:
        if not wanted(args, 'track-' + tr['id']):
            continue
        t0 = time.time()
        reset(samples=args.samples or 64, size=(MASTER, MASTER))
        stalls.track_icon(tr['id'])
        normalize()
        rig(elev=30)
        p = out('icons', f"track-{tr['id']}.png")
        render(p)
        done(p, t0)


def _stall_rig(shadow=0.55):
    import stalls
    rig(frame=stalls.STALL_FRAME, aspect=stalls.STALL_SIZE[0] / stalls.STALL_SIZE[1], shadow=shadow, **stalls.STALL_VIEW)


def job_stalls(args):
    import stalls
    for shop in ITEMS['shops']:
        if not wanted(args, shop['id']):
            continue
        t0 = time.time()
        reset(samples=args.samples or 96, size=stalls.STALL_SIZE)
        stalls.stall(shop)
        _stall_rig()
        p = out('stalls', f"{shop['id']}.png")
        render(p)
        done(p, t0)


def job_layers(args):
    import stalls
    for up in ITEMS['upgrades']:
        if not wanted(args, up['id']):
            continue
        t0 = time.time()
        reset(samples=args.samples or 96, size=stalls.STALL_SIZE)
        stalls.layer(up['id'])
        _stall_rig(shadow=0)
        p = out('layers', f"{up['id']}.png")
        render(p)
        done(p, t0)


def job_backdrops(args):
    import scenes
    for th in ITEMS['themes']:
        if not wanted(args, th['id']):
            continue
        for shape, size in ITEMS['sizes']['backdrops'].items():
            t0 = time.time()
            reset(samples=args.samples or 48, size=tuple(size), transparent=False)
            scenes.backdrop(th['id'], shape)
            p = out('backdrops', f"{th['id']}-{shape}.png")
            render(p)
            done(p, t0)


def job_home(args):
    import scenes
    t0 = time.time()
    reset(samples=args.samples or 96, size=(1600, 800))
    scenes.home()
    rig(elev=30, azim=-8, aspect=2.0, margin=1.04)
    p = out('home', 'island.png')
    render(p)
    done(p, t0)


def job_characters(args):
    import characters as C
    from mathutils import Vector
    for ch in ITEMS['characters']:
        if not wanted(args, ch['id']):
            continue
        for ex in ITEMS['expressions']:
            t0 = time.time()
            reset(samples=args.samples or 80, size=(MASTER, MASTER))
            C.figure(ch['id'], ex)
            rig(elev=10, azim=-16, frame=(Vector(C.FRAME_CENTER), C.FRAME_SCALE, 0.0))
            p = out('characters', f"{ch['id']}-{ex}.png")
            render(p)
            done(p, t0)


def job_money(args):
    import props
    for c in ITEMS['money']['coins']:
        if not wanted(args, c['id']):
            continue
        t0 = time.time()
        reset(samples=args.samples or 64, size=(MASTER, MASTER))
        props.coin(c)
        normalize()
        rig(elev=58, azim=-10)
        p = out('money', f"{c['id']}.png")
        render(p)
        done(p, t0)
    for n in ITEMS['money']['notes']:
        if not wanted(args, n['id']):
            continue
        t0 = time.time()
        reset(samples=args.samples or 64, size=(MASTER, MASTER // 2))
        props.note(n)
        normalize()
        rig(elev=72, azim=-4, aspect=2.0, margin=1.06, shadow=0.35)
        p = out('money', f"{n['id']}.png")
        render(p)
        done(p, t0)


def job_scale(args):
    """The scale body and its needle, from one locked camera; pivot and pan saved."""
    import props
    from mathutils import Vector
    frame = (Vector((0, 0, 1.05)), 2.6, 0.0)
    meta = {}
    for part in ('body', 'needle'):
        t0 = time.time()
        reset(samples=args.samples or 80, size=(768, 768))
        if part == 'body':
            props.scale_body(ITEMS['scaleMaxKg'])
        else:
            props.scale_needle()
        rig(elev=8, azim=0, frame=frame, shadow=0)
        if part == 'body':
            bpy.context.view_layer.update()  # the new camera's matrix, before projecting through it
            pivot, pan = props.projected([props.DIAL + Vector((0, -0.06, 0)), (0, 0, 1.8)])
            meta = {'pivot': pivot, 'pan': pan, 'degPerKg': props.DEG_PER_KG, 'maxKg': ITEMS['scaleMaxKg']}
        p = out('scale', f'{part}.png')
        render(p)
        done(p, t0)
    json.dump(meta, open(out('scale', 'meta.json'), 'w'))


def job_slices(args):
    import props
    from mathutils import Vector
    frame = (Vector((0, 0, 0)), 2.7, 0.0)
    for fruit in ITEMS['fractions']['fruits']:
        for n in ITEMS['fractions']['denominators']:
            if not wanted(args, f'{fruit}-{n}', fruit):
                continue
            t0 = time.time()
            for i in range(n):
                reset(samples=args.samples or 40, size=(MASTER, MASTER))
                props.slice_wedge(fruit, n, i)
                rig(elev=89.9, azim=0, frame=frame, shadow=0.3)
                p = out('slices', fruit, f'{n}-{i}.png')
                render(p)
            done(p, t0)
    if wanted(args, 'board'):
        t0 = time.time()
        reset(samples=args.samples or 48, size=(MASTER, MASTER))
        props.board()
        rig(elev=89.9, azim=0, frame=frame, shadow=0)
        p = out('slices', 'board.png')
        render(p)
        done(p, t0)


def job_trays(args):
    import props
    t0 = time.time()
    reset(samples=args.samples or 64, size=(MASTER, MASTER))
    props.tray()
    normalize()
    rig(elev=62, azim=0, margin=1.06)
    p = out('trays', 'tray.png')
    render(p)
    done(p, t0)


def job_basket(args):
    import props
    from mathutils import Vector
    for f in range(ITEMS['basketStates']):
        t0 = time.time()
        reset(samples=args.samples or 64, size=(MASTER, MASTER))
        props.basket(f)
        rig(elev=26, azim=-14, frame=(Vector((0, 0, 0.72)), 1.95, 0.0))
        p = out('basket', f'{f}.png')
        render(p)
        done(p, t0)


def job_effects(args):
    import props
    from mathutils import Vector
    if wanted(args, 'coins'):
        t0 = time.time()
        for f in range(10):
            reset(samples=args.samples or 32, size=(256, 256))
            props.coin_burst(f, 10)
            rig(elev=20, azim=0, frame=(Vector((0, 0, 0.9)), 2.5, 0.0), shadow=0)
            p = out('effects', 'coins', f'{f:02d}.png')
            render(p)
        done(p, t0)
    if wanted(args, 'dhoni'):
        t0 = time.time()
        for f in range(8):
            reset(samples=args.samples or 40, size=(256, 256))
            props.dhoni_frame(f, 8)
            rig(elev=10, azim=0, frame=(Vector((0, 0, 0.75)), 2.4, 0.0), shadow=0)
            p = out('effects', 'dhoni', f'{f:02d}.png')
            render(p)
        done(p, t0)


def job_badges(args):
    import badges
    for b in ITEMS['badges']:
        for tier in ITEMS['tiers']:
            if not wanted(args, b['id'], tier):
                continue
            t0 = time.time()
            reset(samples=args.samples or 56, size=(MASTER, MASTER))
            badges.badge(b, tier)
            normalize()
            rig(elev=14, azim=-14)
            p = out('badges', f"{b['id']}-{tier}.png")
            render(p)
            done(p, t0)


JOBS = {
    'products': job_products, 'icons': job_icons, 'stalls': job_stalls, 'layers': job_layers,
    'backdrops': job_backdrops, 'home': job_home, 'characters': job_characters, 'money': job_money,
    'scale': job_scale, 'slices': job_slices, 'trays': job_trays, 'basket': job_basket,
    'effects': job_effects, 'badges': job_badges,
}



def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('job')
    ap.add_argument('--only', default='')
    ap.add_argument('--samples', type=int, default=0)
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    args = ap.parse_args(argv)
    args.only = set(filter(None, args.only.split(',')))
    jobs = list(JOBS) if args.job == 'all' else args.job.split(',')
    for j in jobs:
        print(f'== {j}', flush=True)
        t0 = time.time()
        JOBS[j](args)
        print(f'== {j} done in {time.time() - t0:.0f}s', flush=True)


if __name__ == '__main__':
    main()
