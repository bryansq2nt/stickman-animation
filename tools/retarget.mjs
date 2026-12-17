// Retarget a raw BVH export (tools/import-bvh.mjs, yaw 0) to the stickman rig "stick-v2".
// Usage: node tools/retarget.mjs qa/raw/16_34.json motion-library/clips/<name>.json --id 16_34 --axis z --name walk-slow-stop
// Output: side-view clip in body units (rig lengths below), x forward (+ = facing direction), y down,
// pelvis-relative joints + root track (x travel, pelvis height above floor) + detected foot contacts.
// Feet are locked to the floor during contacts with two-bone IK; bones are rebuilt at fixed rig lengths.
import fs from 'node:fs';
import {RIG} from '../src/animation/core/rig.js';
import {ik2, median} from '../src/animation/core/math.js';

const args = process.argv.slice(2);
const [inp, out] = args;
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const id = opt('id', '?'), name = opt('name', 'clip'), axis = opt('axis', 'z');
const raw = JSON.parse(fs.readFileSync(inp, 'utf8'));
const ix = Object.fromEntries(raw.bones.map((b, i) => [b.name, i]));
const need = ['Hips', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase',
  'Spine1', 'Neck1', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand'];
for (const n of need) if (!(n in ix)) throw Error('Missing bone ' + n + ' in ' + inp);

// side projection: forward = axis coordinate, up = y
const P = (f, n) => { const j = f.joints[ix[n]]; return [axis === 'z' ? j.z : j.x, j.y]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const norm = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const len3 = (f, a, b) => { const A = f.joints[ix[a]], B = f.joints[ix[b]]; return Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z); };

// Hahne's CMU BVH conversion starts with a T-pose calibration frame (READMEFIRST): drop BVH frame 0 (raw sample t=0).
const F = raw.frames.slice(1).map((f, i) => ({...f, time: i / raw.fps})), f0 = F[0];
const srcLeg = (len3(f0, 'LeftUpLeg', 'LeftLeg') + len3(f0, 'LeftLeg', 'LeftFoot') + len3(f0, 'RightUpLeg', 'RightLeg') + len3(f0, 'RightLeg', 'RightFoot')) / 2;
const k = (RIG.thigh + RIG.shin) / srcLeg;               // source units -> body units
// ground: low percentile of the lowest foot point over the clip
const lows = F.map((f) => Math.min(P(f, 'LeftFoot')[1], P(f, 'RightFoot')[1], P(f, 'LeftToeBase')[1], P(f, 'RightToeBase')[1])).sort((a, b) => a - b);
const ground = lows[Math.floor(lows.length * 0.05)];
// forward sign: make the net travel / facing positive
const hip0 = P(f0, 'Hips'), hipN = P(F[F.length - 1], 'Hips');
const toeDir = P(f0, 'LeftToeBase')[0] - P(f0, 'LeftFoot')[0] + P(f0, 'RightToeBase')[0] - P(f0, 'RightFoot')[0];
const sgn = Math.abs(hipN[0] - hip0[0]) > 0.2 * srcLeg ? Math.sign(hipN[0] - hip0[0]) : Math.sign(toeDir) || 1;
const toBody = (p) => [(p[0] - hip0[0]) * sgn * k, (p[1] - ground) * k];   // [forward, height]

// --- calibration: the CMU skeleton's neutral standing posture measures ~-13° (chest behind the hip midpoint).
// Rotate the upper body of every frame so the clip's opening standing posture is vertical (lean 0 = neutral).
const leanOf = (f) => { const hm = [(P(f, 'LeftUpLeg')[0] + P(f, 'RightUpLeg')[0]) / 2, (P(f, 'LeftUpLeg')[1] + P(f, 'RightUpLeg')[1]) / 2];
  const sh = [(P(f, 'LeftArm')[0] + P(f, 'RightArm')[0]) / 2, (P(f, 'LeftArm')[1] + P(f, 'RightArm')[1]) / 2];
  return Math.atan2((sh[0] - hm[0]) * sgn, sh[1] - hm[1]); };
const lean0 = median(F.slice(0, 5).map(leanOf));
// --- contact detection on the source (height + speed, with hysteresis) ---
const dt = 1 / raw.fps;
function contactsFor(side) {
  const A = side + 'Foot', T = side + 'ToeBase';
  const h = F.map((f) => (Math.min(P(f, A)[1], P(f, T)[1]) - ground) * k);
  const x = F.map((f) => toBody(P(f, A))[0]);
  const v = x.map((_, i) => Math.abs(x[Math.min(i + 1, x.length - 1)] - x[Math.max(i - 1, 0)]) / (2 * dt));
  const on = h.map((hh, i) => hh < 0.06 * RIG.H && v[i] < 0.35 * RIG.H);
  // hysteresis: require 3 consecutive frames to switch
  const st = []; let cur = on[0], run = 0;
  for (let i = 0; i < on.length; i++) { if (on[i] !== cur) { run++; if (run >= 3) { cur = on[i]; for (let j = i - 2; j <= i; j++) st[j] = cur; run = 0; } } else run = 0; st[i] = cur; }
  const spans = []; let s = null;
  st.forEach((c, i) => { if (c && s === null) s = i; if ((!c || i === st.length - 1) && s !== null) { spans.push([s, c ? i : i - 1]); s = null; } });
  return spans;
}
const spans = {L: contactsFor('Left'), R: contactsFor('Right')};

// --- rebuild every frame at rig lengths ---
const frames = F.map((f, i) => {
  const hipsMid = [(P(f, 'LeftUpLeg')[0] + P(f, 'RightUpLeg')[0]) / 2, (P(f, 'LeftUpLeg')[1] + P(f, 'RightUpLeg')[1]) / 2];
  const pel = toBody(hipsMid);
  const dir = (a, b) => { const d = norm(sub(P(f, b), P(f, a))); return [d[0] * sgn, -d[1]]; }; // y down
  const sh = [(P(f, 'LeftArm')[0] + P(f, 'RightArm')[0]) / 2, (P(f, 'LeftArm')[1] + P(f, 'RightArm')[1]) / 2];
  const spineD = (() => { const d = norm(sub(sh, hipsMid)); return [d[0] * sgn, -d[1]]; })();
  const add = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l];
  const chest = add([0, 0], spineD, RIG.torso);
  const head = add(chest, dir('Neck1', 'Head'), RIG.neck);
  const j = {pelvis: [0, 0], chest, head};
  for (const [s, S] of [['L', 'Left'], ['R', 'Right']]) {
    const kn = add([0, 0], dir(S + 'UpLeg', S + 'Leg'), RIG.thigh);
    const an = add(kn, dir(S + 'Leg', S + 'Foot'), RIG.shin);
    j['k' + s] = kn; j['a' + s] = an; j['t' + s] = add(an, dir(S + 'Foot', S + 'ToeBase'), RIG.foot);
    const el = add(chest, dir(S + 'Arm', S + 'ForeArm'), RIG.upperArm);
    j['e' + s] = el; j['h' + s] = add(el, dir(S + 'ForeArm', S + 'Hand'), RIG.foreArm);
  }
  // apply the posture calibration (rotate the upper body around the pelvis by -lean0)
  const c = Math.cos(-lean0), sn = Math.sin(-lean0);
  const R = (p) => [p[0] * c - p[1] * sn, p[0] * sn + p[1] * c];
  for (const n of ['chest', 'head', 'eL', 'hL', 'eR', 'hR']) j[n] = R(j[n]);
  return {t: i * dt, root: [pel[0], pel[1]], j};
});

// no frame may put an ankle or toe below the floor: re-solve the leg with IK when the ankle dips under
function clampFloor() { for (const fr of frames) for (const s of ['L', 'R']) {
  const floorLocal = fr.root[1];
  if (fr.j['a' + s][1] > floorLocal) {
    const r = ik2([0, 0], [fr.j['a' + s][0], floorLocal], RIG.thigh, RIG.shin, -1);
    const off = [fr.j['t' + s][0] - fr.j['a' + s][0], fr.j['t' + s][1] - fr.j['a' + s][1]];
    fr.j['k' + s] = r.joint; fr.j['a' + s] = r.end; fr.j['t' + s] = [r.end[0] + off[0], r.end[1] + off[1]];
  }
  fr.j['t' + s] = [fr.j['t' + s][0], Math.min(fr.j['t' + s][1], floorLocal)];
}
}
clampFloor();
// extend each source contact span over neighbouring frames whose rebuilt ankle already touches the floor (<= 2 units)
const onFloor = (i, s) => frames[i].root[1] - frames[i].j['a' + s][1] <= 2;
for (const s of ['L', 'R']) spans[s] = spans[s].map(([a, b]) => { while (a > 0 && onFloor(a - 1, s)) a--; while (b < frames.length - 1 && onFloor(b + 1, s)) b++; return [a, b]; });
// --- lock feet during contacts (anchor = median ankle x of the span, on the floor), IK the leg ---
// Pass 1: per-frame foot targets (2-frame blend in/out; horizontal settles before touch-down so nothing glides on the floor)
const contacts = [], targets = frames.map(() => ({}));
for (const s of ['L', 'R']) {
  for (const [a, b] of spans[s]) {
    const xs = []; for (let i = a; i <= b; i++) xs.push(frames[i].root[0] + frames[i].j['a' + s][0]);
    const ax = median(xs);
    contacts.push({foot: s, start: +(a * dt).toFixed(4), end: +(b * dt).toFixed(4), anchor: [+ax.toFixed(2), 0]});
    for (let i = Math.max(0, a - 2); i <= Math.min(frames.length - 1, b + 2); i++) {
      const fr = frames[i];
      const w = i < a ? (i - (a - 3)) / 3 : i > b ? ((b + 3) - i) / 3 : 1;
      const wx = Math.min(1, w * 1.7);
      const free = [fr.root[0] + fr.j['a' + s][0], fr.root[1] - fr.j['a' + s][1]];      // world [x, height]
      targets[i][s] = [free[0] + (ax - free[0]) * wx, free[1] * (1 - w)];
    }
  }
}
// Pass 2: pelvis height correction needed for reach (never stretch bones), smoothed in time:
// dilate then box-blur with the same radius => smoothed drop >= required drop at every frame, no pelvis pops.
const reach = RIG.thigh + RIG.shin - 0.5, needDrop = frames.map((fr, i) => {
  let dmax = 0;
  for (const s in targets[i]) {
    const tw = targets[i][s], dx = tw[0] - fr.root[0], dy = fr.root[1] - tw[1];
    if (Math.hypot(dx, dy) > reach) dmax = Math.max(dmax, dy - Math.sqrt(Math.max(0, reach * reach - dx * dx)));
  }
  return dmax;
});
const R2 = 4, dil = needDrop.map((_, i) => Math.max(...needDrop.slice(Math.max(0, i - R2), i + R2 + 1)));
const drop = dil.map((_, i) => { const w = dil.slice(Math.max(0, i - R2), i + R2 + 1); return w.reduce((p, q) => p + q, 0) / w.length; });
let maxPelvisDrop = Math.max(...drop);
frames.forEach((fr, i) => { fr.root[1] -= drop[i]; });
// Pass 3: solve legs to the targets
for (let i = 0; i < frames.length; i++) for (const s in targets[i]) {
  const fr = frames[i], tw = targets[i][s];
  const tgt = [tw[0] - fr.root[0], fr.root[1] - tw[1]];
  const r = ik2([0, 0], tgt, RIG.thigh, RIG.shin, -1);
  const toeOff = [fr.j['t' + s][0] - fr.j['a' + s][0], fr.j['t' + s][1] - fr.j['a' + s][1]];
  fr.j['k' + s] = r.joint; fr.j['a' + s] = r.end;
  fr.j['t' + s] = [r.end[0] + toeOff[0], Math.min(r.end[1] + toeOff[1], fr.root[1])];
}
clampFloor();
contacts.sort((a, b) => a.start - b.start);
const round = (v) => Array.isArray(v) ? v.map((x) => +x.toFixed(2)) : v;
const clip = {
  version: 1, name, duration: +(frames.length - 1) * dt, fps: raw.fps, loop: false, rigVersion: 'stick-v2',
  source: {type: 'bvh', id, license: 'CMU Graphics Lab Motion Capture Database terms: free to use incl. commercial products, do not resell the data itself (raw or converted). BVH conversion by Bruce Hahne.',
    url: 'https://github.com/una-dinosauria/cmu-mocap', commit: '09a07f54f3bbb58797325f009282d0b2048a2871', file: inp.split('/').pop().replace('.json', '.bvh')},
  units: {time: 'seconds', position: 'rig-units (stick-v2)', angle: 'degrees'},
  retarget: {axis, forwardSign: sgn, neutralLeanCalibrationDeg: +(lean0 * 180 / Math.PI).toFixed(2), scale: +k.toFixed(4), groundY: +ground.toFixed(3), maxPelvisDropForReach: +maxPelvisDrop.toFixed(2)},
  keyframes: [], contacts,
  frames: frames.map((fr) => ({t: +fr.t.toFixed(4), root: round(fr.root), j: Object.fromEntries(Object.entries(fr.j).map(([n, v]) => [n, round(v)]))})),
};
fs.mkdirSync(out.split('/').slice(0, -1).join('/'), {recursive: true});
fs.writeFileSync(out, JSON.stringify(clip));
console.log(`${name}: ${frames.length} frames, scale ${k.toFixed(2)}, travel ${frames[frames.length - 1].root[0].toFixed(1)} u, contacts L${spans.L.length} R${spans.R.length}, pelvis drop for reach ${maxPelvisDrop.toFixed(1)} u`);
