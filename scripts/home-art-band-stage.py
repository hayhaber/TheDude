# Band card art (v1.0.315): the user's stage picture -> public/home/band-stage.webp.
# Usage: python3 -I scripts/home-art-band-stage.py <src.jpg> <out.webp>
# Removes the garbled Hebrew on the screen header, keys the background +
# lit floor to black-with-alpha (shadows stay; works on light + dark cards).
import sys
from collections import deque
import numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
a = np.asarray(im).astype(np.float32)
h, w, _ = a.shape
# 1) the screen header's garbled Hebrew -> the bar's own colour (icon kept)
x0, x1, y0, y1 = 683, 741, 221, 240
import os
FIX_HEADER = os.environ.get('FIX_HEADER', '1') == '1'
top = a[219, x0:x1].copy(); bot = a[240, x0:x1].copy()
med = np.median(np.concatenate([top, bot]), axis=0)
for y in (range(y0, y1) if FIX_HEADER else ()):
    t = (y - y0) / (y1 - y0)
    a[y, x0:x1] = med * 0.85 + (top * (1 - t) + bot * t) * 0.15
# 2) background: flood from the border over light, low-colour pixels
mn = a.min(2); mx = a.max(2)
lum = a @ np.array([0.299, 0.587, 0.114], np.float32)
bg = (mn > 175) & (mx - mn < 55)
yy, xx = np.mgrid[0:h, 0:w]
prot = (yy - 111) ** 2 + (xx - 882) ** 2 < 49 ** 2      # the microphone's grille
screen = (yy > 205) & (yy < 495) & (xx > 455) & (xx < 785)  # the iPad's page
bg = (bg & ~prot) | (prot & (mn > 241) & (mx - mn < 30))
seen = np.zeros((h, w), bool); q = deque()
for x in range(w):
    for y in (0, h - 1):
        if bg[y, x]: seen[y, x] = True; q.append((y, x))
for y in range(h):
    for x in (0, w - 1):
        if bg[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
while q:
    y, x = q.popleft()
    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
        ny, nx = y+dy, x+dx
        if 0 <= ny < h and 0 <= nx < w and not seen[ny, nx] and bg[ny, nx]:
            seen[ny, nx] = True; q.append((ny, nx))
# pockets the flood can't reach (between the cable and the stand): very
# light, colourless pixels outside the screen and the grille
seen |= (mn > 236) & (mx - mn < 45) & ~screen & ~prot
# the lit floor between the tripod's legs (enclosed, warm) is floor too
speaker = (yy > 645) & (yy < 806) & (xx > 205) & (xx < 482)
seen |= (yy > 640) & (lum > 85) & (mx - mn < 60) & ~speaker
seen |= speaker & (lum > 140) & (mx - mn < 60)
seen |= speaker & (yy > 765) & (lum > 95) & (mx - mn < 60)
seen |= prot & (mn > 241) & (mx - mn < 30) & ~screen
alpha = np.ones((h, w), np.float32)
rgb = a.copy()
# floor / glow pixels: black with alpha = how much darker than the glow
# the stage light: its warmth (blue lower than red/green) becomes a warm
# translucent light; shadows = black, darker than the lit floor around them
warmth = np.clip(((a[..., 0] + a[..., 1]) / 2 - a[..., 2]) / 40, 0, 1)
# smooth it (only the background's own pixels count) — no halos around objects
from PIL import ImageFilter as _F
def _blur(m, r):
    im8 = Image.fromarray(np.clip(m * 255, 0, 255).astype(np.uint8), 'L').filter(_F.GaussianBlur(r))
    return np.asarray(im8, np.float32) / 255
wsm = _blur(warmth * seen, 22) / np.maximum(_blur(seen.astype(np.float32), 22), 1e-3)
ga = 0.40 * np.clip(wsm, 0, 1)
# fade the light out at the picture's top so it never starts with an edge
ga *= np.clip(yy / (0.22 * h), 0, 1) ** 1.5
bgl = 255 - 16 * warmth                     # how light the lit floor is here
bgl = 255 - 16 * np.clip(wsm, 0, 1)
sa = np.clip((bgl - 6 - lum) / 120, 0, 1) * 0.85
sa[yy < 600] = 0                             # shadows only on the floor
WARM = np.array([255, 226, 170], np.float32)
al = sa + ga * (1 - sa)
pre = WARM[None, None, :] * (ga * (1 - sa))[..., None]
col = np.where(al[..., None] > 1e-4, pre / np.maximum(al, 1e-4)[..., None], 0)
alpha[seen] = al[seen]
rgb[seen] = col[seen]
# soften the cut edge: object pixels touching the background, half-light
from PIL import ImageFilter
A = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
alpha = np.asarray(A).astype(np.float32) / 255
alpha[~seen] = np.maximum(alpha[~seen], 1.0)
# 3) crop to the drawing + margin, width 900
ys, xs = np.where(alpha > 0.04)
ys = ys if True else ys
pad = 16
y0, y1 = max(0, ys.min() - pad), min(h, ys.max() + pad)
x0, x1 = max(0, xs.min() - pad), min(w, xs.max() + pad)
out_im = Image.fromarray(np.dstack([rgb, alpha * 255]).clip(0, 255).astype(np.uint8), 'RGBA').crop((x0, y0, x1, y1))
W = 900; H = round(out_im.height * W / out_im.width)
out_im = out_im.resize((W, H), Image.LANCZOS)
out_im.save(out, 'WEBP', quality=88, method=6)
print('crop', (x0, y0, x1, y1), '->', out_im.size)
