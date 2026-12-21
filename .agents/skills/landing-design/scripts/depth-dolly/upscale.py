# upscale.py MODEL.pth SRC OUT [scale] [mix] — faithful upscale of a keyframe before the depth dolly
# magnifies it (Real-ESRGAN SRVGGNetCompact, BSD-3; weights: realesr-general-x4v3.pth from the
# Real-ESRGAN v0.2.5.0 release). No PyTorch: the checkpoint is read with pickle + numpy and the
# network is rebuilt as ONNX for onnxruntime. Runs in tiles on the CPU. Output scale 2 by default
# (the x4 result is reduced with INTER_AREA, which also removes the GAN's finest invented grain).
import sys, io, pickle, zipfile, numpy as np, cv2
import onnx, onnxruntime as ort
from onnx import helper, TensorProto, numpy_helper

def load_pth(path):
    z = zipfile.ZipFile(path); root = z.namelist()[0].split('/')[0]
    class U(pickle.Unpickler):
        def find_class(self, mod, name):
            if name == '_rebuild_tensor_v2':
                def rb(storage, off, size, stride, *a):
                    n = int(np.prod(size)) if size else 1
                    return np.lib.stride_tricks.as_strided(storage[off:], shape=size,
                        strides=[s * storage.itemsize for s in stride]).copy() if n else np.zeros(size, np.float32)
                return rb
            if name == 'OrderedDict':
                import collections; return collections.OrderedDict
            if mod.startswith('torch'):
                return name
            return super().find_class(mod, name)
        def persistent_load(self, pid):
            _, dtype, key, loc, numel = pid
            return np.frombuffer(z.read(f'{root}/data/{key}'), dtype=np.float32)
    d = U(io.BytesIO(z.read(f'{root}/data.pkl'))).load()
    return d.get('params', d.get('params_ema', d))

def build(w):
    nodes, inits = [], []
    def init(name, arr): inits.append(numpy_helper.from_array(arr.astype(np.float32), name))
    x = 'input'; i = 0; k = 0
    keys = sorted({int(n.split('.')[1]) for n in w if n.startswith('body.')})
    for idx in keys:
        wn, bn = f'body.{idx}.weight', f'body.{idx}.bias'
        if w[wn].ndim == 4:
            init(wn, w[wn]); init(bn, w[bn]); y = f'c{idx}'
            nodes.append(helper.make_node('Conv', [x, wn, bn], [y], pads=[1, 1, 1, 1])); x = y; last_out = w[wn].shape[0]
        else:
            init(wn, w[wn].reshape(-1, 1, 1)); y = f'p{idx}'
            nodes.append(helper.make_node('PRelu', [x, wn], [y])); x = y
    nodes.append(helper.make_node('DepthToSpace', [x], ['ps'], blocksize=4, mode='CRD'))
    nodes.append(helper.make_node('Resize', ['input', '', 'sc'], ['up'], mode='nearest'))
    init('sc', np.array([1, 1, 4, 4], np.float32))
    nodes.append(helper.make_node('Add', ['ps', 'up'], ['output']))
    g = helper.make_graph(nodes, 'srvgg', [helper.make_tensor_value_info('input', TensorProto.FLOAT, [1, 3, None, None])],
                          [helper.make_tensor_value_info('output', TensorProto.FLOAT, [1, 3, None, None])], inits)
    m = helper.make_model(g, opset_imports=[helper.make_opsetid('', 17)]); m.ir_version = 8
    return m.SerializeToString()

w = load_pth(sys.argv[1])
sess = ort.InferenceSession(build(w), providers=['CPUExecutionProvider'])
img = cv2.imread(sys.argv[2], cv2.IMREAD_COLOR)[:, :, ::-1].astype(np.float32) / 255
H, W = img.shape[:2]; T, P = 256, 16
out = np.zeros((H * 4, W * 4, 3), np.float32)
for y in range(0, H, T):
    for x in range(0, W, T):
        y0, x0 = max(0, y - P), max(0, x - P); y1, x1 = min(H, y + T + P), min(W, x + T + P)
        t = sess.run(None, {'input': img[y0:y1, x0:x1].transpose(2, 0, 1)[None]})[0][0].transpose(1, 2, 0)
        oy, ox = (y - y0) * 4, (x - x0) * 4; h, ww = min(T, H - y) * 4, min(T, W - x) * 4
        out[y * 4:y * 4 + h, x * 4:x * 4 + ww] = t[oy:oy + h, ox:ox + ww]
s = float(sys.argv[4]) if len(sys.argv) > 4 else 2
mix = float(sys.argv[5]) if len(sys.argv) > 5 else 0.75   # share of the network; the rest is bicubic
res = np.clip(out, 0, 1)[:, :, ::-1] * 255
res = cv2.resize(res, (int(W * s), int(H * s)), interpolation=cv2.INTER_AREA)
bic = cv2.resize(img[:, :, ::-1] * 255, (int(W * s), int(H * s)), interpolation=cv2.INTER_CUBIC)
res = mix * res + (1 - mix) * bic
# clip before the cast: bicubic overshoots past 0-255 at hard edges, and uint8 would wrap them
# (white 256 → 0: cyan and magenta fringes)
cv2.imwrite(sys.argv[3], np.clip(res.round(), 0, 255).astype(np.uint8))
print(sys.argv[3], res.shape[1], res.shape[0])
