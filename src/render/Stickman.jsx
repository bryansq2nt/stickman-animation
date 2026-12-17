// SVG renderer for world-space poses (plate px). Brush strokes via perfect-freehand; far limbs drawn behind, dimmer (KB 02).
import React from 'react';
import {getStroke} from 'perfect-freehand';
const WHITE = '#f2f0ea', FAR = '#a9a69f';
const lerp2 = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
function svgPath(stroke) {
  if (!stroke.length) return '';
  const d = stroke.reduce((acc, [x0, y0], i, arr) => { const [x1, y1] = arr[(i + 1) % arr.length];
    acc.push(x0.toFixed(2), y0.toFixed(2), ((x0 + x1) / 2).toFixed(2), ((y0 + y1) / 2).toFixed(2)); return acc; }, ['M', ...stroke[0].map((v) => v.toFixed(2)), 'Q']);
  d.push('Z'); return d.join(' ');
}
export function Brush({pts, size, color = WHITE, taper = 0.45}) {
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 8; k++) dense.push(lerp2(pts[i], pts[i + 1], k / 8));
  dense.push(pts[pts.length - 1]);
  const N = dense.length;
  const input = dense.map(([x, y], i) => [x, y, 1 - taper + taper * Math.sin(Math.PI * i / (N - 1))]);
  return <path d={svgPath(getStroke(input, {size, thinning: 0.6, smoothing: 0.6, streamline: 0.15, simulatePressure: false, last: true}))} fill={color} />;
}
export function Head({c, r, look = 1, down = 0}) {
  // look in world terms: -1 left, 0 toward camera, +1 right (continuous, so head turns read as turns)
  const ex = c[0] + look * r * 0.46, ey = c[1] - r * 0.1 + down * r * 0.32;
  const mx = c[0] + look * r * 0.5, my = c[1] + r * 0.38 + down * r * 0.18;
  const lw = Math.abs(look) < 0.3 ? 1 : Math.sign(look);
  return <g>
    <circle cx={c[0]} cy={c[1]} r={r} fill={WHITE} />
    <ellipse cx={ex} cy={ey} rx={r * 0.1} ry={r * 0.14} fill="#15151a" />
    <path d={`M ${ex - lw * r * 0.22} ${ey - r * 0.32} L ${ex + lw * r * 0.14} ${ey - r * 0.22}`} stroke="#15151a" strokeWidth={r * 0.08} strokeLinecap="round" />
    <path d={`M ${mx - r * 0.14} ${my + r * 0.05} Q ${mx} ${my - r * 0.07} ${mx + r * 0.14} ${my + r * 0.05}`} stroke="#15151a" strokeWidth={r * 0.07} fill="none" strokeLinecap="round" />
  </g>;
}
export function Stickman({p, s}) {
  const w = 11 * s, wa = 10 * s;
  return <g>
    <Brush pts={[p.pelvis, p.kL, p.aL, p.tL]} size={w} color={FAR} />
    <Brush pts={[p.armRoot, p.eL, p.hL]} size={wa} color={FAR} />
    <Brush pts={[p.chest, p.pelvis]} size={w} />
    <Brush pts={[p.pelvis, p.kR, p.aR, p.tR]} size={w} />
    <Brush pts={[p.armRoot, p.eR, p.hR]} size={wa} />
    <Head c={p.head} r={26 * s} look={p.look} down={p.down} />
  </g>;
}
