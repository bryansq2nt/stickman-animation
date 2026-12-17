# 05 — Actuación y dirección emocional

CPU, código propio, sin dependencias. La emoción no es solo un ángulo: intención, peso, velocidad, amplitud, ritmo, mirada y contacto deben cooperar. Estas son convenciones artísticas, no diagnósticos psicológicos ni poses universales.

| Perfil | Cabeza hacia abajo ° | Torso adelante ° | Descenso hombros (%H) | Flexión rodilla ° | Velocidad relativa | Amplitud gesto | Delay reacción s |
|---|---:|---:|---:|---:|---:|---:|---:|
| Neutral | 0 | 2 | 0 | 2 | 1 | 1 | .12 |
| Tristeza | 22 | 12 | 2 | 7 | .65 | .55 | .30 |
| Ansiedad | 8 | 10 | -1.5 | 5 | 1.1 | .75 | .08 |
| Soledad | 18 | 10 | 1.5 | 5 | .7 | .5 | .35 |
| Agotamiento | 25 | 16 | 2.5 | 15 | .55 | .4 | .35 |
| Decepción | 20 | 12 | 2 | 6 | .7 | .6 | .2 |
| Enojo | 2 | 15 | -1 | 8 | 1.25 | 1.25 | .06 |
| Esperanza | -8 | -4 | -.75 | 2 | 1.1 | 1.25 | .08 |
| Amor | -2 | 5 | 0 | 2 | .8 | .75 | .15 |

Convención semántica: positivo = cabeza abajo, torso hacia delante, hombros descienden. Convertir a convención del rig según orientación y grados/radianes. No aplicar todos los cambios en bloque; intensidad 0–1, perfil neutral más offsets, limitar articulaciones. Respiración inicial .22 Hz en tristeza, .3 Hz esperanza; ansiedad puede ser más rápida, pero evitar una oscilación exagerada. Las emociones pueden coexistir.

## Gestos reutilizables
- Decepción: mirada baja lidera, cabeza baja, hombros caen con exhalación, pausa larga.
- Ansiedad: manos juntas o frotándose, transferencia pequeña de peso, duda antes de iniciar gesto.
- Agotamiento: rodillas flexionadas, codos sobre rodillas, movimientos cortos y recuperación lenta.
- Esperanza: levantar mirada primero, abrir pecho, enderezarse poco a poco.
- Rechazo: mano se acerca y retrocede, torso se aleja, pausa; fijar contacto si toca objeto.
- Amor: acercamiento delicado, inclinación hacia compañero, manos coordinadas con otro rig. No asumir que dos clips independientes encajan; planificar contacto compartido.
- Soledad: pausa, mirada hacia silla vacía, exhalación, inmovilidad parcial. No sobreactuar.

## API semántica propuesta (no existe aún)
```ts
character.walk({to: sofaApproach, emotion:'sadness', intensity:.8});
character.lookAt({target:emptyChair, duration:.6});
character.sit({seat:sofaAnchor, emotion:'exhaustion'});
character.react({emotion:'disappointment', intensity:.9,duration:2.5});
character.hold({duration:3.5, secondary:'subtleBreath'});
```
La API planifica clips, transiciones, contactos y tracks, no llama efectos imperativos en render. Seleccionar movimiento por acción, emoción, orientación, contacto y calidad; editar parámetros y guardar derivación. Elegir base mocap existente cuando encaje, procedural cuando no.

## Secuencia de espera 12 s
0–2 espera erguida; 2–4 expectativa (mirada sube); 4–5 reconocimiento de silla vacía; 5–7 decepción (cabeza y hombros); 7–11 silencio con respiración; 11–12 exhalación y corte. Una acción dominante por plano. Pausas son contenido. La iluminación y música permanecen constantes en comparación de movimiento.

## Estética de videos de roca / LIFE / EASY LIFE
No se confirmó pipeline de creadores originales, por tanto no afirmar que usan una herramienta específica. Replicar principios observables: silueta clara, poses contrastantes, empujar con inclinación y pie plantado, anticipación y resistencia, reacción legible, economía de acción. Una roca pesada: acercar pies y manos -> plantar -> inclinar torso -> flexionar rodillas -> empujar -> recuperar. Las manos quedan ancladas a puntos locales de roca; los pies al suelo mientras apoyan. Movimiento del objeto y personaje están acoplados. Ejemplo artístico: `effort=resistance*pushIntensity; lean=10+40*effort; knees=10+30*effort`; fuerza por encima de umbral acelera objeto en una simulación simplificada. Si no se mueve, el cuerpo todavía comprime y tiembla levemente; no patinar. No usar temblor de alta frecuencia fuerte (aliasing a 30 fps); probar 3–5 Hz y amplitud subpixel o pequeña.
