# 08 — Validación y rendimiento

## Comparación visual
Renderizar baseline actual y versión V2 con idéntico fondo, tamaño, audio/cámara y secuencia. Primero 540x960, 30 fps; final 1080x1920. Inspeccionar video si el entorno lo permite y extraer hoja de contacto (FFmpeg) de poses clave. Una hoja no demuestra fluidez por sí sola; combinar métricas temporales y revisión de movimiento si es posible. No afirmar evaluación visual que no se hizo.

```bash
npx remotion render src/index.ts Scene out-preview.mp4 --scale=0.5 --concurrency=1
ffmpeg -i out-preview.mp4 -vf 'fps=2,scale=180:-1,tile=6x5' -frames:v 1 contact-sheet.png
```
Adaptar entrypoint y composition id. Escala .5 presupone comp 1080x1920. En 15s a 2 fps salen 30 muestras. Guardar tiempo, RAM si disponible y versión. Probar concurrencia 2 solo si mejora realmente. Precalcular física a 120Hz, samplear 30Hz; usar t=0 y luego cada 4 pasos. Cachear clips. Limitar número de paths/blur y evitar múltiples passes innecesarios.

## Métricas iniciales (umbrales sugeridos, no norma)
| Métrica | Prueba |
|---|---|
| Longitud de hueso | error absoluto relativo <1% para huesos no estilizados |
| Foot slide | desplazamiento máximo del punto de apoyo durante stance <= .005H; ideal cero |
| Mano anclada | error máximo <= .01H; informar inalcanzables |
| Suelo/asiento | ninguna penetración visible; tolerancia geométrica .003H |
| Continuidad | analizar salto entre poses y velocidades al cambiar clip; revisar jerk inusual |
| Determinismo | evaluar mismo frame tras secuencias de muestreo distintas, comparar joints y SVG |
| Loop | continuidad de pose/velocidad y rootDelta; apoyos correctos al cruzar límite |
| Rendimiento | registrar render time, FPS, RAM, tamaño cache; no estimar sin medir |

H = altura del personaje. No exigir baja aceleración durante reacción deliberada, no castigar squash intencional con tests de hueso equivocados. Comprobar datos finitos, índices válidos, tiempos crecientes, límites articulares, no cambios de lado de codo/rodilla, IK no alcanzable, espacio de contacto correcto. Pruebas de orientación izquierda/derecha, sentarse, arranque/parada, y cambio de velocidad. Auditar overlays sin cambiar geometría final.

## Evaluación artística (0–2 por criterio)
Silueta legible, peso/apoyo, intención emocional sin texto, timing/contraste, arcos/overlap, naturalidad, consistencia de identidad. Comparar baseline; anotar evidencia concreta. No confundir métricas físicas con prueba de emoción. Si no hay evaluador visual disponible, entregar material de comparación y declarar limitación.

## Benchmark de escena
15 s: entrar caminando triste (0–3), frenar y mirar silla (3–5), sentarse (5–8), bajar cabeza (8–10), suspirar (10–12), hold respirando (12–15). Ubicar anclas de sofá/suelo en el background existente, no inventar dimensiones. Entregables baseline.mp4, v2-preview.mp4, poses.png, metrics.json, notes.md. Si el servidor no puede renderizar, entregar pruebas numéricas y error exacto; no fingir resultado.
