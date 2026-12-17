# QA contact sheet of a retargeted clip in world space (root motion applied), floor line drawn, contacts marked red.
import json, sys
from PIL import Image, ImageDraw
c = json.load(open(sys.argv[1])); out = sys.argv[2]; step = int(sys.argv[3]) if len(sys.argv) > 3 else 3
fr = c['frames'][::step]; S = 0.32; cw, chh = 240, 200
cols = 6; rows = (len(fr) + cols - 1) // cols
img = Image.new('RGB', (cols * cw, rows * chh), (20, 20, 26)); d = ImageDraw.Draw(img)
xs = [f['root'][0] for f in c['frames']]; x0 = min(xs)
for k, f in enumerate(fr):
    ox, oy = (k % cols) * cw, (k // cols) * chh; floor = oy + chh - 14
    d.line([(ox, floor), (ox + cw, floor)], fill=(80, 60, 50), width=1)
    W = lambda p: (ox + 40 + (f['root'][0] - x0 + p[0]) * S * 0.45, floor - f['root'][1] * S + p[1] * S)
    j = f['j']
    for a, b, col in [('pelvis','kL',1),('kL','aL',1),('aL','tL',1),('chest','eL',1),('eL','hL',1),('pelvis','kR',0),('kR','aR',0),('aR','tR',0),('chest','eR',0),('eR','hR',0),('pelvis','chest',0),('chest','head',0)]:
        d.line([W(j[a]), W(j[b])], fill=(140,140,160) if col else (240,240,230), width=3)
    hx, hy = W(j['head']); r = 26 * S; d.ellipse([hx-r, hy-r, hx+r, hy+r], outline=(240,240,230), width=2)
    for ct in c['contacts']:
        if ct['start'] <= f['t'] <= ct['end']:
            ax, ay = W(j['a' + ct['foot']]); d.ellipse([ax-4, ay-4, ax+4, ay+4], fill=(230, 60, 60))
    d.text((ox + 4, oy + 3), f"{f['t']:.2f}s", fill=(200, 200, 90))
img.save(out)
