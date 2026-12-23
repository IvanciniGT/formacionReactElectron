# Consola de sala

El puesto desde el que se apuesta en un local: el operador atiende al jugador, hace el
boleto y le entrega el **resguardo en papel**. Es una aplicación de escritorio, con
Electron.

Es el segundo frontal del proyecto, y existe para enseñar una cosa: que casi nada de la
aplicación web era de la web.

## Qué comparte con la web y qué no

| Pieza                                    | Paquete                                         | ¿Compartida?     |
| ---------------------------------------- | ----------------------------------------------- | ---------------- |
| Hablar con el backend (catálogo)         | `catalogo-servicios-api` + `-impl`              | Sí, tal cual     |
| Hablar con el backend (boletos, jugador) | `boleto-servicios-api` + `-impl`                | Sí, tal cual     |
| Estado y reglas del catálogo             | `catalogo-estado-bueno`                         | Sí, tal cual     |
| Estado, cuentas y reglas del boleto      | `boleto-estado`                                 | Sí, extendido    |
| Componentes (mercados, boleto, panel)    | `catalogo-componentes`, `boleto-componentes`    | Sí, tal cual     |
| Resguardos: contrato, estado y textos    | `resguardos-servicios-api`, `resguardos-estado` | Nuevo, reusable  |
| Imprimir y guardar en disco              | `src/principal` de este paquete                 | Solo de Electron |
| Las páginas y cómo se reparte la ventana | `src/ventana` de este paquete                   | De cada frontal  |

`boleto-estado` se extendió con una acción, `confirmarApuesta`: hasta ahora nadie
necesitaba saber cuándo el servidor había aceptado una apuesta, y la consola sí, porque es
cuando sale el papel. La web la recibe también y no hace nada con ella.

Lo que hay que imprimir (qué dice un resguardo) no está aquí: es del paquete de estado. Lo
que está aquí es lo único que no se puede hacer desde un navegador.

## Las tres partes

Una aplicación de Electron son dos programas que se hablan, y un tercero en medio:

```
┌─ proceso principal (Node) ──────────┐        ┌─ ventana (Chromium) ─────────────┐
│ src/principal                       │        │ src/ventana                      │
│                                     │        │                                  │
│  configuracion   lee el entorno     │        │  React + Redux: los mismos       │
│  seguridad       origen, CSP, rutas │        │  slices y componentes que la web │
│  canales         contesta al puente │◄──┐    │                                  │
│  resguardos/     impresora y disco  │   │    │  ServicioResguardosPuente ───┐   │
└─────────────────────────────────────┘   │    └──────────────────────────────┼───┘
                                          │    ┌─ puente (preload) ───────────▼───┐
                                          └────┤ src/puente                       │
                                               │  window.consola: 2 funciones     │
                                               └──────────────────────────────────┘
```

- **Proceso principal**: tiene el sistema entero a su alcance. Aquí viven la impresora y
  el disco. No pinta nada.
- **Ventana**: una página web. No tiene Node ni Electron; una regla de ESLint impide
  importarlos desde `src/ventana`.
- **Puente**: lo único que corre dentro de la ventana con algo más que una página. Le deja
  un objeto, `window.consola`, con las funciones de `src/contrato/puente.ts` y nada más.

Para el estado, imprimir es un servicio como otro cualquiera (`ServicioResguardos`): en la
ventana lo implementa `ServicioResguardosPuente`, que se lo pide al proceso principal, y
allí lo implementa `ServicioResguardosLocal`, que es quien tiene la impresora. En las
pruebas, un fake. Nadie por encima sabe cuál le ha tocado.

## Seguridad

Es lo que distingue una aplicación de Electron bien hecha de una página con permisos de
administrador. Cada regla tiene su prueba.

| Regla                                                                | Dónde                       |
| -------------------------------------------------------------------- | --------------------------- |
| La ventana va aislada: `contextIsolation`, `sandbox`, sin Node       | `principal/ventana.ts`      |
| Se sirve por un esquema propio (`consola://app`), no desde `file://` | `principal/principal.ts`    |
| Solo se le sirven ficheros de su carpeta                             | `principal/seguridad.ts`    |
| Política de contenido: solo su código, y de fuera solo el backend    | `principal/seguridad.ts`    |
| No abre otras ventanas ni navega a otro sitio                        | `principal/ventana.ts`      |
| El proceso principal solo contesta a la ventana de la consola        | `principal/canales.ts`      |
| Lo que llega por el puente se comprueba antes de usarlo              | `principal/canales.ts`      |
| Un localizador no puede salirse de la carpeta de copias              | `servicio-resguardos-local` |

El esquema propio no es un capricho: da a la ventana un origen de verdad, y así el backend
la deja pasar por CORS igual que a la web (`Cors:Origenes` lleva `consola://app`).

## Ponerla en marcha

Necesita el backend arrancado (desde `proyecto/`: `docker compose up -d`).

```bash
npm run dev        # desarrollo: la ventana con recarga al guardar
npm run build      # las tres partes, en dist/
npm run arrancar   # la consola construida
```

Lo que cambia de un puesto a otro va en variables de entorno:

| Variable                   | Qué es                      | Por defecto                      |
| -------------------------- | --------------------------- | -------------------------------- |
| `CONSOLA_URL_BACKEND`      | Dónde está el servidor      | `http://localhost:5080`          |
| `CONSOLA_CARPETA`          | Dónde se guardan las copias | `Documentos/Apuestas/resguardos` |
| `CONSOLA_IMPRESORA`        | `pdf` o `sistema`           | `pdf`                            |
| `CONSOLA_NOMBRE_IMPRESORA` | Con `sistema`, cuál         | la predeterminada                |

Con `pdf`, el «papel» es un PDF en la subcarpeta `impresos`, con el tamaño de un rollo de
80 mm: para una sala sin impresora de tickets, para el curso y para las pruebas. Con
`sistema` se imprime sin preguntar en una impresora de verdad.

## El instalador

Para llevarla a un puesto, que no tiene Node, ni npm, ni el repositorio:

```bash
npm run instalador                      # el del sistema en que se lanza
npm run instalador -- mac win linux     # los que se pidan
```

Construye (`npm run build`) y empaqueta con
[electron-builder](https://www.electron.build/) lo que hay en `dist/` junto con Electron.
Quedan en `artifacts/instalador/`, que no se sube:

| Sistema | Fichero                                           | Qué es                              |
| ------- | ------------------------------------------------- | ----------------------------------- |
| macOS   | `consola-de-sala-<versión>-mac-x64.dmg`           | Imagen de disco: arrastrar y soltar |
| Windows | `consola-de-sala-<versión>-win-x64.exe`           | Asistente de instalación (NSIS)     |
| Linux   | `consola-de-sala-<versión>-linux-x86_64.AppImage` | Un ejecutable, sin instalar         |

Cada uno pesa unos 125 MB: lleva dentro su Chromium y su Node. De la aplicación solo van
`dist/` y el `package.json`; no se copia ningún `node_modules`, porque las tres partes ya
llevan dentro todo lo que usan.

- **La versión** es la del componente, la que dan sus tags y su CHANGELOG
  (`proyecto/fases/version.sh`), no el `0.0.0` del `package.json`.
- **La configuración** sigue yendo por variables de entorno (las de arriba): el
  instalador no pregunta dónde está el servidor. En un puesto hay que ponerlas en el
  sistema o en el acceso directo.
- **No van firmados.** Firmar pide un certificado de Apple o de Windows. Sin él, macOS y
  Windows avisan al abrirlos de que no saben de quién son.
- **Sin icono propio**: llevan el de Electron.
- El guion está en `config/instalador.mjs`. Desde macOS salen los tres, pero cada
  instalador se prueba en su sistema.

## Las pruebas

| Tipo        | Qué se prueba                                                     | Cómo                  |
| ----------- | ----------------------------------------------------------------- | --------------------- |
| Unitarias   | El proceso principal (Node) y la ventana (jsdom), con dobles      | `npm run cobertura`   |
| Integración | El proceso principal con el disco de verdad, sin Electron         | `npm run integracion` |
| Sistema     | La consola construida y arrancada (Playwright), contra el backend | `npm run sistema`     |

Los dobles de prueba, y dónde ver cada uno:

| Doble | Qué es                                                     | Ejemplo                                                     |
| ----- | ---------------------------------------------------------- | ----------------------------------------------------------- |
| Dummy | Está para rellenar: si se usa, la prueba falla             | `NO_SE_USA` en `servicio-resguardos-local.test.ts`          |
| Stub  | Responde lo que la prueba le dice                          | `puenteDoble()` en `servicio-resguardos-puente.test.ts`     |
| Spy   | Además apunta cómo se le llamó, y se mira después          | `discoEspia()` en `archivo-en-disco.test.ts`                |
| Mock  | Lleva dentro lo que se espera de él, y falla él si no pasa | «pulsar dos veces» en `resguardos-estado`                   |
| Fake  | Funciona de verdad, con atajos                             | `ServicioResguardosEnMemoria` (`resguardos-servicios-fake`) |

Lo que solo existe dentro de Electron (arrancar, abrir la ventana, el puente, las dos
impresoras) no entra en la cobertura de las unitarias: no tiene lógica suelta que probar, y
lo recorren las pruebas de sistema. De eso, la impresora del sistema es lo único que
ninguna prueba ejecuta: hace falta una impresora.

En Docker, desde `proyecto/`: `frontal/fases/probar-unitarias.sh`, `probar-integracion.sh`
y `probar-sistema.sh` (esta arranca Electron en una pantalla virtual).

## Lo que no hace

- **El instalador no va firmado ni se actualiza solo.** Tampoco lo construye la cadena
  de Jenkins: se hace a mano con `npm run instalador`.
- **No elige jugador.** El backend tiene una sesión de prueba con un único jugador; la
  consola atiende a ese, igual que la web.
