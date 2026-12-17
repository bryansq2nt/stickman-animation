// BASELINE = the previous system (v2/v3 production code style), same beats and timing as V2 for a fair comparison:
// linear root travel, sine-driven legs with no foot locking, no arm swing, instant stop and instant mirror turn,
// joint-lerp sit (feet slide), quick head drop, no sigh, no breathing. Ported from v3 herState()/stand().
import {ik2, lerp, lerp2, win, ease, clamp} from '../core/math.js';
import {SCENE} from './benchmark-v2.js';
const LEG = [125, 135], ARM = [70, 65];

export function buildBaseline(T, startX) {
  const {s, floorY} = SCENE;
  const rootY = floorY - 158 * s;              // v3 root = sitting-hip height, floor at +158
  const stand = (phase, walking) => {
    const bob = walking ? Math.abs(Math.cos(phase)) * 5 : 0, a = Math.sin(phase);
    return {hip: [0, -92 - bob], sh: [8, -217 - bob], hd: [14, -260 - bob],
      f1: walking ? [a * 46, 158 - Math.max(0, Math.cos(phase)) * 12] : [12, 158],
      f2: walking ? [-a * 46, 158 - Math.max(0, -Math.cos(phase)) * 12] : [-8, 158]};
  };
  const SIT = {hip: [0, 0], sh: [10, -125], hd: [16, -168], f1: [104, 158], f2: [104, 158]};
  const mix = (p, q, u) => Object.fromEntries(Object.keys(p).map((k) => [k, lerp2(p[k], q[k], u)]));
  function evaluate(t) {
    let X, f, pose, phase;
    if (t < T.walkEnd) { X = lerp(startX, SCENE.stopPelvisX, t / T.walkEnd); f = -1; pose = stand(t * 7.5, true); phase = 'walk'; }
    else if (t < T.sit0) { X = SCENE.stopPelvisX; f = t < T.turn0 + 0.3 ? -1 : 1; pose = stand(0, false); phase = t < T.turn0 ? 'look' : 'turn'; }
    else { const u = win(t, T.sit0, T.sit0 + 0.6); X = lerp(SCENE.stopPelvisX, SCENE.seatPelvis[0], u); f = 1;
      pose = mix(stand(0, false), SIT, u); phase = 'sit';
      const slump = win(t, T.head, T.head + 0.3);
      if (slump > 0) pose = {...pose, sh: lerp2(pose.sh, [24, -112], slump), hd: lerp2(pose.hd, [40, -150], slump)}; }
    const W = (l) => [X + f * l[0] * s, rootY + l[1] * s];
    const P = W(pose.hip), o = {phase, pelvis: P, chest: W(pose.sh), head: W(pose.hd)};
    o.armRoot = o.chest;
    for (const [k, fk] of [['L', 'f1'], ['R', 'f2']]) {
      const r = ik2(pose.hip, pose[fk], LEG[0], LEG[1], -1);
      o['k' + k] = W(r.joint); o['a' + k] = W(r.end); o['t' + k] = W([r.end[0] + 22, r.end[1]]);
      const a = ik2(pose.sh, [pose.sh[0] + (k === 'L' ? 6 : 12), pose.sh[1] + 128], ARM[0], ARM[1], 1);
      o['e' + k] = W(a.joint); o['h' + k] = W(a.end);
    }
    o.look = t < T.walkEnd ? -1 : t < T.sit0 ? lerp(-1, 1, win(t, T.look, T.look + 0.4)) : 1;
    o.down = t >= T.head ? 0.25 + 0.75 * win(t, T.head, T.head + 0.3) : 0.25;
    o.contacts = [];
    return o;
  }
  return {evaluate};
}
