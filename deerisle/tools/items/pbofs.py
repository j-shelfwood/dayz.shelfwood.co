"""
Virtual file system over DayZ PBOs: indexes every entry under its engine path (PBO prefix + entry name,
lowercase, forward slashes) and reads single entries on demand, decompressing LZSS ("Cprs") entries.
Usage as module: fs = PboFs(index_path, pbo_paths); fs.read('dz/gear/drinks/canteen.p3d') -> bytes | None
"""
import json, os, struct
from decode_lzss import lzss

def _cstr(b, o):
    e = b.index(b'\0', o)
    return b[o:e].decode('latin-1'), e + 1

def index_pbo(path):
    """Returns {engine path: [pbo, offset, size, method, orig]} for one PBO."""
    with open(path, 'rb') as f:
        head = f.read(4 << 20)
        o, prefix, ents, first = 0, '', [], True
        while True:
            while True:
                try:
                    name, o2 = _cstr(head, o); break
                except ValueError:
                    f.seek(0); head = f.read(len(head) * 2)
            if o2 + 20 > len(head):
                f.seek(0); head = f.read(len(head) * 2); continue
            o = o2
            meth, orig, _res, _ts, size = struct.unpack_from('<5I', head, o); o += 20
            if first and name == '' and meth == 0x56657273:
                while True:
                    k, o = _cstr(head, o)
                    if k == '': break
                    v, o = _cstr(head, o)
                    if k.lower() == 'prefix': prefix = v
                first = False; continue
            first = False
            if name == '': break
            ents.append((name, meth, orig, size))
    pre = prefix.replace('\\', '/').strip('/').lower()
    out, data = {}, o
    for name, meth, orig, size in ents:
        p = (pre + '/' if pre else '') + name.replace('\\', '/').lower()
        out[p] = [path, data, size, meth, orig]; data += size
    return out

class PboFs:
    def __init__(self, index_path, pbos):
        idx = json.load(open(index_path)) if os.path.exists(index_path) else {}
        stale = [p for p in pbos if p not in idx.get('pbos', {}) or idx['pbos'][p] != os.path.getmtime(p)]
        if stale or set(idx.get('pbos', {})) != set(pbos):
            ents = {}
            for p in pbos: ents.update(index_pbo(p))
            idx = {'pbos': {p: os.path.getmtime(p) for p in pbos}, 'entries': ents}
            json.dump(idx, open(index_path, 'w'))
        self.entries = idx['entries']

    def has(self, path):
        return path.lower().lstrip('/') in self.entries

    def read(self, path):
        e = self.entries.get(path.replace('\\', '/').lower().lstrip('/'))
        if not e: return None
        pbo, off, size, meth, orig = e
        with open(pbo, 'rb') as f:
            f.seek(off); data = f.read(size)
        return lzss(data, orig) if meth == 0x43707273 else data
