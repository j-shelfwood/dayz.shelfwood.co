# Side-by-side check crops: satellite alone vs satellite with the overlay composited from the Z6 tile files themselves
# (so the tile names and the placement are checked together). Pixel column = x, pixel row = 16384 - z.
# usage: uv run --with pillow python3 -I deerisle/tools/overlay/check-crops.py <satellite_full.png> <tiles dir> <out.jpg> <x> <z> [half=250]
import math, sys
from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = None
sat, tiles, dst = sys.argv[1:4]
x, z = float(sys.argv[4]), float(sys.argv[5])
half = int(sys.argv[6]) if len(sys.argv) > 6 else 250
SIZE, T = 16384, 256
c0, r0 = int(x) - half, SIZE - int(z) - half
box = (c0, r0, c0 + 2 * half, r0 + 2 * half)
base = Image.open(sat).crop(box).convert('RGBA')
ov = Image.new('RGBA', base.size, (0, 0, 0, 0))
for tx in range(c0 // T, (box[2] - 1) // T + 1):
    for t in range(r0 // T, (box[3] - 1) // T + 1):
        tile = Image.open(f'{tiles}/6/{tx}/{-(SIZE // T - t)}.png').convert('RGBA')
        ov.paste(tile, (tx * T - c0, t * T - r0))
both = Image.alpha_composite(base, ov)
out = Image.new('RGB', (4 * half + 10, 2 * half), (40, 40, 40))
out.paste(base.convert('RGB'), (0, 0)); out.paste(both.convert('RGB'), (2 * half + 10, 0))
d = ImageDraw.Draw(out)
for ox in (0, 2 * half + 10):
    d.line((ox + half - 6, half, ox + half + 6, half), fill=(255, 0, 0)); d.line((ox + half, half - 6, ox + half, half + 6), fill=(255, 0, 0))
d.text((4, 4), f'satellite  x={x:.0f} z={z:.0f}', fill=(255, 255, 0)); d.text((2 * half + 14, 4), 'satellite + 6.1 structures overlay', fill=(255, 255, 0))
out.save(dst, quality=90)
print(dst, box)
