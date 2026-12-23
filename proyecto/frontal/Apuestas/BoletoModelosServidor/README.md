# BoletoModelosServidor

`@apuestas-deportivas/api-modelos-servidor`

**Lo que manda y recibe el backend por su API REST**, como tipos de TypeScript. Todo sale
del contrato OpenAPI que el propio backend produce al compilar
(`contratos/Apuestas/Api/openapi.json`): aquí no se escribe ningún modelo a mano.

**Ojo con el nombre.** La carpeta se llama `BoletoModelosServidor` y el paquete npm
`api-modelos-servidor`, sin «boleto». Detrás de `-w` va siempre el nombre npm:
`-w @apuestas-deportivas/api-modelos-servidor`. Y en Docker, la etiqueta es
`--tag=@api-modelos-servidor`. El nombre npm es el que dice la verdad: el contrato del que
se genera es el del API entero (boletos, jugador **y** catálogo), aunque hoy solo se le dé
nombre a lo del boleto y el jugador.

Qué **no** es:

- No son los modelos del frontal. Esos están en
  [BoletoServiciosApi](../BoletoServiciosApi/README.md), y son otros: allí una fecha es un
  `Date`; aquí, el texto que viaja.
- No tiene código que se ejecute: solo tipos (`src/index.ts` solo tiene `export type`).
- No son los modelos del servidor del catálogo que usa el frontal. Esos siguen saliendo de
  `contratos/Apuestas/Catalogo` (escrito a mano, con el hub) y están en
  [CatalogoModelosServidor](../CatalogoModelosServidor/README.md).

**Ni el estado, ni los componentes, ni las aplicaciones lo usan nunca.** Solo quien habla
con el servidor.

## Dónde encaja

```mermaid
flowchart TD
  backend["backend<br/>Apuestas.Servidor (al compilar)"]
  contrato["contratos/Apuestas/Api/openapi.json"]
  modelos["api-modelos-servidor<br/>(esta carpeta: BoletoModelosServidor)"]
  impl["boleto-servicios-impl"]
  config["configuracion-frontal"]

  backend -- genera --> contrato
  contrato -- "npm run generar" --> modelos
  impl -- dependencies --> modelos
  modelos -. devDependencies .-> config
```

- **De quién depende**: de ningún paquete en ejecución (`dependencies` está vacío). Para
  desarrollo, de [`configuracion-frontal`](../../Comun/Configuracion/README.md) y de
  `openapi-typescript`. El contrato no es un paquete npm: se lee por su ruta,
  `../../../contratos/Apuestas/Api/openapi.json`.
- **Quién depende de él**: solo
  [`boleto-servicios-impl`](../BoletoServiciosImpl/README.md), que es donde están los
  mappers. Es el único sitio donde se conocen los modelos del servidor y los del frontal.

## Lo que ofrece

```ts
import type {
  BoletoServidor, // lo que trae GET /v1/boletos y devuelve POST /v1/boletos
  NuevoBoletoServidor, // lo que se manda en POST /v1/boletos
} from "@apuestas-deportivas/api-modelos-servidor";
```

`src/index.ts` exporta cinco alias, y nada más. Todos son `export type`:

| Alias                 | Esquema del contrato | Qué es                                                              |
| --------------------- | -------------------- | ------------------------------------------------------------------- |
| `JugadorServidor`     | `JugadorDto`         | Lo que responde `GET /v1/jugador`                                   |
| `BoletoServidor`      | `BoletoDto`          | Un boleto formalizado                                               |
| `LineaBoletoServidor` | `LineaBoletoDto`     | Una línea de un boleto formalizado                                  |
| `NuevoBoletoServidor` | `NuevoBoletoDto`     | El cuerpo de `POST /v1/boletos`                                     |
| `ProblemaServidor`    | `ProblemaDto`        | El cuerpo de un error del API: `codigo`, `title`, `detail` y datos |

- **Todo termina en `Servidor`**, para que no se confunda con el modelo del frontal que se
  parece y no es lo mismo (`BoletoServidor` y `BoletoFormalizado`).
- **Todo es `readonly`**: se genera con `--immutable`. Lo que manda el servidor no se
  modifica; se convierte.

Lo que **no** se exporta: `paths`, `operations` y `components`, que están en
`src/generado/contrato.ts` pero no salen por `index.ts`; ni los esquemas sin alias
(`NuevaLineaDto`, `CanalDeVenta`, `TipoApuesta`, `EstadoJugador`, `ErrorDeCampoDto`, y todos
los del catálogo: `EventoResumenDto`, `MercadoDto`…). Se llega a ellos a través de los
alias: `NuevoBoletoServidor["lineas"]`, `BoletoServidor["canalDeVenta"]`.

### Los modelos, campo a campo

Tal como están hoy en el contrato. Si cambian allí, cambian aquí al regenerar.

`BoletoServidor` (`BoletoDto`):

| Campo             | Tipo generado                    | Nota                                          |
| ----------------- | -------------------------------- | --------------------------------------------- |
| `id`              | `string`                         | uuid                                          |
| `tipo`            | `"combinada" \| "simples"`       | `TipoApuesta`                                 |
| `importe`         | `number`                         |                                               |
| `cuotaTotal`      | `null \| number`                 | Obligatorio en el contrato, pero puede ser `null` |
| `totalApostado`   | `number`                         |                                               |
| `gananciaPosible` | `number`                         | En el frontal se llama `ganancia`             |
| `formalizadoEn`   | `string`                         | date-time: un texto. En el frontal, `Date`    |
| `lineas`          | `readonly LineaBoletoServidor[]` |                                               |
| `canalDeVenta?`   | `null \| CanalDeVenta`           | Opcional                                      |

`LineaBoletoServidor` (`LineaBoletoDto`): `seleccionId`, `mercadoId`, `eventoId` (uuid, como
`string`), `descripcion`, `evento` (`string`) y `cuota` (`number`).

`NuevoBoletoServidor` (`NuevoBoletoDto`): `importe` (`number`), `lineas` (lista de
`NuevaLineaDto`: `seleccionId` y `cuota`) y `canalDeVenta?` (`null | CanalDeVenta`, opcional).

`JugadorServidor` (`JugadorDto`): `id`, `nombre`, `apellidos`, `estado`
(`"pendienteVerificacion" | "activo" | "bloqueado"`) y `saldo`.

`ProblemaServidor` (`ProblemaDto`): `type`, `title`, `status` y `codigo`, obligatorios; y
opcionales, que además pueden venir a `null`: `detail`, `parametro`, `eventoId`, `mercadoId`,
`seleccionId`, `cuotaVigente` y `errores`.

### El canal de venta

El esquema `CanalDeVenta` del contrato es un enumerado con `mobile` y `web`. El generador lo
deja en `"mobile" | "web" | null` (el contrato incluye `null` entre sus valores), y el campo
`canalDeVenta` es **opcional** en `NuevoBoletoDto` y en `BoletoDto`: un cliente que no lo
manda sigue pudiendo formalizar, y un boleto de antes de que existiera no lo trae.

## Cómo está hecho

| Fichero                    | Qué                                                                                   |
| -------------------------- | ------------------------------------------------------------------------------------- |
| `src/generado/contrato.ts` | Lo que escribe `openapi-typescript`: `paths`, `components`, `operations`. **No se edita** |
| `src/index.ts`             | Los cinco alias con nombre propio. Lo único escrito a mano                            |
| `config/`                  | `tsconfig.build.json` y `eslint.config.mjs`: una línea cada uno, extienden lo común   |

### `src/generado/contrato.ts` no se edita: se regenera

El fichero lo dice en su cabecera («Do not make direct changes to the file»). Un cambio a
mano dura hasta la siguiente construcción, que lo pisa. Si un tipo está mal, lo que está mal
es el contrato, y el contrato es del backend.

Cómo se regenera, desde `proyecto/`:

```bash
npm run build -w @apuestas-deportivas/api-modelos-servidor
```

`build` tiene un `prebuild`, que npm lanza solo antes, y que es `npm run generar`:

```
openapi-typescript ../../../contratos/Apuestas/Api/openapi.json --immutable -o src/generado/contrato.ts
prettier --write src/generado/contrato.ts
```

Después, `tsc -p config/tsconfig.build.json` lo compila a `dist/`. También regeneran
`npm run generar` (solo eso), `npm run tipos` y, por tanto, `npm run verify`.

El camino entero de un cambio en el API:

1. Se cambia el backend y se compila. `Apuestas.Servidor.csproj` tiene
   `OpenApiGenerateDocuments` a `true` y escribe `contratos/Apuestas/Api/openapi.json`.
2. `npm run build -w @apuestas-deportivas/api-modelos-servidor` regenera `contrato.ts` y
   reconstruye `dist/`.
3. `npm run build -w @apuestas-deportivas/boleto-servicios-impl`: si el cambio rompe algo,
   el compilador marca la línea del mapper.

### Decisiones

- **`contrato.ts` está en git**, y también `openapi.json`. El `.gitignore` de este paquete
  solo deja fuera `node_modules/`, `dist/` y `artifacts/`. (En el catálogo es al revés:
  `src/generado/` no se sube.) Consecuencia práctica: después de regenerar, `git diff` enseña
  exactamente qué ha cambiado en el API.
- **En las imágenes de Docker el contrato no se vuelve a generar.** `backend/docker/codigo.Dockerfile`
  compila con `-p:OpenApiGenerateDocuments=false`, y `frontal/docker/codigo.Dockerfile` copia
  `contratos/` tal cual: se usa el `openapi.json` que haya en el repositorio. Si el backend
  cambia y no se sube el contrato regenerado, el frontal de la imagen se construye contra el
  viejo.
- **Alias con nombre y no `components["schemas"]["BoletoDto"]` por todas partes**: los
  mappers leen mejor, y si el backend renombra un esquema se cambia en un sitio.
- **Prettier pasa por el fichero generado** dentro de `generar`, para que `format:check` no
  falle por un fichero que nadie ha escrito.
- **Nada de React**: `config/eslint.config.mjs` prohíbe importar `react`, `react-redux` y
  `@reduxjs/toolkit/query/react`. Lo comparten la web y la consola de Electron.

## Pruebas

**No tiene.** No hay carpeta `tests/` ni scripts `test` o `cobertura`, y su `verify` es
`npm run tipos && npm run lint && npm run format:check`. No hay lógica que probar: son tipos.

Lo que lo ejercita:

- **El compilador**, al construir [`boleto-servicios-impl`](../BoletoServiciosImpl/README.md):
  los mappers tienen como tipo de entrada o de salida estos alias.
- **Las pruebas unitarias de `boleto-servicios-impl`**, cuyo boleto de ejemplo está tipado
  como `BoletoServidor`.
- **Las de integración de `boleto-servicios-impl`**, contra el backend de verdad: son las
  que dicen si el servidor manda lo que el contrato dice que manda.

```bash
# Desde proyecto/
npm run verify -w @apuestas-deportivas/api-modelos-servidor   # regenera, tipos, lint y formato

# En Docker, desde proyecto/
frontal/fases/probar-unitarias.sh --tag=@api-modelos-servidor      # su verify, dentro de la imagen de pruebas
frontal/fases/probar-integracion.sh --tag=@api-modelos-servidor    # las de boleto-servicios-impl, que lo integran
```

La segunda funciona porque en `frontal/docker/pruebas.sh` la tabla `INTEGRACIONES` tiene la
fila `boleto-servicios-impl boleto-servicios-api api-modelos-servidor`: la etiqueta de
cualquiera de los tres lanza `npm run integracion` del primero. Necesita la imagen del
backend (`backend/fases/empaquetar.sh`). En `SISTEMAS` este paquete no aparece:
`probar-sistema.sh --tag=@api-modelos-servidor` no pasa nada.

## Trabajar con él

Se instala desde la raíz del proyecto, una vez para todos los paquetes (ver
[_El frontal y los contratos_](../../../README.md#el-frontal-y-los-contratos-npm-workspaces)):

```bash
# En proyecto/
npm ci                                                        # o npm install
npm run build -w @apuestas-deportivas/api-modelos-servidor    # genera y compila a dist/
npm run verify -w @apuestas-deportivas/api-modelos-servidor
npm run format -w @apuestas-deportivas/api-modelos-servidor
```

O dentro de esta carpeta, sin `-w`: `npm` sube a buscar los workspaces.

| Script         | Qué hace                                                               |
| -------------- | ---------------------------------------------------------------------- |
| `generar`      | `src/generado/contrato.ts` desde el contrato, y le pasa Prettier       |
| `build`        | Genera (`prebuild`) y compila a `dist/`                                |
| `tipos`        | Genera y comprueba los tipos, sin escribir nada más (`tsc --noEmit`)   |
| `lint`         | ESLint con `config/eslint.config.mjs`                                  |
| `format`       | Prettier, escribiendo                                                  |
| `format:check` | Prettier, solo comprobando                                             |
| `verify`       | `tipos`, `lint` y `format:check`: lo que tiene que pasar antes de subir |

**Hay que reconstruirlo para que `boleto-servicios-impl` lo vea.** Quien lo usa no lee
`src/`: lee `dist/index.d.ts`, que es lo que dice `exports` en `package.json`. Regenerar
`contrato.ts` sin compilar no cambia nada para el vecino. `npm run build` en `proyecto/` los
construye todos en el orden de la lista de workspaces, donde este va justo antes de
`BoletoServiciosApi` y `BoletoServiciosImpl`.

## Lo que todavía no hay

- **Pruebas propias.** Ver arriba. En `config/` hay `mocharc.cjs`, `c8rc.json` y
  `tsconfig.cobertura.json`, y en `devDependencies` están `mocha`, `chai`, `c8` y `tsx`, pero
  no hay ni pruebas ni script que los use.
- **Alias para el catálogo.** El contrato trae sus rutas y esquemas (`/v1/eventos`,
  `EventoDetalleDto`…), y están en `contrato.ts`, pero `index.ts` no les da nombre: el
  catálogo del frontal sigue con su propio contrato y su propio paquete de modelos.
- **Alias para `CanalDeVenta`, `TipoApuesta` y `EstadoJugador`.** Hoy solo se alcanzan a
  través de los modelos que los llevan.
- **Límites y esquemas en ejecución.** `CatalogoModelosServidor` genera además
  `LIMITES_SERVIDOR` y `ESQUEMAS_SERVIDOR`; aquí solo hay tipos.
- **Comprobar que el contrato está al día.** Nada avisa si el `openapi.json` del repositorio
  se ha quedado atrás respecto del backend, ni si `contrato.ts` se ha quedado atrás respecto
  del `openapi.json` (salvo regenerar y mirar `git diff`).
- **Análisis en SonarQube**: no tiene script `sonar`.
