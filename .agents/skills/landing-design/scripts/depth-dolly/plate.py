# plate.py SRC OUT.png — cut a plate out of a photo and rectify it to a top-down view.
# Finds the white plate rim, maps its ellipse to a circle (affine), refits once in the rectified
# image, and keeps the convex hull of the plate as alpha. Prints the share of the circle that the
# photo actually covered (a plate cut off by the photo's edge scores low: do not use it).
# Optional 3rd argument dx,dy,scale moves or shrinks the alpha circle when the fit swallowed a
# white background (look at the result first).
import sys, cv2, numpy as np
S = 900

def white(im):
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    m = ((hsv[:, :, 2] > 175) & (hsv[:, :, 1] < 45)).astype(np.uint8) * 255
    return cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))

def fit(m):
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    hull = cv2.convexHull(max(cs, key=cv2.contourArea))
    return cv2.fitEllipse(hull), hull

def to_circle(e, R):
    (cx, cy), (w, h), ang = e
    t = np.radians(ang)
    rot = np.array([[np.cos(t), np.sin(t)], [-np.sin(t), np.cos(t)]])
    A = np.diag([R / (w / 2), R / (h / 2)]) @ rot
    return np.hstack([A, (np.array([S / 2, S / 2]) - A @ np.array([cx, cy])).reshape(2, 1)])

im = cv2.imread(sys.argv[1]); h, w = im.shape[:2]
R = S / 2 * 0.97
e, _ = fit(white(im))
M1 = to_circle(e, R)
r1 = cv2.warpAffine(im, M1, (S, S), flags=cv2.INTER_CUBIC)
circ = np.zeros((S, S), np.uint8); cv2.circle(circ, (S // 2, S // 2), int(R * 1.02), 255, -1)
e2, _ = fit(cv2.min(white(r1), circ))
M2 = to_circle(e2, R)
M = np.vstack([M2, [0, 0, 1]]) @ np.vstack([M1, [0, 0, 1]])
out = cv2.warpAffine(im, M[:2], (S, S), flags=cv2.INTER_CUBIC)
valid = cv2.warpAffine(np.full((h, w), 255, np.uint8), M[:2], (S, S))
dx, dy, k = (map(float, sys.argv[3].split(',')) if len(sys.argv) > 3 else (0, 0, 1))
circ = np.zeros((S, S), np.uint8); cv2.circle(circ, (int(S / 2 + dx), int(S / 2 + dy)), int(R * k), 255, -1)
mask = cv2.min(circ, valid)
cover = mask.sum() / circ.sum()
mask = cv2.GaussianBlur(cv2.erode(mask, np.ones((5, 5), np.uint8)), (0, 0), 2)
cv2.imwrite(sys.argv[2], np.dstack([out, mask]))
print(sys.argv[2], 'covered', round(float(cover), 3))
