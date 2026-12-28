# Contact sheet of spots (satellite | satellite + overlay, 320 m square each) built from the Z6 tile files.
# usage: uv run --with pillow python3 -I deerisle/tools/overlay/new-spots-sheet.py <satellite_full.png> <tiles dir> <out.jpg> x,z [x,z ...]
import sys
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS=None
sat=Image.open(sys.argv[1]).convert('RGBA'); tiles=sys.argv[2]; out=sys.argv[3]; spots=[tuple(map(int,s.split(','))) for s in sys.argv[4:]]
H=160; W=2*H*2+10; sheet=Image.new('RGB',(2*(4*H+20), ((len(spots)+1)//2)*(2*H+16)),(30,30,30)); d=ImageDraw.Draw(sheet)
for i,(x,z) in enumerate(spots):
    c0,r0=x-H,16384-z-H; box=(c0,r0,c0+2*H,r0+2*H); base=sat.crop(box); ov=Image.new('RGBA',base.size,(0,0,0,0))
    for tx in range(c0//256,(box[2]-1)//256+1):
        for t in range(r0//256,(box[3]-1)//256+1):
            ov.paste(Image.open(f'{tiles}/6/{tx}/{-(64-t)}.png').convert('RGBA'),(tx*256-c0,t*256-r0))
    ox=(i%2)*(4*H+20); oy=(i//2)*(2*H+16)
    sheet.paste(base.convert('RGB'),(ox,oy+14)); sheet.paste(Image.alpha_composite(base,ov).convert('RGB'),(ox+2*H+4,oy+14))
    d.text((ox+2,oy),f'#{i+1} x={x} z={z}',fill=(255,255,0))
sheet.save(out,quality=85)
