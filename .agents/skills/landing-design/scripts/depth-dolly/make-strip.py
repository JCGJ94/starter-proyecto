# make-strip.py STILL OUT.webp x|y TILES — a long table for the stage track: the still, then the
# still mirrored, and so on. Mirroring keeps planks and grain continuous at every seam, and the
# strip starts with the exact still, so the stage has no seam with the journey's last frame.
import sys
from PIL import Image, ImageOps
im = Image.open(sys.argv[1]).convert('RGB'); axis = sys.argv[3]; n = int(sys.argv[4])
w, h = im.size
flip = ImageOps.mirror(im) if axis == 'x' else ImageOps.flip(im)
out = Image.new('RGB', (w * n, h) if axis == 'x' else (w, h * n))
for i in range(n):
    out.paste(im if i % 2 == 0 else flip, (i * w, 0) if axis == 'x' else (0, i * h))
out.save(sys.argv[2], quality=72, method=6)
print(out.size)
