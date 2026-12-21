# chain-crop.py IN.png OUT.png CX CY SCALE — the next camera step: crop IN around (CX, CY) in IN's pixels,
# 1/SCALE of its size, and enlarge it back to IN's size (bicubic). This blurry crop is what you give
# to the image tool to restore. Prints the crop box.
import sys, cv2
im = cv2.imread(sys.argv[1]); H, W = im.shape[:2]
cx, cy, s = float(sys.argv[3]), float(sys.argv[4]), float(sys.argv[5])
w, h = W / s, H / s
x0 = min(max(0, cx - w / 2), W - w); y0 = min(max(0, cy - h / 2), H - h)
c = im[int(round(y0)):int(round(y0 + h)), int(round(x0)):int(round(x0 + w))]
cv2.imwrite(sys.argv[2], cv2.resize(c, (W, H), interpolation=cv2.INTER_CUBIC))
print(f'crop x0={x0:.1f} y0={y0:.1f} w={w:.1f} h={h:.1f} centre=({x0 + w / 2:.1f}, {y0 + h / 2:.1f})')
