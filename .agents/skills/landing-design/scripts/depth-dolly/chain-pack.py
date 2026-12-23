# chain-pack.py UPDIR STEPS.json OUTDIR [DESKTOP_W=3840] [MOBILE_W=2560] [QUALITY=80]
# Encodes a chain for the engine's `chain` option: OUTDIR/<name>.webp (desktop) and <name>-m.webp (mobile).
# Frames after the first get a feathered alpha border, so they dissolve into their parent with no edge.
# Prints the `chain` config to paste (paths relative to OUTDIR's public URL: replace BASE).
# STEPS: the list chain-backprop.py takes, in chain order (the first step's "from" is frame 0).
# SIZE=WxH (env, default 1536x1024): the pixel size the steps were measured in (the frames before upscaling).
import json, sys, cv2, numpy as np
U, steps, O = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3]
DW = int(sys.argv[4]) if len(sys.argv) > 4 else 3840
MW = int(sys.argv[5]) if len(sys.argv) > 5 else 2560
Q = int(sys.argv[6]) if len(sys.argv) > 6 else 80
import os; os.makedirs(O, exist_ok=True)
SW, SH = (int(v) for v in os.environ.get('SIZE', '1536x1024').split('x'))
names = [steps[0]['from']] + [s['name'] for s in steps]
size = None; frames = []
for i, n in enumerate(names):
    im = cv2.imread(f'{U}/{n}.png'); H, W = im.shape[:2]
    for w, suf in ((DW, ''), (MW, '-m')):
        h = round(H * w / W); r = cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA)
        if i:   # feathered border: 3 % of the short side, smoothstep
            f = max(4, int(0.03 * min(w, h)))
            ax = np.clip(np.minimum(np.arange(w), np.arange(w)[::-1]) / f, 0, 1)
            ay = np.clip(np.minimum(np.arange(h), np.arange(h)[::-1]) / f, 0, 1)
            a = np.outer(ay, ax); a = a * a * (3 - 2 * a)
            r = np.dstack([r, (a * 255).round().astype(np.uint8)])
        cv2.imwrite(f'{O}/{n}{suf}.webp', r, [cv2.IMWRITE_WEBP_QUALITY, Q])
    print(n, f'{os.path.getsize(f"{O}/{n}.webp") / 1e6:.2f} MB', f'{os.path.getsize(f"{O}/{n}-m.webp") / 1e6:.2f} MB (mobile)', file=sys.stderr)
    fr = {'src': f'BASE/{n}.webp', 'srcMobile': f'BASE/{n}-m.webp'}
    if i:
        st = steps[i - 1]; s = st['scale']; ws, hs = SW / s, SH / s
        x0 = st.get('x0', min(max(0, st.get('cx', 0) - ws / 2), SW - ws)); y0 = st.get('y0', min(max(0, st.get('cy', 0) - hs / 2), SH - hs))
        fr['at'] = [round(x0, 2), round(y0, 2), round(s, 5)]
    frames.append(fr)
print(json.dumps({'size': [SW, SH], 'frames': frames}, indent=1))
