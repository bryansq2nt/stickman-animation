// Sample a retargeted clip (tools/retarget.mjs format) at time t with linear interpolation. Pure.
import {lerp2, clamp, ik2} from '../core/math.js';
import {RIG} from '../core/rig.js';
const dirTo = (a, b, L) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [a[0] + dx / l * L, a[1] + dy / l * L]; };
// Linear interpolation between frames shortens rotating limbs; rebuild every chain at exact rig lengths.
// Legs: IK to the interpolated ankle (keeps contacts), knee side taken from the interpolated knee.
export function renormalize(j) {
  const o = {...j};
  o.chest = dirTo([0, 0], j.chest, RIG.torso);
  o.head = dirTo(o.chest, j.head, RIG.neck);
  for (const s of ['L', 'R']) {
    const r = ik2([0, 0], j['a' + s], RIG.thigh, RIG.shin, -1);   // knees only bend forward (local +x): no side flips
    o['k' + s] = r.joint; o['a' + s] = r.end;
    o['t' + s] = dirTo(o['a' + s], [o['a' + s][0] + j['t' + s][0] - j['a' + s][0], o['a' + s][1] + j['t' + s][1] - j['a' + s][1]], RIG.foot);
    o['e' + s] = dirTo(o.chest, [o.chest[0] + j['e' + s][0] - j.chest[0], o.chest[1] + j['e' + s][1] - j.chest[1]], RIG.upperArm);
    o['h' + s] = dirTo(o['e' + s], [o['e' + s][0] + j['h' + s][0] - j['e' + s][0], o['e' + s][1] + j['h' + s][1] - j['e' + s][1]], RIG.foreArm);
  }
  return o;
}
export function sampleClip(clip, t) {
  const fr = clip.frames, n = fr.length;
  const f = clamp(t * clip.fps, 0, n - 1), i = Math.floor(f), u = f - i, a = fr[i], b = fr[Math.min(i + 1, n - 1)];
  const j = {};
  for (const k in a.j) j[k] = lerp2(a.j[k], b.j[k], u);
  return {root: lerp2(a.root, b.root, u), j: renormalize(j), contacts: clip.contacts.filter((c) => t >= c.start && t <= c.end).map((c) => c.foot)};
}
// Normalized profile helpers for adapting a clip's timing to new geometry
export function channelProfile(clip, fn) { return clip.frames.map((f) => fn(f)); }
