import sys, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
src,out=sys.argv[1],sys.argv[2]
im=np.array(Image.open(src).convert('RGBA')).astype(float)/255
a=im[...,3]; rgb=im[...,:3]
comp=rgb*a[...,None]+(1-a[...,None])          # the picture over white = the original
m=np.clip((a-0.05)/0.25,0,1)                  # object where alpha is real
m=np.array(Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(float)/255
# the stand's fade-out at the bottom stays a fade
h=m.shape[0]; y=np.arange(h)[:,None]/h
m=np.minimum(m, np.clip((0.985-y)/0.06,0,1)*np.ones_like(m))
t=np.clip((a-0.08)/0.25,0,1)[...,None]
col=rgb*(1-t)+comp*t                          # thin / light edges keep their own colour, no white fringe
k=np.clip((y-0.78)/0.12,0,1)                  # the stand's foot: back to the original fade
m=m*(1-k)+a*k
o=np.dstack([col,m]);Image.fromarray((o*255).round().astype(np.uint8)).save(out,'WEBP',quality=88,method=6)
