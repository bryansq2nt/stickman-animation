# Stickman Animation Engine — instrucciones de trabajo

Proyecto de Bryan: cortos verticales emocionales de stickman (TikTok). Motor de animación autónomo por código.

## Base de conocimiento (obligatoria)
- Leer `docs/stickman-animation-kb/00_MASTER_INSTRUCTIONS.md` y `docs/stickman-animation-kb/10_HALLAZGOS_VERIFICADOS.md` antes de tocar el motor. Los capítulos 01–09 son la referencia técnica.
- La KB es un documento vivo: cada técnica probada (funcione o no) se registra en `10_HALLAZGOS_VERIFICADOS.md` con evidencia.

## Restricciones (de Bryan, no negociables)
- Sin grabaciones, cámara, rotoscopia, estimación de pose, OpenCV ni modelos con pesos descargables.
- Sí: datos esqueléticos existentes (CMU BVH vía GitHub) + procedural. Descargas sólo npm/pip/GitHub.
- Producción 100% autónoma; ningún paso requiere a un humano en un editor gráfico.
- Cada frame es función pura del tiempo. Física/springs precalculados. Nada de Date.now ni random sin semilla.

## Estructura
- `src/animation/core` rig (stick-v2: torso 125, muslo 125, pierna 135, brazos 70/65, cabeza r26; H≈454 u) y matemática (IK 2 huesos, springs, keyed).
- `src/animation/acting` perfiles emocionales (KB 05) y capa de tren superior.
- `src/animation/procedural` respiración y suspiro. `src/animation/constraints` piso. `src/animation/mocap` muestreo de clips.
- `src/animation/scenes` escenas (benchmark V2 y baseline). `src/render/Stickman.jsx` renderer SVG con perfect-freehand.
- `motion-library/manifest.json` + `clips/` biblioteca reutilizable con procedencia y estado (qa-passed / candidate / rejected).
- `tools/` import-bvh, retarget, metrics, render, previews. `vendor/cmu-mocap` sparse checkout (no redistribuir).
- Fondos de la sala: `public/plate1..5.png` (plate1 noche, plate2 lámpara encendida, plate3 sofá, plate4 comedor, plate5 desenfoque).

## Flujo
1. ¿Existe un clip en el manifest? Úsalo (retiming + capa emocional). Si no, buscar en el índice CMU (`vendor/cmu-mocap/cmu-mocap-index-text.txt`), descargar sólo ese archivo, `node tools/import-bvh.mjs`, `node tools/retarget.mjs`, revisar con `python3 tools/preview-clip.py`, registrar en el manifest.
2. Si ningún clip encaja: procedural con los principios de la KB (anticipación, overlap, holds, contactos).
3. Validar con `node tools/metrics.mjs` (pies sin deslizar, huesos fijos, sin penetraciones, sin pops, determinista) antes de renderizar.
4. Render: `node tools/render.mjs <Comp> <out.mp4> [scale] [concurrency]`; previews 540x960 conc. 1, final 1080x1920.

## Licencias
CMU: uso libre incluso comercial, prohibido revender los datos (crudos o convertidos). Conversión BVH de Bruce Hahne. Three.js MIT. perfect-freehand MIT. Remotion: licencia gratuita para individuos/equipos ≤3 personas.
