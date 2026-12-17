// QA metrics (KB 08) for baseline vs V2: bone lengths, foot slide in stance, floor/seat penetration, pops, IK error, determinism.
import fs from 'node:fs';
import {loadClips} from './load-clips.mjs';
import {buildV2, SCENE} from '../src/animation/scenes/benchmark-v2.js';
import {buildBaseline} from '../src/animation/scenes/benchmark-baseline.js';
import {RIG} from '../src/animation/core/rig.js';

const v2 = buildV2(loadClips()), base = buildBaseline(v2.T, v2.meta.startX);
const FPS = 30, N = 450, s = SCENE.s, H = RIG.H, floor = SCENE.floorY, seatTop = 1180;
const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const JOINTS = ['pelvis', 'chest', 'head', 'kL', 'aL', 'kR', 'aR', 'eL', 'hL', 'eR', 'hR'];

function measure(sys) {
  const t0 = performance.now();
  const P = Array.from({length: N}, (_, i) => sys.evaluate(i / FPS));
  const evalMs = (performance.now() - t0) / N;
  const bones = {thigh: ['pelvis', 'k', 125], shin: ['k', 'a', 135], upperArm: ['armRoot', 'e', 70], foreArm: ['e', 'h', 65]};
  let boneErr = 0, torsoVar = [1e9, -1e9], headVar = [1e9, -1e9];
  for (const p of P) {
    if (p.phase === 'turn' && sys.cutoutTurn) continue;   // intentional 2D cutout scale; reported separately
    for (const side of ['L', 'R']) for (const [, [a, b, L]] of Object.entries(bones)) {
      const A = a === 'pelvis' || a === 'armRoot' ? p[a] : p[a + side], B = p[b + side];
      boneErr = Math.max(boneErr, Math.abs(d(A, B) / s - L) / L);
    }
    const tl = d(p.chest, p.pelvis) / s, hl = d(p.head, p.chest) / s;
    torsoVar = [Math.min(torsoVar[0], tl), Math.max(torsoVar[1], tl)]; headVar = [Math.min(headVar[0], hl), Math.max(headVar[1], hl)];
  }
  // foot slide: contiguous frames with the ankle on the floor (within 1 px); max horizontal drift inside each span
  let slide = 0, slideFrames = 0;
  for (const k of ['aL', 'aR']) {
    let start = null;
    for (let i = 0; i <= N; i++) {
      const on = i < N && Math.abs(P[i][k][1] - floor) < 1.0;
      if (on && start === null) start = i;
      if ((!on || i === N) && start !== null) {
        let lo = 1e9, hi = -1e9; for (let j = start; j < i; j++) { lo = Math.min(lo, P[j][k][0]); hi = Math.max(hi, P[j][k][0]); }
        const drift = (hi - lo) / s; if (drift > 0.005 * H) slideFrames += i - start; slide = Math.max(slide, drift); start = null;
      }
    }
  }
  const floorPen = Math.max(0, ...P.map((p) => Math.max(p.aL[1], p.aR[1], p.tL[1], p.tR[1]) - floor)) / s;
  const seatPen = Math.max(0, ...P.filter((p) => p.pelvis[0] < 315 && ['sit', 'settle', 'headDown', 'sigh', 'hold'].includes(p.phase)).map((p) => p.pelvis[1] - seatTop)) / s;
  // pops: largest single-frame joint jump (rig units) and largest acceleration (2nd difference)
  let jump = 0, jumpAt = 0, acc = 0, accAt = 0;
  for (let i = 1; i < N; i++) for (const k of JOINTS) {
    const j = d(P[i][k], P[i - 1][k]) / s; if (j > jump) { jump = j; jumpAt = i / FPS; }
    if (i < N - 1) { const a = Math.hypot(P[i + 1][k][0] - 2 * P[i][k][0] + P[i - 1][k][0], P[i + 1][k][1] - 2 * P[i][k][1] + P[i - 1][k][1]) / s; if (a > acc) { acc = a; accAt = i / FPS; } }
  }
  // determinism: evaluate in reverse and in a fixed shuffled order, compare exactly
  const order = Array.from({length: N}, (_, i) => i).sort((a, b) => ((a * 7919) % 97) - ((b * 7919) % 97));
  const again = new Array(N); for (const i of order) again[i] = sys.evaluate(i / FPS);
  const rev = new Array(N); for (let i = N - 1; i >= 0; i--) rev[i] = sys.evaluate(i / FPS);
  const deterministic = P.every((p, i) => JSON.stringify(p) === JSON.stringify(again[i]) && JSON.stringify(p) === JSON.stringify(rev[i]));
  const ikErr = Math.max(0, ...P.map((p) => p.ikError || 0));
  const r = (x, n = 3) => +x.toFixed(n);
  return {boneLengthMaxRelError: r(boneErr, 4), torsoLength: torsoVar.map((x) => r(x, 1)), headNeckLength: headVar.map((x) => r(x, 1)),
    footSlideMax_units: r(slide, 1), footSlideMax_pctH: r(slide / H * 100, 2), framesInSlidingStance: slideFrames,
    floorPenetration_units: r(floorPen, 2), seatPenetration_units: r(seatPen, 2), ikUnreachableMax_units: r(ikErr, 2),
    maxJointJump_units: r(jump, 1), maxJointJumpAt_s: r(jumpAt, 2), maxJointAccel_units: r(acc, 1), maxJointAccelAt_s: r(accAt, 2),
    deterministic, evalMsPerFrame: r(evalMs, 4), boneMetricExcludesTurn: !!sys.cutoutTurn};
}
v2.cutoutTurn = true;
const out = {H_units: +H.toFixed(1), thresholdsKB: {boneLength: '<1%', footSlide: '<=0.5% H', penetration: '<=0.3% H'}, baseline: measure(base), v2: measure(v2), v2Meta: v2.meta, timeline: v2.T};
fs.writeFileSync('qa/metrics.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 1));
