# 06 — Física e IK

## Springs
Ecuación `m*x''+c*x'+k*(x-target)=0`. Razón de amortiguamiento `zeta=c/(2*sqrt(k*m))`: <1 oscila, =1 respuesta crítica sin oscilaciones para escalón con velocidad inicial cero, >1 más lenta. El resorte no es sustituto de intención. Para Remotion usar `spring({frame:Math.max(0,frame-start),fps,config:{mass,stiffness,damping}})` o simulación fija precalculada si target cambia. No aplicar overshoot a puntos anclados.

| Movimiento | m | k | c |
|---|---:|---:|---:|
| Cabeza triste | 2 | 60 | 23 |
| Sorpresa | .8 | 180 | 13 |
| Brazo relajado | 1.5 | 80 | 16 |
| Recuperación impacto | 1 | 160 | 10 |
| Hombros suaves | 1.5 | 50 | 18 |
Valores artísticos iniciales. Duración efectiva depende de umbral y FPS. Para dinámica propia, integración semi-implícita con subpasos fijos 1/120 s: `v+=((k*(target-x)-c*v)/m)*dt; x+=v*dt`. Aumentar subpasos si rigidez alta. Ver examples/motion-math.mjs. Remotion docs https://www.remotion.dev/docs/spring.

## IK de dos huesos
Mantener solver existente si pasa pruebas. Sea A raíz, B objetivo, l1/l2 longitudes, d distancia clamped a `[abs(l1-l2)+eps,l1+l2-eps]`. Dirección u normalizada; `a=(l1*l1-l2*l2+d*d)/(2*d); h=sqrt(max(0,l1*l1-a*a))`; articulación `J=A+a*u+sign*h*perp(u)`. Extremo alcanzable `E=A+d*u`. Resolver caso d≈0 con dirección de referencia. Signo de codo/rodilla estable; límites angulares específicos, no saltar lado en línea recta. Reportar error objetivo si inalcanzable; ajustar raíz/objetivo, no alargar huesos. Incluye implementación y tests en examples.

## FABRIK
Para columna de 3 segmentos o cadena cuello/espalda: iterar backward desde target y forward desde raíz manteniendo distancia entre cada par de puntos. Si distancia raíz-target > suma de huesos, extender hacia target y reportar error. Para dirección degenerada usar orientación previa determinista. Limitar 6–12 iteraciones o tolerancia p.ej. .001H, aplicar límites durante pasadas si necesario. La columna puede representarse más fácilmente con 3 ángulos FK y curva SVG; FABRIK es opcional cuando se necesite llegar a target. Fuente original: https://www.andreasaristidou.com/FABRIK.html. No copiar implementaciones sin licencia.

## Verlet / PBD
Posición nueva `p'=p+(p-prev)*drag+a*dt^2`; conservar anterior. Para enlace entre a y b con longitud L, delta=b-a, d=|delta|, corrección `delta*(d-L)/d`. Distribuir según masas inversas `wa/(wa+wb)` y `wb/(wa+wb)`; mover a hacia b y b hacia a. Masa inversa 0 fija punto. Iterar restricciones, colisiones suelo y límites. Resolver colisión con fricción y velocidad anterior consistente. Evitar estado mutable dentro de componentes Remotion. Simulación dirigida: objetivos animados + restricciones elásticas, blend ragdoll para caída y recuperación con contactos.

## Matter.js (MIT, npm install matter-js)
```js
import Matter from 'matter-js';
const {Engine,Bodies,Composite,Constraint}=Matter;
const e=Engine.create();
const torso=Bodies.rectangle(100,100,12,65);
const head=Bodies.circle(100,53,15);
const ground=Bodies.rectangle(200,300,400,20,{isStatic:true});
Composite.add(e.world,[torso,head,ground,Constraint.create({bodyA:torso,pointA:{x:0,y:-32},bodyB:head,pointB:{x:0,y:15},length:0,stiffness:.9})]);
for(let i=0;i<120;i++){Engine.update(e,1000/120); if(i%4===0) {/* cache pose */}}
```
No crear Render/Runner. Este es un ejemplo de dos cuerpos, no ragdoll completo; añadir extremidades, articulaciones, motores/torques, límites, filtros de auto-colisión y anclajes. Matter usa delta milisegundos, no segundos. Muestrear también t=0 antes de avanzar para alinear cache. Materia física libre no parece necesariamente actuación humana; usar solo donde aporte. https://github.com/liabru/matter-js ; https://brm.io/matter-js/docs/

## Contactos y prioridades
1. Suelo y asiento, no penetración; 2. longitudes y límites; 3. contactos de mano/objeto; 4. pose, emoción e idle. Prioridad ajustable por escena. Si múltiples contactos son incompatibles resolver pelvis o soltar contacto planificadamente, reportar error. En silla, apoyar pelvis en asiento hasta levantarse; en abrazo, fijar puntos compatibles entre personajes. No forzar IK imposible.
