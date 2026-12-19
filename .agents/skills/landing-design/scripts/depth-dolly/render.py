# render.py CONFIG.json OUTDIR VARIANT(desktop|mobile)
# Part of landing-design (scripts/depth-dolly/README.md).
# One continuous camera move through still keyframes, with depth parallax (3D dolly) and
# dissolves placed where consecutive keyframes actually line up. Writes OUTDIR/VARIANT/%05d.png
# and OUTDIR/VARIANT/timeline.json (frame index → global log-zoom L, section cuts).
import sys, json, os, math, numpy as np, cv2

cfg = json.load(open(sys.argv[1])); out = os.path.join(sys.argv[2], sys.argv[3]); variant = sys.argv[3]
os.makedirs(out, exist_ok=True)
OW, OH = (1280, 720) if variant == 'desktop' else (720, 1280)
FPS = cfg.get('fps', 24)
SPEED = cfg.get('speed', 0.16)          # log-zoom per second (constant perceived camera speed)
B = cfg.get('overscan', 1.14)           # resting overscan, leaves room for incoming frames
PAR = cfg.get('parallax', 0.85)         # 0 = flat zoom, 1 = full depth range
frames = cfg['frames']
n = len(frames)

imgs, deps = [], []
for f in frames:
    im = cv2.imread(f['image'], cv2.IMREAD_COLOR).astype(np.float32)
    d = cv2.imread(f['depth'], cv2.IMREAD_UNCHANGED).astype(np.float32) / 65535
    d = cv2.GaussianBlur(d, (0, 0), 2)
    d = cv2.dilate(d, np.ones((7, 7), np.uint8))  # foreground edges win: fewer halos
    imgs.append(im); deps.append(d)
H, W = imgs[0].shape[:2]
C = np.array([W / 2, H / 2])

# Stations: L at which each keyframe is at rest. Pair i→i+1: scale s, target (centre of i+1 in i).
L = [0.0]
for f in frames[:-1]:
    L.append(L[-1] + math.log(f['next']['scale']))
# Vanishing point of the move out of frame i (fixed point of the similarity i→i+1).
def vpoint(i):
    s = frames[i]['next']['scale']; t = np.array(frames[i]['next']['target'])
    if abs(s - 1) < 0.04: return t.copy()
    F = (s * t - C) / (s - 1)
    return np.clip(F, [W * 0.1, H * 0.1], [W * 0.9, H * 0.9])
VP_OUT = [vpoint(i) for i in range(n - 1)] + [C.copy()]
VP_IN = [C.copy()] + [(VP_OUT[i] - np.array(frames[i]['next']['target'])) * frames[i]['next']['scale'] + C for i in range(n - 1)]

# Dissolve windows in L: [a, b] for transition i→i+1, sequential, each at least MINW long,
# incoming frame never shown below 1/B of its rest size.
MINW, LEAD = 0.075, math.log(B) * 0.9
win = []; prev_end = 0.0
for i in range(n - 1):
    a = max(prev_end + 0.01, L[i + 1] - LEAD * frames[i].get('lead', 1))
    b = max(a + MINW * frames[i].get('dwell', 1), L[i + 1])
    win.append((a, b)); prev_end = b
L_END = max(win[-1][1], L[-1])
for i, (a, b) in enumerate(win): print(f"{frames[i]['name']:>14} → {frames[i+1]['name']:<14} L {a:.3f}–{b:.3f} (rest {L[i+1]:.3f})")

def zpos(d):
    # relative inverse depth → depth, near 1, far 1/(1-PAR*0.85)
    return 1.0 / (1e-3 + (1 - PAR * 0.85) + d * PAR * 0.85)

def render_frame(j, Lg, scale_out, fy):
    """Frame j seen at global L, displayed at cover*scale_out, vertical anchor fy."""
    m = math.exp(Lg - L[j])
    F = VP_OUT[j] if m >= 1 else VP_IN[j]
    Z = zpos(deps[j])
    zf = float(np.median(zpos(deps[j][int(F[1]) - 20:int(F[1]) + 20, int(F[0]) - 20:int(F[0]) + 20])))
    t = zf * (1 - 1 / m)
    # output pixel → rest coords r of frame j
    cover = max(OW / W, OH / H) * scale_out
    ys, xs = np.mgrid[0:OH, 0:OW].astype(np.float32)
    ox = (W - OW / cover) * 0.5; oy = (H - OH / cover) * fy
    rx = ox + xs / cover; ry = oy + ys / cover
    # rest coords r = F + g(x)(x - F), g = Z/(Z - t); solve for x by fixed-point iteration
    gF = m
    qx = (F[0] + (rx - F[0]) / gF).astype(np.float32); qy = (F[1] + (ry - F[1]) / gF).astype(np.float32)
    for _ in range(7):
        z = cv2.remap(Z, qx, qy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        g = z / np.maximum(z - t, z * 0.18)
        qx = (F[0] + (rx - F[0]) / g).astype(np.float32); qy = (F[1] + (ry - F[1]) / g).astype(np.float32)
    col = cv2.remap(imgs[j], qx, qy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    return col

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)

# Overscan and vertical anchor along the move: the hero starts unscaled and top-anchored (sign in
# view), the last keyframe lands unscaled and centred (it continues as the page's table background).
HERO_L = cfg.get('hero_settle', 0.3)
def framing(Lg):
    k = smooth(Lg / HERO_L)
    s = 1 + (B - 1) * k; fy = cfg.get('hero_fy', 0.0) + (0.5 - cfg.get('hero_fy', 0.0)) * k
    a, b = win[-1]
    if Lg >= a:  # landing: incoming last frame shown at exactly cover at rest
        s = max(1.0, 1.0 / math.exp(Lg - L[-1]))
    return s, fy

total = int(round(L_END / SPEED * FPS)) + 1
timeline = []
for k in range(total):
    u = k / (total - 1)
    Lg = L_END * u
    s, fy = framing(Lg)
    # active frame(s)
    j = 0
    while j < n - 1 and Lg > win[j][1]: j += 1
    if j < n - 1 and Lg >= win[j][0]:
        a, b = win[j]; al = smooth((Lg - a) / (b - a))
        A = render_frame(j, Lg, B if (j + 1 == n - 1) else s, fy)
        Bf = render_frame(j + 1, Lg, s, fy)
        col = A * (1 - al) + Bf * al
    else:
        col = render_frame(j, Lg, s, fy)
    cv2.imwrite(os.path.join(out, f'{k:05d}.png'), np.clip(col, 0, 255).astype(np.uint8))
    timeline.append(round(Lg, 4))
    if k % 40 == 0: print(variant, k, '/', total, flush=True)
json.dump({'L': timeline, 'stations': L, 'windows': win, 'fps': FPS}, open(os.path.join(out, 'timeline.json'), 'w'))
print('frames', total)
