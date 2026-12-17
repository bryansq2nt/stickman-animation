# Contact sheet of a raw BVH export, side view (screenX = Z, screenY = -Y). QA only.
import json, sys
from PIL import Image, ImageDraw
r = json.load(open(sys.argv[1])); out = sys.argv[2]; step = int(sys.argv[3]) if len(sys.argv) > 3 else 6
names = [b['name'] for b in r['bones']]; ix = {n: i for i, n in enumerate(names)}
chains = [['Hips','LowerBack','Spine','Spine1','Neck','Neck1','Head'],['Hips','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase'],
          ['Hips','RightUpLeg','RightLeg','RightFoot','RightToeBase'],['Spine1','LeftShoulder','LeftArm','LeftForeArm','LeftHand'],
          ['Spine1','RightShoulder','RightArm','RightForeArm','RightHand']]
frames = r['frames'][::step]
allz = [j['z'] for f in r['frames'] for j in f['joints']]; ally = [j['y'] for f in r['frames'] for j in f['joints']]
zmin, zmax, ymin, ymax = min(allz)-3, max(allz)+3, min(ally)-2, max(ally)+3
cw = 160; S = cw / max(28, (zmax - zmin) / 3)
cols = 8; rows = (len(frames) + cols - 1) // cols
img = Image.new('RGB', (cols * cw, rows * cw), (20, 20, 26)); d = ImageDraw.Draw(img)
for k, f in enumerate(frames):
    ox, oy = (k % cols) * cw, (k // cols) * cw
    J = f['joints']; hz = J[ix['Hips']]['z']
    P = lambda n: (ox + cw/2 + (J[ix[n]]['z'] - hz) * S, oy + cw - 8 - (J[ix[n]]['y'] - ymin) * S * 0.9)
    for c, ch in enumerate(chains):
        col = (240, 240, 230) if c in (0, 1, 3) else (130, 130, 150)
        d.line([P(n) for n in ch], fill=col, width=3)
    hx, hy = P('Head'); d.ellipse([hx-6, hy-6, hx+6, hy+6], outline=(240,240,230), width=2)
    d.text((ox + 4, oy + 3), f"{f['time']:.1f}s", fill=(200, 200, 90))
img.save(out)
