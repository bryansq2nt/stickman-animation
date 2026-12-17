# 10 — Hallazgos verificados en producción (documento vivo)

Cada entrada fue probada en el entorno real (Linux headless, 2 CPU, Node 22, Remotion, Chrome headless). Fecha, evidencia y archivo. Añadir nuevas entradas arriba; no borrar las fallidas: también son conocimiento.

## 2026-12-16 · Benchmark "sala nocturna 15 s" (motor stick-v2)
Evidencia: `qa/metrics.json`, `qa/notes.md`, `qa/comparacion_baseline_vs_v2.mp4`, `qa/poses-v2.png`.

### Funciona (adoptado)
- **CMU vía GitHub**: `git clone --depth 1 --filter=blob:none --sparse https://github.com/una-dinosauria/cmu-mocap.git` + `git sparse-checkout set --no-cone data/016/16_34.bvh ...` descarga sólo los archivos pedidos (~200–600 KB c/u). Rutas reales: `data/0XX/XX_YY.bvh` (con cero a la izquierda en la carpeta). Commit verificado `09a07f54`. BVH a 120 fps.
- **Clips del índice más útiles que los sugeridos en cap. 03**: `16_33`/`16_34` "slow walk, stop" (arranque desde parado + frenado real), `75_17`/`75_19` "medium sit". `22_03` está capturado de frente: inútil en vista lateral.
- **Three.js BVHLoader en Node sin renderer** funciona (three 0.187), ~1 s por clip.
- **Retargeting** `tools/retarget.mjs`: proyección lateral (eje z de CMU), escala por longitud de pierna, reconstrucción con longitudes fijas del rig, detección de contactos (altura <6% H, velocidad <35% H/s, histéresis 3 cuadros), anclaje con IK.
- **Capa emocional sobre mocap** (`applyUpperBody`): rotar tren superior alrededor de la pelvis + cabeza alrededor del pecho + atenuar oscilación de brazos. Piernas intactas → contactos intactos.
- **Mocap como perfil de timing**: cuando la geometría no coincide (asiento CMU mucho más bajo que el sofá) usar sólo las curvas normalizadas (descenso de pelvis, inclinación del torso) sobre la geometría real. Da anticipación natural (el torso se inclina antes de que baje la pelvis).
- **Springs precomputados a 120 Hz** con los valores del cap. 06 (cabeza triste m2 k60 c23; hombros m1.5 k50 c18) + desfases de overlap (mirada > cabeza +0 s > hombros +0.2 s > torso +0.3 s).
- **Restricción final de piso** (`constraints/floor.js`) después de cualquier capa.
- **Métricas automáticas** (`tools/metrics.mjs`) detectaron 8 fallos reales que no eran visibles en cuadros sueltos.

### Fallos encontrados en la KB / en el camino (corregidos)
1. `examples/import-bvh.mjs` original lanza "Duplicate bone names" con CMU: BVHLoader llama "ENDSITE" a todos los End Site. Corregido en el ejemplo (renombrar `<padre>_End`).
2. Conversión Hahne: el **cuadro 0 es pose T** de calibración. Descartarlo o hay un pop de ~80 u.
3. **Sesgo de postura**: el pecho de CMU queda −10.5° a −12.3° detrás del punto medio de las caderas en reposo. Calibrar a vertical con la mediana de los primeros 5 cuadros; sin esto la "tristeza" (+inclinación) sólo endereza.
4. Interpolar posiciones al retemporizar acorta huesos (medido 5.3%). Reconstruir cadenas con longitudes fijas después de interpolar.
5. "Planeo" del pie 2–4 u antes del contacto: extender el contacto a cuadros con el tobillo ya en el piso; asentar X antes que Y (wx = min(1, 1.7·w)).
6. Corregir alcance bajando la pelvis cuadro a cuadro produce pops de rodilla. **Toe-off con pivote en la punta empeoró** (deslizamiento 4 u, IK inalcanzable 10 u) → descartado por ahora. Lo que funcionó: caída necesaria → dilatación (radio 4) → media móvil (radio 4) ⇒ siempre ≥ la necesaria, sin pops.
7. La rodilla cambia de lado cuando la pierna pasa por recta si el lado se deduce del cuadro: forzar flexión hacia adelante.
8. Cambiar la pose base entre fases (clip → pose genérica) produce pop: cada fase parte de la última pose real.

### Resultados medidos (V2 vs sistema anterior)
Deslizamiento de pies 8.5% H → 0 · penetración de asiento 15.3 u → 0 · salto máx. 81.8 → 28.7 u · torso de longitud variable → fija · determinista en ambos · render 450 cuadros 540x960 ≈ 28 s (conc. 1); 1080x1920 ≈ 46 s (conc. 2).

### Pendiente / siguiente
- Giro: reemplazar el volteo por escala con pose frontal intermedia.
- Locomoción a distancia arbitraria: ciclo con 08_04 o planificador de pasos (cap. 02).
- API semántica declarativa (`walk/lookAt/sit/react/hold`) sobre los módulos existentes.
- Levantarse (75_19), gestos de manos, abrazo (contactos entre dos rigs).
