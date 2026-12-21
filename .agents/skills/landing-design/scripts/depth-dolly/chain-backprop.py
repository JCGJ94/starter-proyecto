# chain-backprop.py D STEPS.json — paste each restored child back into its parent (downscaled, feathered), from the
# last frame to the first, so every pair agrees exactly where they overlap (no morphing in the dissolve).
import json, sys, cv2, numpy as np
D = sys.argv[1]; steps = json.load(open(sys.argv[2]))
for st in reversed(steps):
    par = cv2.imread(f"{D}/{st['from']}.png").astype(np.float32); ch = cv2.imread(f"{D}/{st['name']}.png")
    H, W = par.shape[:2]; s = st['scale']; w, h = W / s, H / s
    x0 = min(max(0, st['cx'] - w / 2), W - w); y0 = min(max(0, st['cy'] - h / 2), H - h)
    M = np.float32([[1 / s, 0, x0], [0, 1 / s, y0]])
    sm = cv2.warpAffine(ch.astype(np.float32), M, (W, H), flags=cv2.INTER_AREA)
    f = max(6, int(0.04 * w))
    m = np.zeros((ch.shape[0], ch.shape[1]), np.float32); m[f * 2:-f * 2, f * 2:-f * 2] = 1
    m = cv2.GaussianBlur(cv2.warpAffine(m, M, (W, H)), (0, 0), f)[..., None]
    # keep the parent's tones (low frequencies) and take the child's detail, so no seam shows
    sig = max(3.0, 0.012 * W)
    det = sm - cv2.GaussianBlur(sm, (0, 0), sig)
    inside = cv2.GaussianBlur(par, (0, 0), sig) + det
    out = inside * m + par * (1 - m)
    cv2.imwrite(f"{D}/{st['from']}.png", np.clip(out, 0, 255).astype(np.uint8))
    print(st['from'], '<-', st['name'], f'region {w:.0f}x{h:.0f} at ({x0:.0f},{y0:.0f})')
