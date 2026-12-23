# BoletoServiciosImpl

`@apuestas-deportivas/boleto-servicios-impl`

El [`ServicioBoletos`](../BoletoServiciosApi/README.md) de verdad: habla con el backend por
**HTTP con `fetch`** y convierte sus modelos en los del frontal. Es el único sitio donde se
conocen los dos: los del servidor
([`api-modelos-servidor`](../BoletoModelosServidor/README.md), generados del contrato) y los
del frontal ([`boleto-servicios-api`](../BoletoServiciosApi/README.md)).

```ts
import { crearServicioBoletos } from "@apuestas-deportivas/boleto-servicios-impl";

const servicio = crearServicioBoletos({
  urlBase: "http://localhost:5080",
  tiempoMaximoPeticionMs: 8000,
});
const jugador = await servicio.obtenerJugador();
const boleto = await servicio.formalizarBoleto({
  importe: 5,
  lineas: [{ seleccionId: "…", cuota: 1.85 }],
});
```

Qué **no** es:

- No define la interfaz, ni los modelos del frontal, ni los errores: son de
  `boleto-servicios-api`. Aquí solo se implementan y se lanzan.
- No decide a qué servidor llama ni cuánto espera: lo recibe en la configuración, que pone la
  aplicación.
- No guarda nada, no reintenta y no sabe de Redux ni de React. El estado es de
  [`boleto-estado`](../BoletoEstado/README.md).
- No tiene tiempo real: el boleto no usa el hub. Eso es del catálogo
  ([`catalogo-servicios-impl`](../CatalogoServiciosImpl/README.md)).

Carpeta `proyecto/frontal/Apuestas/BoletoServiciosImpl`; carpeta y paquete se llaman igual.

## Dónde encaja

```mermaid
flowchart TD
  web["app-web"]
  consola["app-consola"]
  impl["boleto-servicios-impl<br/>(este paquete)"]
  api["boleto-servicios-api<br/>interfaz, modelos del frontal, errores"]
  modelos["api-modelos-servidor<br/>(carpeta BoletoModelosServidor)"]
  config["configuracion-frontal"]
  backend(["backend<br/>/v1/jugador · /v1/boletos"])

  web -- dependencies --> impl
  consola -- dependencies --> impl
  impl -- dependencies --> api
  impl -- dependencies --> modelos
  impl -. devDependencies .-> config
  impl -- "fetch (en ejecución)" --> backend
```

- **De quién depende**: de `boleto-servicios-api` y de `api-modelos-servidor`. En
  desarrollo, de [`configuracion-frontal`](../../Comun/Configuracion/README.md), Mocha, Chai,
  Sinon y c8.
- **Quién depende de él**: solo las dos aplicaciones, [`app-web`](../AppWeb/README.md) y
  [`app-consola`](../AppConsola/README.md), que son las que crean el servicio y lo inyectan en
  el store. `boleto-estado` **no** depende de este paquete: solo conoce la interfaz.

## Lo que ofrece

`src/index.ts` exporta dos cosas:

| Nombre                 | Qué es                                                                                        |
| ---------------------- | --------------------------------------------------------------------------------------------- |
| `crearServicioBoletos` | La fábrica, con la forma que define la API (`CrearServicioBoletos`): recibe una `ConfiguracionServicioBoletos` y devuelve un `ServicioBoletos` |
| `ServicioBoletosHttp`  | La clase. `new ServicioBoletosHttp(configuracion)` es lo mismo que la fábrica                 |

Los mappers (`aJugador`, `aBoleto`, `aNuevoBoletoServidor`) **no** se exportan: son de puertas
adentro.

### La configuración

Es la de la API, `ConfiguracionServicioBoletos`. Lo que aquí significa cada campo:

| Campo                    | En esta implementación                                                                    |
| ------------------------ | ----------------------------------------------------------------------------------------- |
| `urlBase`                | Se le pegan las rutas. Si acaba en `/`, se le quita, para que no queden dos barras        |
| `tiempoMaximoPeticionMs` | `AbortSignal.timeout(…)` en el `signal` de cada `fetch`                                   |

### Qué pide cada método

| Método                    | Petición           | Cuerpo que manda                                       | Respuesta buena           | Devuelve                       |
| ------------------------- | ------------------ | ------------------------------------------------------ | ------------------------- | ------------------------------ |
| `obtenerJugador()`        | `GET /v1/jugador`  |                                                        | 200, un `JugadorServidor` | `Jugador`                      |
| `listarBoletos()`         | `GET /v1/boletos`  |                                                        | 200, `BoletoServidor[]`   | `readonly BoletoFormalizado[]` |
| `formalizarBoleto(nuevo)` | `POST /v1/boletos` | El `NuevoBoletoServidor`, en JSON, con `Content-Type: application/json` | 201, un `BoletoServidor`  | `BoletoFormalizado`            |

No manda ninguna cabecera de autenticación: la sesión la pone el servidor (ver
`ServicioBoletos`).

### Qué error sale de cada respuesta

Los tres métodos pasan por el mismo sitio, el método privado `pedir`, así que la regla es una
sola:

| Qué pasa                                                                   | Qué lanza                          | Mensaje                                              |
| -------------------------------------------------------------------------- | ---------------------------------- | ---------------------------------------------------- |
| `fetch` falla: no hay red, o se agota `tiempoMaximoPeticionMs`              | `ServicioBoletosNoDisponibleError` | «No se ha podido hablar con el servidor.», y en `cause` el error original |
| La respuesta es buena (`respuesta.ok`)                                     | Nada: se lee el JSON y se convierte |                                                     |
| No es buena y el cuerpo es un problema del contrato con un `codigo` de rechazo | `BoletoRechazadoError`             | El `detail` del problema; si no trae, su `title`     |
| No es buena y el `codigo` no es de rechazo (`JugadorNoEncontrado`…)          | `ServicioBoletosNoDisponibleError` | «El servidor ha respondido 422.» (el status que sea) |
| No es buena y el cuerpo no es JSON, no es un objeto, no trae `codigo` o no es un texto | `ServicioBoletosNoDisponibleError` | «El servidor ha respondido 502.» (el status que sea) |

**Se decide por el `codigo` del cuerpo, no por el status.** Un 404 o un 502 de un proxy, que
no traen un problema del contrato, nunca son un rechazo del boleto.

Los códigos que son rechazo (el conjunto `RECHAZOS`, los nueve de `CodigoRechazo`), con el
status con el que los manda hoy el backend. El status es informativo: el servicio no lo mira.

| `codigo`                  | Status del backend | Datos que acompañan (`DatosRechazo`)  |
| ------------------------- | ------------------ | ------------------------------------- |
| `PeticionNoValida`        | 400                |                                       |
| `JugadorNoPuedeApostar`   | 403                |                                       |
| `CuotaCambiada`           | 409                | `seleccionId` y `cuotaVigente`        |
| `MercadoNoAdmiteApuestas` | 409                |                                       |
| `SaldoInsuficiente`       | 409                |                                       |
| `BoletoNoValido`          | 422                |                                       |
| `SeleccionNoEncontrada`   | 422                |                                       |
| `SeleccionRepetida`       | 422                |                                       |
| `TodasLasSelecciones`     | 422                |                                       |

Los status salen de `backend/Apuestas/RestApi/src/Apuestas.RestApi/IApiBoletos.cs` y de la
descripción de `POST /v1/boletos` en el contrato. Qué datos acompañan a cada código, salvo
`CuotaCambiada` (que comprueba la prueba de integración), no está comprobado aquí: el
servicio copia `seleccionId`, `mercadoId` y `cuotaVigente` del problema cuando vienen, y los
que vienen a `null` o no vienen quedan en `undefined`.

### Los mappers: qué campo va a cuál

`aBoleto`, de `BoletoServidor` (`BoletoDto`) a `BoletoFormalizado`:

| Servidor          | Frontal         | Qué cambia                                                                 |
| ----------------- | --------------- | -------------------------------------------------------------------------- |
| `id`              | `id`            | Nada                                                                       |
| `tipo`            | `tipo`          | Nada                                                                       |
| `importe`         | `importe`       | Nada                                                                       |
| `cuotaTotal`      | `cuotaTotal`    | `?? null`: si no llega (unas simples no tienen), aquí es `null`            |
| `totalApostado`   | `totalApostado` | Nada                                                                       |
| `gananciaPosible` | `ganancia`      | **Cambia el nombre**                                                       |
| `formalizadoEn`   | `formalizadoEn` | **Texto → `Date`**: `new Date(b.formalizadoEn)`                            |
| `lineas[]`        | `lineas[]`      | Campo a campo: `seleccionId`, `mercadoId`, `eventoId`, `descripcion`, `evento`, `cuota` |
| `canalDeVenta`    | `canalDeVenta`  | `?? null`: un boleto de antes de que hubiera canal llega sin él, y aquí es `null` |

`aJugador`, de `JugadorServidor` (`JugadorDto`) a `Jugador`: `id`, `nombre`, `apellidos`,
`estado` y `saldo`, tal cual. Lo que el servidor añada y el frontal no conozca, no pasa.

`aNuevoBoletoServidor`, de `NuevoBoleto` a `NuevoBoletoServidor` (`NuevoBoletoDto`), el único
que va **del frontal al servidor**:

| Frontal        | Servidor       | Qué cambia                                                               |
| -------------- | -------------- | ------------------------------------------------------------------------ |
| `importe`      | `importe`      | Nada                                                                     |
| `lineas[]`     | `lineas[]`     | `seleccionId` y `cuota`                                                  |
| `canalDeVenta` | `canalDeVenta` | `?? null`: quien no lo informa lo manda como `null`, no lo omite         |

El canal de venta se copia con `?? null` **en los dos sentidos**. En el modelo del frontal
el campo es opcional, pero lo que sale de `aBoleto` lo lleva siempre: `"mobile"`, `"web"` o
`null`, nunca `undefined`.

## Cómo está hecho

| Fichero                              | Qué                                                                          |
| ------------------------------------ | ---------------------------------------------------------------------------- |
| `src/servicio-boletos-http.ts`       | `ServicioBoletosHttp`, el conjunto `RECHAZOS` y `leerProblema`               |
| `src/mappers.ts`                     | `aJugador`, `aBoleto` y `aNuevoBoletoServidor`                               |
| `src/index.ts`                       | `crearServicioBoletos` y la reexportación de la clase                        |
| `config/mocharc.cjs`                 | Mocha para las unitarias: reexporta la común                                 |
| `config/mocharc.integracion.cjs`     | Mocha para las de integración: `tests/integracion/**/*.test.ts`, 20 s por prueba, sin cobertura |
| `config/c8rc.json`                   | Qué se mide: `src/`, menos `src/index.ts`                                    |
| `config/tsconfig.build.json` · `config/tsconfig.cobertura.json` · `config/eslint.config.mjs` | Extienden lo común |

- **Un solo sitio que pide**, `pedir<T>(ruta, opciones)`: la dirección, el tiempo máximo y la
  traducción de errores se escriben una vez y valen para los tres métodos.
- **`fetch` es el global**, no se inyecta. La clase recibe solo la configuración. Las pruebas
  lo sustituyen con `sinon.stub(globalThis, "fetch")`. (El catálogo sí recibe sus
  colaboradores en un segundo parámetro.)
- **Los rechazos se deciden por una lista cerrada** (`RECHAZOS`), con los mismos nueve
  códigos que `CodigoRechazo`. Cualquier otro error (un 500, un 404 de un jugador que no
  existe) no es culpa del boleto: es que el servicio no está disponible. La lista está
  escrita dos veces, en la API como tipo y aquí como conjunto: el `Set<CodigoRechazo>` impide
  poner aquí uno que no esté allí, pero nada avisa si falta uno.
- **`leerProblema` no se fía de un error**: devuelve `null` si el cuerpo no es JSON, no es un
  objeto o no trae un `codigo` que sea un texto. Es lo que pasa con la página de error de un
  proxy.
- **De una respuesta buena sí se fía**: lo que llega tiene la forma del contrato, y se le
  pone el tipo con un `as` (hay un `eslint-disable` con su porqué en esa línea). No se valida
  en ejecución.
- **`{ cause }` en el error de red**: quien lo recoge sigue pudiendo ver qué pasó de verdad.
- **Mappers a mano, campo a campo**, y no `{ ...b }`: lo que el servidor añada no se cuela
  en el frontal, y si el contrato cambia un campo, el compilador marca la línea. Son
  funciones puras, con tipo de entrada generado y tipo de salida del frontal.
- **Nada de React**: `config/eslint.config.mjs` prohíbe importar `react`, `react-redux` y
  `@reduxjs/toolkit/query/react`. Lo comparten la web y la consola de Electron.

## Pruebas

| Tipo            | Dónde                                                  | Con qué                              | Contra qué                              |
| --------------- | ------------------------------------------------------ | ------------------------------------ | --------------------------------------- |
| **Unitarias**   | `tests/unitarias/servicio-boletos-http.test.ts`        | Mocha + Chai + Sinon; cobertura con c8, umbral 90 % | Un `fetch` sustituido: sin red |
| **Integración** | `tests/integracion/servicio-boletos-http.test.ts`      | Mocha + Chai                         | El backend de verdad, en `URL_BACKEND`  |

No tiene pruebas de sistema propias ni TCK. Lo recorren, además, las de sistema de la consola
(`app-consola`).

### Unitarias

Un solo doble, `fetch`, usado de dos maneras:

| Doble    | Qué hace                                                                          |
| -------- | --------------------------------------------------------------------------------- |
| **Stub** | `fetch` responde lo que la prueba le dice: un 200, un 422, un 502, un fallo de red |
| **Spy**  | El mismo `fetch`, mirado después: a qué dirección se llamó y con qué opciones      |

Se pone en `beforeEach` (`sinon.stub(globalThis, "fetch")`) y se quita en `afterEach`
(`sinon.restore()`). Las respuestas son `Response` de verdad, construidas en la prueba.

Lo que comprueban:

- **El jugador**: se pide a `/v1/jugador`, sin dos barras aunque `urlBase` acabe en una; lo
  que el frontal no conoce no pasa; la petición lleva un `AbortSignal`.
- **Los boletos**: la fecha sale como `Date`, `gananciaPosible` como `ganancia`; sin
  `cuotaTotal`, `null`; sin `canalDeVenta`, `null`.
- **Formalizar**: `POST`, la cabecera y el cuerpo exacto; sin canal, se manda
  `canalDeVenta: null`; un `CuotaCambiada` trae `seleccionId` y `cuotaVigente`; cada uno de
  los otros ocho códigos es un `BoletoRechazadoError` con ese código; sin `detail`, el mensaje
  es el `title`.
- **Cuando el servicio no está**: sin red, con la causa conservada; un código que no es del
  boleto; y cuatro cuerpos de error que no son un problema del contrato.

### Integración

El servicio, creado con la misma `crearServicioBoletos` que usa la aplicación, contra el
backend con sus datos de prueba. Sin dobles. Dicen lo que las unitarias no pueden: que lo
que este paquete cree que manda y recibe el servidor es lo que el servidor manda y recibe.

Cada prueba hace sus apuestas y compara con cómo estaba antes: no cuenta con que el jugador
tenga un saldo o unos boletos concretos. Para tener a qué apostar le pregunta al servidor
directamente (`GET /v1/eventos?estado=programado`) por un mercado abierto: el catálogo no es
de este paquete.

Lo que comprueban: el jugador de la sesión; que formalizar cobra, devuelve el boleto y este
pasa a ser el primero de la lista; que sin canal informado el servidor devuelve `null`; que
el canal `"web"` se guarda y vuelve al listar; que una cuota que no es la de ahora se rechaza
con `CuotaCambiada` y su `cuotaVigente`, sin cobrar; que una selección que no existe es
`SeleccionNoEncontrada`; y que más importe que saldo se rechaza.

**Escriben en el backend**: cada pasada deja boletos y gasta saldo del jugador de prueba.
Y necesitan las cuotas quietas: con el simulador moviéndolas, la que se acaba de leer puede
no ser ya la vigente. Por eso en Docker el backend se levanta con `SIMULADOR_ACTIVO=false`.

### Cómo se lanzan

```bash
# Desde proyecto/
npm test -w @apuestas-deportivas/boleto-servicios-impl              # las unitarias, con tsx
npm run cobertura -w @apuestas-deportivas/boleto-servicios-impl     # las unitarias compiladas por tsc, con c8
npm run verify -w @apuestas-deportivas/boleto-servicios-impl        # tipos, lint, formato y cobertura
npm run integracion -w @apuestas-deportivas/boleto-servicios-impl   # contra el backend
```

`integracion` **no va en `verify`**: necesita el backend arrancado. Sin `URL_BACKEND`, va a
`http://localhost:5080`, que es donde lo deja `docker compose up -d` desde `proyecto/`. Para
otro:

```bash
URL_BACKEND=https://… npm run integracion -w @apuestas-deportivas/boleto-servicios-impl             # bash, zsh
$env:URL_BACKEND="https://…"; npm run integracion -w @apuestas-deportivas/boleto-servicios-impl     # PowerShell
```

En Docker, desde `proyecto/`:

```bash
frontal/fases/probar-unitarias.sh --tag=@boleto-servicios-impl      # su verify, en la imagen de pruebas
frontal/fases/probar-integracion.sh --tag=@boleto-servicios-impl    # npm run integracion, con backend y base de datos propios
frontal/fases/probar-sistema.sh --tag=@boleto-servicios-impl        # npm run sistema de app-consola
```

- `probar-unitarias.sh` no necesita nada al lado.
- `probar-integracion.sh` levanta el backend y su base de datos en un proyecto de compose
  aparte (`apuestas-pruebas-frontal`), sin puertos publicados y con el simulador parado, y lo
  tira al acabar. Necesita la imagen del backend: `backend/fases/empaquetar.sh`. En
  `frontal/docker/pruebas.sh`, la fila de `INTEGRACIONES` es
  `boleto-servicios-impl boleto-servicios-api api-modelos-servidor`: la etiqueta de
  cualquiera de los tres lanza estas pruebas.
- `probar-sistema.sh` pasa las de la consola, porque este paquete está en su fila de
  `SISTEMAS`.
- Sin `--tag`, cada fase lo pasa todo.

`src/index.ts` queda fuera de la cobertura (`config/c8rc.json`): solo crea y reexporta.

## Trabajar con él

Se instala desde la raíz del proyecto, una vez para todos los paquetes (ver
[_El frontal y los contratos_](../../../README.md#el-frontal-y-los-contratos-npm-workspaces)):

```bash
# En proyecto/
npm ci                                                              # o npm install
npm run build -w @apuestas-deportivas/api-modelos-servidor          # sus dos vecinos, antes
npm run build -w @apuestas-deportivas/boleto-servicios-api
npm run build -w @apuestas-deportivas/boleto-servicios-impl         # este, a dist/
npm run verify -w @apuestas-deportivas/boleto-servicios-impl
npm run format -w @apuestas-deportivas/boleto-servicios-impl
```

O `npm run build` en `proyecto/`, que los construye todos en orden. Dentro de esta carpeta,
los mismos scripts sin `-w`.

| Script         | Qué hace                                                                          |
| -------------- | --------------------------------------------------------------------------------- |
| `build`        | `tsc -p config/tsconfig.build.json`: `src/` a `dist/`                             |
| `tipos`        | `tsc --noEmit`, de `src/` y de `tests/`                                           |
| `lint`         | ESLint con `config/eslint.config.mjs`                                             |
| `format`       | Prettier, escribiendo                                                             |
| `format:check` | Prettier, solo comprobando                                                        |
| `test`         | Las unitarias (Mocha con tsx)                                                     |
| `cobertura`    | `configuracion-frontal cobertura`: las unitarias sobre lo compilado por tsc, con c8. Informe en `artifacts/cobertura` |
| `integracion`  | Mocha con `config/mocharc.integracion.cjs`, contra `URL_BACKEND`                  |
| `verify`       | `tipos`, `lint`, `format:check` y `cobertura`: lo que tiene que pasar antes de subir |
| `sonar`        | `configuracion-frontal sonar`: análisis en SonarQube, después de `cobertura`. El token, en `SONAR_TOKEN` |

**Por qué hay que construir los vecinos antes, y este después de tocarlo.** Cada paquete usa
de los demás lo construido: el `exports` de su `package.json` apunta a `dist/`, que no está
en el repositorio. Así que:

- Sin el `dist/` de `api-modelos-servidor` y de `boleto-servicios-api`, aquí no compila
  nada, ni pasan los tipos ni las pruebas.
- Si se cambia un modelo en uno de ellos y no se reconstruye, este sigue viendo el viejo.
- Y `app-web` y `app-consola` no ven un cambio de aquí hasta que se hace
  `npm run build -w @apuestas-deportivas/boleto-servicios-impl`.

Las dependencias propias van por versión (`0.0.0`), y con los workspaces npm las enlaza a
sus carpetas, sin registro.

## Lo que todavía no hay

- **Nadie informa el canal de venta.** Los mappers lo llevan y lo traen, y las pruebas lo
  comprueban contra el backend. Pero quien llama, `boleto-estado`, formaliza sin él, así que
  hoy desde las dos aplicaciones lo que sale siempre es `canalDeVenta: null`. Y lo que
  vuelve en `BoletoFormalizado` no lo lee nadie.
- **Una respuesta buena que no es JSON no se traduce.** `respuesta.json()` se llama fuera
  del `try`: si un 200 trae otra cosa, o la conexión se corta mientras se lee el cuerpo, sale
  el error de la plataforma y no `ServicioBoletosNoDisponibleError`, que es lo que promete la
  interfaz. Ninguna prueba lo cubre.
- **Validar lo que llega.** De una respuesta buena se fía (`as T`). Una fecha mal escrita
  daría un `Date` inválido sin que nadie proteste.
- **Comprobar la configuración** al crear el servicio, como hace el del catálogo.
- **Reintentos y cancelación.** No reintenta, y quien llama no puede cancelar una petición.
- **Colaboradores inyectables.** `fetch` es el global; no hay un segundo parámetro para
  pasar otro, ni un registrador.
- **Un backend fake y un TCK**, como los del catálogo
  ([`CatalogoBackendFake`](../CatalogoBackendFake/README.md),
  [`CatalogoServiciosApiPruebas`](../CatalogoServiciosApiPruebas/README.md)). Entre las
  unitarias, con `fetch` sustituido, y las de integración, con el backend entero, no hay nada
  en medio.
- **La prueba de saldo no mira el código.** La de integración «más importe del que tiene el
  jugador» comprueba que es un `BoletoRechazadoError`, no que sea `SaldoInsuficiente`.
