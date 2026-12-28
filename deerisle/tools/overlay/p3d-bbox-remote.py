# Reads the model bounding box of every .p3d listed in models.tsv straight out of the PBOs on tesseract over SFTP,
# with ranged reads: each PBO header is read once (a few hundred KB), then 512 bytes at the start of each wanted model.
# Nothing is copied whole and nothing runs on the remote host. Same ODOL header layout as moon/tools/p3d-bbox.py:
# "ODOL", u32 version, u32 lodCount, f32 resolutions[lodCount], ModelInfo (i32 special, f32 sphere, f32 geoSphere,
# i32 remarks, i32 andHints, i32 orHints, f32[3] aimingCenter, u32 color, u32 colorType, f32 viewDensity,
# f32[3] bboxMin, f32[3] bboxMax) in model space (x aside, y up, z dir).
# usage: uv run --with paramiko python3 -I deerisle/tools/overlay/p3d-bbox-remote.py <models.tsv> <out bbox.tsv>
import os, struct, sys
import paramiko

HOST, USER = '192.168.178.245', 'Shelfwood'
DAYZ = '/C:/Program Files (x86)/Steam/steamapps/common/DayZ'
MOD = '/C:/Program Files (x86)/Steam/steamapps/workshop/content/221100/1750506510/Addons'
SKIP_PBO = ('navmesh', 'sounds', 'scripts', 'ai', 'ce', 'weapons', 'survivalists_weapons_jmc', 'surfaces', 'data',
            'snowvegetation', 'rocks', 'world')


def header(f):
    """Parse a PBO header from a remote file; returns {'prefix\\entry' lowercase: (offset, size, packing)}."""
    buf, chunk = b'', 1 << 18
    while True:
        buf += f.read(chunk)
        try:
            return parse(buf)
        except (ValueError, struct.error):
            if len(buf) > 64 << 20: raise


def parse(b):
    o, first, prefix, ents = 0, True, '', []
    while True:
        e = b.index(b'\0', o); name = b[o:e].decode('latin-1'); o = e + 1
        meth, orig, res, ts, size = struct.unpack_from('<5I', b, o); o += 20
        if first and name == '' and meth == 0x56657273:
            while True:
                e = b.index(b'\0', o); k = b[o:e].decode('latin-1'); o = e + 1
                if not k: break
                e = b.index(b'\0', o); v = b[o:e].decode('latin-1'); o = e + 1
                if k.lower() == 'prefix': prefix = v.strip('\\')
            first = False; continue
        first = False
        if name == '': break
        ents.append((name, meth, size))
    out, off = {}, o
    for name, meth, size in ents:
        out[(prefix + '\\' + name).lower()] = (off, size, meth)
        off += size
    return out


models_tsv, dst = sys.argv[1:3]
want = {l.rstrip('\n').split('\t')[1] for l in open(models_tsv) if l.strip()}
c = paramiko.SSHClient(); c.load_system_host_keys(); c.set_missing_host_key_policy(paramiko.RejectPolicy())
c.connect(HOST, username=USER, key_filename=os.path.expanduser('~/.ssh/id_ed25519'))
s = c.open_sftp()
pbos = [f'{DAYZ}/Addons/{n}' for n in s.listdir(f'{DAYZ}/Addons') if n.startswith('structures_') and n.endswith('.pbo')]
pbos += [f'{DAYZ}/sakhal/Addons/structures_sakhal.pbo']
pbos += [f'{MOD}/{n}' for n in s.listdir(MOD) if n.endswith('.pbo') and n[:-4].lower() not in SKIP_PBO]
found = {}
for p in sorted(pbos):
    with s.open(p, 'rb') as f:
        idx = header(f)
    hit = 0
    for k, v in idx.items():
        if k in want and k not in found: found[k] = (p, *v); hit += 1
    if hit: print(f'{os.path.basename(p)}: {hit}', file=sys.stderr)
rows, skipped, versions = [], [], {}
for m in sorted(want):
    if m not in found: skipped.append((m, 'not found')); continue
    p, off, size, meth = found[m]
    with s.open(p, 'rb') as f:
        f.seek(off); h = f.read(512)
    if meth != 0 or h[:4] != b'ODOL': skipped.append((m, f'packing {meth:#x} magic {h[:4]!r}')); continue
    ver, n = struct.unpack_from('<2I', h, 4)
    versions[ver] = versions.get(ver, 0) + 1
    bb = struct.unpack_from('<6f', h, 12 + 4 * n + 48)
    if not all(bb[i] <= bb[i + 3] and abs(bb[i]) < 2000 and abs(bb[i + 3]) < 2000 for i in range(3)):
        skipped.append((m, f'implausible bbox {bb}')); continue
    rows.append(m + '\t' + '\t'.join(f'{v:.3f}' for v in bb))
with open(dst, 'w') as f:
    f.write('model\tminx\tminy\tminz\tmaxx\tmaxy\tmaxz\n' + '\n'.join(rows) + '\n')
print(f'models {len(want)} bbox {len(rows)} skipped {len(skipped)} odol versions {versions}')
for m, why in skipped: print('skip', m, why)
