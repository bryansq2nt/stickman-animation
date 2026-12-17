# 09 — Plan de implementación por impacto

## Fase 0 — Diagnóstico
Inspeccionar repo, package.json, rig, timeline, escenas y restricciones. Registrar commits/versiones, render baseline y errores medibles. No migrar a un motor 3D.

## Fase 1 — Poses y principios
Crear neutral, sadness, disappointment, exhaustion, anxiety, hope; campos semánticos convertidos al rig. Anticipación, breakdowns, arcos, timing, holds, overlap. Validar una reacción sin desplazamiento. Entregar poses, tests y comparación corta.

## Fase 2 — Locomoción con contactos
Walk procedural neutral/triste/decidido, foot locking, raíz sincronizada, pelvis, brazos contralaterales, arranque/frenado, asiento. Probar destino arbitrario y ambas orientaciones. Implementar esquema común y persistir clips. Validar límites de alcance.

## Fase 3 — Datos de movimiento existentes (alta prioridad)
Instalar Three.js, descargar 2–5 BVH CMU selectivamente (08_01, 08_04, 13_04, 14_31, 17_01 son candidatos). Ejecutar importador, inspeccionar huesos, calibrar proyección y root. Retarget y QA, construir manifest. Comparar procedural vs BVH vs híbrido. Ampliar con otros IDs solo si hay beneficio. Si GitHub bloqueado, continuar procedural y reportar.

## Fase 4 — Mixer y actuación
Blending, interrupciones, retiming, máscaras y respiración. Implementar API semántica, idle, reacciones y gestos. Priorizar reutilizar catálogo y adaptación de clips. Validar interacciones con silla/objeto y transiciones.

## Fase 5 — Dinámica dirigida
Springs primero; FABRIK solo para cadenas que lo necesiten; Verlet/Matter.js solo para caídas, resistencia, recuperación. Precalcular. Añadir joint limits y contact solver si faltan. Evitar física libre en escenas quietas.

## Fase 6 — Producción y opcionales
Render secuencia benchmark completa, medir y documentar. Añadir editor local únicamente por petición; cero dependencia humana para generar videos. Actualizar esta KB con hallazgos, catálogo validado y comandos reproducibles. Si una fase falla, corregir antes de expandir. No instalar todas las dependencias de golpe.

## Definition of done
Clips reutilizables procedurales y/o BVH adaptados, determinismo, apoyos estables, transición suave, poses emocionales legibles, baseline y comparación reales, métricas, licencias/procedencia registradas. No se considera terminado por tener carpetas o interfaces vacías. No incluir grabación/captura nueva ni servicios de inferencia.
