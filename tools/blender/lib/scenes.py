"""
Island backdrops (one per theme, wide and tall) and the home-screen island.

Backdrops are soft, low-detail scenes the UI sits on: a sky, the sea, a beach,
palms. Nothing in them is essential to read, and they leave the middle quiet.
"""
import math

import bpy
import bmesh
from mathutils import Vector

import core
from core import mat, box, sphere, cyl, torus, lathe, prism, tube, seeded

THEMES = {
    'sunny':  dict(sky=('#7cc6f0', '#d8f1ff'), sea='#25b8c8', sand='#f2dfb0', sun=('#fff3c8', 0.75, 0.86), light=1.0, sun_energy=4.0, warm=(1.0, 0.96, 0.88)),
    'sunset': dict(sky=('#5a2a6a', '#f29a5a'), sea='#6a4a7a', sand='#d8b08a', sun=('#ffb25a', 0.62, 0.42), light=0.55, sun_energy=2.2, warm=(1.0, 0.7, 0.5)),
    'lagoon': dict(sky=('#3f9ad8', '#c8ecff'), sea='#2fd0c8', sand='#f6e6c0', sun=None, light=0.9, sun_energy=3.5, warm=(0.95, 0.98, 1.0)),
    'night':  dict(sky=('#0c1430', '#2a2a5a'), sea='#1a2a4a', sand='#6a6070', sun=('#f4f0dc', 0.3, 0.8), light=0.18, sun_energy=0.5, warm=(0.7, 0.75, 1.0), lanterns=True, stars=True),
    'jungle': dict(sky=('#5aa8c8', '#d8f0e0'), sea='#2aa89a', sand='#e8d8a8', sun=None, light=0.85, sun_energy=3.0, warm=(0.95, 1.0, 0.9), palms=11),
}


def _sky(top, bottom, stars=False, sun=None):
    """A huge emissive card behind everything: a vertical gradient, maybe a sun."""
    m = bpy.data.materials.new('sky')
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    outn = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = core.hexrgb(bottom)
    ramp.color_ramp.elements[0].position = 0.3
    ramp.color_ramp.elements[1].color = core.hexrgb(top)
    ramp.color_ramp.elements[1].position = 0.95
    nt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
    col = ramp.outputs['Color']
    if stars:
        vor = nt.nodes.new('ShaderNodeTexVoronoi')
        vor.inputs['Scale'].default_value = 140
        vor.inputs['Randomness'].default_value = 1
        nt.links.new(tc.outputs['Generated'], vor.inputs['Vector'])
        st = nt.nodes.new('ShaderNodeValToRGB')
        st.color_ramp.elements[0].position = 0.0
        st.color_ramp.elements[0].color = (3, 3, 3, 1)
        st.color_ramp.elements[1].position = 0.05
        st.color_ramp.elements[1].color = (0, 0, 0, 1)
        nt.links.new(vor.outputs['Distance'], st.inputs['Fac'])
        add = nt.nodes.new('ShaderNodeMix')
        add.data_type = 'RGBA'
        add.blend_type = 'ADD'
        add.inputs['Factor'].default_value = 1.0
        nt.links.new(col, add.inputs['A'])
        nt.links.new(st.outputs['Color'], add.inputs['B'])
        col = add.outputs['Result']
    nt.links.new(col, em.inputs['Color'])
    em.inputs['Strength'].default_value = 1.0
    nt.links.new(em.outputs['Emission'], outn.inputs['Surface'])
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=1)
    me = bpy.data.meshes.new('sky')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('sky', me)
    core.link(o)
    o.data.materials.append(m)
    o.location = (0, 120, 20)
    o.rotation_euler = (math.radians(90), 0, 0)
    o.scale = (260, 70, 1)
    if sun:
        c, sx, sz = sun
        s = sphere(1.0, mat('emit', c, strength=6.0), loc=((sx - 0.5) * 140, 118, -15 + sz * 60), scale=(5, 0.2, 5), segs=32)
    return o


def _water(color, size=400):
    m = bpy.data.materials.new('water')
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = core.hexrgb(color)
    p.inputs['Roughness'].default_value = 0.08
    p.inputs['Coat Weight'].default_value = 0.6
    tc = nt.nodes.new('ShaderNodeTexCoord')
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 0.8
    noise.inputs['Detail'].default_value = 6
    nt.links.new(tc.outputs['Object'], noise.inputs['Vector'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.12
    nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], p.inputs['Normal'])
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=size / 2)
    me = bpy.data.meshes.new('sea')
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('sea', me)
    core.link(o)
    o.data.materials.append(m)
    return o


def palm(loc=(0, 0, 0), height=6.0, lean=12, face=0, seed=0, frond='#3f8a3a'):
    """A coconut palm: a ringed, curving trunk and a crown of drooping fronds."""
    rng = seeded('palm', seed)
    x, y, z = loc
    lr, fr = math.radians(lean), math.radians(face)
    pts = []
    for i in range(7):
        t = i / 6
        bend = math.sin(lr) * height * (t ** 1.6)
        pts.append((x + bend * math.cos(fr), y + bend * math.sin(fr), z + height * t))
    tube(pts, 0.22, mat('straw', '#8a6a48', scale=6), taper=[1.25, 1.1, 1.0, 0.95, 0.9, 0.85, 0.8])
    top = Vector(pts[-1])
    for k in range(9):
        a = 2 * math.pi * k / 9 + rng.uniform(-0.2, 0.2)
        L = rng.uniform(2.6, 3.3)
        d = Vector((math.cos(a), math.sin(a), 0))
        mid = top + d * L * 0.5 + Vector((0, 0, 0.5))
        tip = top + d * L + Vector((0, 0, -1.2 - rng.uniform(0, 0.6)))
        tube([top, mid, tip], 0.05, mat('leaf', '#6a7a30'))
        for j in range(10):
            t = 0.12 + 0.86 * j / 10
            p = (1 - t) ** 2 * top + 2 * (1 - t) * t * mid + t * t * tip
            for side in (-1, 1):
                prism([(0, 0), (0.25, 0.06), (0.75 * (1 - 0.5 * t), 0.0), (0.25, -0.06)], 0.02, mat('leaf', frond), loc=p,
                      rot=(0, 35, math.degrees(a) + side * 80), bev=0)
    for k in range(4):
        a = 2 * math.pi * k / 4
        sphere(0.26, mat('plastic', '#6f8a2a', rough=0.4), loc=top + Vector((0.25 * math.cos(a), 0.25 * math.sin(a), -0.35)), segs=16)


def hut(loc=(0, 0, 0), rot=0, color='#e8d8b8'):
    x, y, z = loc
    box((3.2, 2.6, 2.0), mat('plastic', color, rough=0.8), loc=(x, y, z + 1.0), rot=(0, 0, rot), bev=0.05)
    o = lathe([(2.7, 0), (0.05, 1.8), (0, 1.8)], mat('straw', '#c8a462', scale=8), segs=4, loc=(x, y, z + 2.0), rot=(0, 0, rot + 45))
    box((0.7, 0.05, 1.3), mat('wood', '#6e4626'), loc=(x, y - 1.32, z + 0.65), rot=(0, 0, rot), bev=0.02)


def dhoni_boat(loc=(0, 0, 0), rot=0, scale=1.0):
    import products as P
    from stalls import group_from
    root, _ = group_from(P.dhoni, 3.2 * scale, loc=loc, rot=rot)
    return root


def backdrop(theme_id, shape):
    th = THEMES[theme_id]
    s = bpy.context.scene
    # Standard, not AgX: the sky card is pure emission, and AgX washes it grey.
    s.view_settings.view_transform = 'Standard'
    s.view_settings.look = 'None'
    s.world.node_tree.nodes['Background'].inputs['Color'].default_value = core.hexrgb(th['sky'][1])
    s.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6 * th['light']
    _sky(*th['sky'], stars=th.get('stars', False), sun=th['sun'])
    sea = _water(th['sea'])
    # the beach: a gentle mound across the foreground
    beach = sphere(1.0, mat('soil', th['sand']), loc=(0, -6, -7.6), scale=(40, 14, 8), segs=96)
    rng = seeded('bd', theme_id)
    n = th.get('palms', 4)
    spots = [(-9, 4, 7, 14, 30), (10, 6, 6.5, 12, 150), (-15, 14, 8, 8, 20), (16, 18, 7.5, 10, 160)]
    for i in range(n):
        if i < len(spots):
            px, py, h, lean, face = spots[i]
        else:
            px = rng.choice([-1, 1]) * rng.uniform(8, 26)
            py = rng.uniform(6, 30)
            h, lean, face = rng.uniform(6, 9), rng.uniform(5, 18), rng.uniform(0, 360)
        palm((px, py, 0.2), h, lean, face, seed=i + 7 * len(theme_id), frond='#2f7a3a' if theme_id == 'jungle' else '#3f8a3a')
    hut((-20, 22, 0.1), 15)
    hut((22, 26, 0.1), -20, '#f2e2c8')
    if theme_id in ('lagoon', 'sunset', 'sunny'):
        dhoni_boat((6, 34, 0.05), 200, 1.4)
    if th.get('lanterns'):
        pts = [(-24 + 48 * t, 9, 6.0 - 1.6 * math.sin(math.pi * t)) for t in [k / 16 for k in range(17)]]
        tube(pts, 0.03, mat('plastic', '#2a1a10'))
        cols = ['#ff7a3a', '#ffd25a', '#ff5a6a', '#7affb0']
        for k in range(15):
            t = (k + 0.5) / 15
            sphere(0.35, mat('emit', cols[k % 4], strength=9.0), loc=(-24 + 48 * t, 9, 6.0 - 1.6 * math.sin(math.pi * t) - 0.5), scale=(1, 1, 1.3), segs=16)
            pl = bpy.data.lights.new(f'lan{k}', 'POINT')
            pl.energy = 120
            pl.color = core.hexrgb(cols[k % 4])[:3]
            lo = bpy.data.objects.new(f'lan{k}', pl)
            s.collection.objects.link(lo)
            lo.location = (-24 + 48 * t, 8.5, 5.0)
    # sun light
    sl = bpy.data.lights.new('sun', 'SUN')
    sl.energy = th['sun_energy']
    sl.color = th['warm']
    sl.angle = math.radians(8)
    so = bpy.data.objects.new('sun', sl)
    s.collection.objects.link(so)
    so.rotation_euler = (math.radians(50), math.radians(-25), math.radians(-30))
    # camera: eye height on the beach, looking at the horizon
    cd = bpy.data.cameras.new('cam')
    cd.lens = 28 if shape == 'wide' else 22
    cd.clip_end = 500
    cam = bpy.data.objects.new('cam', cd)
    s.collection.objects.link(cam)
    cam.location = (0, -22, 3.2)
    cam.rotation_euler = (math.radians(86), 0, 0)
    s.camera = cam


def home():
    """The home-screen island: a sandy cay, three stalls, palms, a jetty and a dhoni."""
    import stalls as ST
    s = bpy.context.scene
    water = cyl(7.5, 0.3, _water_mat_simple('#3fd0d0'), loc=(0, 0, -0.15), segs=96, bev=0.1)
    cyl(8.0, 0.24, _water_mat_simple('#1f9ab8'), loc=(0, 0, -0.2), segs=96, bev=0.1)
    isl = sphere(1.0, mat('soil', '#f4e2b4'), loc=(0, 0.3, -0.6), scale=(5.6, 4.2, 1.1), segs=96)
    for i, (shop, x, y, r) in enumerate([('fruit', -2.6, 0.6, 18), ('bakery', 0.2, 1.3, 0), ('fish', 2.8, 0.4, -18)]):
        root, made = ST.group_from(lambda sid=shop: _mini_stall(sid), 2.2, loc=(x, y, 0.42), rot=r)
    for k, (x, y, h, lean, face) in enumerate([(-4.2, 2.4, 3.2, 12, 140), (4.4, 2.2, 3.0, 14, 30), (-0.9, 3.3, 3.6, 8, 90), (3.2, -1.8, 2.4, 18, -60)]):
        palm((x, y, 0.35), h, lean, face, seed=k + 40)
    # jetty out to the dhoni
    for k in range(7):
        box((0.6, 0.18, 0.06), mat('wood', '#9a6a3a'), loc=(-1.8 - 0.0, -3.4 - 0.2 * k, 0.32), bev=0.01)
    box((0.62, 1.6, 0.06), mat('wood', '#8a5a30'), loc=(-1.8, -4.6, 0.3), bev=0.01)
    for sx in (-0.3, 0.3):
        for k in range(3):
            cyl(0.05, 0.6, mat('wood', '#6e4626'), loc=(-1.8 + sx, -4.0 - 0.6 * k, 0.05), segs=8, bev=0)
    dhoni_boat((0.2, -5.3, 0.1), 170, 0.75)
    # a couple of little people dots? keep it calm: crates and baskets
    for (x, y) in [(-1.3, -0.8), (1.5, -0.6)]:
        box((0.35, 0.35, 0.3), mat('wood', '#a87a4a'), loc=(x, y, 0.55), bev=0.03)


def _water_mat_simple(color):
    m = mat('glaze', color)
    return m


def _mini_stall(shop_id):
    import stalls as ST
    import json
    import os
    items = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'items.json')))
    shop = next(s for s in items['shops'] if s['id'] == shop_id)
    ST.structure(ST.ACCENT[shop_id])
    ST.display(shop['products'], ST.ACCENT[shop_id])
