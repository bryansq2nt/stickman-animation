# 07 — Arquitectura del motor

Separar datos, actuación, cinemática, física y renderer. No reescribir estructura existente si ya resuelve estas responsabilidades.

```text
src/animation/
  core/         Rig, Pose, AnimationClip, AnimationMixer, Timeline
  acting/       EmotionProfiles, PoseLibrary, Gestures, ReactionSystem
  procedural/   WalkCycle, StepPlanner, Idle, Breathing, Springs
  constraints/  TwoBoneIK, JointLimits, FootLock, HandContact, FABRIK
  mocap/        BVHImporter, Retargeting, ContactDetector, MotionFilters
src/characters/Stickman.tsx  # renderer SVG existente
motion-library/            # clips JSON y manifest, caché local
vendor/                    # fuentes externas, no redistribuir automáticamente
tools/                     # scripts de importación, precálculo y QA
```

## Flujo
Guion -> beats (intención, emoción, duración) -> seleccionar clips por etiqueta -> planificador root/contactos -> mezcla/retiming -> capas emocionales, gesto, idle -> FK/IK y límites -> física precalculada cuando haga falta -> muestreo por frame -> SVG/perfect-freehand -> Remotion/FFmpeg. Los clips base y derivados tienen versión y fuente. El director no modifica directamente SVG para cada gesto.

## Contrato
`schemas/motion-clip.schema.json` y `examples/sadness-reaction.json` son propuesta V1, adaptar y versionar. Coordenadas x derecha, y abajo, px en rig de referencia; local joint angles en grados según convención explícita; segundos para clip y eventos. Los canales semánticos se convierten a ángulos reales mediante adapter. Root motion separado del resto. Keyframes ordenados estrictamente; todos los canales de un track compatibles, no interpretar ausente como cero. Contactos tienen espacio world u objectLocal; start/end segundos, ancla y objeto opcional. Retiming reescala tracks, contactos y eventos. Si loop, rootDelta por vuelta y fase consistente. Guardar poses finales muestreadas por frame si simulación depende del historial.

## Evaluación determinista
```ts
function evaluateFrame(scene, frame, fps) {
  const t = frame/fps;
  const base = sampleTimeline(scene.timeline, t);
  const acted = applyEmotionAndGesture(base, scene, t);
  const targets = resolveContacts(scene.contacts, t);
  return solveRig(acted, targets, scene.rig);
}
```
Pseudocódigo; separar cálculo puro del render. No asumir que `useEffect` se ejecutará en orden. Si se precalcula dinámica, cache[frame] debe existir, y cache key incluir clip, rig, semilla, FPS, física, versiones. El render nunca inicia descargas. Node puede procesar BVH fuera del browser; no incluir librería de parsing en bundle si no se necesita.

## Motion library
Manifest: id, acción, emotionTags, duración, FPS, sourceType (`bvh`, `procedural`, `authored`), fuente/commit/ID, licencia, orientación, rigVersion, contactos, calidad, notas. Separar candidatos de clips que pasaron QA. Buscar por semántica, fallback neutral adaptado o procedural. No prometer que el catálogo completo ya existe. Objetivos: walk-neutral, walk-sad, walk-frustrated, stop, turn, sit-down, stand-up, wait-idle, look-down, sigh, reach, head-in-hands, recoil, hug, push-heavy, stumble, recover. Construir incrementos pequeños; clips que interactúan con otro personaje requieren contactos coordinados.
