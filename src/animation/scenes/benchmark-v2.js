// Benchmark scene V2 (KB 08): sad walk -> stop -> look at the empty chair -> turn -> sit on the sofa -> head lowers
// -> sigh -> breathing hold. Plate 1 (night living room). Pure: evaluate(t) depends only on t and the clips passed in.
//
// Sources: walk = CMU 16_34 "slow walk, stop" retargeted (feet locked) + sadness layer; sit = procedural sit whose
// timing (pelvis descent) and torso-lean curve are taken from CMU 75_17 "medium sit", adapted to the real sofa height.
import {RIG} from '../core/rig.js';
import {clamp, ease, easeInOut3, lerp, lerp2, add, sub, mul, deg, rot, ik2, keyed, springTrack, win} from '../core/math.js';
import {emotion} from '../acting/emotions.js';
import {applyUpperBody} from '../acting/layers.js';
import {breath, sigh} from '../procedural/breath.js';
import {sampleClip} from '../mocap/clip.js';
import {enforceFloor} from '../constraints/floor.js';

// Scene anchors measured on plate1.png (941x1672): sofa seat top y≈1180 for x 35–315, floor in front of furniture ≈1284.
export const SCENE = {s: 0.6, floorY: 1284, seatPelvis: [274, 1174], stopPelvisX: 338, chair: [557, 1150], camera: {cx: 440, cy: 1165, zoom: 1.7}};

const toWorld = (P, f, l, s) => [P[0] + f * l[0] * s, P[1] + l[1] * s];
const toLocal = (P, f, w, s) => [(w[0] - P[0]) / (f * s), (w[1] - P[1]) / s];

// time profile extraction from the sit clip: normalized pelvis descent and torso lean over a window
function sitProfiles(S) {
  const h = S.frames.map((f) => f.root[1]);
  const h0 = h[0], hmin = Math.min(...h), iMin = h.indexOf(hmin);
  let iA = 0; while (iA < iMin && h0 - h[iA] < 0.03 * (h0 - hmin)) iA++;
  const fps = S.fps, wA = Math.max(0, iA - Math.round(0.25 * fps)), wB = Math.min(S.frames.length - 1, iMin + Math.round(0.35 * fps));
  const n = wB - wA;
  const descent = [], lean = [];
  for (let i = wA; i <= wB; i++) {
    const f = S.frames[i];
    descent.push(clamp((h0 - f.root[1]) / (h0 - hmin)));
    lean.push(Math.atan2(f.j.chest[0], -f.j.chest[1]) * 180 / Math.PI);   // + forward
  }
  const sample = (arr, u) => { const x = clamp(u) * n, i = Math.floor(x), v = x - i; return arr[i] + (arr[Math.min(i + 1, n)] - arr[i]) * v; };
  const lean0 = lean[0];
  return {descent: (u) => sample(descent, u), lean: (u) => sample(lean, u) - lean0, windowSec: n / fps};
}

export function buildV2(clips) {
  const W = clips.walk, S = clips.sit;
  const {s, floorY} = SCENE;
  const sad = emotion('sadness', 1);
  const R = 1 / sad.speed * 0.85;                    // retime the mocap walk: slower, heavier (~1.31x)
  const tWalk = W.duration * R;
  const lastW = W.frames[W.frames.length - 1];
  const f0 = -1;                                      // walks to the left
  const startX = SCENE.stopPelvisX - f0 * lastW.root[0] * s;
  const T = {walkEnd: tWalk, look: tWalk + 0.35, react: tWalk + 1.0, turn0: tWalk + 1.75, turn1: tWalk + 2.65,
    sit0: tWalk + 2.7, sitDur: 1.9, head: 8.45, sigh: 10.6, end: 15};
  T.sit1 = T.sit0 + T.sitDur;
  const prof = sitProfiles(S);
  const sadUpper = {lean: sad.torsoLean - 2, headDown: sad.headDown, drop: sad.shoulderDrop / 100 * RIG.H, armAmp: sad.gestureAmp};

  // standing end pose of the walk (pelvis-local), and the world ankle anchors where the feet stop
  const standLocal = lastW.j, hStand = lastW.root[1];
  const P_stand = [SCENE.stopPelvisX, floorY - hStand * s];
  const anchors = {L: toWorld(P_stand, f0, standLocal.aL, s), R: toWorld(P_stand, f0, standLocal.aR, s)};
  anchors.L[1] = anchors.R[1] = floorY;

  // springs (KB 06 "cabeza triste" m2 k60 c23; "hombros suaves" m1.5 k50 c18), precomputed at 120 Hz
  const headSpring = springTrack((t) => keyed([[T.head, 0], [T.head + 1.4, 1]], t), T.end + 1, {mass: 2, stiffness: 60, damping: 23}, 0);
  const shoulderSpring = springTrack((t) => keyed([[T.head + 0.2, 0], [T.head + 1.8, 1]], t), T.end + 1, {mass: 1.5, stiffness: 50, damping: 18}, 0);
  const torsoSpring = springTrack((t) => keyed([[T.head + 0.3, 0], [T.head + 2.0, 1]], t), T.end + 1, {mass: 1.5, stiffness: 50, damping: 18}, 0);
  // cushion compression when the pelvis lands (overshoot below seat height then settle) — "recuperación impacto"
  const landT = T.sit0 + T.sitDur * 0.82;
  const cushionAt = (t) => t < landT ? 0 : 7 * Math.exp(-(t - landT) * 5) * Math.cos((t - landT) * 9);

  // legs: IK to world anchors. kneeSide in [-1, 1] blends the two IK solutions (used only while legs are ~straight, mid-turn)
  function legs(P, f, pose, anch, kneeSide = f) {
    for (const k of ['L', 'R']) {
      const aw = anch[k];
      const a = ik2(P, aw, RIG.thigh * s, RIG.shin * s, -1), b = ik2(P, aw, RIG.thigh * s, RIG.shin * s, 1);
      const u = clamp((kneeSide + 1) / 2);              // 1 -> knee forward for a right-facing body
      pose['k' + k] = lerp2(b.joint, a.joint, u); pose['a' + k] = a.end;
      pose['t' + k] = [a.end[0] + (f >= 0 ? 1 : -1) * RIG.foot * s, floorY];
      pose.ikError = Math.max(pose.ikError || 0, a.error / s);
    }
  }
  // pelvis height that makes both legs ~straight over the anchors (for a clean knee flip in the turn)
  function straightPelvisY(x) {
    const L = (RIG.thigh + RIG.shin) * s * 0.995;
    return Math.max(...['L', 'R'].map((k) => anchors[k][1] - Math.sqrt(Math.max(0, L * L - (anchors[k][0] - x) ** 2))));
  }
  function upperWorld(P, scaleX, local) {
    const o = {};
    for (const k of ['chest', 'head', 'armRoot', 'eL', 'hL', 'eR', 'hR']) if (local[k]) o[k] = [P[0] + scaleX * local[k][0] * s, P[1] + local[k][1] * s];
    if (!o.armRoot) o.armRoot = o.chest;
    return o;
  }
  // seated / standing upright base for the upper body (pelvis-local, facing +x): arms hanging
  const uprightUpper = () => ({chest: [0, -RIG.torso], head: [0, -RIG.torso - RIG.neck],
    eL: [-4, -RIG.torso + RIG.upperArm], hL: [2, -RIG.torso + RIG.upperArm + RIG.foreArm],
    eR: [4, -RIG.torso + RIG.upperArm], hR: [10, -RIG.torso + RIG.upperArm + RIG.foreArm]});

  function evaluate(t) {
    let pose = {phase: ''};
    if (t < T.walkEnd) {
      // 1. sad walk: CMU 16_34 retimed + emotion layer on the upper body; legs/contacts untouched
      const smp = sampleClip(W, t / R);
      const P = [startX + f0 * smp.root[0] * s, floorY - smp.root[1] * s];
      const L = applyUpperBody(smp.j, sadUpper);
      pose = {phase: 'walk', pelvis: P, ...upperWorld(P, f0, L), look: f0, down: sadUpper.headDown / 45, contacts: smp.contacts};
      for (const k of ['kL', 'aL', 'tL', 'kR', 'aR', 'tR']) pose[k] = toWorld(P, f0, smp.j[k], s);
      return enforceFloor(pose, floorY, RIG.thigh * s, RIG.shin * s, f0);
    }
    if (t < T.sit0) {
      // 2-3. stop, look back at the empty chair (eyes/head lead, torso follows), small disappointment beat, then turn
      const b = breath(t, sad.breathHz, 0.8);
      const headTurn = win(t, T.look, T.look + 0.55);
      const react = keyed([[T.react, 0], [T.react + 0.5, 1], [T.turn0, 0.8]], t);
      const torsoBack = keyed([[T.look + 0.1, 0], [T.look + 0.6, -3], [T.react + 0.4, -1], [T.turn0, 0]], t);
      const u = clamp((t - T.turn0) / (T.turn1 - T.turn0));
      const scaleX = t < T.turn0 ? f0 : -Math.cos(Math.PI * ease(u));   // smoothstep: max slope 1.5 (cutout turn, 0.9 s)
      // weight rises onto straight legs in the middle of the turn (knees can switch side without a pop)
      const rise = Math.pow(Math.sin(Math.PI * u), 2);
      const P = [P_stand[0], lerp(P_stand[1], straightPelvisY(P_stand[0]), rise)];
      const L = applyUpperBody(standLocal, {lean: sadUpper.lean + b.lean + torsoBack, headDown: sadUpper.headDown - 6 * headTurn + 8 * react + b.headDown,
        drop: sadUpper.drop + 5 * react + b.drop, armAmp: sadUpper.armAmp});
      pose = {phase: t < T.turn0 ? 'look' : 'turn', pelvis: P, ...upperWorld(P, scaleX, L), look: lerp(f0, 1, headTurn), down: (sadUpper.headDown + 8 * react) / 45 - 0.25 * headTurn, contacts: ['L', 'R']};
      legs(P, scaleX >= 0 ? 1 : -1, pose, anchors, scaleX);
      return pose;
    }
    // 4-7. sit (mocap-timed), head lowers (springs with overlap), sigh, breathing hold — facing right
    const f = 1;
    const u = clamp((t - T.sit0) / T.sitDur);
    const dn = prof.descent(u);
    const Pseat = [SCENE.seatPelvis[0], SCENE.seatPelvis[1]];
    const P = [lerp(P_stand[0], Pseat[0], ease(Math.pow(dn, 0.8))), lerp(P_stand[1], Pseat[1], dn) + cushionAt(t) * s];
    const sitLean = prof.lean(u) * 0.5 * (1 - win(t, T.sit0 + T.sitDur * 0.8, T.sit1 + 0.3));
    const hs = headSpring(t), ss = shoulderSpring(t), ts = torsoSpring(t);
    const sg = t >= T.sigh ? sigh(t - T.sigh) : {lean: 0, headDown: 0, drop: 0};
    const b = breath(t, sad.breathHz, lerp(0.8, 1, win(t, T.sit1, T.sit1 + 1)));   // continuous with the standing breath
    const seatedPosture = 8 * win(t, T.sit0 + T.sitDur * 0.6, T.sit1 + 0.4);      // sad sitting = rounded back, weight forward
    const lean = sadUpper.lean + sitLean + seatedPosture + 10 * ts + sg.lean + b.lean;
    const headDown = sadUpper.headDown + 2 + 22 * hs + sg.headDown + b.headDown;
    const drop = sadUpper.drop + 4 + 7 * ss + sg.drop + b.drop;
    // continue from the real standing pose (KB 02: transitions keep the last real pose as origin), not a generic upright one
    const react = keyed([[T.react, 0], [T.react + 0.5, 1], [T.turn0, 0.8]], t);
    let L = applyUpperBody(standLocal, {lean, headDown: headDown - 6 + 8 * react - (sadUpper.headDown + 2 - sadUpper.headDown), drop: drop + 5 * react - 4, armAmp: sadUpper.armAmp});
    pose = {phase: t < T.sit1 ? 'sit' : t < T.head ? 'settle' : t < T.sigh ? 'headDown' : t < T.sigh + 2.9 ? 'sigh' : 'hold',
      pelvis: P, ...upperWorld(P, f, L), look: 1, down: clamp(headDown / 45), contacts: ['L', 'R', ...(dn > 0.97 ? ['seat'] : [])]};
    legs(P, f, pose, anchors);
    // hands: hang with the torso while sitting down, then rest on the thighs (contact) once seated
    const onThigh = win(t, T.sit0 + T.sitDur * 0.75, T.sit1 + 0.35);
    for (const k of ['L', 'R']) {
      const thigh = add(lerp2(P, pose['k' + k], k === 'L' ? 0.68 : 0.78), [0, -5 * s]);
      const free = pose['h' + k];
      const tgt = lerp2(free, thigh, onThigh);
      const r = ik2(pose.armRoot, tgt, RIG.upperArm * s, RIG.foreArm * s, 1);
      pose['e' + k] = r.joint; pose['h' + k] = r.end;
    }
    return pose;
  }
  return {evaluate, T, duration: T.end, meta: {retime: R, startX, walkClip: W.name, sitClip: S.name}};
}
