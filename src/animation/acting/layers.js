// Upper-body acting layer applied to a pelvis-local pose (x forward, y down). Never touches legs/feet (contacts win).
import {rot, deg, add, sub, mul, lerp} from '../core/math.js';
import {RIG} from '../core/rig.js';

const angOf = (v) => Math.atan2(v[1], v[0]);
const fromAng = (a, l) => [Math.cos(a) * l, Math.sin(a) * l];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// lean/headDown in degrees (+ forward/down), drop in rig units (arm attachment moves down the torso), armAmp scales arm swing
export function applyUpperBody(pose, {lean = 0, headDown = 0, drop = 0, armAmp = 1} = {}) {
  const p = {...pose};
  const L = deg(lean);
  for (const k of ['chest', 'head', 'eL', 'hL', 'eR', 'hR']) p[k] = rot(pose[k], [0, 0], L);
  p.head = rot(p.head, p.chest, deg(headDown));
  // arm root slides down the torso by `drop`
  const torsoDir = mul(sub([0, 0], p.chest), 1 / RIG.torso);
  p.armRoot = add(p.chest, mul(torsoDir, drop));
  const hang = angOf(torsoDir);
  for (const s of ['L', 'R']) {
    const ua = angOf(sub(p['e' + s], p.chest)), fa = angOf(sub(p['h' + s], p['e' + s]));
    const ua2 = hang + wrap(ua - hang) * armAmp, fa2 = hang + wrap(fa - hang) * armAmp;
    p['e' + s] = add(p.armRoot, fromAng(ua2, RIG.upperArm));
    p['h' + s] = add(p['e' + s], fromAng(fa2, RIG.foreArm));
  }
  return p;
}
