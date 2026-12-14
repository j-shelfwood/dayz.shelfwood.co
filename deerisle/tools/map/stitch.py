# Stitches Deer Isle's satellite layer tiles (data.pbo layers/S_iii_jjj_lco.paa) into one 16384 x 16384 image,
# 1 m per pixel, row 0 = north.
# Geometry from the layer rvmats (TexGen3): each tile spans 512 m (aside = 1/512), consecutive tiles step 0.75 of
# a tile (384 m), tile i starts at x = 384*i - 64 and row j (from the north) at z = 16448 - 384*j. So the inner
# 384 m of every tile is cut out at a 64 m margin and laid edge to edge; 43 tiles cover 16512 m, cropped to 16384.
# Usage: uv run --with pillow python3 -I deerisle/tools/map/stitch.py <layers dir> <out.png>
import sys, os, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "tools"))
from paa import load
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
layers, out = sys.argv[1], sys.argv[2]
SIZE, TILE, STEP, MARGIN = 16384, 512, 384, 64

tiles = {}
for f in os.listdir(layers):
    m = re.match(r"S_(\d+)_(\d+)_lco\.paa$", f, re.I)
    if m: tiles[(int(m[1]), int(m[2]))] = os.path.join(layers, f)
n = max(i for i, _ in tiles) + 1
px = load(next(iter(tiles.values()))).width
mpp = TILE / px
inner, trim = round(STEP / mpp), round(MARGIN / mpp)
full = Image.new("RGB", (inner * n, inner * n))
for (i, j), p in sorted(tiles.items()):
    full.paste(load(p).crop((trim, trim, trim + inner, trim + inner)), (i * inner, j * inner))
full = full.crop((0, 0, round(SIZE / mpp), round(SIZE / mpp)))
full.save(out)
print(f"tiles {len(tiles)} n {n} tile px {px} m/px {mpp:.3f} out {full.size}")
