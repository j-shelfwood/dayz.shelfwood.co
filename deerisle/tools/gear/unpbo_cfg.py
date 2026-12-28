# Extract only config, stringtable and script entries from a PBO, reading by seek
# instead of loading the whole archive (Survivalists_Weapons_JMC.pbo is 731 MB).
# usage: python3 -I deerisle/tools/gear/unpbo_cfg.py <pbo> <outdir>
import os
import re
import struct
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'tools'))
from decode_lzss import lzss

KEEP = re.compile(r'(^|/)(config\.(bin|cpp)|stringtable\.csv)$|\.(hpp|h|c)$', re.I)


def cstr(f):
    out = bytearray()
    while True:
        c = f.read(1)
        if not c or c == b'\0':
            return out.decode('latin-1')
        out += c


pbo, outdir = sys.argv[1], sys.argv[2]
ents = []
with open(pbo, 'rb') as f:
    first = True
    while True:
        name = cstr(f)
        meth, orig, _res, _ts, size = struct.unpack('<5I', f.read(20))
        if first and name == '' and meth == 0x56657273:
            while cstr(f) != '':
                cstr(f)
            first = False
            continue
        first = False
        if name == '':
            break
        ents.append((name.replace('\\', '/'), meth, orig, size))
    off = f.tell()
    kept = 0
    for name, meth, orig, size in ents:
        if KEEP.search(name):
            f.seek(off)
            data = f.read(size)
            if meth == 0x43707273:
                data = lzss(data, orig)
            p = os.path.join(outdir, name)
            os.makedirs(os.path.dirname(p) or '.', exist_ok=True)
            with open(p, 'wb') as o:
                o.write(data)
            kept += 1
        off += size
print(f'{pbo}: {len(ents)} entries, {kept} extracted')
