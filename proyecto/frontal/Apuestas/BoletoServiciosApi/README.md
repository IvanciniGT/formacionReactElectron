# BoletoServiciosApi

`@apuestas-deportivas/boleto-servicios-api`

**Lo único que un frontal sabe de formalizar boletos**: la interfaz `ServicioBoletos`, los
modelos con los que habla y los errores que puede lanzar. Sin implementación: quién la pone
(`fetch`, un doble de prueba) lo decide quien la inyecta.

```ts
import {
  BoletoRechazadoError,
  type ServicioBoletos,
} from "@apuestas-deportivas/boleto-servicios-api";

async function apostar(servicio: ServicioBoletos) {
  try {
    const boleto = await servicio.formalizarBoleto({
      importe: 10,
      lineas: [{ seleccionId: "…", cuota: 1.85 }],
    });
    boleto.formalizadoEn; // un Date
  } catch (error) {
    if (error instanceof BoletoRechazadoError) error.codigo; // "CuotaCambiada", …
  }
}
```

Qué **no** es:

- No habla con ningún servidor. Eso es
  [`boleto-servicios-impl`](../BoletoServiciosImpl/README.md).
- No son los modelos del servidor. Esos son los de
  [`api-modelos-servidor`](../BoletoModelosServidor/README.md), generados del contrato. Los
  de aquí están escritos a mano y pensados para quien pinta: las fechas son `Date`, y lo que
  el servidor llama `gananciaPosible` aquí es `ganancia`.
- No es el estado del boleto. Las líneas a medio elegir, las cuentas y la regla de «nunca
  todas» están en [`boleto-estado`](../BoletoEstado/README.md), que usa este paquete.
- No sabe nada de React ni de Redux.

Carpeta `proyecto/frontal/Apuestas/BoletoServiciosApi`; aquí carpeta y paquete se llaman
igual.

## Dónde encaja

```mermaid
flowchart TD
  api["boleto-servicios-api<br/>(este paquete)"]
  impl["boleto-servicios-impl<br/>lo implementa, con fetch"]
  estado["boleto-estado<br/>lo recibe en crearModuloBoleto(servicio)"]
  resguardos["resguardos-estado"]
  web["app-web"]
  consola["app-consola"]
  config["configuracion-frontal"]

  impl -- dependencies --> api
  estado -- dependencies --> api
  web -- dependencies --> api
  consola -- dependencies --> api
  resguardos -. devDependencies .-> api
  api -. devDependencies .-> config
```

- **De quién depende**: de nadie en ejecución (`dependencies` está vacío). En desarrollo, de
  [`configuracion-frontal`](../../Comun/Configuracion/README.md). **No** depende de
  `api-modelos-servidor`: los modelos del frontal no saben cómo son los del servidor.
- **Quién depende de él**:
  - [`boleto-servicios-impl`](../BoletoServiciosImpl/README.md) implementa la interfaz.
  - [`boleto-estado`](../BoletoEstado/README.md) la recibe: sus efectos llaman a
    `obtenerJugador`, `listarBoletos` y `formalizarBoleto`, y distinguen
    `BoletoRechazadoError` de lo demás.
  - [`app-web`](../AppWeb/README.md) y [`app-consola`](../AppConsola/README.md) la usan para
    tipar su configuración (`ConfiguracionServicioBoletos`) y los servicios que inyectan en
    el store.
  - `resguardos-estado` lo tiene solo en `devDependencies`, para sus pruebas.

## Lo que ofrece

`src/index.ts` exporta tres ficheros. De `modelos.ts` y `servicio-boletos.ts`, **solo
tipos** (`export type *`). De `errores.ts`, también las clases, que existen en ejecución
porque se usan con `instanceof`.

### El servicio (`src/servicio-boletos.ts`)

```ts
interface ServicioBoletos {
  obtenerJugador(): Promise<Jugador>;
  listarBoletos(): Promise<readonly BoletoFormalizado[]>;
  formalizarBoleto(nuevo: NuevoBoleto): Promise<BoletoFormalizado>;
}
```

| Método             | Qué hace                                                                                   | Qué puede lanzar                                           |
| ------------------ | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| `obtenerJugador`   | Quién es el jugador y cuánto saldo tiene                                                   | `ServicioBoletosNoDisponibleError`                         |
| `listarBoletos`    | Los boletos del jugador, el último el primero                                              | `ServicioBoletosNoDisponibleError`                         |
| `formalizarBoleto` | Comprueba que todo se puede apostar a la cuota que el jugador vio, le cobra y guarda el boleto | `BoletoRechazadoError`, `ServicioBoletosNoDisponibleError` |

**De quién son los boletos no se dice**: es el jugador que tiene la sesión. Hoy la sesión es
de prueba (siempre el mismo jugador) y la pone el servidor; el día que haya inicio de sesión,
la interfaz no cambia.

Y la configuración y la fábrica, también como tipos:

| Tipo                           | Qué es                                                                       |
| ------------------------------ | ---------------------------------------------------------------------------- |
| `ConfiguracionServicioBoletos` | `urlBase: string` y `tiempoMaximoPeticionMs: number`, los dos `readonly`     |
| `CrearServicioBoletos`         | `(configuracion: ConfiguracionServicioBoletos) => ServicioBoletos`           |

Como en el catálogo, **ninguna librería decide los valores**: los pone la aplicación
(`AppWeb/src/configuracion.ts`). La implementación exporta una `crearServicioBoletos` con la
forma de `CrearServicioBoletos`.

### Los modelos (`src/modelos.ts`)

Todos `readonly`.

| Tipo                | Qué es                                                                             |
| ------------------- | ---------------------------------------------------------------------------------- |
| `Jugador`           | `id`, `nombre`, `apellidos`, `estado` (`EstadoJugador`) y `saldo`                  |
| `EstadoJugador`     | `"pendienteVerificacion" \| "activo" \| "bloqueado"`                               |
| `NuevoBoleto`       | Lo que se manda para formalizar: `importe`, `lineas` y, opcional, `canalDeVenta`   |
| `LineaNueva`        | `seleccionId` y `cuota`                                                            |
| `CanalDeVenta`      | `"mobile" \| "web"`: por dónde se vende el boleto                                  |
| `BoletoFormalizado` | Lo que devuelve el servicio. Ver abajo                                             |
| `LineaFormalizada`  | `seleccionId`, `mercadoId`, `eventoId`, `descripcion`, `evento` y `cuota`          |
| `TipoApuesta`       | `"combinada" \| "simples"`                                                         |

`BoletoFormalizado`:

| Campo           | Tipo                           | Nota                                                          |
| --------------- | ------------------------------ | ------------------------------------------------------------- |
| `id`            | `string`                       |                                                               |
| `tipo`          | `TipoApuesta`                  |                                                               |
| `importe`       | `number`                       |                                                               |
| `cuotaTotal`    | `number \| null`               | Solo en una combinada                                         |
| `totalApostado` | `number`                       |                                                               |
| `ganancia`      | `number`                       | Lo que el servidor llama `gananciaPosible`                    |
| `formalizadoEn` | `Date`                         | En el servidor, un texto                                      |
| `lineas`        | `readonly LineaFormalizada[]`  |                                                               |
| `canalDeVenta?` | `CanalDeVenta \| null`         | Opcional: los boletos de antes de que existiera no lo traen   |

**La cuota va en cada `LineaNueva` a propósito**: es la que el jugador vio. Así el servidor
puede decir «ya no es esa» (`CuotaCambiada`) en vez de apostar a otra sin avisar.

**El canal de venta** (`canalDeVenta`) es opcional en `NuevoBoleto` y en `BoletoFormalizado`,
como en el contrato: quien no lo informa sigue pudiendo formalizar. Admite `"mobile"`,
`"web"`, `null` o no ponerlo.

### Los errores (`src/errores.ts`)

Dos familias: el boleto no se puede formalizar (y el motivo dice si tiene arreglo), o el
servicio no responde (y reintentar puede servir).

| Clase                              | Cuándo                                                              | Qué lleva                                              |
| ---------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------ |
| `BoletoRechazadoError`             | El servidor ha dicho que ese boleto no                              | `codigo: CodigoRechazo`, `message` y `datos: DatosRechazo` |
| `ServicioBoletosNoDisponibleError` | No responde, tarda más de lo configurado o falla por su cuenta      | `message` y, si la hay, `cause`                        |

Las dos ponen su `name` (`"BoletoRechazadoError"`, `"ServicioBoletosNoDisponibleError"`).

`CodigoRechazo`, los nueve códigos del contrato:

| Código                    | ¿Tiene arreglo por parte del jugador? |
| ------------------------- | ------------------------------------- |
| `CuotaCambiada`           | Sí: aceptar la cuota nueva            |
| `SaldoInsuficiente`       | Sí: bajar el importe                  |
| `MercadoNoAdmiteApuestas` | Sí: quitar esa selección              |
| `JugadorNoPuedeApostar`   | No                                    |
| `SeleccionNoEncontrada`   | No                                    |
| `SeleccionRepetida`       | No                                    |
| `TodasLasSelecciones`     | No                                    |
| `BoletoNoValido`          | No                                    |
| `PeticionNoValida`        | No                                    |

`DatosRechazo`, todos opcionales: `seleccionId`, `mercadoId` y `cuotaVigente` (con
`CuotaCambiada`, la cuota que hay ahora). `boleto-estado` usa `seleccionId` y `cuotaVigente`
para dejarle al jugador el boleto con la cuota nueva.

## Cómo está hecho

| Fichero                    | Qué                                                                   |
| -------------------------- | --------------------------------------------------------------------- |
| `src/modelos.ts`           | Los modelos del frontal                                               |
| `src/errores.ts`           | `CodigoRechazo`, `DatosRechazo` y las dos clases de error             |
| `src/servicio-boletos.ts`  | `ServicioBoletos`, `ConfiguracionServicioBoletos`, `CrearServicioBoletos` |
| `src/index.ts`             | Tres líneas: reexporta lo anterior                                    |
| `config/`                  | `tsconfig.build.json` y `eslint.config.mjs`, que extienden lo común   |

- **Interfaz y no clase.** Quien usa el servicio (`boleto-estado`) depende de esto y no de
  `fetch`: en sus pruebas le pasa un doble, y la aplicación, el de verdad.
- **Modelos propios y no los generados.** Si el frontal usara `BoletoDto` tal cual, cada
  cambio del API llegaría hasta los componentes. Con modelos propios, el cambio se queda en
  los mappers de `boleto-servicios-impl`.
- **Los errores son clases** para poder hacer `instanceof`, y por eso este paquete, que casi
  todo es tipos, sí tiene algo en `dist/index.js`.
- **El motivo del rechazo es un `codigo` cerrado**, no un texto: `boleto-estado` decide con
  un `switch` qué decirle al jugador (`avisoDeRechazo`, en `BoletoEstado/src/efectos.ts`).
- **Los opcionales de `DatosRechazo` llevan `| undefined`** porque la base de TypeScript del
  frontal tiene `exactOptionalPropertyTypes`: sin él no se podría pasar un `undefined`
  explícito, que es lo que hace la implementación.
- **Nada de React**: `config/eslint.config.mjs` prohíbe importar `react`, `react-redux` y
  `@reduxjs/toolkit/query/react`. Lo comparten la web y la consola de Electron.

## Pruebas

**No tiene.** No hay carpeta `tests/` ni scripts `test` o `cobertura`. Su `verify` es
`npm run tipos && npm run lint && npm run format:check`.

Lo que lo ejercita:

- Las **unitarias de [`boleto-servicios-impl`](../BoletoServiciosImpl/README.md)**
  comprueban que de cada respuesta sale el error de aquí que toca, con su `codigo` y sus
  `datos`.
- Las **unitarias de [`boleto-estado`](../BoletoEstado/README.md)**
  (`tests/unitarias/efectos-servicio.test.ts`) sustituyen `ServicioBoletos` por dobles
  (dummy, stub y spy) y le hacen lanzar los dos errores.
- Las de **integración de `boleto-servicios-impl`**, contra el backend de verdad.

```bash
# Desde proyecto/
npm run verify -w @apuestas-deportivas/boleto-servicios-api    # tipos, lint y formato

# En Docker, desde proyecto/
frontal/fases/probar-unitarias.sh --tag=@boleto-servicios-api      # su verify, en la imagen de pruebas
frontal/fases/probar-integracion.sh --tag=@boleto-servicios-api    # npm run integracion de boleto-servicios-impl
frontal/fases/probar-sistema.sh --tag=@boleto-servicios-api        # npm run sistema de app-consola
```

Las dos últimas funcionan porque este paquete está en la fila de `boleto-servicios-impl` de
la tabla `INTEGRACIONES` y en la de `app-consola` de `SISTEMAS`
(`frontal/docker/pruebas.sh`): un cambio aquí puede romper a los dos. Necesitan la imagen
del backend (`backend/fases/empaquetar.sh`).

## Trabajar con él

Se instala desde la raíz del proyecto, una vez para todos los paquetes (ver
[_El frontal y los contratos_](../../../README.md#el-frontal-y-los-contratos-npm-workspaces)):

```bash
# En proyecto/
npm ci                                                         # o npm install
npm run build -w @apuestas-deportivas/boleto-servicios-api     # compila a dist/
npm run verify -w @apuestas-deportivas/boleto-servicios-api
npm run format -w @apuestas-deportivas/boleto-servicios-api
```

O dentro de esta carpeta, sin `-w`.

| Script         | Qué hace                                                                |
| -------------- | ----------------------------------------------------------------------- |
| `build`        | `tsc -p config/tsconfig.build.json`: `src/` a `dist/`, con sus `.d.ts`  |
| `tipos`        | `tsc --noEmit`                                                          |
| `lint`         | ESLint con `config/eslint.config.mjs`                                   |
| `format`       | Prettier, escribiendo                                                   |
| `format:check` | Prettier, solo comprobando                                              |
| `verify`       | `tipos`, `lint` y `format:check`: lo que tiene que pasar antes de subir |

No necesita construido ningún vecino: no depende de ninguno.

**Hay que reconstruirlo para que los demás vean un cambio.** `boleto-servicios-impl`,
`boleto-estado` y las dos aplicaciones no leen `src/`: leen `dist/`, que es lo que dice
`exports` en `package.json`. Después de tocar un modelo:

```bash
npm run build -w @apuestas-deportivas/boleto-servicios-api
npm run build -w @apuestas-deportivas/boleto-servicios-impl
npm run build -w @apuestas-deportivas/boleto-estado
```

O `npm run build` en `proyecto/`, que los construye todos en el orden de la lista de
workspaces.

## Lo que todavía no hay

- **Nadie usa el canal de venta.** El tipo `CanalDeVenta` y el campo están aquí, y los
  mappers de `boleto-servicios-impl` lo llevan y lo traen. Pero `boleto-estado` formaliza
  sin él (su efecto de `validarBoleto` manda solo `importe` y `lineas`) y, al convertir un
  boleto del servidor en una apuesta guardada (`apuestaDeServidor`), no lo copia. Ni
  `app-web` ni `app-consola` dicen por qué canal venden, y ningún componente lo pinta.
- **Detector de divergencias.** El catálogo tiene uno
  (`CatalogoServiciosApi/scripts/divergencias`, `npm run divergencias`) que avisa de en qué
  no coinciden los modelos del frontal con los del servidor. El boleto no: si el contrato
  añade un campo y nadie toca `modelos.ts`, no avisa nadie. Con el canal de venta hubo que
  acordarse a mano.
- **Pruebas propias.** Ver arriba. En `config/` hay `mocharc.cjs`, `c8rc.json` y
  `tsconfig.cobertura.json`, y en `devDependencies` están `mocha`, `chai`, `c8` y `tsx`, pero
  no hay ni pruebas ni script que los use.
- **Un TCK.** El catálogo tiene un paquete con las pruebas que debe pasar cualquier
  implementación de su servicio (`CatalogoServiciosApiPruebas`). El de boletos no.
- **Comprobar la configuración.** El catálogo exporta `comprobarConfiguracion` y
  `ConfiguracionNoValidaError`; aquí `ConfiguracionServicioBoletos` es solo un tipo, y una
  `urlBase` vacía o un tiempo negativo no los rechaza nadie.
- **Límites e invariantes** (importe mínimo, número máximo de líneas): el catálogo tiene
  `LIMITES`; aquí no hay nada parecido.
- **Sesión.** No hay con qué decir quién es el jugador: lo decide el servidor.
- **Análisis en SonarQube**: no tiene script `sonar`.
