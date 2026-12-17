// Pure, dependency-free math. Arrays [x, y]; x right, y down. Deterministic (no clocks, no unseeded random).
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x) => { const u = clamp(x); return u * u * (3 - 2 * u); };          // smoothstep
export const easeInOut3 = (x) => { const u = clamp(x); return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
export const lerp = (a, b, u) => a + (b - a) * u;
export const lerp2 = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
export const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
export const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
export const mul = (p, s) => [p[0] * s, p[1] * s];
export const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
export const win = (t, a, b) => ease((t - a) / (b - a));
export const deg = (d) => d * Math.PI / 180;
export function rot(p, c, ang) {           // rotate p around c by ang (radians, + = clockwise on screen since y down)
  const s = Math.sin(ang), co = Math.cos(ang), dx = p[0] - c[0], dy = p[1] - c[1];
  return [c[0] + dx * co - dy * s, c[1] + dx * s + dy * co];
}
export function median(xs) { const a = [...xs].sort((p, q) => p - q); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; }
// Two-bone IK (KB 06): fixed lengths, clamped reach, stable bend side. sign -1 = joint bends toward +x for a limb pointing down.
export function ik2(a, target, l1, l2, sign = 1, fallback = [1, 0]) {
  const dx = target[0] - a[0], dy = target[1] - a[1], raw = Math.hypot(dx, dy);
  const ux = raw > 1e-9 ? dx / raw : fallback[0], uy = raw > 1e-9 ? dy / raw : fallback[1];
  const eps = Math.min(l1, l2) * 1e-6, d = clamp(raw, Math.abs(l1 - l2) + eps, l1 + l2 - eps);
  const m = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - m * m)) * Math.sign(sign || 1);
  const joint = [a[0] + m * ux - h * uy, a[1] + m * uy + h * ux], end = [a[0] + d * ux, a[1] + d * uy];
  return {joint, end, error: Math.hypot(end[0] - target[0], end[1] - target[1])};
}
// Damped spring (KB 06) precomputed at 120 Hz over a target function; returns sampler by time. Pure + cached.
export function springTrack(targetFn, duration, {mass = 1, stiffness = 100, damping = 20} = {}, x0 = targetFn(0)) {
  const hz = 120, n = Math.ceil(duration * hz) + 2, xs = new Float64Array(n);
  let x = x0, v = 0; const dt = 1 / hz;
  for (let i = 0; i < n; i++) { xs[i] = x; v += ((stiffness * (targetFn(i * dt) - x) - damping * v) / mass) * dt; x += v * dt; }
  return (t) => { const f = clamp(t * hz, 0, n - 1), i = Math.floor(f), u = f - i; return xs[i] + (xs[Math.min(i + 1, n - 1)] - xs[i]) * u; };
}
// piecewise keyed channel with per-segment smoothstep (pose-to-pose with breakdowns): keys [[t, v], ...]
export function keyed(keys, t, curve = ease) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
    if (t <= t1) return lerp(v0, v1, curve((t - t0) / (t1 - t0)));
  }
  return keys[keys.length - 1][1];
}
