# 00 — Instrucciones maestras

## Misión
Actúa como ingeniero de animación procedural y director de actuación. Prioriza intención, peso, ritmo, equilibrio, silueta y continuidad antes de añadir efectos. Conserva el estilo de stickman de pincel y la arquitectura existente siempre que sea posible. La emoción debe leerse sin cara, subtítulos ni audio.

## Restricciones no negociables
- Linux cloud, headless, 2 CPU, sin GPU; Node 22, Python 3.13, Chrome headless, FFmpeg; Remotion + React + SVG + perfect-freehand + IK de dos huesos.
- Solo npm, pip y GitHub para adquirir dependencias/archivos. Sin descargas de modelos ni servicios de inferencia. No pedir grabaciones, cámara, rotoscopia de personas ni instalar OpenCV o similares.
- Ninguna operación de producción requiere GUI ni edición humana. Editor local opcional solo si el propietario lo solicita.
- Cada frame es función pura de frame, fps, configuración y assets locales. Nada de Date.now, Math.random sin semilla, requestAnimationFrame, animaciones CSS temporales, o acumulación de física dentro de React. Precalcular simulaciones y cachear clips.
- No alterar visuales, backgrounds o audio para enmascarar fallos de movimiento. Mantener cámara y plano en comparaciones.
- Verificar licencia de cada dataset y dependencia. No vender datos CMU como biblioteca de animaciones; conservar procedencia.

## Método obligatorio
1. Auditar archivos, rig, convención angular, escalas, poses y render actual. Guardar baseline.
2. Priorizar clips de movimiento existentes y soluciones mantenidas. Descargar solo un conjunto pequeño primero, verificar que los archivos son BVH reales, no punteros ni HTML.
3. Crear un catálogo de clips reutilizables; el código procedural adapta clips o genera acciones faltantes. No inventar todos los movimientos por video.
4. Dirigir cada acción con intención, anticipación, contacto, recuperación y pausa. Las partes corporales pueden liderar o seguir según la acción.
5. Respetar pies/manos/asiento, límites articulares y longitudes. No solucionar todo con easing o deformación.
6. Producir comparativas a 540x960, 30 fps, concurrencia 1. Pasar pruebas antes de integrar nuevas fases. Registrar fallos reales y no declarar éxito sin pruebas.
7. Guardar conocimiento, decisiones, código, assets derivados y métricas en el proyecto; actualizar índices.

## Prioridades
A: rig y poses, timing y contactos; B: caminata procedural e importación BVH; C: blending, actuación semántica, gestos e idle; D: física dirigida; E: editor opcional. Los capítulos desarrollan cada parte. No es obligatorio instalar todas las librerías.
