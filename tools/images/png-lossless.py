# Lossless PNG shrink: re-encodes every PNG under a folder (optimised, or as a palette PNG when it has <= 256 colours)
# and keeps the new file only if every RGBA pixel is identical and it is 2 % smaller.
# Usage: python3 -I tools/images/png-lossless.py game
import sys, os, io
from PIL import Image
total0=total1=0; changed=0
for root,_,files in os.walk(sys.argv[1]):
  for f in files:
    if not f.endswith(".png"): continue
    p=os.path.join(root,f); raw=open(p,'rb').read(); im=Image.open(io.BytesIO(raw)); im.load()
    ref=im.convert("RGBA").tobytes()
    best=raw
    cands=[]
    try:
      b=io.BytesIO(); im.save(b,"PNG",optimize=True); cands.append(b.getvalue())
    except Exception as e: pass
    rgba=im.convert("RGBA")
    cols=rgba.getcolors(256)
    if cols is not None:
      pal=[c for _,c in cols]
      pim=Image.new("P",rgba.size)
      flat=[]; idx={c:i for i,c in enumerate(pal)}
      pim.putdata([idx[c] for c in rgba.getdata()])
      pl=[]; 
      for c in pal: pl+= list(c[:3])
      pim.putpalette(pl+[0]*(768-len(pl)))
      b=io.BytesIO(); pim.save(b,"PNG",optimize=True,transparency=bytes(c[3] for c in pal)); cands.append(b.getvalue())
    for c in cands:
      t=Image.open(io.BytesIO(c)); t.load()
      if t.convert("RGBA").tobytes()==ref and t.size==im.size and len(c)<len(best): best=c
    total0+=len(raw); total1+=len(best)
    if best is not raw and len(best)<len(raw)*0.98:
      open(p,'wb').write(best); changed+=1
print(changed, total0, total1)
