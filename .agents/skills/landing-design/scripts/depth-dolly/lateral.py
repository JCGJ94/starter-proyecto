# Part of landing-design (scripts/depth-dolly/README.md).
# lateral.py DIR — per-frame global horizontal motion (px) from optical flow; zooms are symmetric,
# so the median x-flow is the sideways component. Reports p95 and max jerk (change between steps).
import sys, glob, cv2, numpy as np
fs = sorted(glob.glob(sys.argv[1] + '/*.png'))
prev = None; xs = []
for f in fs:
    g = cv2.cvtColor(cv2.resize(cv2.imread(f), None, fx=0.5, fy=0.5), cv2.COLOR_BGR2GRAY)
    if prev is not None:
        fl = cv2.calcOpticalFlowFarneback(prev, g, None, 0.5, 3, 21, 3, 5, 1.1, 0)
        xs.append(float(np.median(fl[:, :, 0])) * 2)
    prev = g
xs = np.array(xs); jerk = np.abs(np.diff(xs))
print(f'{sys.argv[1]}: frames {len(fs)} sideways p95 {np.percentile(np.abs(xs),95):.2f}px max {np.abs(xs).max():.2f}px  jerk p95 {np.percentile(jerk,95):.2f} max {jerk.max():.2f} at {int(jerk.argmax())}')
