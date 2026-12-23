import struct,json,sys
S=sys.argv[1]
for src,body in {1:0,3:1,0:2,2:3,5:4,7:5,4:6,6:7}.items():
    d=open(f'{S}/people/out/{src}.b.glb','rb').read(); L=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+L]); rest=d[20+L:]
    for a in j['animations']:
        for w in ('idle','walk','run','talk'):
            if '_'+w in a['name']: a['name']=w; break
    for m in j['materials']:
        p=m['pbrMetallicRoughness']; p.pop('metallicRoughnessTexture',None); p['metallicFactor']=0; m.pop('extensions',None)
        p['roughnessFactor']=0.58 if 'head' in m['name'] else 0.7 if 'opacity' in m['name'] else 0.85
        if 'normalTexture' in m: m['normalTexture']['scale']=1.0
        if 'opacity' in m['name']: m['alphaMode']='BLEND'; m.pop('alphaCutoff',None); m['doubleSided']=True
    b=json.dumps(j,separators=(',',':')).encode(); b+=b' '*((4-len(b)%4)%4)
    out=d[:12]+struct.pack('<I',len(b))+d[16:20]+b+rest; out=out[:8]+struct.pack('<I',len(out))+out[12:]
    open(f'{S}/walls/public/models/rocketbox-v{body}.glb','wb').write(out)
    print(body,len(out),[a['name'] for a in j['animations']],[(m['name'],m.get('alphaMode')) for m in j['materials']],sum(j['accessors'][p['indices']]['count']//3 for m in j['meshes'] for p in m['primitives']))
