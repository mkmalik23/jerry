"""Macedonian banquet hall (Pella, 337 BC) built procedurally in Blender.

Renders, per shot: a still plate + a depth map (white = near) at 1080x1920,
and one hero shot with a real Blender camera move (dolly) as a frame sequence.

    python3 scripts/blender_set.py            # all plates + hero move
    python3 scripts/blender_set.py --fast     # quick low-sample preview
"""
import bpy, math, os, sys, random
from mathutils import Vector

P = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = f'{P}/public/plates'
FAST = '--fast' in sys.argv
random.seed(337)

# ---------- scene ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = 8 if FAST else 48
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 4
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
sc.render.film_transparent = False
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Punchy'
sc.view_settings.exposure = -0.2

world = bpy.data.worlds.new('night'); sc.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.006, 0.006, 0.012, 1)
world.node_tree.nodes['Background'].inputs[1].default_value = 1.0


def mat(name, color, rough=0.5, metal=0.0, emit=None, strength=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = strength
    return m


def noisy_mat(name, c1, c2, scale=6, rough=0.7):
    """Stone/marble look: two colors mixed by noise, with bump."""
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = 8
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color = (*c1, 1); r.color_ramp.elements[1].color = (*c2, 1)
    nt.links.new(n.outputs['Fac'], r.inputs['Fac'])
    nt.links.new(r.outputs['Color'], b.inputs['Base Color'])
    bm = nt.nodes.new('ShaderNodeBump'); bm.inputs['Strength'].default_value = 0.15
    nt.links.new(n.outputs['Fac'], bm.inputs['Height'])
    nt.links.new(bm.outputs['Normal'], b.inputs['Normal'])
    b.inputs['Roughness'].default_value = rough
    return m


M = {
    'floor': noisy_mat('floor', (0.02, 0.018, 0.016), (0.08, 0.065, 0.05), 3, 0.25),
    'stone': noisy_mat('stone', (0.12, 0.10, 0.08), (0.30, 0.25, 0.19), 5),
    'wall': noisy_mat('wall', (0.06, 0.05, 0.045), (0.13, 0.10, 0.08), 2),
    'crimson': mat('crimson', (0.28, 0.02, 0.02), 0.8),
    'gold': mat('gold', (0.83, 0.62, 0.22), 0.25, 1.0),
    'bronze': mat('bronze', (0.48, 0.30, 0.12), 0.35, 1.0),
    'wood': mat('wood', (0.09, 0.04, 0.02), 0.6),
    'cushion': mat('cushion', (0.20, 0.06, 0.03), 0.9),
    'flame': mat('flame', (1, 0.5, 0.1), 0.5, emit=(1.0, 0.38, 0.08), strength=14),
    'wine': mat('wine', (0.12, 0.0, 0.01), 0.05),
}


def add(prim, loc, scale=(1, 1, 1), m=None, rot=(0, 0, 0), **kw):
    getattr(bpy.ops.mesh, f'primitive_{prim}_add')(location=loc, rotation=rot, **kw)
    o = bpy.context.object; o.scale = scale
    if m: o.data.materials.append(M[m])
    bpy.ops.object.shade_smooth() if prim in ('cylinder', 'uv_sphere', 'cone') else None
    return o


def light(loc, energy, color=(1, 0.55, 0.22), size=0.15):
    bpy.ops.object.light_add(type='POINT', location=loc)
    l = bpy.context.object.data; l.energy = energy; l.color = color; l.shadow_soft_size = size


def column(x, y):
    add('cylinder', (x, y, 3.0), (0.38, 0.38, 3.0), 'stone', vertices=24)
    add('cube', (x, y, 0.12), (0.55, 0.55, 0.12), 'stone')            # base
    add('cube', (x, y, 6.1), (0.6, 0.6, 0.12), 'stone')               # capital
    add('torus', (x, y, 5.9), (0.45, 0.45, 0.45), 'gold', major_radius=0.9, minor_radius=0.06)


def brazier(x, y, h=1.1, power=350):
    add('cylinder', (x, y, h / 2), (0.06, 0.06, h / 2), 'bronze')
    add('cone', (x, y, h + 0.12), (0.35, 0.35, 0.15), 'bronze', rot=(math.pi, 0, 0))
    add('uv_sphere', (x, y, h + 0.24), (0.12, 0.12, 0.22), 'flame')
    light((x, y, h + 0.6), power)


def kline(x, y, rot=0):
    """Banquet couch with cushion, low table, goblets."""
    c = math.cos(rot); s = math.sin(rot)
    def off(dx, dy): return (x + dx * c - dy * s, y + dx * s + dy * c)
    add('cube', (*off(0, 0), 0.45), (1.1, 0.45, 0.1), 'wood', rot=(0, 0, rot))
    for dx in (-1, 1):
        for dy in (-1, 1):
            add('cylinder', (*off(dx * 1.0, dy * 0.38), 0.22), (0.05, 0.05, 0.22), 'gold')
    add('cube', (*off(0, 0), 0.62), (1.05, 0.42, 0.08), 'cushion', rot=(0, 0, rot))
    add('cylinder', (*off(-0.95, 0), 0.8), (0.18, 0.18, 0.4), 'crimson', rot=(0, math.pi / 2, rot))
    tx, ty = off(0, -0.95)
    add('cube', (tx, ty, 0.38), (0.6, 0.3, 0.03), 'wood', rot=(0, 0, rot))
    for dx in (-0.35, 0.2):
        gx, gy = off(dx, -0.95)
        add('cylinder', (gx, gy, 0.46), (0.06, 0.06, 0.06), 'gold', vertices=24)
        add('cylinder', (gx, gy, 0.51), (0.05, 0.05, 0.002), 'wine', vertices=24)
    fx, fy = off(0.45, -0.95)
    add('uv_sphere', (fx, fy, 0.47), (0.08, 0.08, 0.08), 'gold')


# floor, walls, ceiling beams
add('plane', (0, 6, 0), (8, 14, 1), 'floor')
add('cube', (0, 20, 4), (8, 0.3, 4), 'wall')
add('cube', (-8, 6, 4), (0.3, 14, 4), 'wall')
add('cube', (8, 6, 4), (0.3, 14, 4), 'wall')
for y in range(-6, 20, 3):
    add('cube', (0, y, 7.6), (8, 0.18, 0.18), 'wood')
add('plane', (0, 6, 7.8), (8, 14, 1), 'wood', rot=(math.pi, 0, 0))  # ceiling
# crimson banners on the back wall with gold trim
for x in (-4.5, 0, 4.5):
    add('cube', (x, 19.6, 4.4), (1.1, 0.05, 2.6), 'crimson')
    add('cube', (x, 19.55, 1.85), (1.15, 0.06, 0.08), 'gold')
    add('cylinder', (x, 19.5, 5.2), (0.55, 0.55, 0.03), 'gold', rot=(math.pi / 2, 0, 0), vertices=48)  # Vergina-sun disc
# dais and throne
add('cube', (0, 16.5, 0.25), (3.0, 1.8, 0.25), 'stone')
add('cube', (0, 17.4, 1.3), (0.75, 0.15, 0.9), 'gold')
add('cube', (0, 17.0, 0.75), (0.75, 0.55, 0.12), 'crimson')
# columns along both sides
for y in range(0, 19, 3):
    column(-5.2, y); column(5.2, y)
# banquet couches facing the central aisle
for y in (3, 6.5, 10, 13.5):
    kline(-3.0, y, math.radians(90)); kline(3.0, y, math.radians(-90))
# braziers + a dropped sword in the aisle (Philip's fall)
for y in (1.5, 8.2, 14.8):
    brazier(-1.6, y); brazier(1.6, y)
brazier(-2.2, 16.3, 1.4, 500); brazier(2.2, 16.3, 1.4, 500)
add('cube', (0.2, 8.0, 0.03), (0.9, 0.05, 0.015), 'bronze', rot=(0, 0, 0.35))       # blade
add('cube', (-0.65, 7.7, 0.04), (0.12, 0.05, 0.03), 'gold', rot=(0, 0, 0.35))       # hilt
# cool moonlight through the doorway + soft warm fill
bpy.ops.object.light_add(type='AREA', location=(0, -6, 5)); a = bpy.context.object
a.data.energy = 350; a.data.size = 6; a.data.color = (0.45, 0.55, 1.0); a.rotation_euler = (math.radians(-70), 0, 0)
bpy.ops.object.light_add(type='AREA', location=(0, 10, 7.2)); a = bpy.context.object
a.data.energy = 90; a.data.size = 10; a.data.color = (1, 0.6, 0.3)

# ---------- camera + depth compositing ----------
bpy.ops.object.camera_add(); cam = bpy.context.object; sc.camera = cam
cam.data.dof.use_dof = True


def aim(loc, target, lens=35, fstop=2.8):
    cam.location = Vector(loc)
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = lens
    cam.data.dof.focus_distance = (Vector(target) - Vector(loc)).length
    cam.data.dof.aperture_fstop = fstop


# depth pass: override every material with "white = near" emission, 1 sample
DEPTH = bpy.data.materials.new('depth'); DEPTH.use_nodes = True
dn = DEPTH.node_tree; dn.nodes.clear()
cd = dn.nodes.new('ShaderNodeCameraData')
mr = dn.nodes.new('ShaderNodeMapRange')
mr.inputs['From Min'].default_value = 0.3; mr.inputs['To Min'].default_value = 1.0; mr.inputs['To Max'].default_value = 0.0
em = dn.nodes.new('ShaderNodeEmission'); mo = dn.nodes.new('ShaderNodeOutputMaterial')
dn.links.new(cd.outputs['View Z Depth'], mr.inputs['Value'])
dn.links.new(mr.outputs['Result'], em.inputs['Color'])
dn.links.new(em.outputs['Emission'], mo.inputs['Surface'])


def render_depth(path, far):
    vl = sc.view_layers[0]
    keep = (sc.cycles.samples, sc.cycles.use_denoising, sc.view_settings.view_transform, sc.view_settings.look, sc.view_settings.exposure, cam.data.dof.use_dof)
    mr.inputs['From Max'].default_value = far
    vl.material_override = DEPTH
    sc.cycles.samples, sc.cycles.use_denoising = 1, False
    sc.view_settings.view_transform, sc.view_settings.look, sc.view_settings.exposure = 'Standard', 'None', 0
    cam.data.dof.use_dof = False
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
    vl.material_override = None
    (sc.cycles.samples, sc.cycles.use_denoising, sc.view_settings.view_transform, sc.view_settings.look, sc.view_settings.exposure, cam.data.dof.use_dof) = keep


# name: (camera position, look-at target, lens mm, f-stop)
PLATES = {
    'p1_hall_wide':    ((0, -4.5, 3.2), (0, 14, 1.6), 24, 8),
    'p2_table_medium': ((-0.9, 4.2, 1.25), (-3.0, 6.3, 0.5), 32, 2.2),
    'p3_goblet_macro': ((-2.55, 2.6, 0.62), (-2.05, 3.35, 0.47), 60, 1.4),
    'p4_couches_low':  ((0.0, 4.5, 0.35), (0.3, 8.5, 0.3), 24, 4),
    'p5_doorway_guard': ((3.6, 11.5, 1.7), (5.0, 18.5, 1.7), 35, 2.8),
    'p6_dais':         ((0, 10.5, 1.6), (0, 17.2, 1.6), 40, 4),
    'p7_aisle_back':   ((1.2, 15.0, 1.8), (-2.5, 6.0, 1.0), 30, 3.2),
}
only = [a for a in sys.argv if a in PLATES]
for name, (loc, tgt, lens, f) in PLATES.items():
    if only and name not in only:
        continue
    aim(loc, tgt, lens, f)
    sc.render.filepath = f'{OUT}/{name}.png'
    bpy.ops.render.render(write_still=True)
    render_depth(f'{OUT}/{name}_depth.png', far=max(6.0, (Vector(tgt) - Vector(loc)).length * 2.2))
    print('PLATE', name, flush=True)

# ---------- hero move: real Blender dolly down the aisle ----------
if '--no-hero' not in sys.argv and not only:
    sc.render.resolution_percentage = 50          # 540x960, upscaled in ffmpeg
    sc.cycles.samples = 6 if FAST else 16
    sc.frame_start, sc.frame_end = 1, 12 if FAST else 90       # 3.0 s at 30 fps
    aim((0, -4.5, 3.6), (0, 14, 1.4), 24, 8)
    cam.keyframe_insert('location', frame=1)
    cam.data.keyframe_insert('lens', frame=1)
    cam.location = (0, 2.5, 2.2); cam.data.lens = 28
    cam.keyframe_insert('location', frame=sc.frame_end)
    cam.data.keyframe_insert('lens', frame=sc.frame_end)
    os.makedirs(f'{OUT}/hero_dolly', exist_ok=True)
    sc.render.filepath = f'{OUT}/hero_dolly/f_'
    bpy.ops.render.render(animation=True)
    print('HERO done', flush=True)
