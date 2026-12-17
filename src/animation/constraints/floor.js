// Final constraint pass (KB 06 priority 1): nothing below the floor. Ankles re-solved with two-bone IK, toes clamped.
import {ik2} from '../core/math.js';
export function enforceFloor(pose, floorY, thigh, shin, facing) {
  for (const k of ['L', 'R']) {
    if (pose['a' + k][1] > floorY) {
      const r = ik2(pose.pelvis, [pose['a' + k][0], floorY], thigh, shin, facing >= 0 ? -1 : 1);
      const dx = pose['t' + k][0] - pose['a' + k][0];
      pose['k' + k] = r.joint; pose['a' + k] = r.end; pose['t' + k] = [r.end[0] + dx, pose['t' + k][1]];
    }
    if (pose['t' + k][1] > floorY) pose['t' + k] = [pose['t' + k][0], floorY];
  }
  return pose;
}
