"""Tier A sets for S001 (Miko look): clean low-texture 3D, twilight indigo, warm practicals, bokeh.
Puppets are composited later, so each plate leaves an empty, in-focus floor strip for them to stand on.

usage: python scripts/blender_sets.py [plate names...] [--fast]
writes public/plates/<name>.png (1080x1920)
"""
import bpy, math, os, sys
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'plates'); os.makedirs(OUT, exist_ok=True)
FAST = '--fast' in sys.argv

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE'
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
sc.render.resolution_percentage = 50 if FAST else 100
try:
    sc.eevee.taa_render_samples = 16 if FAST else 32
    sc.eevee.use_shadows = True
    sc.eevee.use_raytracing = True
except Exception:
    pass
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'
sc.view_settings.exposure = 0.3

world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.013, 0.016, 0.035, 1)
world.node_tree.nodes['Background'].inputs[1].default_value = 1.0


def mat(name, col, rough=0.5, metal=0.0, emit=None, es=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = es
    return m


M = {
    'floor': mat('floor', (0.055, 0.06, 0.085), 0.32),
    'stone': mat('stone', (0.19, 0.20, 0.26), 0.7),
    'wall': mat('wall', (0.07, 0.075, 0.10), 0.8),
    'trim': mat('trim', (0.75, 0.52, 0.18), 0.3, 1.0),
    'couch': mat('couch', (0.20, 0.09, 0.11), 0.85),
    'cushion': mat('cushion', (0.38, 0.28, 0.18), 0.8),
    'wood': mat('wood', (0.12, 0.06, 0.04), 0.6),
    'cloth': mat('cloth', (0.26, 0.09, 0.11), 0.9),
    'sky': mat('sky', (0, 0, 0), 1, emit=(0.11, 0.13, 0.24), es=1.0),
    'moon': mat('moon', (0, 0, 0), 1, emit=(0.85, 0.85, 1.0), es=6),
    'lamp': mat('lamp', (0, 0, 0), 1, emit=(1.0, 0.36, 0.06), es=5),
    'flame': mat('flame', (0, 0, 0), 1, emit=(1.0, 0.33, 0.05), es=8),
    'dawn': mat('dawn', (0, 0, 0), 1, emit=(0.9, 0.42, 0.30), es=1.2),
    'theatre': mat('theatre', (0.42, 0.38, 0.45), 0.8),
}


CLS = ['prop']


def struct(fn):
    def w(*a, **k):
        CLS[0] = 'struct'
        try:
            return fn(*a, **k)
        finally:
            CLS[0] = 'prop'
    return w


def add(kind, loc, scale=(1, 1, 1), m=None, rot=(0, 0, 0), **kw):
    fn = {'cube': bpy.ops.mesh.primitive_cube_add, 'cyl': bpy.ops.mesh.primitive_cylinder_add,
          'sph': bpy.ops.mesh.primitive_uv_sphere_add, 'plane': bpy.ops.mesh.primitive_plane_add,
          'torus': bpy.ops.mesh.primitive_torus_add}[kind]
    fn(location=loc, rotation=rot, **kw)
    o = bpy.context.object; o.scale = scale; o['cls'] = CLS[0]
    if m: o.data.materials.append(M[m])
    if kind in ('cyl', 'sph', 'torus'):
        bpy.ops.object.shade_smooth()
    return o


def light(loc, w, col=(1, 0.55, 0.22), size=0.2, kind='POINT'):
    d = bpy.data.lights.new('l', kind); d.energy = w; d.color = col; d.shadow_soft_size = size
    o = bpy.data.objects.new('l', d); o.location = loc; sc.collection.objects.link(o); return o


def column(x, y, h=6):
    add('cyl', (x, y, h / 2), (0.32, 0.32, h / 2), 'stone', vertices=24)
    add('cyl', (x, y, 0.1), (0.45, 0.45, 0.1), 'stone', vertices=24)
    add('cyl', (x, y, h - 0.08), (0.45, 0.45, 0.1), 'trim', vertices=24)


def lamp(x, y, z, w=60):
    add('sph', (x, y, z), (0.09, 0.09, 0.09), 'lamp', segments=16, ring_count=8)
    light((x, y, z), w, size=0.1).data.use_shadow = False


def brazier(x, y, h=1.0, w=260):
    add('cyl', (x, y, h / 2), (0.06, 0.06, h / 2), 'trim', vertices=12)
    add('cyl', (x, y, h), (0.32, 0.32, 0.1), 'trim', vertices=24)
    add('sph', (x, y, h + 0.18), (0.22, 0.22, 0.26), 'flame', segments=16, ring_count=8)
    light((x, y, h + 0.5), w, size=0.25)


def couch(x, y, rot=0):
    add('cube', (x, y, 0.32), (1.0, 0.42, 0.16), 'couch', rot=(0, 0, rot))
    add('cube', (x + 0.75 * math.cos(rot), y + 0.75 * math.sin(rot), 0.55), (0.25, 0.42, 0.12), 'cushion', rot=(0, 0.35, rot))
    add('cube', (x - 0.2 * math.sin(rot), y + 0.75 * math.cos(rot), 0.28), (0.5, 0.28, 0.04), 'wood', rot=(0, 0, rot))


def hall():
    S = struct(add)
    S('plane', (0, 6, 0), (14, 20, 1), 'floor')
    S('cube', (0, 18, 4), (14, 0.3, 4), 'wall')
    for x in (-8, 8):
        S('cube', (x, 6, 4), (0.3, 14, 4), 'wall')
    for i, x in enumerate((-4.5, -1.5, 1.5, 4.5)):  # tall windows on the back wall, night sky + moon
        S('cube', (x, 17.68, 4.6), (0.9, 0.02, 2.2), 'sky')
        S('cube', (x, 17.66, 2.35), (1.05, 0.05, 0.08), 'trim')
    S('sph', (2.6, 17.6, 6.0), (0.35, 0.02, 0.35), 'moon', segments=24, ring_count=12)
    light((0, 15, 6), 900, (0.35, 0.42, 1.0), 3, 'AREA').rotation_euler = (math.radians(-60), 0, 0)
    for y in (1, 5, 9, 13):
        for x in (-6, 6):
            column(x, y)
    for y in (2.5, 5.5, 8.5, 11.5):  # couches down both sides
        couch(-3.6, y, 0); couch(3.6, y, math.pi)
        brazier(-5.0, y + 1.5, w=180); brazier(5.0, y + 1.5, w=180)
    couch(0, 14.5, math.pi / 2)  # the king's couch
    add('cube', (0, 15.2, 0.15), (2.4, 1.2, 0.15), 'stone')
    for y in (3, 7, 11, 15):  # hanging lamps for bokeh
        for x in (-2.4, 0, 2.4):
            lamp(x, y, 3.0 + 0.5 * ((x + y) % 2), 35)
    for x in (-7.6, 7.6):  # banners
        for y in (3, 7, 11):
            add('cube', (x, y, 4.2), (0.04, 0.55, 1.6), 'cloth')
    light((0, -2, 6), 120, (0.5, 0.55, 1.0), 6, 'AREA').rotation_euler = (math.radians(40), 0, 0)
    S('plane', (0, 6, 7.5), (14, 20, 1), 'wall', rot=(math.pi, 0, 0))  # ceiling with gold beams
    for y in range(-2, 18, 3):
        S('cube', (0, y, 7.35), (8, 0.12, 0.15), 'trim')


def theatre():
    CLS[0] = 'struct'
    add('plane', (0, 6, 0), (30, 30, 1), 'theatre')
    for i in range(9):  # stone tiers in an arc
        r = 7 + i * 1.1
        add('torus', (0, 4, 0.35 + i * 0.45), (1, 1, 1), 'theatre', major_radius=r, minor_radius=0.4, major_segments=96, minor_segments=8)
    add('plane', (0, 30, 8), (40, 1, 14), 'dawn', rot=(math.radians(90), 0, 0))
    add('cube', (0, -3, 1.2), (3.5, 0.3, 1.2), 'stone')
    column(-3, -3, 4); column(3, -3, 4)
    light((0, 25, 10), 3000, (1.0, 0.55, 0.4), 10, 'AREA').rotation_euler = (math.radians(-70), 0, 0)
    light((0, -8, 6), 400, (0.45, 0.5, 1.0), 6, 'AREA').rotation_euler = (math.radians(60), 0, 0)
    world.node_tree.nodes['Background'].inputs[0].default_value = (0.05, 0.05, 0.09, 1)
    CLS[0] = 'prop'


cam_d = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam


def aim(loc, tgt, lens, focus, fstop):
    cam.location = loc
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    cam_d.lens = lens; cam_d.sensor_fit = 'VERTICAL'; cam_d.sensor_height = 36 * 16 / 9 / 1.6
    cam_d.dof.use_dof = True; cam_d.dof.focus_distance = focus; cam_d.dof.aperture_fstop = fstop


# name: (set, cam loc, target, lens, focus distance, f-stop). Puppets stand ~focus distance in front of the lens.
PLATES = {
    'hall_wide':   ('hall', (0, -3.0, 1.6), (0, 10, 1.6), 22, 5.0, 1.2),
    'hall_couch':  ('hall', (1.2, 1.0, 1.15), (-3.6, 6.0, 0.9), 35, 3.5, 1.4),
    'hall_dais':   ('hall', (0, 7.5, 1.3), (0, 15, 1.2), 30, 6.0, 1.6),
    'hall_low':    ('hall', (-0.5, 2.0, 0.45), (0.6, 12, 1.0), 24, 4.0, 1.2),
    'hall_door':   ('hall', (2.0, 12.5, 1.5), (5.5, 2, 1.6), 32, 3.0, 1.2),
    'theatre':     ('theatre', (0, 1.5, 1.4), (0, 16, 4.0), 24, 4.0, 1.6),
}
# foreground framing per plate (rendered only on its own fg layer, moves 1.2x)
def fg_for(name):
    CLS[0] = 'fg'
    try:
        if name in ('hall_wide', 'hall_dais'):
            column(-2.2 if name == 'hall_wide' else 2.0, -1.2 if name == 'hall_wide' else 8.6, 7)
        elif name in ('hall_couch', 'hall_door'):
            add('cube', (0.2, 2.4, 0.45), (0.5, 0.35, 0.04), 'wood') if name == 'hall_couch' else column(1.0, 11.2, 7)
        elif name == 'hall_low':
            add('cube', (0.7, 2.9, 0.08), (0.45, 0.3, 0.08), 'cushion')
    finally:
        CLS[0] = 'prop'


def layer_render(path, show, transparent):
    for o in bpy.data.objects:
        if o.type != 'CAMERA' and o.type != 'LIGHT':
            o.hide_render = o.get('lyr') not in show
    sc.render.film_transparent = transparent
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


MASK = '--floormask' in sys.argv
BACK = {'wall', 'sky', 'moon', 'cloth', 'dawn'}


def floor_mask(path):
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'FLAT'; sc.display.shading.color_type = 'OBJECT'
    sc.display.render_aa = '16'; sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.view_settings.exposure = 0
    sc.render.film_transparent = False; world.color = (0, 0, 0)
    for o in bpy.data.objects:
        if o.type in ('CAMERA', 'LIGHT'):
            continue
        o.hide_render = o.get('lyr') != 'far'
        mn = o.data.materials[0].name if getattr(o.data, 'materials', None) and len(o.data.materials) else ''
        back = mn in BACK or (mn == 'trim' and o.get('cls') == 'struct') or (mn == 'theatre' and o.type == 'MESH' and 'Torus' in o.name)
        o.color = (0, 0, 0, 1) if back else (1, 1, 1, 1)
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


want = [a for a in sys.argv[1:] if a in PLATES] or list(PLATES)
built = None
for name in want:
    kind, loc, tgt, lens, focus, f = PLATES[name]
    if built != kind:
        for o in list(bpy.data.objects):
            if o.name != 'cam':
                bpy.data.objects.remove(o, do_unlink=True)
        world.node_tree.nodes['Background'].inputs[0].default_value = (0.013, 0.016, 0.035, 1)
        (hall if kind == 'hall' else theatre)(); built = kind
    for o in [o for o in bpy.data.objects if o.get('cls') == 'fg']:
        bpy.data.objects.remove(o, do_unlink=True)
    fg_for(name)
    aim(loc, tgt, lens, focus, f)
    cp = Vector(loc)
    for o in bpy.data.objects:
        c = o.get('cls')
        if c == 'prop':
            o['lyr'] = 'mid' if (o.location - cp).length < focus * 2.3 else 'far'
        elif c:
            o['lyr'] = 'fg' if c == 'fg' else 'far'
    if MASK:   # floor mask: what stands on the floor moves 1:1 with the cast; walls, windows, ceiling keep the 0.5x parallax
        floor_mask(os.path.join(OUT, name + '_floormask.png')); print('mask', name, flush=True); continue
    layer_render(os.path.join(OUT, name + '.png'), {'far'}, False)
    if any(o.get('lyr') == 'mid' for o in bpy.data.objects):
        layer_render(os.path.join(OUT, name + '_mid.png'), {'mid'}, True)
    if any(o.get('lyr') == 'fg' for o in bpy.data.objects):
        layer_render(os.path.join(OUT, name + '_fg.png'), {'fg'}, True)
    print('wrote', name, flush=True)
