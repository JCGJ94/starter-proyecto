# plate-ellipse.py SRC OUT.png cx,cy,w,h,angle — for plates without a white rim (grey, black pan) or a white plate on a white table.
# Give a rough ellipse of the rim (pixels, degrees); it is refined on image edges, then rectified to a circle with alpha.
# Check the result: a heaped dish (salad) can lock the fit onto the food; then skip refinement by passing the fit you saw.
import sys, cv2, numpy as np
S = 900
src = cv2.imread(sys.argv[1]); out = sys.argv[2]
p = np.array([float(v) for v in sys.argv[3].split(',')])
g = cv2.GaussianBlur(cv2.cvtColor(src, cv2.COLOR_BGR2GRAY), (5, 5), 0)
gx = cv2.Sobel(g, cv2.CV_32F, 1, 0); gy = cv2.Sobel(g, cv2.CV_32F, 0, 1)
mag = cv2.GaussianBlur(np.hypot(gx, gy), (9, 9), 0)
H, W = g.shape
def score(q):
    cx, cy, w, h, a = q
    t = np.linspace(0, 2 * np.pi, 720, endpoint=False); r = np.radians(a)
    x = cx + w / 2 * np.cos(t) * np.cos(r) - h / 2 * np.sin(t) * np.sin(r)
    y = cy + w / 2 * np.cos(t) * np.sin(r) + h / 2 * np.sin(t) * np.cos(r)
    ok = (x >= 0) & (x < W - 1) & (y >= 0) & (y < H - 1)
    v = np.zeros_like(x); v[ok] = mag[y[ok].astype(int), x[ok].astype(int)]
    return np.median(v), ok.mean()
steps = np.array([8, 8, 10, 10, 2.0])
for it in range(60):
    best = score(p)[0]; moved = False
    for k in range(5):
        for s in (-1, 1):
            q = p.copy(); q[k] += s * steps[k]
            v = score(q)[0]
            if v > best: best, p, moved = v, q, True
    if not moved:
        steps /= 2
        if steps.max() < 0.5: break
cx, cy, w, h, a = p
print('ellipse', ','.join(f'{v:.1f}' for v in p), 'inside frame %.2f' % score(p)[1])
R = S / 2 - 4; t = np.radians(a)
rot = np.array([[np.cos(t), np.sin(t)], [-np.sin(t), np.cos(t)]])
A = np.diag([R / (w / 2), R / (h / 2)]) @ rot
M = np.hstack([A, (np.array([S / 2, S / 2]) - A @ np.array([cx, cy])).reshape(2, 1)])
img = cv2.warpAffine(src, M, (S, S), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
valid = cv2.warpAffine(np.full((H, W), 255, np.uint8), M, (S, S))
alpha = np.zeros((S, S), np.uint8); cv2.circle(alpha, (S // 2, S // 2), int(R), 255, -1, cv2.LINE_AA)
print('covered %.3f' % (((alpha > 0) & (valid > 0)).sum() / (alpha > 0).sum()))
alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
cv2.imwrite(out, np.dstack([img, alpha]))
