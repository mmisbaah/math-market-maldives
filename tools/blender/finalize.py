"""
Raw renders -> the shipped art in public/art/, the manifest the game imports
(src/art-manifest.json), contact sheets and the measurements verify-art.mjs
checks.

    /opt/bpyenv/bin/python tools/blender/finalize.py [step ...]

- Scaling happens on premultiplied alpha, so a shrunk image never picks up a
  light fringe from the transparent background (the classic halo).
- WebP is what the game loads; a PNG fallback is written for the 128 px product
  and icon images and the neutral character faces. Anything without art falls
  back to the emoji.
- art-report.json records, for every shipped file, its hash, size, edge (halo)
  measurement, and a 12 x 12 "squint" thumbnail for the product icons.
"""
import hashlib
import json
import os
import sys
from itertools import combinations

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
RAW = os.path.join(HERE, 'out', 'raw')
SHEETS = os.path.join(HERE, 'out', 'sheets')
ART = os.path.join(ROOT, 'public', 'art')
ITEMS = json.load(open(os.path.join(HERE, 'items.json')))

Q_ICON = 82
Q_256 = 74
Q_BIG = 80
Q_BACK = 66

report = {'files': {}, 'groups': {}, 'squint': {}, 'meta': {}}


def shrink(im, size):
    """Resize on premultiplied alpha: no halo from the transparent black around the object."""
    if im.size == tuple(size):
        return im.copy()
    pm = im.convert('RGBa').resize(size, Image.LANCZOS)
    return pm.convert('RGBA')


def whitening(im):
    """Share of edge pixels washed toward white compared with the solid object beside them."""
    px = im.load()
    w, h = im.size
    edge = washed = 0
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, a = px[x, y]
            if not (12 < a < 150):
                continue
            solid = [px[x + dx, y + dy] for dx in (-1, 0, 1) for dy in (-1, 0, 1)
                     if (dx or dy) and px[x + dx, y + dy][3] > 200]
            if not solid:
                continue
            edge += 1
            m = [sum(n[i] for n in solid) / len(solid) for i in range(3)]
            room = sum(255 - c for c in m)
            moved = sum(max(0, e - c) for e, c in zip((r, g, b), m))
            if room > 30 and moved / room > 0.45 and (max(r, g, b) - min(r, g, b)) < (max(m) - min(m)) * 0.6:
                washed += 1
    return washed / edge if edge else 0.0


def reference_shrink(master, size):
    """A correct downscale written independently of shrink(): premultiply by hand, resize, divide."""
    r, g, b, a = master.split()
    pm = [ImageChops.multiply(c, a) for c in (r, g, b)]
    small = [c.resize(size, Image.LANCZOS) for c in pm + [a]]
    sa = small[3].load()
    out = Image.new('RGBA', size)
    po = out.load()
    chans = [c.load() for c in small[:3]]
    for y in range(size[1]):
        for x in range(size[0]):
            al = sa[x, y]
            po[x, y] = (0, 0, 0, 0) if al == 0 else tuple(min(255, int(ch[x, y] * 255 / al)) for ch in chans) + (al,)
    return out


def halo(shipped, master):
    """What the pipeline added: edge whitening of the shipped file over a correct shrink of its master."""
    return round(whitening(shipped) - whitening(reference_shrink(master, shipped.size)), 4)


def squint(im):
    s = im.convert('RGBa').resize((12, 12), Image.BOX)
    return [list(p) for p in (s.get_flattened_data() if hasattr(s, 'get_flattened_data') else s.getdata())]


def save(im, rel, fmt='webp', quality=Q_ICON, group='misc', measure=None):
    path = os.path.join(ART, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if fmt == 'webp':
        # exact keeps the true colour of nearly transparent edge pixels; lossy
        # WebP otherwise rewrites them into a pale rim round dark objects.
        im.save(path, 'WEBP', quality=quality, method=6, alpha_quality=90, exact=(im.mode == 'RGBA'))
    elif fmt == 'png':
        if im.mode == 'RGBA':
            im.quantize(colors=256, method=Image.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG).save(path, 'PNG', optimize=True)
        else:
            im.save(path, 'PNG', optimize=True)
    elif fmt == 'jpg':
        im.convert('RGB').save(path, 'JPEG', quality=86, optimize=True, progressive=True)
    data = open(path, 'rb').read()
    entry = {'bytes': len(data), 'sha1': hashlib.sha1(data).hexdigest(), 'group': group, 'size': list(im.size)}
    if measure is not None:
        entry['halo'] = halo(Image.open(path).convert('RGBA'), measure)
    report['files'][rel] = entry
    return path


def raw(*parts):
    p = os.path.join(RAW, *parts)
    if not os.path.exists(p):
        raise SystemExit(f'missing render: {os.path.relpath(p, ROOT)} (run build.py first)')
    return Image.open(p).convert('RGBA')


def strip(frames, size):
    w, h = size
    sheet = Image.new('RGBA', (w * len(frames), h), (0, 0, 0, 0))
    for i, f in enumerate(frames):
        sheet.paste(shrink(f, size), (i * w, 0))
    return sheet


def contact(name, images, cell=160, cols=10):
    os.makedirs(SHEETS, exist_ok=True)
    rows = (len(images) + cols - 1) // cols
    sheet = Image.new('RGBA', (cols * cell, rows * cell), (58, 60, 68, 255))
    for i, im in enumerate(images):
        k = cell / max(im.size)
        t = shrink(im, (max(1, int(im.size[0] * k)), max(1, int(im.size[1] * k))))
        x = (i % cols) * cell + (cell - t.size[0]) // 2
        y = (i // cols) * cell + (cell - t.size[1]) // 2
        sheet.alpha_composite(t, (x, y))
    sheet.convert('RGB').save(os.path.join(SHEETS, f'{name}.png'))


def _square(group, folder, key, im, sizes=(64, 128, 256), png=True):
    for s in sizes:
        save(shrink(im, (s, s)), f'{folder}/{key}-{s}.webp', quality=Q_ICON if s < 256 else Q_256, group=group, measure=(im if s == 128 else None))
    if png:
        save(shrink(im, (128, 128)), f'{folder}/{key}-128.png', 'png', group='fallback-png')


# ---------------------------------------------------------------------------
# Steps
# ---------------------------------------------------------------------------

def products():
    shown = []
    for it in ITEMS['products']:
        im = raw('products', f"{it['id']}.png")
        _square('products', 'products', it['id'], im)
        report['squint'][it['id']] = squint(shrink(im, (64, 64)))
        shown.append(im)
    contact('products', shown, cols=9)


def icons():
    shown = []
    for shop in ITEMS['shops']:
        im = raw('icons', f"stall-{shop['id']}.png")
        _square('icons', 'icons', f"stall-{shop['id']}", im, sizes=(64, 128))
        report['squint']['stall-' + shop['id']] = squint(shrink(im, (64, 64)))
        shown.append(im)
    for tr in ITEMS['tracks']:
        im = raw('icons', f"track-{tr['id']}.png")
        _square('icons', 'icons', f"track-{tr['id']}", im, sizes=(64, 128))
        shown.append(im)
    contact('icons', shown, cols=9)


def stalls():
    shown = []
    for shop in ITEMS['shops']:
        im = raw('stalls', f"{shop['id']}.png")
        for w in (480, 960):
            save(shrink(im, (w, w * 3 // 4)), f"stalls/{shop['id']}-{w}.webp", quality=Q_BIG, group='stalls')
        shown.append(im)
    layers = []
    for up in ITEMS['upgrades']:
        im = raw('layers', f"{up['id']}.png")
        for w in (480, 960):
            save(shrink(im, (w, w * 3 // 4)), f"layers/{up['id']}-{w}.webp", quality=Q_BIG, group='layers')
        layers.append(im)
    # a composite of every upgrade on the first stall, to eyeball the alignment
    comp = raw('stalls', f"{ITEMS['shops'][0]['id']}.png")
    for up in ['awning_red', 'sign_gold', 'lamp_festive', 'plant_flower', 'mascot_parrot']:
        comp.alpha_composite(raw('layers', f'{up}.png'))
    contact('stalls', shown + layers + [comp], cell=360, cols=4)


def backdrops():
    shown = []
    for th in ITEMS['themes']:
        for shape in ('wide', 'tall'):
            im = raw('backdrops', f"{th['id']}-{shape}.png").convert('RGB').filter(ImageFilter.GaussianBlur(1.2))
            save(im, f"backdrops/{th['id']}-{shape}.webp", quality=Q_BACK, group='backdrops')
            shown.append(im.convert('RGBA'))
    contact('backdrops', shown, cell=300, cols=6)


def home():
    im = raw('home', 'island.png')
    for w in (800, 1600):
        save(shrink(im, (w, w // 2)), f'home/island-{w}.webp', quality=72 if w > 1000 else Q_BIG, group='home')
    contact('home', [im], cell=800, cols=1)


def characters():
    shown = []
    for ch in ITEMS['characters']:
        for ex in ITEMS['expressions']:
            im = raw('characters', f"{ch['id']}-{ex}.png")
            for s in (128, 256):
                save(shrink(im, (s, s)), f"characters/{ch['id']}-{ex}-{s}.webp", quality=Q_ICON, group='characters', measure=(im if s == 128 else None))
            if ex == 'neutral':
                save(shrink(im, (128, 128)), f"characters/{ch['id']}-neutral-128.png", 'png', group='fallback-png')
            shown.append(im)
    contact('characters', shown, cell=220, cols=9)


def money():
    shown = []
    for c in ITEMS['money']['coins']:
        im = raw('money', f"{c['id']}.png")
        for s in (96, 192):
            save(shrink(im, (s, s)), f"money/{c['id']}-{s}.webp", group='money', measure=(im if s == 96 else None))
        shown.append(im)
    for n in ITEMS['money']['notes']:
        im = raw('money', f"{n['id']}.png")
        for w in (192, 384):
            save(shrink(im, (w, w // 2)), f"money/{n['id']}-{w}.webp", group='money')
        shown.append(im)
    contact('money', shown, cell=240, cols=6)


def scale():
    body, needle = raw('scale', 'body.png'), raw('scale', 'needle.png')
    for s in (384, 768):
        save(shrink(body, (s, s)), f'scale/body-{s}.webp', quality=Q_BIG, group='scale')
        save(shrink(needle, (s, s)), f'scale/needle-{s}.webp', quality=Q_BIG, group='scale')
    report['meta']['scale'] = json.load(open(os.path.join(RAW, 'scale', 'meta.json')))
    comp = body.copy()
    comp.alpha_composite(needle)
    contact('scale', [body, needle, comp], cell=400, cols=3)


def slices():
    shown = []
    for fruit in ITEMS['fractions']['fruits']:
        for n in ITEMS['fractions']['denominators']:
            whole = Image.new('RGBA', (512, 512), (0, 0, 0, 0))
            for i in range(n):
                im = raw('slices', fruit, f'{n}-{i}.png')
                save(shrink(im, (384, 384)), f'slices/{fruit}-{n}-{i}.webp', group='slices')
                whole.alpha_composite(im)
            shown.append(whole)
    board = raw('slices', 'board.png')
    save(shrink(board, (384, 384)), 'slices/board.webp', group='slices')
    contact('slices', shown + [board], cell=220, cols=6)


def trays():
    im = raw('trays', 'tray.png')
    for s in (128, 256):
        save(shrink(im, (s, s)), f'trays/tray-{s}.webp', group='trays')
    contact('trays', [im], cell=300, cols=1)


def basket():
    shown = []
    for f in range(ITEMS['basketStates']):
        im = raw('basket', f'{f}.png')
        for s in (128, 256):
            save(shrink(im, (s, s)), f'basket/{f}-{s}.webp', group='basket', measure=(im if s == 128 else None))
        shown.append(im)
    contact('basket', shown, cell=220, cols=5)


def effects():
    coins = [raw('effects', 'coins', f'{f:02d}.png') for f in range(10)]
    save(strip(coins, (160, 160)), 'effects/coins.webp', group='effects')
    dh = [raw('effects', 'dhoni', f'{f:02d}.png') for f in range(8)]
    save(strip(dh, (192, 192)), 'effects/dhoni.webp', group='effects')
    contact('effects', coins + dh, cell=160, cols=10)


def badges():
    shown = []
    for b in ITEMS['badges']:
        for tier in ITEMS['tiers']:
            im = raw('badges', f"{b['id']}-{tier}.png")
            for s in (64, 128):
                save(shrink(im, (s, s)), f"badges/{b['id']}-{tier}-{s}.webp", group='badges', measure=(im if s == 128 else None))
            shown.append(im)
    contact('badges', shown, cell=140, cols=9)


def _font(size):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',):
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def promo():
    """Share card: the sunny beach, the island, two characters and the title. App icons from the kurumba."""
    bg = raw('backdrops', 'sunny-wide.png').convert('RGB').resize((1200, 675)).crop((0, 22, 1200, 652)).filter(ImageFilter.GaussianBlur(2)).convert('RGBA')
    island = shrink(raw('home', 'island.png'), (760, 380))
    bg.alpha_composite(island, (420, 230))
    for i, (cid, ex) in enumerate([('aminath', 'happy'), ('ibrahim', 'happy')]):
        ch = shrink(raw('characters', f'{cid}-{ex}.png'), (300, 300))
        bg.alpha_composite(ch, (360 + 520 * i, 330))
    d = ImageDraw.Draw(bg)
    title, sub = 'Math Market', 'Maldives · KS1 & KS2 shopkeeping maths'
    size = 96
    while size > 40 and d.textlength(title, font=_font(size)) > 560:
        size -= 2
    d.text((56, 70), title, font=_font(size), fill=(255, 250, 235, 255), stroke_width=4, stroke_fill=(20, 70, 90, 255))
    d.text((60, 70 + size + 18), sub, font=_font(30), fill=(255, 236, 190, 255), stroke_width=3, stroke_fill=(20, 70, 90, 255))
    save(bg.convert('RGB'), 'promo/share.jpg', 'jpg', group='promo')
    hero = raw('products', 'kurumba.png')
    for size in (512, 192, 180, 64, 32):
        icon = Image.new('RGBA', (size, size), (0, 0, 0, 0))
        r = max(2, size // 5)
        ImageDraw.Draw(icon).rounded_rectangle((0, 0, size - 1, size - 1), radius=r, fill=(28, 168, 184, 255))
        c = shrink(hero, (int(size * 0.84), int(size * 0.84)))
        icon.alpha_composite(c, ((size - c.size[0]) // 2, (size - c.size[1]) // 2))
        save(icon, f'promo/icon-{size}.png', 'png', group='promo')
    contact('promo', [bg], cell=600, cols=1)


def squint_pairs():
    keys = list(report['squint'])
    out = []
    for a, b in combinations(keys, 2):
        pa, pb = report['squint'][a], report['squint'][b]
        cells = [(p, q) for p, q in zip(pa, pb) if p[3] > 25 or q[3] > 25]
        if not cells:
            continue
        diff = sum(abs(x - y) for p, q in cells for x, y in zip(p, q)) / (len(cells) * 4 * 255)
        out.append([round(1 - diff, 4), a, b])
    out.sort(reverse=True)
    report['squintTop'] = out[:12]


STEPS = {'products': products, 'icons': icons, 'stalls': stalls, 'backdrops': backdrops, 'home': home,
         'characters': characters, 'money': money, 'scale': scale, 'slices': slices, 'trays': trays,
         'basket': basket, 'effects': effects, 'badges': badges, 'promo': promo}
GROUP_OF_STEP = {'stalls': ('stalls', 'layers')}


def manifest():
    files = report['files']
    have = lambda rel: rel in files
    version = hashlib.sha1(''.join(v['sha1'] for v in files.values()).encode()).hexdigest()[:10]
    m = {
        'version': version,
        'products': [p['id'] for p in ITEMS['products'] if have(f"products/{p['id']}-128.webp")],
        'stallIcons': [s['id'] for s in ITEMS['shops'] if have(f"icons/stall-{s['id']}-128.webp")],
        'trackIcons': [t['id'] for t in ITEMS['tracks'] if have(f"icons/track-{t['id']}-128.webp")],
        'stalls': [s['id'] for s in ITEMS['shops'] if have(f"stalls/{s['id']}-960.webp")],
        'layers': [u['id'] for u in ITEMS['upgrades'] if have(f"layers/{u['id']}-960.webp")],
        'layerOrder': ['awning', 'sign', 'decor', 'plant', 'mascot'],
        'backdrops': [t['id'] for t in ITEMS['themes'] if have(f"backdrops/{t['id']}-wide.webp")],
        'home': have('home/island-1600.webp'),
        'characters': [c['id'] for c in ITEMS['characters'] if all(have(f"characters/{c['id']}-{e}-256.webp") for e in ITEMS['expressions'])],
        'expressions': ITEMS['expressions'],
        'coins': [c['id'] for c in ITEMS['money']['coins'] if have(f"money/{c['id']}-192.webp")],
        'notes': [n['id'] for n in ITEMS['money']['notes'] if have(f"money/{n['id']}-384.webp")],
        'scale': report['meta'].get('scale') if have('scale/body-768.webp') else None,
        'slices': {f: [n for n in ITEMS['fractions']['denominators'] if have(f'slices/{f}-{n}-0.webp')] for f in ITEMS['fractions']['fruits']},
        'tray': have('trays/tray-256.webp'),
        'basketStates': ITEMS['basketStates'] if have('basket/0-256.webp') else 0,
        'effects': {'coins': 10 if have('effects/coins.webp') else 0, 'dhoni': 8 if have('effects/dhoni.webp') else 0},
        'badges': sorted({rel.split('/')[1].rsplit('-', 2)[0] for rel in files if rel.startswith('badges/')}),
        'tiers': ITEMS['tiers'],
    }
    path = os.path.join(ROOT, 'src', 'art-manifest.json')
    json.dump(m, open(path, 'w'), indent=1)
    open(path, 'a').write('\n')


def main():
    wanted = sys.argv[1:] or list(STEPS)
    rp = os.path.join(HERE, 'art-report.json')
    if os.path.exists(rp) and sys.argv[1:]:
        old = json.load(open(rp))
        drop = set()
        for w in wanted:
            drop |= set(GROUP_OF_STEP.get(w, (w,)))
        report['files'].update({k: v for k, v in old.get('files', {}).items() if v['group'] not in drop and not (v['group'] == 'fallback-png' and k.split('/')[0] in drop)})
        report['squint'].update({k: v for k, v in old.get('squint', {}).items()})
        report['meta'].update(old.get('meta', {}))
    for step in wanted:
        print(f'== {step}', flush=True)
        STEPS[step]()
    report['groups'] = {}
    for rel, e in report['files'].items():
        report['groups'][e['group']] = report['groups'].get(e['group'], 0) + e['bytes']
    squint_pairs()
    report['files'] = dict(sorted(report['files'].items()))
    json.dump(report, open(rp, 'w'), indent=1)
    manifest()
    tot = sum(v for k, v in report['groups'].items() if k != 'fallback-png')
    print(f"WebP/JPG shipped: {tot / 1024:.0f} KB; PNG fallbacks: {report['groups'].get('fallback-png', 0) / 1024:.0f} KB")
    for g, v in sorted(report['groups'].items()):
        print(f'  {g:13s} {v / 1024:7.0f} KB')


if __name__ == '__main__':
    main()
