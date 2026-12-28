# Turns every placed structure in the Deer Isle wrp into a rotated ground footprint (4 corners in game metres).
# Inputs: objects-rot.tsv (tools/parse-wrp.ts of this repo: position plus rotation axes) and bbox.tsv (p3d-bbox-remote.py).
# Footprint = the two model axes that lie most horizontal (aside and dir for upright objects), as in
# moon/tools/build-buildings.ts. Skipped: models without a bbox, road decals, anything under 2 m2, the interior sets
# of underground locations (INTERIOR), rock and ice terrain pieces (TERRAIN), and any other object whose top lies more than 3 m below the lowest ground
# clutter placed within 30 m of it (clutter sits on the terrain; trees are stored at their centre, so they are not
# used), which removes the rest of the buried geometry.
# usage: python3 -I deerisle/tools/overlay/footprints.py <objects-rot.tsv> <models.tsv> <bbox.tsv> <out footprints.tsv>
import math, re, sys
from collections import defaultdict

objs, models_tsv, bbox_tsv, dst = sys.argv[1:5]
want = {l.rstrip('\n').split('\t')[1] for l in open(models_tsv) if l.strip()}
bbox = {}
for l in list(open(bbox_tsv))[1:]:
    m, *v = l.rstrip('\n').split('\t'); bbox[m] = [float(x) for x in v]
CELL, DEPTH = 20.0, 3.0
INTERIOR = re.compile(r'\\decals\\|jmc_di_objects\\(subway|sewer|basement)\\|jmc_di_objects\\stonefloor|'
                      r'deerisle\\objects\\(dungeon|dungeon2|zisb_modular_caves_for_deerisle|sciencelab|iceland_facility|lab)\\|'
                      r'structures_bliss\\underground\\(?!entrance)|^tk\\cave\\')
TERRAIN = re.compile(r'iceland\\(rock_\d|jmc_ice_rockchunks|jmc_flamedungeon_largerocks|jmc_ice_snowslope|jmc_ice_snow_rock_wall|'
                     r'jmc_ice_snowy_rock_terrain|jmc_ice_cliffs|jmc_ice_outside_jaggedcliff|jmc_ice_nordrock|jmc_icet3_chunk|'
                     r'jmc_ice_deco2_snowrocks|jmc_ice_crystals)|\\rubble_rocks|\\path(enoch)?_rock')
veg, rows, skipped_interior = defaultdict(list), [], 0
with open(objs) as f:
    next(f)
    for l in f:
        p = l.rstrip('\n').split('\t'); m = p[1].lower()
        if '\\clutter\\' in m and m.startswith(('dz\\plants', 'tk\\vegetation')):
            veg[(int(float(p[2]) // CELL), int(float(p[4]) // CELL))].append(float(p[3]))
        elif m in want:
            if INTERIOR.search(m) or TERRAIN.search(m): skipped_interior += 1
            else: rows.append((m, *map(float, p[2:14])))
ground = {k: min(v) for k, v in veg.items()}


def terrain(x, z):
    cx, cz = int(x // CELL), int(z // CELL)
    near = [ground[(cx + i, cz + j)] for i in (-1, 0, 1) for j in (-1, 0, 1) if (cx + i, cz + j) in ground]
    return min(near) if near else None


stats, under = defaultdict(int), defaultdict(int); used = set()
with open(dst, 'w') as out:
    out.write('model\tx0\tz0\tx1\tz1\tx2\tz2\tx3\tz3\n')
    for m, x, y, z, ax, az, dx, dz, ux, uz, ay, uy, dy in rows:
        b = bbox.get(m)
        if not b: stats['nobox'] += 1; continue
        minx, miny, minz, maxx, maxy, maxz = b
        top = y + max(ay * minx, ay * maxx) + max(uy * miny, uy * maxy) + max(dy * minz, dy * maxz)
        t = terrain(x, z)
        if t is not None and top < t - DEPTH: stats['underground'] += 1; under[m.split('\\')[2]] += 1; continue
        axes = sorted([(ax, az, minx, maxx), (ux, uz, miny, maxy), (dx, dz, minz, maxz)],
                      key=lambda s: -math.hypot(s[0], s[1]) * (s[3] - s[2]))
        p, q, r = axes
        cx, cz = x + r[0] * (r[2] + r[3]) / 2, z + r[1] * (r[2] + r[3]) / 2
        area = abs(p[0] * q[1] - p[1] * q[0]) * (p[3] - p[2]) * (q[3] - q[2])
        if area < 2: stats['small'] += 1; continue
        pts = [(cx + p[0] * lp + q[0] * lq, cz + p[1] * lp + q[1] * lq)
               for lp, lq in ((p[2], q[2]), (p[3], q[2]), (p[3], q[3]), (p[2], q[3]))]
        out.write(m + '\t' + '\t'.join(f'{v:.2f}' for pt in pts for v in pt) + '\n')
        stats['drawn'] += 1; used.add(m)
print(f"interior and terrain sets {skipped_interior} candidates {len(rows)} drawn {stats['drawn']} small {stats['small']} underground {stats['underground']} "
      f"nobox {stats['nobox']} models drawn {len(used)} models with bbox {len(bbox)} of {len(want)}")
print('buried by folder', dict(sorted(under.items(), key=lambda kv: -kv[1])))
