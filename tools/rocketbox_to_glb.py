# Convert a Microsoft Rocketbox avatar (3ds Max FBX, MIT licence) to a web-ready GLB.
# Keeps the hipoly LOD only, resizes textures to 1024, rebuilds PBR materials,
# imports a chosen set of animation FBX files as actions on the same armature,
# strips root translation so the game controller drives movement, and exports GLB
# with skinning, shape keys (visemes and ARKit shapes on the *_facial.fbx) and all actions.
#
# Usage (Blender 4.2+ / 5.x, run headless):
#   blender -b -P tools/rocketbox_to_glb.py -- <avatar.fbx> <out.glb> [anim1.fbx anim2.fbx ...]
import bpy, sys, os, re

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if len(argv) < 2:
    raise SystemExit("usage: -- <avatar.fbx> <out.glb> [anim.fbx ...]")
avatar_fbx, out_glb, anim_fbxs = argv[0], argv[1], argv[2:]
TEX_MAX = int(os.environ.get('TEX_MAX', 1024)); JPEG_Q = int(os.environ.get('JPEG_Q', 85))

# Fresh scene
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=avatar_fbx, use_anim=False, ignore_leaf_bones=True, automatic_bone_orientation=False)

armature = next((o for o in bpy.data.objects if o.type == 'ARMATURE'), None)
if armature is None:
    raise SystemExit("no armature found in " + avatar_fbx)

# 1. Keep only the hipoly meshes (Rocketbox ships hipoly, midpoly, lowpoly, ultralowpoly in one file)
for o in list(bpy.data.objects):
    if o.type == 'MESH':
        n = o.name.lower()
        if any(k in n for k in ('midpoly', 'lowpoly', 'ultralow', 'ultralowpoly')) and 'hipoly' not in n:
            bpy.data.objects.remove(o, do_unlink=True)

# 2. Materials: rebuild Principled from the avatar's Textures folder (<avatar>/Textures/<mat>_color.tga ...)
tex_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(avatar_fbx))), 'Textures')
def tex(mat_name, kind):
    for ext in ('.tga', '.png', '.jpg'):
        p = os.path.join(tex_dir, f"{mat_name}_{kind}{ext}")
        if os.path.exists(p):
            return bpy.data.images.load(p, check_existing=True)
    return None

for mat in bpy.data.materials:
    base = mat.name.split('.')[0]
    col, nrm, spc = tex(base, 'color'), tex(base, 'normal'), tex(base, 'specular')
    if not col:
        continue
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    bsdf.inputs['Roughness'].default_value = 0.6
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = col
    nt.links.new(t.outputs['Color'], bsdf.inputs['Base Color'])
    if 'opacity' in base:
        nt.links.new(t.outputs['Alpha'], bsdf.inputs['Alpha'])
        for attr, val in (('blend_method', 'HASHED'), ('surface_render_method', 'DITHERED')):
            if hasattr(mat, attr):
                try: setattr(mat, attr, val)
                except Exception: pass
    if nrm:
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = nrm; nrm.colorspace_settings.name = 'Non-Color'
        nm = nt.nodes.new('ShaderNodeNormalMap')
        nt.links.new(tn.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    if spc:
        ts = nt.nodes.new('ShaderNodeTexImage'); ts.image = spc; spc.colorspace_settings.name = 'Non-Color'
        m = nt.nodes.new('ShaderNodeMath'); m.operation = 'MULTIPLY_ADD'; m.inputs[1].default_value = -0.5; m.inputs[2].default_value = 1.0
        nt.links.new(ts.outputs['Color'], m.inputs[0]); nt.links.new(m.outputs['Value'], bsdf.inputs['Roughness'])

# 2b. Shape keys: keep only what lip-sync and expressions need
KEEP_PREFIX = ('AA_VI_',)
KEEP = {'AK_01_BrowDownLeft','AK_02_BrowDownRight','AK_03_BrowInnerUp','AK_09_EyeBlinkLeft','AK_10_EyeBlinkRight',
        'AK_21_EyeWideLeft','AK_22_EyeWideRight','AK_25_JawOpen','AK_27_MouthClose','AK_32_MouthFunnel','AK_38_MouthPucker',
        'AK_44_MouthSmileLeft','AK_45_MouthSmileRight','AK_30_MouthFrownLeft','AK_31_MouthFrownRight','AK_19_EyeSquintLeft','AK_20_EyeSquintRight'}
# FACE=light: a player's face, seen across a room. Blink, three mouth shapes, a smile, the brows: eight, against 32 for somebody you sit and talk to.
if os.environ.get('FACE') == 'light':
    KEEP_PREFIX = ()
    KEEP = {'AK_03_BrowInnerUp', 'AK_09_EyeBlinkLeft', 'AK_10_EyeBlinkRight', 'AK_25_JawOpen', 'AK_44_MouthSmileLeft', 'AK_45_MouthSmileRight', 'AA_VI_11_E', 'AA_VI_14_U'}
for o in bpy.data.objects:
    if o.type == 'MESH' and o.data.shape_keys:
        kb = o.data.shape_keys.key_blocks
        for k in list(kb):
            if k == kb[0]:
                continue
            if k.name.startswith(KEEP_PREFIX) or k.name in KEEP:
                continue
            o.shape_key_remove(k)

# 3. Resize textures
for img in bpy.data.images:
    if img.size[0] > TEX_MAX or img.size[1] > TEX_MAX:
        s = TEX_MAX / max(img.size)
        img.scale(max(1, int(img.size[0] * s)), max(1, int(img.size[1] * s)))

# 4. Animations: import each FBX, move its action onto our armature, strip root translation
def channelbags(a):
    if hasattr(a, 'fcurves'):
        yield a, a.fcurves
        return
    for layer in a.layers:            # Blender 4.4+ layered actions
        for strip in layer.strips:
            for cb in strip.channelbags:
                yield cb, cb.fcurves

def import_anim(path):
    """Import a Rocketbox animation FBX and retarget it onto our avatar by baking world-space
    rotations (and the root's location) through constraints. The animation files carry their own
    rest pose, so copying raw curves would only add wiggles on top of the avatar's A-pose."""
    objs_before = set(bpy.data.objects.keys())
    acts_before = set(bpy.data.actions.keys())
    bpy.ops.import_scene.fbx(filepath=path, use_anim=True, ignore_leaf_bones=True, automatic_bone_orientation=False)
    new_objs = [bpy.data.objects[k] for k in bpy.data.objects.keys() if k not in objs_before]
    src = next((o for o in new_objs if o.type == 'ARMATURE'), None)
    if src is None or not src.animation_data or not src.animation_data.action:
        for o in new_objs: bpy.data.objects.remove(o, do_unlink=True)
        print('no animation in', path); return []
    f0, f1 = (int(round(x)) for x in src.animation_data.action.frame_range)
    for pb in armature.pose.bones:
        if pb.name not in src.pose.bones:
            continue
        c = pb.constraints.new('COPY_ROTATION'); c.target = src; c.subtarget = pb.name
        c.owner_space = 'WORLD'; c.target_space = 'WORLD'
        if pb.parent is None:
            c2 = pb.constraints.new('COPY_LOCATION'); c2.target = src; c2.subtarget = pb.name
            c2.owner_space = 'WORLD'; c2.target_space = 'WORLD'
    scene = bpy.context.scene
    scene.frame_start, scene.frame_end = f0, f1
    bpy.ops.object.select_all(action='DESELECT')
    armature.select_set(True); bpy.context.view_layer.objects.active = armature
    bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.select_all(action='SELECT')
    bpy.ops.nla.bake(frame_start=f0, frame_end=f1, step=1, only_selected=True, visual_keying=True,
                     clear_constraints=True, use_current_action=False, bake_types={'POSE'}, channel_types={'LOCATION', 'ROTATION'})
    bpy.ops.object.mode_set(mode='OBJECT')
    act = armature.animation_data.action
    act.name = re.sub(r'\.max$|\.fbx$', '', os.path.splitext(os.path.basename(path))[0])
    act.use_fake_user = True
    armature.animation_data.action = None
    for o in new_objs:
        bpy.data.objects.remove(o, do_unlink=True)
    for k in list(bpy.data.actions.keys()):
        if k not in acts_before and bpy.data.actions[k] is not act:
            bpy.data.actions.remove(bpy.data.actions[k])
    print('baked', act.name, 'frames', f0, f1)
    return [act]

all_actions = []
for p in anim_fbxs:
    all_actions += import_anim(p)

# Push every action onto the armature's NLA so the glTF exporter picks them all up
armature.animation_data_create()
for act in all_actions:
    track = armature.animation_data.nla_tracks.new()
    track.name = act.name
    strip = track.strips.new(act.name, 1, act)
    if hasattr(strip, 'action_slot') and getattr(act, 'slots', None):
        slot = next((sl for sl in act.slots if getattr(sl, 'target_id_type', 'OBJECT') == 'OBJECT'), act.slots[0])
        strip.action_slot = slot

# 5. Export
bpy.ops.export_scene.gltf(
    filepath=out_glb, export_format='GLB', export_apply=True,
    export_skins=True, export_morph=True, export_morph_normal=False,
    export_animations=True, export_animation_mode='NLA_TRACKS' if 'export_animation_mode' in bpy.ops.export_scene.gltf.get_rna_type().properties.keys() else 'ACTIONS',
    export_image_format='JPEG', export_jpeg_quality=JPEG_Q,
    export_yup=True, export_texcoords=True, export_normals=True, export_materials='EXPORT',
)
print("wrote", out_glb, "actions:", [a.name for a in all_actions])
