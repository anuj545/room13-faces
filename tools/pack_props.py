# blender -b -P tools/pack_props.py -- <folder of Poly Haven gltf folders> <out.glb> [max triangles] [texture size]
import bpy, sys, os
src, out, cap, px = (sys.argv[sys.argv.index('--') + 1:] + ['3500', '512'])[:4]; cap, px = int(cap), int(px)
big = {'covered_car': (6000, 1024), 'metal_office_desk': (4000, 1024), 'mid_century_lounge_chair': (4000, 1024), 'vintage_day_bed': (2800, 1024)}
bpy.ops.wm.read_factory_settings(use_empty=True)
for name in sorted(os.listdir(src)):
    f = os.path.join(src, name, name + '.gltf')
    if not os.path.exists(f): continue
    before, ib = set(bpy.data.objects), set(bpy.data.images); bpy.ops.import_scene.gltf(filepath=f); new = [o for o in bpy.data.objects if o not in before]
    tcap, tpx = big.get(name, (cap, px)); meshes = [o for o in new if o.type == 'MESH']
    tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes)
    for o in meshes:
        if tris > tcap: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tcap / tris; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
    root = bpy.data.objects.new('prop_' + name, None); bpy.context.scene.collection.objects.link(root)
    for o in new:
        if o.parent is None: o.parent = root
    for im in set(bpy.data.images) - ib:
        if max(im.size) > tpx: im.scale(tpx, tpx)
    print('packed', name, tris, '->', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in meshes))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_image_format='WEBP', export_image_quality=72, export_animations=False, export_yup=True)
