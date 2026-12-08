import os, sys, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import numpy as np
from pixelforge import fx


def check(c, m):
    if not c:
        print("FAIL", m); sys.exit(1)


atlas = np.array(fx.build(os.path.join(tempfile.mkdtemp(), "fx.png")))
rows = dict((name, len(frames)) for name, frames in fx.rows())
check(rows == {"muzzle": 4, "smoke": 8, "spray": 8, "head": 3, "pool": 4}, f"fx rows {rows}")
check(atlas.shape == (fx.CH * 5, fx.CW * 8, 4), f"fx atlas {atlas.shape}")
for r, n in enumerate(rows.values()):
    for c in range(8):
        cell = atlas[r * fx.CH:(r + 1) * fx.CH, c * fx.CW:(c + 1) * fx.CW]
        drawn = (cell[..., 3] > 0).any()                         # the last smoke frame may have faded out completely
        check(not drawn if c >= n else drawn or c == n - 1, f"fx row {r} cell {c}: drawn only where a frame is")
ramp = {tuple(c) for c in fx.BLOOD}
for r in (2, 4):                                                  # spray and pools: only the blood ramp
    band = atlas[r * fx.CH:(r + 1) * fx.CH]
    got = {tuple(p) for p in band[band[..., 3] > 0][:, :3]}
    check(got <= ramp, f"fx row {r} off the blood ramp: {sorted(got - ramp)[:3]}")
print("fx OK")
