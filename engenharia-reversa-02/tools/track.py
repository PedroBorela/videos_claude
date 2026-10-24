# tools/track.py: find the runner (white hoodie) in every gameplay frame -> assets/track.json [[x, y], ...] (0..1 source coords)
# Bright, low-saturation pixels in the lower 55% of the frame, largest cluster near the previous position, smoothed.
import json, os, glob
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fs = sorted(glob.glob(os.path.join(ROOT, 'assets', 'gameplay', 'g*.jpg')))
from scipy import ndimage
pts, prev = [], np.array([.5, .8])
for f in fs:
    a = np.asarray(Image.open(f).convert('RGB')).astype(np.float32) / 255
    h, w, _ = a.shape
    mx, mn = a.max(2), a.min(2)
    m = (mx > .86) & (mx - mn < .1)
    m[: int(h * .36)] = False; m[int(h * .97):] = False; m[:, : int(w * .16)] = False; m[:, int(w * .84):] = False   # sky, GET badge, HUD column
    m = ndimage.binary_opening(m, iterations=1)
    red = (a[..., 0] > .6) & (a[..., 1] < .35) & (a[..., 2] < .35)
    lab, n = ndimage.label(m)
    best, bs = None, 1e9
    for i in range(1, n + 1):
        ys, xs = np.nonzero(lab == i)
        if not (25 <= len(xs) <= 2500): continue
        c = np.array([xs.mean() / w, ys.mean() / h])
        # the runner = white hoodie with the red cap just above it
        y0, x0 = ys.min(), int(xs.mean())
        cap = red[max(0, y0 - 22): y0 + 6, max(0, x0 - 14): x0 + 14].sum()
        score = np.linalg.norm(c - prev) - len(xs) / 4000 - (.35 if cap >= 6 else 0)
        if score < bs: bs, best = score, c
    c = best if best is not None and bs < .3 else prev
    pts.append(c); prev = c
P = np.array(pts)
k = np.ones(5) / 5
S = np.stack([np.convolve(np.pad(P[:, i], 2, mode='edge'), k, 'valid') for i in range(2)], 1)
json.dump([[round(float(x), 4), round(float(y), 4)] for x, y in S], open(os.path.join(ROOT, 'assets', 'track.json'), 'w'))
print(len(S), 'frames; sample', S[::40].round(2).tolist())
