# chain-backprop.py DIR STEPS.json [OUTDIR] — paste each restored child back into its parent (downscaled,
# feathered), from the last frame to the first, so every pair agrees exactly where they overlap (no
# morphing in the dissolve). Steps: [{"name", "from", "scale", and "x0", "y0" (the crop's top-left in the
# parent's pixels) or "cx", "cy" (its centre, clamped like chain-crop.py)}]. Writes into OUTDIR (default DIR).
# First, top-down, every child takes its parent's tones (low frequencies) and keeps its own detail, so a
# restoration that drifted in colour (a lighter sign, a warmer wall) does not flash in the dissolve.
import json, os, shutil, sys, cv2, numpy as np
D = sys.argv[1]; steps = json.load(open(sys.argv[2])); O = sys.argv[3] if len(sys.argv) > 3 else D
if O != D:
    os.makedirs(O, exist_ok=True)
    for st in steps:
        for n in (st['from'], st['name']):
            if not os.path.exists(f'{O}/{n}.png'): shutil.copy(f'{D}/{n}.png', f'{O}/{n}.png')
def box(st, W, H):
    s = st['scale']; w, h = W / s, H / s
    if 'x0' in st: return st['x0'], st['y0'], w, h
    return min(max(0, st['cx'] - w / 2), W - w), min(max(0, st['cy'] - h / 2), H - h), w, h
for st in steps:   # tones, top-down
    par = cv2.imread(f"{O}/{st['from']}.png").astype(np.float32); ch = cv2.imread(f"{O}/{st['name']}.png").astype(np.float32)
    H, W = par.shape[:2]; x0, y0, w, h = box(st, W, H); s = st['scale']
    A = np.float32([[s, 0, -x0 * s], [0, s, -y0 * s]])
    crop = cv2.warpAffine(par, A, (ch.shape[1], ch.shape[0]), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    sig = max(3.0, 0.008 * W)
    ch = cv2.GaussianBlur(crop, (0, 0), sig) + ch - cv2.GaussianBlur(ch, (0, 0), sig)
    cv2.imwrite(f"{O}/{st['name']}.png", np.clip(ch, 0, 255).astype(np.uint8))
for st in reversed(steps):   # detail, bottom-up
    par = cv2.imread(f"{O}/{st['from']}.png").astype(np.float32); ch = cv2.imread(f"{O}/{st['name']}.png")
    H, W = par.shape[:2]; s = st['scale']; x0, y0, w, h = box(st, W, H)
    M = np.float32([[1 / s, 0, x0], [0, 1 / s, y0]])
    # BORDER_REPLICATE: a zero border would make the high-pass below ring at the crop's edge
    # (that drew a hard, lighter rectangle on the parent)
    sm = cv2.warpAffine(ch.astype(np.float32), M, (W, H), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)
    f = max(6, int(0.04 * w))
    m = np.zeros((ch.shape[0], ch.shape[1]), np.float32); m[f * 2:-f * 2, f * 2:-f * 2] = 1
    m = cv2.GaussianBlur(cv2.warpAffine(m, M, (W, H)), (0, 0), f / 2)[..., None]
    # keep the parent's tones (low frequencies) and take the child's detail, so no seam shows
    sig = max(3.0, 0.012 * W)
    det = sm - cv2.GaussianBlur(sm, (0, 0), sig)
    inside = cv2.GaussianBlur(par, (0, 0), sig) + det
    out = inside * m + par * (1 - m)
    cv2.imwrite(f"{O}/{st['from']}.png", np.clip(out, 0, 255).astype(np.uint8))
    print(st['from'], '<-', st['name'], f'region {w:.0f}x{h:.0f} at ({x0:.0f},{y0:.0f})')
