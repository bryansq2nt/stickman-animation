# Benchmark 15 s — sala nocturna (plate1) — baseline vs V2
Fecha: 2026-12-16 · 540x960 @30 fps, concurrencia 1 (KB 08) · cámara, fondo y timing idénticos en ambos.

## Secuencia
0–3.7 caminata triste (CMU 16_34 ×1.31 + capa tristeza) · 3.7–5.5 se detiene y mira la silla vacía · 5.5–6.4 gira · 6.4–8.3 se sienta en el sofá · 8.45–10.4 baja la cabeza (springs) · 10.6–13.5 suspiro · 13.5–15 pausa respirando.

## Métricas (tools/metrics.mjs → qa/metrics.json)
| Métrica | Baseline | V2 | Umbral KB |
|---|---|---|---|
| Error máx. longitud de hueso | 0% (IK) pero torso varía 114.5–125.4 | 0%, torso 125 fijo | <1% |
| Deslizamiento de pie en apoyo | 38.6 u = 8.5% H, 798 cuadros | 0 | ≤0.5% H |
| Penetración del asiento | 15.3 u | 0 | ≤0.3% H |
| Penetración del piso | 0 | 0 | ≤0.3% H |
| Salto máx. de articulación / cuadro | 81.8 u (giro instantáneo 5.77 s) | 28.7 u (pie en balanceo, real) | sin pops |
| Aceleración máx. | 81.8 u | 22.5 u | — |
| Determinismo (orden directo/inverso/barajado) | sí | sí | sí |
| Evaluación por cuadro | 0.011 ms | 0.037 ms | — |
| Render 450 cuadros 540x960, conc. 1 | 27.1 s | 28.1 s | medir |
| Render 1080x1920, conc. 2 | — | 46.0 s | medir |
Nota: en V2 la métrica de huesos excluye los 0.9 s del giro, que es un escalado 2D intencional (cutout).

## Evaluación artística (0–2), revisada en hojas de poses a 2 fps y cuadros clave
No pude ver el video reproduciéndose en tiempo real; la evaluación sale de cuadros muestreados + métricas temporales.
| Criterio | Baseline | V2 | Evidencia |
|---|---|---|---|
| Silueta legible | 1 | 2 | V2: torso inclinado 10° al caminar, 28–33° sentado; baseline siempre vertical |
| Peso / apoyo | 0 | 2 | pies anclados, cadera que baja con la zancada (mocap), cojín que cede 7 u |
| Intención emocional sin texto | 0 | 2 | mirada→cabeza→hombros→torso, suspiro, encorvamiento progresivo |
| Timing / contraste | 1 | 2 | aceleración y frenado reales del mocap; pausas con respiración |
| Arcos / overlap | 0 | 1 | overlap en cabeza/hombros/torso; brazos todavía simples |
| Naturalidad | 0 | 1 | caminata y sentarse naturales; giro todavía es "cartón" 2D |
| Consistencia de identidad | 2 | 2 | mismo rig y trazo |

## Fallos reales encontrados y corregidos (no estaban en la KB)
1. `import-bvh.mjs` de la KB fallaba con datos CMU reales: BVHLoader nombra cada End Site "ENDSITE" (nombres duplicados). Fix: renombrar a `<padre>_End`.
2. Los BVH de Hahne empiezan con un cuadro de pose T → pop de 81 u en el cuadro 1. Fix: descartar el cuadro 0.
3. Sesgo de postura CMU: la postura neutral mide −10.5° a −12.3° (pecho detrás del punto medio de caderas). Sin calibrar, la capa "tristeza" sólo enderezaba al personaje. Fix: rotar el tren superior para que la postura inicial sea vertical.
4. Interpolar posiciones entre cuadros al cambiar la velocidad acorta huesos hasta 5.3%. Fix: reconstruir cadenas con longitudes fijas tras interpolar.
5. El pie "planeaba" 2–4 u sobre el piso justo antes del contacto. Fix: extender el contacto a cuadros donde el tobillo ya toca piso y asentar la X antes que la Y.
6. Bajar la pelvis por alcance cuadro a cuadro crea pops de rodilla. Intento con toe-off (pivote en la punta) EMPEORÓ (deslizamiento 4 u, IK inalcanzable 10 u) → descartado. Fix que funcionó: calcular la caída necesaria, dilatar + suavizar en el tiempo (siempre ≥ necesaria).
7. La rodilla cambiaba de lado al pasar por pierna recta → forzar flexión sólo hacia adelante.
8. Cambiar de pose base entre fases (pose del clip → pose genérica) produce pop. Fix: cada fase parte de la última pose real.

## Limitaciones honestas
- El giro es un volteo 2D por escala; se lee como "cartón". Siguiente mejora: pose frontal intermedia.
- La caminata tiene distancia fija (la del clip). Para distancias arbitrarias falta locomoción cíclica (08_04) o el planificador procedural de pasos.
- La API semántica (`character.walk({...})`) aún no es genérica: existen los bloques (emoción, capas, clips, IK, piso, respiración, suspiro) y la escena los orquesta, pero falta el planificador declarativo.
- Brazos: oscilación del mocap atenuada; no hay gestos de manos todavía.
