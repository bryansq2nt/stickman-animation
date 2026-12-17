# 04 — Herramientas, licencias y compatibilidad

Revisión documental 2026-12-16. No se ejecutaron instalaciones externas en el servidor objetivo. El código nativo no requiere red. Instala únicamente lo que se utilice, conserva versiones exactas en package-lock.json y usa `npm ci` en ejecuciones posteriores. Todos los enlaces externos son referencias, no requisitos de ejecución. No usar CDNs.

| Herramienta | Para qué sirve | Compatibilidad | Instalación | Licencia / fuente |
|---|---|---|---|---|
| JS/TS nativo | Curvas, contactos, poses, FK/IK, idle | Sí | ninguna | código propio |
| Remotion | Timeline determinista, springs, easing, render | Sí, stack existente | mantener versión instalada | licencia propia, revisar elegibilidad comercial; https://github.com/remotion-dev/remotion/blob/main/LICENSE.md |
| Three.js | BVHLoader y transformaciones de huesos, sin renderer | Sí, Node | `npm install three` | MIT; https://github.com/mrdoob/three.js |
| CMU BVH | Datos existentes de movimientos | Sí, GitHub y disco | descarga selectiva, cap. 03 | condiciones CMU, no reventa directa; https://github.com/una-dinosauria/cmu-mocap |
| Matter.js | Física rígida, restricciones, colisiones | Sí, engine sin Render/Runner | `npm install matter-js` | MIT; https://github.com/liabru/matter-js |
| Tween.js | Curvas de easing alternativas | Sí, opcional | `npm install @tweenjs/tween.js` | MIT; https://github.com/tweenjs/tween.js |
| perfect-freehand | Trazos SVG, geometría de pincel | Sí, existente | `npm install perfect-freehand` si falta | MIT; https://github.com/steveruizok/perfect-freehand |
| Theatre Core | Evaluar timeline JSON | Sí con prueba de integración | `npm install @theatre/core` | Apache 2.0; https://github.com/theatre-js/theatre |
| Theatre Studio | Editor visual y exportación | Opcional, humano en laptop | `npm install @theatre/studio` en proyecto de edición | AGPL 3.0; https://github.com/theatre-js/theatre/blob/main/packages/studio/README.md |
| FABRIK | IK multisegmento | Sí, nativo | ninguna | implementación propia; https://www.andreasaristidou.com/FABRIK.html |
| One Euro Filter | Filtrado temporal de datos existentes | Sí, opcional | implementar local o consultar https://github.com/casiez/OneEuroFilter | verificar licencia de port; la implementación Python original indica BSD-3-Clause, no asumir para todos los ports |

## Código de integración
```js
import { spring } from 'remotion';
const progress = spring({frame: Math.max(0, frame-start), fps, config:{mass:1.5,stiffness:80,damping:18}});
const headAngle = from + (to-from)*progress;
```
https://www.remotion.dev/docs/spring ; https://www.remotion.dev/docs/flickering ; https://www.remotion.dev/docs/easing

```js
import { Easing } from '@tweenjs/tween.js';
const value = a + (b-a)*Easing.Cubic.InOut(u); // evaluar por frame, sin reloj
```
```js
import { getStroke } from 'perfect-freehand';
const polygon = getStroke(points, {size:8,thinning:0.3,smoothing:0.6,streamline:0.3});
// Convertir polygon al path SVG mediante helper existente; puntos deterministas.
```
Three.js: ejemplo completo de extracción en examples/import-bvh.mjs. Matter.js: capítulo 06. No instalar Three.js para reemplazar SVG ni activar WebGL.

## Editor visual opcional (fuera de producción)
Theatre.js permite editar propiedades del mismo rig en un navegador local, guardar estado JSON y reproducir en runtime. No es obligatorio que Bryan anime nada. Claude puede generar directamente clips según esquema propio; no escribir JSON interno de Theatre a mano sin API o contrato verificado. Si se decide hacer editor, usar el mismo renderer, pose library, objetivos IK arrastrables, onion skin, timeline, curvas, y exportar a formato común o guardar state original para reproducir.

```js
// SOLO aplicación local de autoría
import {getProject} from '@theatre/core';
import studio from '@theatre/studio';
studio.initialize();
const project = getProject('Stickman Studio');
const sheet = project.sheet('Performance');
const obj = sheet.object('Character', {headTilt:0, torsoLean:0, hipX:200, hipY:400});
obj.onValuesChange(values => updateStickman(values));
// Exportar mediante UI o studio.createContentOfSaveFile(projectId).
```
```js
// Runtime: no importar studio; cargar JSON local, esperar project.ready
const project = getProject('Stickman Studio', {state: savedState});
await project.ready;
const sheet = project.sheet('Performance');
const obj = sheet.object('Character', {headTilt:0,torsoLean:0,hipX:200,hipY:400});
sheet.sequence.position = frame/fps;
const values = obj.value;
```
Validar lectura síncrona por frame, nombres idénticos de proyecto/hoja/objeto, y aislamiento entre renders; preferible precalcular muestras a JSON común fuera de React. Core Apache 2.0, Studio AGPL 3.0: revisar obligaciones al modificar/distribuir o servir por red. Referencias: https://www.theatrejs.com/docs/latest/api/core ; https://www.theatrejs.com/docs/latest/api/studio ; https://www.theatrejs.com/docs/0.5/manual/projects

## Exclusiones
Sin modelos generativos, sin visión artificial, sin cámara, sin captura nueva ni trabajo manual obligatorio. No instalar paquetes grandes por si acaso. No usar assets con licencia NC/ND en producción monetizada sin permiso específico. Remotion permite uso gratuito comercial a individuos/organizaciones pequeñas elegibles; verificar licencia vigente y el tamaño real del equipo: https://www.remotion.dev/docs/license/faq.
