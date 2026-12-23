# depth.py IN.png OUT.png  — relative inverse depth (near = bright) with Depth Anything V2 Small (ONNX).
import os, sys, numpy as np, cv2, onnxruntime as ort
model = sys.argv[3] if len(sys.argv) > 3 else os.environ.get("DEPTH_MODEL", "depth_anything_v2_vits.onnx")
sess = ort.InferenceSession(model, providers=['CPUExecutionProvider'])
img = cv2.imread(sys.argv[1], cv2.IMREAD_COLOR)[:, :, ::-1].astype(np.float32) / 255
h, w = img.shape[:2]
x = cv2.resize(img, (518, 518), interpolation=cv2.INTER_CUBIC)
x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
x = x.transpose(2, 0, 1)[None].astype(np.float32)
inp = sess.get_inputs()[0]
d = sess.run(None, {inp.name: x})[0].squeeze()
d = cv2.resize(d, (w, h), interpolation=cv2.INTER_CUBIC)
d = (d - np.percentile(d, 1)) / (np.percentile(d, 99) - np.percentile(d, 1))
d = np.clip(d, 0, 1)
cv2.imwrite(sys.argv[2], (d * 65535).astype(np.uint16))
print(sys.argv[2], inp.shape, round(float(d.mean()), 3))
