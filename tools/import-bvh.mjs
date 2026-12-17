// Requires npm install three. RAW extraction only; retargeting described in chapter 03.
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { BVHLoader } from 'three/addons/loaders/BVHLoader.js';
const [input,output,fpsStr='30',yawStr='0']=process.argv.slice(2);
const fps=Number(fpsStr),yawDegrees=Number(yawStr);
if(!input||!output||!Number.isFinite(fps)||fps<=0||!Number.isFinite(yawDegrees))throw Error('Usage: node import-bvh.mjs input.bvh output.json [fps] [yawDegrees]');
const source=fs.readFileSync(input,'utf8');
if(!/^\s*HIERARCHY\b/.test(source)||!/^\s*MOTION\b/m.test(source))throw Error('Not a BVH file');
const {skeleton,clip}=new BVHLoader().parse(source);
const root=skeleton.bones[0];
if(!root||!(clip.duration>0))throw Error('No usable skeleton/clip');
// FIX (verified on CMU/Hahne BVH): BVHLoader names every End Site 'ENDSITE' -> duplicates.
// End sites carry no animation tracks, so renaming them to <parent>_End is safe.
for(const b of skeleton.bones){if(b.name==='ENDSITE'&&b.parent)b.name=b.parent.name+'_End';}
const names=skeleton.bones.map(b=>b.name);
if(new Set(names).size!==names.length)throw Error('Duplicate bone names; resolve mapping first');
const mixer=new THREE.AnimationMixer(root);
const action=mixer.clipAction(clip).setLoop(THREE.LoopOnce,1);
action.clampWhenFinished=true;action.play();
const yaw=yawDegrees*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw),v=new THREE.Vector3();
const frames=[];
for(let i=0;i<=Math.floor(clip.duration*fps);i++){
  const time=i/fps;mixer.setTime(time);root.updateMatrixWorld(true);
  const joints=skeleton.bones.map(b=>{b.getWorldPosition(v);return {x:v.x,y:v.y,z:v.z,screenX:c*v.x+s*v.z,screenY:-v.y,depth:-s*v.x+c*v.z};});
  if(joints.some(j=>Object.values(j).some(x=>!Number.isFinite(x))))throw Error(`Invalid joints at frame ${i}`);
  frames.push({time,joints});
}
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,JSON.stringify({format:'raw-bvh-1',source:path.basename(input),fps,yawDegrees,duration:clip.duration,bones:skeleton.bones.map(b=>({name:b.name,parent:skeleton.bones.indexOf(b.parent)})),frames}));
console.log(`Exported ${frames.length} frames, ${names.length} bones to ${output}`);
