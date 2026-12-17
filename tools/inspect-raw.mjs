import fs from 'node:fs';
const r = JSON.parse(fs.readFileSync(process.argv[2]));
const idx = n => r.bones.findIndex(b => b.name === n);
const H = idx('Hips'), HD = idx('Head'), LF = idx('LeftFoot'), RF = idx('RightFoot'), LT=idx('LeftToeBase');
const f0 = r.frames[0].joints, fN = r.frames[r.frames.length-1].joints;
const dx = fN[H].x - f0[H].x, dz = fN[H].z - f0[H].z;
let minY = 1e9; for (const fr of r.frames) for (const j of [LF,RF,LT]) minY = Math.min(minY, fr.joints[j].y);
const hy = r.frames.map(f => f.joints[H].y);
console.log(process.argv[2].split('/').pop(), 'frames', r.frames.length, 'dur', r.duration.toFixed(2),
  'root travel dx', dx.toFixed(1), 'dz', dz.toFixed(1), 'yawForSide', (Math.atan2(-dz, dx)*180/Math.PI).toFixed(1),
  'height(head-foot)', (f0[HD].y - minY).toFixed(1), 'hipY min/max', Math.min(...hy).toFixed(1), Math.max(...hy).toFixed(1));
