# stickman-animation

Motor de animación autónomo (código) para cortos verticales emocionales de stickman: Remotion + React + SVG + perfect-freehand, IK de dos huesos, motion capture CMU retargeteado y actuación procedural.

- Instrucciones de trabajo: [`CLAUDE.md`](CLAUDE.md)
- Base de conocimiento (documento vivo): [`docs/stickman-animation-kb/`](docs/stickman-animation-kb/) — empezar por `00_MASTER_INSTRUCTIONS.md` y `10_HALLAZGOS_VERIFICADOS.md`
- Biblioteca de movimientos: [`motion-library/manifest.json`](motion-library/manifest.json)
- Benchmark baseline vs V2: [`qa/notes.md`](qa/notes.md), [`qa/metrics.json`](qa/metrics.json), `qa/comparacion_baseline_vs_v2.mp4`

## Puesta en marcha
```bash
npm ci
# datos CMU (no se redistribuyen en el repo): descarga selectiva
git clone --depth 1 --filter=blob:none --sparse https://github.com/una-dinosauria/cmu-mocap.git vendor/cmu-mocap
git -C vendor/cmu-mocap sparse-checkout set --no-cone data/016/16_34.bvh data/075/75_17.bvh
node tools/import-bvh.mjs vendor/cmu-mocap/data/016/16_34.bvh qa/raw/16_34.json 30 0
node tools/retarget.mjs qa/raw/16_34.json motion-library/clips/cmu-16_34.json --id 16_34 --axis z --name cmu-16_34
node tools/metrics.mjs                       # QA: pies, huesos, penetraciones, pops, determinismo
node tools/render.mjs V2 qa/v2-preview.mp4 0.5 1
```
Chrome: `tools/render.mjs` usa `/usr/bin/google-chrome`; cámbialo o quítalo en tu máquina.

## Licencias
Datos CMU Graphics Lab Motion Capture Database (conversión BVH de Bruce Hahne): uso libre incluso comercial, prohibido revender los datos crudos o convertidos. Los clips en `motion-library/clips` son derivados y conservan su procedencia. Three.js y perfect-freehand MIT. Remotion: licencia gratuita para individuos/equipos de hasta 3 personas.
