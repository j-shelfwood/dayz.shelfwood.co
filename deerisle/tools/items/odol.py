"""
Binarised DayZ model (ODOL v53-v56) reader for the render geometry of one LOD: positions, normals, UVs,
faces, sections (texture + material per face range) and named selections (with their section lists).

Layout follows BisDll (DayZLegacyDev/BisDll-Legacy, Model/ODOL/LOD.cs Read, UVSet.cs, Section.cs,
NamedSelection.cs, EmbeddedMaterial.cs) for versions below 58 (no appID, no muzzleFlash) and below 69
(u16 vertex indices). ModelInfo and animations are not parsed: the LOD start/end address table that
follows them is located by its shape and validated by parsing the LOD it points to.
Usage: from odol import read_lod; m = read_lod(bytes)
"""
import struct
import numpy as np


def lzo1x(src, ip, out_len):
    """LZO1X decode from src[ip] until the end marker; returns (bytes, offset after the stream)."""
    dst = bytearray()

    def rl(base):
        nonlocal ip
        n = 0
        while src[ip] == 0:
            n += 255; ip += 1
        n += base + src[ip]; ip += 1
        return n

    def cp(m, n):
        if m < 0: raise ValueError('lzo back-reference before start')
        if m + n <= len(dst): dst.extend(dst[m:m + n])
        else:
            for _ in range(n): dst.append(dst[m]); m += 1

    state = 'loop'
    t = 0
    if src[ip] > 17:
        t = src[ip] - 17; ip += 1
        if t < 4: state = 'next'
        else: dst += src[ip:ip + t]; ip += t; state = 'first'
    while True:
        if len(dst) > out_len: raise ValueError('lzo overrun')
        if state == 'loop':
            t = src[ip]; ip += 1
            if t >= 16: state = 'match'; continue
            if t == 0: t = rl(15)
            dst += src[ip:ip + t + 3]; ip += t + 3; state = 'first'; continue
        if state == 'first':
            t = src[ip]; ip += 1
            if t >= 16: state = 'match'; continue
            m = len(dst) - 0x0801 - (t >> 2) - (src[ip] << 2); ip += 1
            cp(m, 3); state = 'done'; continue
        if state == 'match':
            if t >= 64:
                m = len(dst) - 1 - ((t >> 2) & 7) - (src[ip] << 3); ip += 1; cp(m, (t >> 5) + 1)
            elif t >= 32:
                t &= 31
                if t == 0: t = rl(31)
                m = len(dst) - 1 - ((src[ip] | (src[ip + 1] << 8)) >> 2); ip += 2; cp(m, t + 2)
            elif t >= 16:
                m = len(dst) - ((t & 8) << 11); t &= 7
                if t == 0: t = rl(7)
                m -= (src[ip] | (src[ip + 1] << 8)) >> 2; ip += 2
                if m == len(dst):
                    if len(dst) != out_len: raise ValueError(f'lzo size {len(dst)} != {out_len}')
                    return bytes(dst), ip
                cp(m - 0x4000, t + 2)
            else:
                m = len(dst) - 1 - (t >> 2) - (src[ip] << 2); ip += 1; cp(m, 2)
            state = 'done'; continue
        if state == 'done':
            t = src[ip - 2] & 3
            state = 'loop' if t == 0 else 'next'; continue
        if state == 'next':
            dst += src[ip:ip + t]; ip += t; t = src[ip]; ip += 1; state = 'match'; continue


class Reader:
    def __init__(self, b, o=0):
        self.b, self.o = b, o

    def u8(self):
        v = self.b[self.o]; self.o += 1; return v

    def i32(self):
        v = struct.unpack_from('<i', self.b, self.o)[0]; self.o += 4; return v

    def u32(self):
        v = struct.unpack_from('<I', self.b, self.o)[0]; self.o += 4; return v

    def f32(self, n=1):
        v = struct.unpack_from(f'<{n}f', self.b, self.o); self.o += 4 * n
        return v[0] if n == 1 else v

    def skip(self, n):
        self.o += n

    def asciiz(self):
        e = self.b.index(b'\0', self.o)
        s = self.b[self.o:e].decode('latin-1'); self.o = e + 1; return s

    def compressed(self, size):
        """ReadCompressed for ODOL >= 44 and < 64: LZO when the expanded size is 1024 bytes or more."""
        if size == 0: return b''
        if size < 1024:
            v = self.b[self.o:self.o + size]; self.o += size; return v
        v, self.o = lzo1x(self.b, self.o, size)
        return v

    def compressed_array(self, elem):
        n = self.i32()
        if not 0 <= n < 5_000_000: raise ValueError(f'bad array count {n}')
        return n, self.compressed(n * elem)

    def condensed_array(self, elem):
        """Count, then a default-fill flag: one element for all, else a compressed array."""
        n = self.i32()
        if not 0 <= n < 5_000_000: raise ValueError(f'bad array count {n}')
        if self.u8():
            v = self.b[self.o:self.o + elem]; self.o += elem
            return n, v * n
        return n, self.compressed(n * elem)


def _material(r):
    """EmbeddedMaterial.ReadObject for material versions 16 and 20. Version 16 follows BisDll: 6 colours,
    32 bytes, specular power, pixel shader, vertex shader, 24 bytes, main light, fog mode. Version 20 (DayZ)
    has 72 bytes BisDll does not know between specular power and pixel shader and no 24-byte block after
    the vertex shader (measured on dz/gear/drinks/canteen.p3d). Returns (name, stage textures)."""
    name = r.asciiz()
    ver = r.u32()
    if ver == 20: r.skip(6 * 16 + 32 + 4 + 72 + 4 * 4)
    elif ver == 16: r.skip(6 * 16 + 32 + 4 + 8 + 24 + 8)
    else: raise ValueError(f'material version {ver} not handled')
    r.asciiz()
    r.skip(8)
    nst = r.u32()
    ntg = r.u32()
    tex = []

    def stage():
        r.skip(4)
        t = r.asciiz()
        r.skip(5)
        return t

    for _ in range(nst): tex.append(stage())
    r.skip(52 * ntg)
    stage()
    return name, tex


def _lod(b, o, ver, end):
    """LOD.Read for 50 <= version < 58."""
    r = Reader(b, o)
    proxies = []
    for _ in range(r.i32()):
        name = r.asciiz(); r.skip(48 + 4)
        sel, _bone, sec = r.i32(), r.i32(), r.i32()
        proxies.append({'model': name, 'selection': sel, 'section': sec})
    n = r.i32(); r.skip(4 * n)
    for _ in range(r.i32()):
        k = r.i32(); r.skip(4 * k)
    nverts = r.u32()
    if ver >= 51: r.f32()
    r.skip(8)
    bmin, bmax = r.f32(3), r.f32(3)
    r.skip(12 + 4)
    textures = [r.asciiz() for _ in range(r.i32())]
    materials = [_material(r) for _ in range(r.i32())]
    r.compressed_array(2); r.compressed_array(2)
    nfaces = r.u32(); poly_size = r.u32(); r.skip(2)
    faces, poly_start = [], r.o
    for _ in range(nfaces):
        k = r.u8()
        if k not in (3, 4): raise ValueError(f'face with {k} vertices')
        faces.append(struct.unpack_from(f'<{k}H', b, r.o)); r.o += 2 * k
    sections = []
    for _ in range(r.i32()):
        lo, hi = r.i32(), r.i32()
        r.skip(8 + 4)
        tex = struct.unpack_from('<h', b, r.o)[0]; r.o += 2
        r.skip(4)
        mat = r.i32()
        if mat == -1: r.asciiz()
        if ver >= 36:
            r.skip(4 * r.u32())
        else:
            r.skip(4)
        sections.append({'lo': lo, 'hi': hi, 'texture': tex, 'material': mat})
    sels, sel_faces = {}, []
    for _ in range(r.i32()):
        name = r.asciiz()
        n, raw = r.compressed_array(2)
        sel_faces.append(np.frombuffer(raw, '<u2')[:n])
        r.skip(4)
        r.u8()
        n, raw = r.compressed_array(4)
        secs = list(struct.unpack_from(f'<{n}i', raw)) if n else []
        r.compressed_array(2)
        r.compressed(r.i32())
        sels[name.lower()] = secs
    for _ in range(r.u32()): r.asciiz(); r.asciiz()
    for _ in range(r.i32()):
        r.f32(); r.skip(12 * r.u32())
    r.skip(12)
    r.u8(); r.u32()
    r.condensed_array(4)
    uvsets = []
    first = True
    nuv = 1
    while len(uvsets) < nuv:
        mn_u, mn_v, mx_u, mx_v = r.f32(4)
        n = r.u32()
        if r.u8():
            raw = b[r.o:r.o + 4] * n; r.o += 4
        else:
            raw = r.compressed(4 * n)
        q = np.frombuffer(raw, '<i2').reshape(-1, 2).astype(np.float64)
        uv = np.empty_like(q)
        uv[:, 0] = (q[:, 0] + 32767) / 65536.0 * (mx_u - mn_u) + mn_u
        uv[:, 1] = (q[:, 1] + 32767) / 65536.0 * (mx_v - mn_v) + mn_v
        uvsets.append(uv)
        if first: nuv = r.u32(); first = False
    n, raw = r.compressed_array(12)
    pos = np.frombuffer(raw, '<f4').reshape(-1, 3).astype(np.float64)
    n, raw = r.condensed_array(4)
    packed = np.frombuffer(raw, '<i4')
    comp = np.stack([(packed >> s) & 1023 for s in (0, 10, 20)], 1)
    comp = np.where(comp > 511, comp - 1024, comp)
    normals = comp / 511.0
    if r.o > end: raise ValueError('LOD read past its end address')
    if not (len(pos) == len(normals) == len(uvsets[0]) == nverts):
        raise ValueError(f'vertex counts differ: pos {len(pos)} nrm {len(normals)} uv {len(uvsets[0])} n {nverts}')
    proxy_faces = sorted({int(f) for p in proxies if 0 <= p['selection'] < len(sel_faces) for f in sel_faces[p['selection']]})
    return {'proxies': proxies, 'proxy_faces': proxy_faces, 'positions': pos, 'normals': normals, 'uv': uvsets[0], 'faces': faces, 'poly_start': poly_start,
            'poly_size': poly_size, 'sections': sections, 'selections': sels, 'textures': textures,
            'materials': materials, 'bbox': (bmin, bmax)}


def lod_table(b, nlods):
    """Offset of the start/end address table: nlods u32 starts, nlods u32 ends, nlods bool `permanent`."""
    size = len(b)
    for o in range(12 + 4 * nlods, size - 9 * nlods):
        st = struct.unpack_from(f'<{nlods}I', b, o)
        if not (o < st[0] < size): continue
        en = struct.unpack_from(f'<{nlods}I', b, o + 4 * nlods)
        if all(o < s < e <= size for s, e in zip(st, en)) and all(x in (0, 1) for x in b[o + 8 * nlods:o + 9 * nlods]):
            iv = sorted(zip(st, en))
            if all(iv[i][1] <= iv[i + 1][0] for i in range(len(iv) - 1)):
                return st, en
    raise ValueError('LOD address table not found')


def read_lod(b, index=0):
    """Geometry of LOD `index` (0 = the most detailed resolution LOD)."""
    if b[:4] != b'ODOL': raise ValueError('not ODOL')
    ver, nlods = struct.unpack_from('<2I', b, 4)
    if not 50 <= ver < 58: raise ValueError(f'ODOL version {ver} not handled')
    res = struct.unpack_from(f'<{nlods}f', b, 12)
    st, en = lod_table(b, nlods)
    m = _lod(b, st[index], ver, en[index])
    m.update(version=ver, resolution=res[index], resolutions=res)
    return m


def section_faces(m):
    """Face index range [first, last) of each section: section bounds are byte offsets into the polygon
    block counted as 8 bytes per triangle and 10 per quad (Section.getFaceIndexes, u16 indices)."""
    starts, acc = [], 0
    for f in m['faces']:
        starts.append(acc); acc += 8 if len(f) == 3 else 10
    starts.append(acc)
    import bisect
    return [(bisect.bisect_left(starts, s['lo']), bisect.bisect_left(starts, s['hi'])) for s in m['sections']]
