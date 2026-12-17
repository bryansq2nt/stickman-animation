# 01 — Principios de animación implementados en código

Referencia conceptual: Richard Williams, *The Animator’s Survival Kit*; Thomas y Johnston, *The Illusion of Life*. No se reproducen sus textos o dibujos. Todas las técnicas de este capítulo funcionan en CPU sin nuevas dependencias; ejemplos propios. Remotion: https://github.com/remotion-dev/remotion ; https://www.remotion.dev/docs/easing ; https://www.remotion.dev/docs/interpolate.

## 1. Pose-to-pose + breakdowns
Define poses principales que tengan una intención y poses intermedias que expliquen cómo llega el cuerpo. Ejemplo de levantarse (segundos): 0 sentado, .25 inclina el torso, .45 peso sobre pies, .80 extensión, 1.00 ligero exceso, 1.25 asentado. Mantén pelvis sobre el asiento hasta despegue. El solver decide articulaciones intermedias, no el interpolador solo.

## 2. Timing y spacing
El timing es cuándo sucede algo; spacing es cuánto se desplaza entre frames. Un mismo gesto puede leerse enérgico o agotado. Empieza con curvas smoothstep `u*u*(3-2*u)` para entrada/salida; usa Hermite si necesita conservar velocidad. No aplicar el mismo ease a todos los canales. Cambia duración por significado, no solo por estética. En una reacción rápida prueba 2–4 frames de impulso, 6–12 de recuperación y 12–60 de pausa, según emoción.

```js
const u = Math.max(0, Math.min(1, (t-start)/duration));
const s = u*u*(3-2*u);
const angle = a + (b-a)*s;
```

## 3. Anticipación
Una acción tiene preparación. Antes de caminar: desplazar peso sobre una pierna, liberar la otra y comenzar la zancada. Antes de alcanzar: dirigir mirada, hombro y codo. Antes de levantarse: acercar centro de masa a los pies. En sorpresa, la anticipación puede ser una pausa previa, no necesariamente un movimiento contrario.

```js
// Canal normalizado: preparación -> acción -> asentamiento
const keys = [[0,0],[.16,-.12],[.55,1.04],[.85,1],[1,1]];
```

## 4. Arcos
Para manos libres o cabeza utiliza Bézier cuadrática/cúbica. `P(u)=(1-u)^2 A+2(1-u)u C+u^2 B`. Aplica el IK a la posición de la mano, no interpolación independiente de codo y muñeca. Si el punto está en contacto, no imponer un arco que lo suelte. Para extremos con velocidades dadas usa Hermite vectorial.

## 5. Follow-through, overlap y overshoot
El torso puede liderar un paso y arrastrar la cabeza; en sorpresa la cabeza puede liderar. Ejemplo en segundos: torso 0, cabeza +.06, hombro +.09, mano +.13. Estos offsets son variables por acción. Usar clamp antes del inicio; no perder pose inicial. Los pies de apoyo NO tienen retrasos artificiales. Un overshoot de 3–8% en un gesto libre puede comunicar inercia; un contacto necesita frenar sin atravesar el objeto. Resortes de capítulo 06 para el asentamiento.

## 6. Moving holds y secondary action
Un hold es una pausa expresiva, no falta de animación. En una espera de 3 s: una respiración sutil, descenso de hombros al exhalar, mirada baja, resto quieto. El secundario apoya la intención (frotar manos por ansiedad, soltar puño por resignación). No acumular todas las acciones ni agitar todas las articulaciones continuamente. Variación suave determinista, no ruido independiente por frame.

## 7. Squash and stretch
Usar compresión moderada en torso o cabeza al recibir peso o impulso. `sy=1-.06*compression; sx=1/sy`. En el plano 2D conserva aproximadamente el área, no el volumen 3D. No escalar el esqueleto completo con pies anclados. Mantener identidad y longitudes. El arco de espalda y la flexión de rodillas suelen comunicar más peso que deformar el cráneo.

## 8. Staging, silueta, appeal, exageración
Una pose legible separa brazos del torso y hace clara la dirección de cabeza y manos. Evitar tangencias, miembros escondidos y cruces confusos, especialmente en pantalla pequeña. Exagerar rasgos de la postura, no el ruido. Cada plano tiene una acción dominante. Verificar figura como silueta negra y al tamaño del teléfono.

## 9. Straight ahead vs pose-to-pose
Usar pose-to-pose para actuación; simulación secuencial para caídas, rebotes o extremidades pasivas. Híbrido: objetivos dirigidos + dinámica precalculada. Mantener dibujo consistente, equilibrio y contactos.

## 10. Animar en unos y doses
A 30 FPS, actualizar pose cada dos frames da 15 poses/s: `poseFrame=Math.floor(frame/2)*2`. Cámara/iluminación permanecen a 30. Probar selectivamente: puede introducir judder o deslizamiento aparente si raíz y pies usan tiempos distintos. No usar para ocultar errores. Motion blur opcional, no sustituto de buena actuación; evitar múltiples renders caros inicialmente.
