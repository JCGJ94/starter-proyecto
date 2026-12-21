# plate-shadow.py IN.png OUT.webp [size=1024] [fill=0.86] — bake a soft contact shadow into a cut-out plate.
# The stage then needs no CSS filter on the items: iOS Safari can paint an item with an animated
# `filter` (blur, drop-shadow) as a blank white box, and a filter repainted every frame costs fluidity.
# The plate is centred at `fill` of the square; the shadow sits under it, offset down and softened.
import sys, cv2, numpy as np
src = cv2.imread(sys.argv[1], cv2.IMREAD_UNCHANGED)
out = sys.argv[2]
S = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
FILL = float(sys.argv[4]) if len(sys.argv) > 4 else 0.86
if src.shape[2] != 4:
    sys.exit('needs a PNG with alpha (run cutout-flat.py first)')
a = src[:, :, 3]
ys, xs = np.nonzero(a > 8)
crop = src[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
h, w = crop.shape[:2]
k = FILL * S / max(h, w)
crop = cv2.resize(crop, (max(1, round(w * k)), max(1, round(h * k))), interpolation=cv2.INTER_AREA)
h, w = crop.shape[:2]
canvas = np.zeros((S, S, 4), np.float32)
x0, y0 = (S - w) // 2, (S - h) // 2 - round(0.012 * S)   # lift a little: the shadow falls below
plate = crop.astype(np.float32) / 255
# shadow: two layers, a wide soft one and a tight dark one at the contact line
alpha = np.zeros((S, S), np.float32)
alpha[y0:y0 + h, x0:x0 + w] = plate[:, :, 3]
def layer(dy, blur, strength):
    m = np.roll(alpha, round(dy * S), axis=0)
    r = max(1, round(blur * S)) | 1
    return cv2.GaussianBlur(m, (r, r), 0) * strength
sh = np.clip(layer(0.028, 0.06, 0.50) + layer(0.008, 0.015, 0.35), 0, 0.8)
colour = np.array([20, 30, 50], np.float32) / 255           # warm dark brown (BGR)
canvas[:, :, :3] = colour
canvas[:, :, 3] = sh
# plate over shadow
reg = canvas[y0:y0 + h, x0:x0 + w]
pa = plate[:, :, 3:4]
out_a = pa + reg[:, :, 3:4] * (1 - pa)
reg[:, :, :3] = (plate[:, :, :3] * pa + reg[:, :, :3] * reg[:, :, 3:4] * (1 - pa)) / np.maximum(out_a, 1e-6)
reg[:, :, 3:4] = out_a
img = (np.clip(canvas, 0, 1) * 255 + 0.5).astype(np.uint8)
cv2.imwrite(out, img, [cv2.IMWRITE_WEBP_QUALITY, 86])
print(out, S, 'px', f'plate {w}x{h}')
