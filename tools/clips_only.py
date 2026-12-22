# python3 -I tools/clips_only.py in.glb out.glb clip [clip ...]   Keeps the skeleton nodes and the named clips, drops meshes, skins and textures.
import struct, json, sys
src, out, keep = sys.argv[1], sys.argv[2], sys.argv[3:]
f = open(src, 'rb'); f.read(12); n, = struct.unpack('<I', f.read(4)); f.read(4); j = json.loads(f.read(n)); f.read(8); b = f.read()
A, V = j['accessors'], j['bufferViews']; anims = [a for a in j['animations'] if a['name'] in keep]
acc, views, blob, seen = [], [], bytearray(), {}
def take(i):
    if i in seen: return seen[i]
    a = dict(A[i]); v = V[a['bufferView']]; w = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']] * 4; s = v.get('byteOffset', 0) + a.pop('byteOffset', 0)
    assert a['componentType'] == 5126 and 'byteStride' not in v; views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': w * a['count']}); blob.extend(b[s:s + w * a['count']]); a['bufferView'] = len(views) - 1; acc.append(a); seen[i] = len(acc) - 1; return seen[i]
for a in anims:
    ch, sm = [], []
    for c in a['channels']:
        name = j['nodes'][c['target']['node']].get('name', ''); path = c['target']['path']
        if path == 'scale' or (path == 'translation' and 'Pelvis' not in name): continue  # bone lengths belong to each body
        s = a['samplers'][c['sampler']]; sm.append({'input': take(s['input']), 'output': take(s['output']), 'interpolation': s.get('interpolation', 'LINEAR')}); ch.append({'sampler': len(sm) - 1, 'target': c['target']})
    a['channels'], a['samplers'] = ch, sm
nodes = [{k: v for k, v in x.items() if k not in ('mesh', 'skin')} for x in j['nodes']]
g = {'asset': j['asset'], 'scene': 0, 'scenes': j['scenes'], 'nodes': nodes, 'animations': anims, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}
t = json.dumps(g, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
open(out, 'wb').write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(t) + 8 + len(blob)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(blob), b'BIN\0') + blob); print(out, 12 + 16 + len(t) + len(blob), [a['name'] for a in anims])
