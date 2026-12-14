# Draws footprints.tsv as a transparent Leaflet tile pyramid matching tools/make-tiles.py of dayz.shelfwood.co
# (L.CRS.Simple, lat = z, lng = x, zoomOffset 6, file zoom Z = leaflet zoom + 6, 2^(Z-6) px per metre, files
# {Z}/{x}/{y}.png with y = floor(-lat*2^n/256) <= -1). Each zoom is rendered at its own scale, so the 1 px outline
# stays 1 px. Pixels are palette indices (0 clear, 1 fill, 2 outline) saved as palette PNGs with per-index alpha.
# Every tile is written, empty ones included, so Leaflet never asks for a missing file.
# usage: uv run --with pillow python3 -I tools/make-overlay-tiles.py <footprints.tsv> <outdir> [zmin=3] [zmax=6]
import math, os, sys
from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = None
src, out = sys.argv[1], sys.argv[2]
zmin = int(sys.argv[3]) if len(sys.argv) > 3 else 3
zmax = int(sys.argv[4]) if len(sys.argv) > 4 else 6
SIZE, T = 16384, 256
PALETTE = [0, 0, 0, 245, 245, 240, 255, 255, 255]
ALPHA = bytes([0, 90, 220])
polys = []
with open(src) as f:
    next(f)
    for l in f:
        v = list(map(float, l.rstrip('\n').split('\t')[1:9]))
        polys.append([(v[i], v[i + 1]) for i in range(0, 8, 2)])


def render(Z):
    """Full map image for file zoom Z, row 0 = north."""
    s = 2.0 ** (Z - 6); S = int(SIZE * s)
    img = Image.new('L', (S, S), 0); d = ImageDraw.Draw(img)
    px = [[(x * s, S - z * s) for x, z in p] for p in polys]
    for p in px: d.polygon(p, fill=1)
    for p in px: d.line(p + [p[0]], fill=2, width=1)
    return img


total = 0
for Z in range(zmax, zmin - 1, -1):
    img = render(Z); S = img.size[0]; nt = math.ceil(S / T)
    n = 0
    for tx in range(nt):
        os.makedirs(f'{out}/{Z}/{tx}', exist_ok=True)
        for t in range(nt):
            tile = Image.frombytes('P', (T, T), img.crop((tx * T, t * T, tx * T + T, t * T + T)).tobytes())
            tile.putpalette(PALETTE)
            tile.save(f'{out}/{Z}/{tx}/{-(nt - t)}.png', optimize=True, transparency=ALPHA)
            n += 1
    total += n
    print(f'Z{Z}: {S}px {n} tiles', flush=True)
print(f'{len(polys)} footprints, {total} tiles in {out}')
