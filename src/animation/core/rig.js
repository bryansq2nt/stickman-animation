// Stickman rig "stick-v2" — body units. x forward (+ = facing), y down, pelvis = origin.
// Same proportions as the v3 production rig (torso 125, thigh 125, shin 135, arms 70/65, head r 26).
export const RIG = {
  version: 'stick-v2',
  thigh: 125, shin: 135, foot: 22, torso: 125, neck: 43, headR: 26, upperArm: 70, foreArm: 65,
};
RIG.H = RIG.thigh + RIG.shin + RIG.torso + RIG.neck + RIG.headR;   // standing height ≈ 454
export const BONES = [
  ['pelvis', 'chest', 'torso'], ['chest', 'head', 'neck'],
  ['pelvis', 'kL', 'thigh'], ['kL', 'aL', 'shin'], ['pelvis', 'kR', 'thigh'], ['kR', 'aR', 'shin'],
  ['chest', 'eL', 'upperArm'], ['eL', 'hL', 'foreArm'], ['chest', 'eR', 'upperArm'], ['eR', 'hR', 'foreArm'],
];
