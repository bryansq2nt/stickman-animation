// Breathing + sigh (KB 02/05). Pure functions of time. Outputs small offsets for the upper-body layer.
import {keyed} from '../core/math.js';
export function breath(t, hz = 0.22, amount = 1) {
  const b = Math.sin(2 * Math.PI * hz * t), j = .6 * Math.sin(t * 0.9) + .4 * Math.sin(t * 1.53 + 1.2);   // slow deterministic drift
  return {lean: (-0.9 * b + 0.25 * j) * amount, headDown: (-0.7 * b + 0.5 * j) * amount, drop: (-2.2 * b) * amount};
}
// One sigh event: slow inhale (rise), short top, longer exhale (fall past rest), slow recovery. t relative to start.
export function sigh(t, scale = 1) {
  const k = (keys) => keyed(keys, t) * scale;
  return {
    lean:     k([[0, 0], [0.9, -4], [1.15, -4.2], [2.0, 6], [2.9, 3]]),
    headDown: k([[0, 0], [0.9, -9], [1.15, -9.5], [2.0, 8], [2.9, 5]]),
    drop:     k([[0, 0], [0.9, -9], [1.15, -9], [2.0, 10], [2.9, 6]]),
  };
}
