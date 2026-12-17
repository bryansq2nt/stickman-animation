// node tools/render.mjs <CompId> <out.mp4> [scale] [concurrency]  |  node tools/render.mjs stills <CompId> t1 t2 ...
import {bundle} from '@remotion/bundler';
import {renderMedia, renderStill, selectComposition} from '@remotion/renderer';
const a = process.argv.slice(2);
const serveUrl = await bundle({entryPoint: './src/index.jsx', publicDir: './public'});
if (a[0] === 'stills') {
  const opts = {serveUrl, id: a[1], browserExecutable: '/usr/bin/google-chrome'};
  const composition = await selectComposition(opts);
  for (const s of a.slice(2)) await renderStill({...opts, composition, frame: Math.round(parseFloat(s) * 30), output: `qa/stills/${a[1]}_${s}.png`, scale: 0.5});
} else {
  const opts = {serveUrl, id: a[0], browserExecutable: '/usr/bin/google-chrome'};
  const composition = await selectComposition(opts);
  const t0 = Date.now();
  await renderMedia({...opts, composition, codec: 'h264', crf: 18, scale: parseFloat(a[2] || '0.5'), concurrency: parseInt(a[3] || '1'), outputLocation: a[1] + '.tmp.mp4'});
  (await import('node:fs')).renameSync(a[1] + '.tmp.mp4', a[1]);
  console.log(JSON.stringify({comp: a[0], out: a[1], renderSeconds: (Date.now() - t0) / 1000}));
}
