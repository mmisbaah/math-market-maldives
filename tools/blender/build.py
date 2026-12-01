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


JOBS = {'products': job_products}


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
