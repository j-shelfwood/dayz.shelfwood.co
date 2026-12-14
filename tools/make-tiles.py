# Cuts a square satellite image (1 m/px, row 0 = north) into a Leaflet pyramid for plain L.CRS.Simple with
# latlng = game metres (lat = z, lng = x). Shared by every map on the site (The Moon 10240 m, Deer Isle 16384 m).
# Tiles use Leaflet's own indices:
#   leaflet zoom n in -6..0 (2^n px per metre), file zoom Z = n + 6 (zoomOffset 6),
#   x = floor(lng*2^n/256) >= 0, y = floor(-lat*2^n/256) <= -1 (negative file names, as Leaflet asks for them).
# The image is anchored at the south-west corner (0,0); partial tiles are padded black to the north/east.
# Python because Pillow does the resampling and JPEG encoding (vips is not installed).
# Usage: uv run --with pillow python3 -I tools/make-tiles.py <satellite_full.png> <outdir/tiles> [jpeg quality]
import sys, os, math
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
src, out = sys.argv[1], sys.argv[2]
quality = int(sys.argv[3]) if len(sys.argv) > 3 else 85
img = Image.open(src).convert('RGB')
SIZE, T, ZMAX = img.size[0], 256, 6
assert img.size == (SIZE, SIZE), img.size
count = 0
for Z in range(ZMAX, -1, -1):
    S = SIZE // 2 ** (ZMAX - Z)
    lvl = img if S == SIZE else img.resize((S, S), Image.LANCZOS)
    nt = math.ceil(S / T)
    canvas = Image.new('RGB', (nt * T, nt * T))
    canvas.paste(lvl, (0, nt * T - S))
    for tx in range(nt):
        os.makedirs(f'{out}/{Z}/{tx}', exist_ok=True)
        for t in range(nt):
            y = -(nt - t)
            canvas.crop((tx * T, t * T, tx * T + T, t * T + T)).save(f'{out}/{Z}/{tx}/{y}.jpg', quality=quality)
            count += 1
print(f'{SIZE}px, {count} tiles in {out}')
