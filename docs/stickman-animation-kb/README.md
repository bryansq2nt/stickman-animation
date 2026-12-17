# Stickman Animation Knowledge Base V2
**Entrega técnica para Claude · 16 de diciembre de 2026**

Objetivo: mejorar la actuación y el movimiento de personajes stickman para cortos verticales emocionales, conservando Remotion, React, SVG, perfect-freehand e IK de dos huesos. El motor debe producir videos autónomamente mediante código.

## Cómo utilizar este paquete
1. Extraer en la raíz del proyecto o en `docs/stickman-animation-kb/`.
2. Leer `00_MASTER_INSTRUCTIONS.md` y todos los capítulos 01–09 antes de modificar el motor. Copiar `PROMPT_PARA_CLAUDE.md` como mensaje inicial.
3. Ejecutar `node --test examples/motion-math.test.mjs` desde esta carpeta (no necesita npm).
4. Auditar el rig existente; no asumir que el ejemplo de coordenadas coincide con él.
5. Implementar por fases, con clips comparativos y pruebas, no un reemplazo masivo.

| Archivo | Contenido |
|---|---|
| 00_MASTER_INSTRUCTIONS.md | Reglas permanentes y restricciones |
| 01_ANIMATION_PRINCIPLES.md | Timing, anticipación, arcos, holds, overlap, squash |
| 02_PROCEDURAL_MOVEMENT.md | Caminatas, contactos, arranque/frenado, idle, mezcla |
| 03_MOTION_CAPTURE.md | CMU BVH, clips concretos, importación, retargeting y catálogo |
| 04_TOOLS_AND_LIBRARIES.md | Instalación, licencias, compatibilidad y alternativas |
| 05_EMOTIONAL_ACTING.md | Poses, perfiles, dirección y narrativa emocional |
| 06_PHYSICS_AND_IK.md | Springs, IK, FABRIK, Verlet, Matter.js |
| 07_ENGINE_ARCHITECTURE.md | Interfaces, JSON, pipeline determinista |
| 08_QUALITY_CONTROL.md | Pruebas físicas, visuales, rendimiento y evaluación |
| 09_IMPLEMENTATION_ROADMAP.md | Prioridades y entregables verificables |
| 10_HALLAZGOS_VERIFICADOS.md | Documento vivo: qué funcionó y qué falló en producción, con evidencia |
| examples/ | Matemática ejecutable, tests, importador BVH, clip e índice de candidatos |
| schemas/ | Contrato JSON propuesto para clips |

## Alcance y evidencia
No se incluyen grabaciones humanas nuevas, captura por cámara, OpenCV, estimadores de pose ni modelos de IA. El único motion capture contemplado son archivos de movimiento esquelético ya existentes. El editor visual es opcional, nunca requisito. Los datos BVH y librerías de terceros no se redistribuyen en el ZIP: Claude los obtiene desde GitHub/npm cuando sean necesarios. Se verificaron fuentes públicas, pero el proyecto real y su servidor no estuvieron disponibles. Los ejemplos son una base de integración, no un motor terminado. Los parámetros son sugerencias artísticas; validar en pantalla. Los enlaces de documentación fuera de GitHub sirven como referencia para humanos, no como dependencia de red del servidor.

## Verificación efectuada al preparar el paquete
- `node --test examples/motion-math.test.mjs`: 6 pruebas aprobadas (apoyo y avance de pies, marcha inversa, IK, curvas, resortes, determinismo).
- `node --check examples/import-bvh.mjs`: sintaxis válida; no se ejecutó con Three.js ni datos BVH reales.
- `examples/sadness-reaction.json`: validado contra el JSON Schema incluido. Los requisitos semánticos (orden de tiempos, duración, contactos compatibles) requieren validación adicional en el motor.
- No se renderizó un video ni se probó el proyecto de Bryan. El material es conocimiento técnico y ejemplos iniciales, no garantía de integración.


## Actualización 2026-12-16 (Claude, en producción)
El paquete se integró en `stickman-engine/`. `examples/import-bvh.mjs` fue corregido (End Sites duplicados). Ver `10_HALLAZGOS_VERIFICADOS.md` antes de cualquier trabajo nuevo.
