# align.py A.png B.png → similarity mapping B into A's pixel coords: scale s and centre offset (dx, dy) in A pixels.
import sys, json, numpy as np, cv2
def align(pa, pb):
    a = cv2.imread(pa, 0); b = cv2.imread(pb, 0)
    sift = cv2.SIFT_create(6000)
    ka, da = sift.detectAndCompute(a, None); kb, db = sift.detectAndCompute(b, None)
    m = cv2.BFMatcher().knnMatch(db, da, k=2)
    good = [x for x, y in m if x.distance < 0.75 * y.distance]
    src = np.float32([kb[g.queryIdx].pt for g in good]); dst = np.float32([ka[g.trainIdx].pt for g in good])
    M, inl = cv2.estimateAffinePartial2D(src, dst, method=cv2.RANSAC, ransacReprojThreshold=4)
    s = float(np.hypot(M[0, 0], M[1, 0]))
    h, w = b.shape
    cx, cy = M @ np.array([w / 2, h / 2, 1])   # where B's centre lands in A
    return dict(scale=round(1 / s, 4), cx=round(float(cx), 1), cy=round(float(cy), 1), inliers=int(inl.sum()), matches=len(good), rot=round(float(np.degrees(np.arctan2(M[1, 0], M[0, 0]))), 2))
if __name__ == '__main__':
    print(json.dumps(align(sys.argv[1], sys.argv[2])))
