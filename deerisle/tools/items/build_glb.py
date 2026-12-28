"""
Converts each item's look (work/looks.json: model + hiddenSelections + hiddenSelectionsTextures) into a GLB:
LOD 0 of the binarised model, one primitive and one material per textured section, the section texture
replaced by the config override for every hidden selection whose named selection lists that section.
Model space is DayZ's left-handed x right, y up, z forward; z is negated for glTF and the winding chosen
so that faces turn towards their stored vertex normals.
Usage: uv run --with numpy --with pillow python3 -I deerisle/tools/items/build_glb.py [class ...]   -> glb/<class>.glb, work/glb-report.json in the workdir
"""
import io, json, os, re, struct, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paths import WORK, INDEX, LOOKS, PBOS
from pbofs import PboFs
from odol import read_lod, section_faces
import paa

SPECIAL_LOD = 1e4
TEX_MAX = 1024


def procedural(path):
    """#(argb,8,8,3)color(r,g,b,a,tag) -> RGBA image, else None."""
    m = re.match(r'#\(\w+,\d+,\d+,\d+\)color\(([^)]*)\)', path)
    if not m: return None
    v = [float(x) for x in m.group(1).split(',')[:4]]
    return Image.new('RGBA', (4, 4), tuple(int(round(max(0, min(1, c)) * 255)) for c in v))


def texture(fs, path, cache):
    """Decoded texture for an engine path, or (None, reason)."""
    key = path.lower().replace('\\', '/').lstrip('/')
    if key in cache: return cache[key]
    img = procedural(path)
    if img is None:
        p = key.replace('\\', '/').lstrip('/')
        data = fs.read(p) or fs.read(re.sub(r'\.(tga|png)$', '.paa', p))
        if data is None: cache[key] = (None, f'texture not found: {p}'); return cache[key]
        try: img = paa.load(data, TEX_MAX)
        except Exception as e: cache[key] = (None, f'texture decode {p}: {e}'); return cache[key]
    cache[key] = (img, None)
    return cache[key]


def encode(img):
    """PNG when the texture carries alpha, else JPEG. Returns (bytes, mime, has_alpha)."""
    a = np.asarray(img)[:, :, 3]
    buf = io.BytesIO()
    if a.min() < 250:
        img.save(buf, 'PNG', optimize=True); return buf.getvalue(), 'image/png', True
    img.convert('RGB').save(buf, 'JPEG', quality=88); return buf.getvalue(), 'image/jpeg', False


def section_textures(m, look):
    """Texture path per section after applying hiddenSelectionsTextures by named selection."""
    tex = [m['textures'][s['texture']] if 0 <= s['texture'] < len(m['textures']) else '' for s in m['sections']]
    tex = [t.lower().replace('\\', '/').lstrip('/') for t in tex]
    applied = []
    for name, t in zip(look['hiddenSelections'], look['hiddenSelectionsTextures']):
        if not t: continue
        secs = m['selections'].get(name.lower())
        if secs is None: applied.append(f'{name}: no such selection'); continue
        for s in secs:
            if 0 <= s < len(tex): tex[s] = t
        applied.append(f'{name} -> {len(secs)} section(s)')
    return tex, applied


def winding(pos, nrm, tris):
    """+1 when (a, b, c) faces along the vertex normals in glTF space, -1 when reversed; plus agreement."""
    a, b, c = pos[tris[:, 0]], pos[tris[:, 1]], pos[tris[:, 2]]
    g = np.cross(b - a, c - a)
    n = nrm[tris].sum(1)
    d = np.einsum('ij,ij->i', g, n)
    agree = float((d > 0).mean()) if len(d) else 0.0
    return (1 if agree >= 0.5 else -1), max(agree, 1 - agree)


def build(fs, look, cache):
    data = fs.read(look['model'])
    if data is None: raise ValueError(f'model not found: {look["model"]}')
    m = read_lod(data)
    if m['resolution'] >= SPECIAL_LOD:
        raise ValueError(f'no visual LOD (first LOD is special resolution {m["resolution"]:g})')
    pos = m['positions'] * np.array([1, 1, -1])
    nrm = m['normals'] * np.array([1, 1, -1])
    uv = m['uv']
    tris_of = []
    hidden = set(m['proxy_faces'])
    for fi, f in enumerate(m['faces']):
        if fi in hidden: tris_of.append([]); continue
        tris_of.append([(f[0], f[1], f[2])] if len(f) == 3 else [(f[0], f[1], f[2]), (f[0], f[2], f[3])])
    tex, applied = section_textures(m, look)
    ranges = section_faces(m)
    all_tris = np.array([t for ts in tris_of for t in ts], dtype=np.int64)
    sign, agree = winding(pos, nrm, all_tris)
    prims, notes = [], []
    for si, ((lo, hi), t) in enumerate(zip(ranges, tex)):
        if not t: continue
        tris = np.array([tt for fi in range(lo, hi) for tt in tris_of[fi]], dtype=np.uint32)
        if not len(tris): continue
        if sign < 0: tris = tris[:, ::-1].copy()
        img, err = texture(fs, t, cache)
        if err: notes.append(err)
        prims.append((tris, t, img))
    if not prims: raise ValueError('no textured section in LOD 0')
    used = np.unique(np.concatenate([p[0].ravel() for p in prims]))
    remap = np.full(len(pos), -1, np.int64); remap[used] = np.arange(len(used))
    prims = [(remap[t].astype(np.uint32), path, img) for t, path, img in prims]
    pos, nrm, uv = pos[used], nrm[used], uv[used]
    return write_glb(pos, nrm, uv, prims), {
        'model': look['model'], 'lod0_resolution': m['resolution'], 'vertices': int(len(used)), 'faces': len(m['faces']),
        'sections': len(m['sections']), 'drawn_sections': len(prims), 'winding_sign': sign, 'winding_agreement': round(agree, 3),
        'textures': sorted({p[1] for p in prims}), 'overrides': applied, 'notes': notes,
        'bbox': [pos.min(0).round(3).tolist(), pos.max(0).round(3).tolist()],
        'outward_normals': round(float((np.einsum('ij,ij->i', nrm, pos - pos.mean(0)) > 0).mean()), 3),
    }


def write_glb(pos, nrm, uv, prims):
    bin_ = bytearray()
    views, accs = [], []

    def add(arr, target=None):
        while len(bin_) % 4: bin_.append(0)
        off = len(bin_); raw = arr.tobytes(); bin_.extend(raw)
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(raw)}
        if target: v['target'] = target
        views.append(v); return len(views) - 1

    def acc(arr, typ, comp, target, minmax=False):
        a = {'bufferView': add(arr, target), 'componentType': comp, 'count': int(arr.shape[0]), 'type': typ}
        if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        accs.append(a); return len(accs) - 1

    n = nrm / np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-9)
    ap = acc(pos.astype(np.float32), 'VEC3', 5126, 34962, True)
    an = acc(n.astype(np.float32), 'VEC3', 5126, 34962)
    at = acc(uv.astype(np.float32), 'VEC2', 5126, 34962)
    images, textures, materials, primitives, tex_index = [], [], [], [], {}
    for tris, path, img in prims:
        mat = {'name': path, 'doubleSided': True, 'pbrMetallicRoughness': {'metallicFactor': 0.0, 'roughnessFactor': 0.8}}
        if img is not None:
            if path not in tex_index:
                data, mime, alpha = encode(img)
                images.append({'bufferView': add(np.frombuffer(data, np.uint8)), 'mimeType': mime})
                textures.append({'source': len(images) - 1, 'sampler': 0})
                tex_index[path] = (len(textures) - 1, alpha)
            ti, alpha = tex_index[path]
            mat['pbrMetallicRoughness']['baseColorTexture'] = {'index': ti}
            if alpha: mat['alphaMode'] = 'MASK'; mat['alphaCutoff'] = 0.5
        else:
            mat['pbrMetallicRoughness']['baseColorFactor'] = [1, 0, 1, 1]
        materials.append(mat)
        ai = acc(tris.ravel().astype(np.uint32), 'SCALAR', 5125, 34963)
        primitives.append({'attributes': {'POSITION': ap, 'NORMAL': an, 'TEXCOORD_0': at}, 'indices': ai, 'material': len(materials) - 1})
    while len(bin_) % 4: bin_.append(0)
    gltf = {'asset': {'version': '2.0', 'generator': 'deerisle-items build_glb.py'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
            'nodes': [{'mesh': 0}], 'meshes': [{'primitives': primitives}], 'materials': materials,
            'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}],
            'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497}]}
    if images: gltf['images'] = images; gltf['textures'] = textures
    js = json.dumps(gltf, separators=(',', ':')).encode()
    js += b' ' * (-len(js) % 4)
    total = 12 + 8 + len(js) + 8 + len(bin_)
    return struct.pack('<4sII', b'glTF', 2, total) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(bin_), b'BIN\0') + bytes(bin_)


def main(only):
    fs = PboFs(INDEX, PBOS)
    looks = json.load(open(LOOKS))
    rp = f'{WORK}/work/glb-report.json'
    report = json.load(open(rp)) if os.path.exists(rp) and only else {}
    cache = {}
    os.makedirs(f'{WORK}/glb', exist_ok=True)
    for look in looks:
        if only and look['class'] not in only: continue
        out = f'{WORK}/glb/{look["class"]}.glb'
        try:
            glb, info = build(fs, look, cache)
            open(out, 'wb').write(glb)
            report[look['class']] = {'ok': True, 'bytes': len(glb), **info}
            print('OK  ', look['class'], len(glb), info['winding_agreement'], info['overrides'], info['notes'])
        except Exception as e:
            if os.path.exists(out): os.remove(out)
            report[look['class']] = {'ok': False, 'model': look['model'], 'error': str(e)}
            print('FAIL', look['class'], e)
    json.dump(report, open(rp, 'w'), indent=1)


if __name__ == '__main__':
    main(set(sys.argv[1:]))
