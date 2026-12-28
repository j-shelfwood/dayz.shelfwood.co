"""Contact sheet of out/*.png on a mid-grey background with labels. Usage: python3 -I deerisle/tools/items/sheet.py <out.png> [class ...]"""
import glob, os, sys
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paths import WORK
names = sys.argv[2:] or sorted(os.path.basename(p)[:-4] for p in glob.glob(f'{WORK}/out/*.png'))
T, cols = 256, 4
rows = (len(names) + cols - 1) // cols
sheet = Image.new('RGB', (cols * T, rows * (T + 16)), (90, 90, 96))
d = ImageDraw.Draw(sheet)
for i, n in enumerate(names):
    x, y = (i % cols) * T, (i // cols) * (T + 16)
    p = f'{WORK}/out/{n}.png'
    if os.path.exists(p):
        im = Image.open(p).convert('RGBA').resize((T, T), Image.LANCZOS)
        sheet.paste(im, (x, y), im)
    d.text((x + 3, y + T + 2), n[:40], fill=(255, 255, 255))
sheet.save(sys.argv[1])
