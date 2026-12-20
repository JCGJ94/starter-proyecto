# cutout-flat.py SRC OUT.png [size] [--no-shadow] — cut a dish shot on a plain seamless background (e.g. an
# AI-cleaned photo) into a square PNG with alpha. The plate is taken as the convex hull of what
# differs from the background colour sampled at the borders, so it needs a convex plate or board.
# Every result is scaled so the plate's longest side fills the same share of the square:
# all dishes then sit at the same size on the stage.
import sys, cv2, numpy as np
args = [a for a in sys.argv[1:] if not a.startswith('--')]
NO_SHADOW = '--no-shadow' in sys.argv   # drop a grey cast shadow (not for dark plates or pans)
src = cv2.imread(args[0]); out = args[1]; S = int(args[2]) if len(args) > 2 else 900
H, W = src.shape[:2]
# GrabCut from a frame-sized rectangle: the borders are background, the rest is unknown.
sc = 640 / max(H, W)
small = cv2.resize(src, None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA)
mask = np.zeros(small.shape[:2], np.uint8)
mg = 6
rect = (mg, mg, small.shape[1] - 2 * mg, small.shape[0] - 2 * mg)
bgm = np.zeros((1, 65), np.float64); fgm = np.zeros((1, 65), np.float64)
cv2.grabCut(small, mask, rect, bgm, fgm, 8, cv2.GC_INIT_WITH_RECT)
m = np.where((mask == 1) | (mask == 3), 255, 0).astype(np.uint8)
m = cv2.resize(m, (W, H), interpolation=cv2.INTER_NEAREST)
m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
if NO_SHADOW:
    lab = cv2.cvtColor(src, cv2.COLOR_BGR2LAB).astype(np.int16)
    bgL = np.median(np.concatenate([lab[:8, :, 0].ravel(), lab[-8:, :, 0].ravel()]))
    chroma = np.abs(lab[:, :, 1] - 128) + np.abs(lab[:, :, 2] - 128)
    shadow = (chroma < 10) & (lab[:, :, 0] < bgL - 4) & (lab[:, :, 0] > bgL - 70)
    m[shadow] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((15, 15), np.uint8))
n, labs, st, _ = cv2.connectedComponentsWithStats(m)
k = 1 + int(np.argmax(st[1:, 4]))
hull = cv2.convexHull(cv2.findNonZero((labs == k).astype(np.uint8)))
alpha = np.zeros((H, W), np.uint8); cv2.fillConvexPoly(alpha, hull, 255, cv2.LINE_AA)
x, y, w, h = cv2.boundingRect(hull)
print('box', x, y, w, h, 'touches edge', x <= 1 or y <= 1 or x + w >= W - 1 or y + h >= H - 1)
rgba = np.dstack([src, cv2.GaussianBlur(alpha, (3, 3), 0)])
side = max(w, h) / 0.94
cx, cy = x + w / 2, y + h / 2
M = np.float32([[S / side, 0, S / 2 - cx * S / side], [0, S / side, S / 2 - cy * S / side]])
cv2.imwrite(out, cv2.warpAffine(rgba, M, (S, S), flags=cv2.INTER_AREA, borderValue=(0, 0, 0, 0)))
