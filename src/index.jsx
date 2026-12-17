import React from 'react';
import {registerRoot, Composition, useCurrentFrame, AbsoluteFill, Img, staticFile} from 'remotion';
import {Stickman} from './render/Stickman.jsx';
import {buildV2, SCENE} from './animation/scenes/benchmark-v2.js';
import {buildBaseline} from './animation/scenes/benchmark-baseline.js';
import walk from '../motion-library/clips/cmu-16_34.json';
import sit from '../motion-library/clips/cmu-75_17.json';

const V2 = buildV2({walk, sit});
const BASE = buildBaseline(V2.T, V2.meta.startX);
const K = 1080 / 941, FPS = 30;

const Bench = ({mode, label = true}) => {
  const frame = useCurrentFrame(), t = frame / FPS;
  const p = (mode === 'v2' ? V2 : BASE).evaluate(t);
  const {cx, cy, zoom} = SCENE.camera, k = K * zoom;
  return <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
    <div style={{position: 'absolute', width: 941, height: 1672, transformOrigin: '0 0', transform: `translate(540px,960px) scale(${k}) translate(${-cx}px,${-cy}px)`}}>
      <Img src={staticFile('plate1.png')} style={{position: 'absolute', width: 941, height: 1672}} />
      <svg width={941} height={1672} viewBox="0 0 941 1672" style={{position: 'absolute', overflow: 'visible'}}><Stickman p={p} s={SCENE.s} /></svg>
    </div>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 75% 60% at 50% 55%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.6) 100%)'}} />
    {label && <div style={{position: 'absolute', left: 36, top: 36, fontFamily: 'monospace', fontSize: 44, color: mode === 'v2' ? '#9fe29f' : '#f0a0a0', background: 'rgba(0,0,0,0.6)', padding: '8px 18px'}}>
      {mode === 'v2' ? 'V2' : 'BASELINE'} · {t.toFixed(1)}s · {p.phase}
    </div>}
  </AbsoluteFill>;
};
const Root = () => <>
  <Composition id="Baseline" component={Bench} defaultProps={{mode: 'base'}} durationInFrames={450} fps={FPS} width={1080} height={1920} />
  <Composition id="V2Clean" component={Bench} defaultProps={{mode: 'v2', label: false}} durationInFrames={450} fps={FPS} width={1080} height={1920} />
  <Composition id="V2" component={Bench} defaultProps={{mode: 'v2'}} durationInFrames={450} fps={FPS} width={1080} height={1920} />
</>;
registerRoot(Root);
