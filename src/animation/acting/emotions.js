// Emotion profiles (KB 05). Semantic convention: + headDown = head lowers, + torsoLean = forward, + shoulderDrop = lower.
// shoulderDrop in %H, angles in degrees. Values are artistic starting points; tune on screen.
export const EMOTIONS = {
  neutral:      {headDown: 0,  torsoLean: 2,  shoulderDrop: 0,    kneeBend: 2,  speed: 1,    gestureAmp: 1,    reactionDelay: .12, breathHz: .25},
  sadness:      {headDown: 22, torsoLean: 12, shoulderDrop: 2,    kneeBend: 7,  speed: .65,  gestureAmp: .55,  reactionDelay: .30, breathHz: .22},
  anxiety:      {headDown: 8,  torsoLean: 10, shoulderDrop: -1.5, kneeBend: 5,  speed: 1.1,  gestureAmp: .75,  reactionDelay: .08, breathHz: .35},
  loneliness:   {headDown: 18, torsoLean: 10, shoulderDrop: 1.5,  kneeBend: 5,  speed: .7,   gestureAmp: .5,   reactionDelay: .35, breathHz: .22},
  exhaustion:   {headDown: 25, torsoLean: 16, shoulderDrop: 2.5,  kneeBend: 15, speed: .55,  gestureAmp: .4,   reactionDelay: .35, breathHz: .2},
  disappointment:{headDown: 20, torsoLean: 12, shoulderDrop: 2,   kneeBend: 6,  speed: .7,   gestureAmp: .6,   reactionDelay: .2,  breathHz: .22},
  anger:        {headDown: 2,  torsoLean: 15, shoulderDrop: -1,   kneeBend: 8,  speed: 1.25, gestureAmp: 1.25, reactionDelay: .06, breathHz: .3},
  hope:         {headDown: -8, torsoLean: -4, shoulderDrop: -.75, kneeBend: 2,  speed: 1.1,  gestureAmp: 1.25, reactionDelay: .08, breathHz: .3},
  love:         {headDown: -2, torsoLean: 5,  shoulderDrop: 0,    kneeBend: 2,  speed: .8,   gestureAmp: .75,  reactionDelay: .15, breathHz: .25},
};
// neutral + intensity * (profile - neutral)
export function emotion(name, intensity = 1) {
  const n = EMOTIONS.neutral, p = EMOTIONS[name];
  if (!p) throw Error('Unknown emotion ' + name);
  return Object.fromEntries(Object.keys(n).map((k) => [k, n[k] + (p[k] - n[k]) * intensity]));
}
