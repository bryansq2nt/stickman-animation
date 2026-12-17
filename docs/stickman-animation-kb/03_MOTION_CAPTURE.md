# 03 — Biblioteca de movimientos humanos existentes (sin grabaciones nuevas)

## Opción principal: CMU Graphics Lab Motion Capture Database
- Original y condiciones: https://mocap.cs.cmu.edu/
- Conversión BVH alojada en GitHub: https://github.com/una-dinosauria/cmu-mocap
- Índice: https://github.com/una-dinosauria/cmu-mocap/blob/master/cmu-mocap-index-text.txt
- Avisos: https://github.com/una-dinosauria/cmu-mocap/blob/master/READMEFIRST.txt
- BVHLoader: https://threejs.org/docs/pages/BVHLoader.html ; fuente https://github.com/mrdoob/three.js/blob/dev/examples/jsm/loaders/BVHLoader.js

CMU admite integrar datos en productos comerciales, pero no revenderlos directamente, ni siquiera convertidos. No presentar la biblioteca derivada como un producto de datos a la venta. Conservar aviso/procedencia y atribución recomendable a CMU y Bruce Hahne (conversión). No usar el sitio original como crawler; el mirror GitHub ofrece los archivos. Revisar condiciones al usar. Three.js MIT.

### Instalación y descarga selectiva
```bash
npm install three
# Ejecutar en el proyecto, o instalar junto al importador si se ejecuta fuera.
git clone --depth 1 --filter=blob:none --sparse https://github.com/una-dinosauria/cmu-mocap.git vendor/cmu-mocap
cd vendor/cmu-mocap
git ls-tree -r --name-only HEAD | grep -E '(08_01|08_04|17_01|13_04|13_05|14_31|40_10)\.bvh$'
# Examinar las rutas REALES antes de hacer checkout. Añadir solo las carpetas necesarias:
# git sparse-checkout set <rutas de carpetas verificadas>
# Si el servidor no admite partial clone, descargar archivos concretos mediante raw.githubusercontent.com tras verificar ruta.
```
No descargar todo de inicio. La estructura exacta de subcarpetas de data no se confirmó en la revisión web; el comando git lista las rutas. Si sparse checkout no descarga archivos necesarios, usar rutas verificadas con `git sparse-checkout set --no-cone` o descarga raw selectiva. Confirmar `head` muestra HIERARCHY y buscar MOTION, no punteros LFS/HTML. GitHub puede restringir ancho de banda. Cachear localmente y registrar commit.

### Clips candidatos reales del índice (no nombres inventados)
| ID | Descripción resumida | Uso sugerido |
|---|---|---|
| 08_01 | caminata | baseline |
| 08_04 | caminata lenta | tristeza/agotamiento, adaptar torso |
| 08_07 | paso exagerado | ejercicio de estilización |
| 17_01, 17_02 | caminata con enojo/frustración | conflicto |
| 17_03 | andar furtivo | tensión |
| 17_05 | caminar cojeando | desequilibrio estilizado |
| 13_01 | sentarse en taburete alto y levantarse | fases de transferencia |
| 13_04 | sentado, barbilla apoyada en mano | contemplación |
| 13_05 | sentado, manos en barbilla, inquietud, levantarse | ansiedad/espera |
| 13_14 | reír | alegría/contraste |
| 14_30 | sentado, pierna cruzada y mano en barbilla | pausa pensativa |
| 14_31 | sentarse y levantarse de taburete bajo | transición |
| 15_06 | inclinarse y alcanzar | interacción |
| 16_08 | trote y parada repentina | frenado |
| 16_17 | caminata y giro izquierdo de 90° | giro |
| 40_10, 40_11 | esperar autobús | idle natural |
| 42_01 | estirar cabeza/hombros/brazos/piernas | gestos individuales |

La presencia de ID en índice no garantiza archivo descargado ni calidad estética. No atribuir al actor una emoción que el índice no indique. La tristeza, abrazo y empujar roca deberán buscarse, adaptar clips existentes o crearse proceduralmente; no asumir que un ID concreto los contiene. `examples/cmu-candidates.json` es un punto de partida de búsqueda.

## Importación BVH CPU
BVH almacena jerarquía, offsets, canales de traslación/rotación y muestras temporales. Three.js evalúa transformaciones de huesos con AnimationMixer sin WebGL, sin canvas y sin GPU. `examples/import-bvh.mjs` lee el archivo local, aplica transformaciones, muestrea a 30 fps y exporta posiciones 3D y proyección 2D junto a la fuente. Verificar módulo `three` instalado en ruta resoluble por Node. Ejemplo:
```bash
node examples/import-bvh.mjs ruta/al/08_01.bvh scratch/walk-raw.json 30 90
```
El último parámetro es yaw de cámara en grados, no asumir 90 universal. La exportación es RAW, no el clip final: conservar 3D para recalibrar vista. BVHLoader admite una raíz. Evitar nombres duplicados de huesos. Probar primero un solo archivo.

## Retargeting al stickman: procedimiento obligatorio
1. Inspeccionar nombres y jerarquía. Mapear Hips, Spine/Spine1, Neck, Head, Left/RightShoulder, Arm, ForeArm, Hand, UpLeg, Leg, Foot y Toe si existen. Nombres son ejemplos; crear mapping por archivo/familia. Fallar si falta un hueso imprescindible, no rellenar con ceros silenciosamente.
2. Estimar orientación inicial y dirección de avance por desplazamiento de raíz o calibración del plano lateral. Rotar 3D alrededor del eje vertical. Proyectar `x=cos(yaw)*X+sin(yaw)*Z; y=-Y` (si Y arriba). Preservar profundidad para elegir orden de capas si hace falta. En clips de giro, cámara fija y no rotar todo el escenario con el personaje.
3. Normalizar escala a altura H, usando longitudes fuente de postura de reposo o medidas robustas. Separar root motion de pose local. No normalizar frame a frame: provoca bombeo de tamaño. Estimar suelo usando pies durante apoyo, no mínimo de cualquier hueso en todos los clips.
4. Extraer direcciones/ángulos relativos de segmentos, después reconstruir con longitudes objetivo fijas. La proyección puede acortar extremidades que apuntan hacia cámara: no forzar todas las direcciones degeneradas. Usar vista apropiada o fallback temporal de ángulo.
5. Detectar contacto de pie con altura baja + velocidad baja en mundo durante varios frames (p.ej. altura < .025H, velocidad < .05H/s, 3 frames; calibrar). Usar histéresis. Anclar al punto mediano de la fase, corregir raíz/IK con transición suave. Si el clip no tiene root motion, reconstruir traslación desde contactos.
6. Filtrar ruido con suavizado simétrico offline o One Euro opcional; no suavizar a través de contactos ni deformar impulsos. Evitar perder intención. Reconstruir límites articulares y seleccionar lado de codo/rodilla estable.
7. Retiming y modificadores: alargar pausa, reducir swing, inclinar cabeza, añadir respiración. No modificar root sin replantear anclas. Para sentarse, ajustar asiento/raíz/rodillas juntos y validar que el mobiliario no se atraviesa.
8. Recortar clips por eventos semánticos (contactos, inicio/fin, anticipación y recuperación). Para loops emparejar fase, pose y velocidad; usar delta raíz por vuelta. Exportar al esquema común. Guardar fuente, commit, ID, licencia, intervalo, FPS, mapeo, yaw y validación.

### Filtro básico (offline, sin dependencias)
`y[i]=.25*x[i-1]+.5*x[i]+.25*x[i+1]` en segmentos libres, preservar extremos y separar por contacto. Para ángulos, unwrap antes. Filtro exponencial `a=1-exp(-dt/tau); y+=a*(x-y)` tiene retraso, mejor para streaming. One Euro: https://github.com/casiez/OneEuroFilter (opcional, revisar licencia de implementación elegida).

## Alternativas de datos
Preferir CMU hasta tener catálogo estable. Three.js incluye ejemplos de BVH útiles para pruebas de loader, no asumir licencia comercial de cada asset por licencia MIT del código. Otros datasets (p.ej. Ubisoft La Forge) pueden tener restricciones de uso no comercial o derivación; excluir hasta comprobar permiso concreto. No usar datasets que exijan acceso externo bloqueado, registro no disponible o pesos. No se requiere ninguna estimación de pose.
