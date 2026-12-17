// Original dependency-free examples. x right, y down; angles radians unless specified.
export const clamp = (x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const smoothstep = x=>{const u=clamp(x);return u*u*(3-2*u);};
export const lerp=(a,b,u)=>a+(b-a)*u;
export function angleLerp(a,b,u){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u;}
export function hermite(a,b,va,vb,u,dt){u=clamp(u);return (2*u**3-3*u*u+1)*a+(u**3-2*u*u+u)*dt*va+(-2*u**3+3*u*u)*b+(u**3-u*u)*dt*vb;}
export function arc(a,c,b,u){u=clamp(u);const v=1-u;return {x:v*v*a.x+2*v*u*c.x+u*u*b.x,y:v*v*a.y+2*v*u*c.y+u*u*b.y};}
export function footTarget(t,{period=1.05,stride=110,origin=0,groundY=0,lift=20,stance=.6,direction=1,offset=0}={}){
  if(!(period>0&&stride>=0&&stance>0&&stance<1&&lift>=0&&[1,-1].includes(direction)))throw Error('Invalid gait parameters');
  const q=t/period+offset,n=Math.floor(q),p=q-n;
  const anchor=origin+direction*stride*(n-offset+stance/2);
  if(p<stance)return {x:anchor,y:groundY,contact:true};
  const u=(p-stance)/(1-stance);
  return {x:anchor+direction*stride*smoothstep(u),y:groundY-lift*Math.sin(Math.PI*u)**2,contact:false};
}
export function walk(t,config={}){
  const {period=1.05,stride=110,origin=0,groundY=0,direction=1,hipHeight=130,bob=4,armSwing=25}=config;
  const phase=t/period;
  return {hip:{x:origin+direction*stride*phase,y:groundY-hipHeight+bob*Math.cos(4*Math.PI*phase)},leftFoot:footTarget(t,{...config,offset:0}),rightFoot:footTarget(t,{...config,offset:.5}),armLeft:direction*armSwing*Math.cos(2*Math.PI*phase),armRight:-direction*armSwing*Math.cos(2*Math.PI*phase)};
}
export function emotionalIdle(t,H=400,intensity=1){const b=Math.sin(2*Math.PI*t/4.5),j=.6*Math.sin(t*1.7)+.4*Math.sin(t*2.9+1.2);return {chestScale:1+.012*b*intensity,shoulderY:H*.0045*b*intensity,headTiltDegrees:j*.8*intensity,torsoLeanDegrees:j*.4*intensity};}
export function springStep({x,v},target,dt,{mass=1,stiffness=100,damping=20}={}){if(!(mass>0&&stiffness>=0&&damping>=0&&dt>0))throw Error('Invalid spring');v+=(stiffness*(target-x)-damping*v)/mass*dt;return {x:x+v*dt,v};}
export function twoBoneIK(a,target,l1,l2,sign=1,fallback={x:1,y:0}){
  if(!(l1>0&&l2>0))throw Error('Invalid limb lengths');
  const dx=target.x-a.x,dy=target.y-a.y,raw=Math.hypot(dx,dy),fn=Math.hypot(fallback.x,fallback.y)||1;
  const ux=raw>1e-9?dx/raw:fallback.x/fn,uy=raw>1e-9?dy/raw:fallback.y/fn;
  const eps=Math.min(l1,l2)*1e-7,d=clamp(raw,Math.abs(l1-l2)+eps,l1+l2-eps);
  const m=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-m*m))*Math.sign(sign||1);
  const joint={x:a.x+m*ux-h*uy,y:a.y+m*uy+h*ux},end={x:a.x+d*ux,y:a.y+d*uy};
  return {joint,end,error:Math.hypot(end.x-target.x,end.y-target.y)};
}
