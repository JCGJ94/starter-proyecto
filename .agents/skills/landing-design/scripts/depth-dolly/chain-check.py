# chain-check.py CROP.png RESTORED.png — passes when the restored image keeps the crop's geometry:
# at least 250 matched features, scale within 3 % of 1, centre within 12 px, rotation under 0.5°.
import sys, json
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from align import align
import cv2
h, w = cv2.imread(sys.argv[1], 0).shape
r = align(sys.argv[1], sys.argv[2])
ok = r['inliers'] >= 250 and abs(r['scale'] - 1) < 0.03 and abs(r['cx'] - w / 2) < 12 and abs(r['cy'] - h / 2) < 12 and abs(r['rot']) < 0.5
r['pass'] = ok
print(json.dumps(r))
sys.exit(0 if ok else 1)
