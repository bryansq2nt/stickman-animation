# 02 — Movimiento procedural y locomoción

**Compatibilidad:** CPU/Node/Chrome headless, sin instalación. Implementación propia. `examples/motion-math.mjs` contiene utilidades y un ciclo matemático demostrativo. No es todavía un controlador completo de locomoción con colisiones.

## Walk cycle con apoyo real
Una zancada completa = dos pasos. Contact -> down -> passing -> up -> contacto opuesto, repetir. En un ciclo de duración T, longitud de zancada S, velocidad media v=S/T. Cada pie está en apoyo aproximadamente 60% del ciclo, el resto en vuelo. Fase izquierda p=t/T, derecha p+0.5. Calcular número de ciclo y fase por separado: no olvidar sumar S a los contactos de cada ciclo.

En coordenadas de mundo (x a la derecha, y abajo):
- `n=floor(t/T+offset); p=frac(t/T+offset)`.
- `anchor=origin+direction*S*(n-offset+stance/2)` para situar el apoyo alrededor del desplazamiento medio de la pelvis. La segunda pierna tiene offset 0.5.
- Apoyo p<stance: pie fijo `(anchor, groundY)`.
- Vuelo: u=(p-stance)/(1-stance); x=anchor+direction*S*smoothstep(u); y=groundY-lift*sin(pi*u)^2. Curva de altura con velocidad cero al contacto, ajustable.
- Raíz `x=origin+direction*S*t/T`; `y=baseHipY+A*cos(4*pi*t/T+phaseOffset)` con mínimo y máximo calibrados en contacto/descenso/elevación. Resuelve piernas con IK después.
- Añadir talón/punta: heel strike -> apoyo plano -> toe-off, con pivote en contacto. Si rig solo tiene tobillo, comenzar con punto de apoyo y no simular pie rígido inexistente.
- Validar alcance por fase y ajustar altura de pelvis/stride; nunca extender huesos para corregir objetivo imposible. Brazos contralaterales: cuando pierna izquierda avanza, brazo derecho avanza. Usar ángulos y desfases, no targets idénticos.

```js
const hipY = baseHipY + bob*Math.cos(4*Math.PI*t/T);
const armL = swing*Math.cos(2*Math.PI*(t/T+armOffset));
const armR = -armL;
```
Calibrar signo y fase observando contacto. Vista lateral: dibujar extremidad lejana detrás, con contraste sutil. No voltear solo la cabeza para cambiar dirección; reflejar raíz/rig y conservar lateralidad semántica.

## Perfiles iniciales (ajustar al tamaño H de personaje)
| Perfil | T (s) | S relativo | Swing | Cabeza baja | Elevación (% H) | Torso adelante |
|---|---:|---:|---:|---:|---:|---:|
| neutral | 1.05 | 1.0 | 25° | 0° | 6 | 4° |
| triste | 1.65 | .65 | 8° | 20° | 2.5 | 14° |
| ansioso | .8 | .85 | 20° | 8° | 5 | 10° |
| decidido | .95 | 1.2 | 30° | -5° | 7.5 | 6° |
| agotado | 1.8 | .55 | 5° | 25° | 2 | 16° |

No son mediciones humanas; ajustar alcance, balance y velocidad. S inicial aproximadamente .45–.65 H; disminuir si la pierna no llega. Evitar cabeceo perfectamente sinusoidal durante toda la historia.

## Arranque, parada, giro y cambio de velocidad
Una caminata infinita no resuelve un trayecto. Planificar pasos explícitos `(foot, liftTime, landTime, anchorX)`, con los contactos iniciales reales de la pose. Definir velocidad raíz por curva y su integral, predecir dónde quedará la pelvis al próximo contacto y escoger ancla dentro del alcance. No cambiar la posición de un pie que soporta peso. En parada usar zancada corta final, transferir peso, colocar ambos pies y amortiguar brazos/cabeza. No cortar loop arbitrariamente. Para giro en perfil, desacelerar, plantar pie, girar silueta de manera legible y reanudar. Un destino x de sofá requiere llegar a posición de asiento y orientación correctas, no solo igualar coordenadas.

## Sentarse/levantarse
Anclas: suelo, borde del asiento, altura del asiento, mano sobre apoyabrazos si existe. Sentarse: caminar -> frenar -> alinearse -> flexionar cadera/rodillas -> tocar asiento -> relajar. Pelvis no atraviesa asiento. Levantarse: pies bajo rodillas -> torso adelante -> transferir masa -> elevar pelvis -> extender -> asentarse. En clips de mocap con taburete alto, adaptar altura al sofá, usar contactos y límites, no copiar literalmente.

## Idle / respiración
`breath=sin(2*pi*t/4.5)`; pecho `1+.012*breath`; hombro `1.8*breath` px como ejemplo para H≈400. Suavizar variación con dos senos lentos de distinta frecuencia y fase; reducir amplitud durante contacto. Para suspirar, construir un único evento con inhalación lenta, exhalación más marcada y recuperación, no una onda repetitiva. Ver `emotionalIdle` en ejemplos. Usar capas de baja amplitud solo en articulaciones libres.

## Blending, retiming e inertialization
Mezclar canales compatibles en local rig space, no puntos absolutos de codo/rodilla sin restricciones. Interpolación angular con diferencia más corta (radianes). Hermite `h00*a+h10*dt*va+h01*b+h11*dt*vb`; continuidad de velocidad, no solo de posición. Para cortar un gesto, capturar pose y velocidad en momento de interrupción; aplicar offset decreciente o resorte críticamente amortiguado. Mezclar locomoción solo entre fases de apoyo equivalentes y recalcular contactos. Retiming: reescalar tiempo de clip y todos sus eventos/contactos de forma coherente. No modificar velocidad raíz sin actualizar apoyos.

## Capas
Base locomoción/mocap -> modificador de emoción -> gesto de tren superior con máscara -> idle y dinámica -> restricciones. Cuando mano está agarrada, contacto gana sobre idle. Una transición debe mantener la última pose real como origen. Guardar movimientos resultantes si generalizables.
