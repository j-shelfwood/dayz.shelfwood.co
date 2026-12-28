# Ranks 128 m cells where the 6.1 structures cover ground that looks unbuilt on the satellite: footprint pixels
# (walls and fences left out, they are too thin to compare) whose satellite colour is not a grey, bright, low-chroma
# surface (roofs, concrete, asphalt). Prints the top cells with their centre in game metres for a visual check.
# usage: uv run --with pillow --with numpy python3 -I deerisle/tools/overlay/find-new.py <footprints.tsv> <satellite_full.png> [top=25]
import sys
import numpy as np
from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = None
src, sat = sys.argv[1:3]
top = int(sys.argv[3]) if len(sys.argv) > 3 else 25
SIZE, C = 16384, 128
mask = Image.new('1', (SIZE, SIZE), 0); d = ImageDraw.Draw(mask)
with open(src) as f:
    next(f)
    for l in f:
        m, *v = l.rstrip('\n').split('\t')
        if '\\walls\\' in m or '\\wall\\' in m or '\\fences\\' in m: continue
        v = list(map(float, v)); d.polygon([(v[i], SIZE - v[i + 1]) for i in range(0, 8, 2)], fill=1)
M = np.asarray(mask, dtype=bool)
S = np.asarray(Image.open(sat).convert('RGB'), dtype=np.int16)
chroma = S.max(axis=2) - S.min(axis=2); bright = S.mean(axis=2)
built = (chroma < 28) & (bright > 70)
fp = M.reshape(SIZE // C, C, SIZE // C, C).sum(axis=(1, 3))
unbuilt = (M & ~built).reshape(SIZE // C, C, SIZE // C, C).sum(axis=(1, 3))
score = np.where(fp > 1500, unbuilt, 0)
order = np.argsort(score, axis=None)[::-1][:top]
print('x\tz\tfootprint_px\tunbuilt_share')
for k in order:
    r, c = divmod(int(k), SIZE // C)
    print(f'{c * C + C // 2}\t{SIZE - (r * C + C // 2)}\t{fp[r, c]}\t{unbuilt[r, c] / fp[r, c]:.2f}')
print(f'all cells: footprint px {int(fp.sum())}, unbuilt share {unbuilt.sum() / fp.sum():.2f}', file=sys.stderr)
