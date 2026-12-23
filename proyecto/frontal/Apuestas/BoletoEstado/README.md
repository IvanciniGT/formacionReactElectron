# Estado del boleto

El slice «boleto» de Redux Toolkit, y lo que es del boleto y no de pintarlo: las cuentas de
una apuesta y la regla de qué se puede elegir. Sin React. No crea ningún store: quien lo usa
lo inyecta en el suyo, igual que el del catálogo.

```ts
import { crearModuloBoleto } from "@apuestas-deportivas/boleto-estado";

const boleto = crearModuloBoleto();
raiz.inject(boleto); // raiz = combineSlices(...)
dinamicos.addMiddleware(boleto.middleware); // dinamicos = createDynamicMiddleware()
```

Sus efectos leen el slice «catalogo» (`catalogo-estado-bueno`): tiene que estar inyectado en
el mismo store.

## El estado

```json
{
  "boleto": {
    "lineas": [
      {
        "seleccionId": "s-1",
        "mercadoId": "m-1",
        "descripcion": "Resultado final · Real Madrid",
        "evento": "Real Madrid – Betis",
        "cuota": 1.85
      }
    ],
    "importe": 10,
    "apostadas": ["s-7"],
    "guardados": []
  }
}
```

| Propiedad   | Qué guarda                                                                           |
| ----------- | ------------------------------------------------------------------------------------ |
| `lineas`    | El boleto actual, sin validar: una línea por **selección** elegida, en orden.        |
| `importe`   | Cuánto se va a apostar. Uno de `IMPORTES` (1, 2, 5, 10, 20, 50, 100); empieza en 10. |
| `apostadas` | Los ids de las selecciones a las que ya se apostó.                                   |
| `guardados` | Las apuestas hechas: cada boleto validado, entero. La última, la primera.            |

Lo que se anota es la selección, no el mercado: cada línea lleva el id de su mercado (para
saber si dos son del mismo) y el nombre de su partido. Es una **foto** de cuando se eligió:
el boleto la sigue teniendo aunque el jugador se vaya a otro partido y el catálogo ya no
tenga ese mercado en pantalla. La cuota no se actualiza sola.

Un ejemplo del estado entero, con el catálogo, dos apuestas hechas y un boleto a medias:
`notas/estado-global-ejemplo.json`, en la raíz del repositorio.

## Las acciones

| Acción                                                 | Qué hace                                                                                      |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `elegirSeleccionDeMercado({ mercadoId, seleccionId })` | La intención: el jugador ha pulsado una selección. Un efecto decide si entra y hace la línea. |
| `elegirSeleccion(linea)`                               | El hecho: la línea entra. Dos veces la misma no la duplica.                                   |
| `quitarSeleccion(id)`                                  | La quita.                                                                                     |
| `vaciarBoleto()`                                       | Tira lo elegido. Lo apostado y las apuestas hechas se quedan.                                 |
| `subirImporte()`, `bajarImporte()`                     | Al importe vecino de la lista. En los extremos, no hace nada.                                 |
| `validarBoleto(apuesta)`                               | La apuesta se guarda, lo elegido pasa a `apostadas`, y queda un boleto nuevo: vacío y a 10 €. |

### Con servicio

`crearModuloBoleto(servicio)` recibe un `ServicioBoletos` (`boleto-servicios-api`). Con él,
validar es formalizar en el servidor, y de él salen el saldo y las apuestas ya hechas. Sin
él, el boleto vive solo en el navegador: así lo usan las pruebas de los componentes.

| Acción                                  | Qué hace                                                                                                              |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `solicitarJugador()`                    | Pide quién es el jugador y cuánto tiene.                                                                              |
| `solicitarApuestas()`                   | Pide las apuestas que ya tenía hechas.                                                                                |
| `confirmarApuesta({ id, localizador })` | El servidor ha aceptado la apuesta: desde aquí tiene `localizador`. La consola de sala imprime entonces su resguardo. |
| `rechazarApuesta({ id, aviso, … })`     | No la ha aceptado: se deshace, sus selecciones vuelven al boleto y se avisa.                                          |
| `avisar(texto)`, `descartarAviso()`     | Algo que el jugador tiene que saber, hasta que lo descarta.                                                           |

Las cuatro últimas solo las emiten los efectos.

## El efecto: de una pulsación a una línea

`elegirSeleccionDeMercado` no la atiende el reducer, sino un efecto, porque hay que mirar
otro slice. Busca el mercado en el catálogo y solo deja pasar lo que se puede:

1. El mercado y la selección están en el catálogo, y el mercado admite apuestas.
2. La selección no está ya en el boleto.
3. No es la última que falta por cubrir de su mercado (`sePuedeElegir`).

Entonces hace la línea con lo que el catálogo sabe en ese momento (el mercado y la selección
en la descripción, el nombre del partido y la cuota) y emite `elegirSeleccion`.

## Los selectores

| Selector               | Qué da                                                              |
| ---------------------- | ------------------------------------------------------------------- |
| `seleccionarLineas`    | Las líneas, para el boleto.                                         |
| `seleccionarImporte`   | El importe.                                                         |
| `seleccionarCuenta`    | La cuenta del boleto actual: tipo, cuota total, apostado, ganancia. |
| `seleccionarElegidas`  | Los ids de lo elegido, para marcar los botones de un mercado.       |
| `seleccionarApostadas` | Los ids de lo ya apostado.                                          |
| `seleccionarGuardados` | Las apuestas hechas.                                                |
| `seleccionarJugador`   | Quién apuesta y su saldo, según el servidor; `null` si no hay.      |
| `seleccionarTextoSaldo`| El saldo ya escrito para pintarlo.                                  |
| `seleccionarAviso`     | Lo que el jugador tiene que saber (un rechazo, el servidor caído).  |

## Las cuentas y la regla

Funciones puras, sin Redux, para quien las necesite: los selectores, los efectos, y los
componentes que pintan el boleto y los mercados.

- **`calcularCuenta(lineas, importe)`** (`cuenta.ts`). Si todas las líneas son de mercados
  distintos es una **combinada**: se apuesta una vez y las cuotas se multiplican. Si hay dos
  del mismo mercado son **simples**: una apuesta por línea, y la ganancia es lo máximo, la
  mejor cuota de cada mercado. El dinero se redondea al céntimo.
- **`IMPORTES`, `IMPORTE_INICIAL`, `importeVecino`** (`cuenta.ts`).
- **`sePuedeElegir(seleccionesDelMercado, cubiertas, seleccionId)`** (`reglas.ts`). La regla
  de dia9.md, «nunca todas»: se puede elegir cualquiera menos la última que falta por
  cubrir de un mercado. Cuentan como cubiertas las del boleto y las ya apostadas.

## Ficheros

```
src/
├── estado.ts      la forma del slice y los modelos (una línea, una apuesta)
├── acciones.ts
├── reducer.ts
├── efectos.ts     el que convierte una pulsación en una línea, mirando el catálogo
├── selectores.ts
├── cuenta.ts      las cuentas de una apuesta y los importes
├── reglas.ts      qué se puede elegir
├── textos.ts      cómo se dice una cuenta: el nombre de la apuesta y el dinero con formato
├── modulo.ts      lo que se inyecta
└── index.ts
```

## Dónde encaja

```mermaid
flowchart TD
  web["app-web"]
  consola["app-consola"]
  bc["boleto-componentes"]
  cc["catalogo-componentes"]
  re["resguardos-estado"]
  be["boleto-estado<br/>(este paquete)"]
  bsa["boleto-servicios-api"]
  ce["catalogo-estado-bueno"]
  csa["catalogo-servicios-api"]
  config["configuracion-frontal"]

  web -- dependencies --> be
  consola -- dependencies --> be
  bc -- dependencies --> be
  cc -- dependencies --> be
  re -- dependencies --> be
  be -- dependencies --> bsa
  be -- dependencies --> ce
  be -. devDependencies .-> csa
  be -. devDependencies .-> config
```

- De `boleto-servicios-api` usa la interfaz `ServicioBoletos`, el modelo `BoletoFormalizado`
  y `BoletoRechazadoError`. **No** depende de `boleto-servicios-impl`: el servicio se lo dan
  hecho, en `crearModuloBoleto(servicio)`.
- De `catalogo-estado-bueno`, los selectores con los que sus efectos miran el catálogo.
- `catalogo-componentes` lo usa por la regla `sePuedeElegir`; `resguardos-estado`, por las
  apuestas y por `confirmarApuesta`.
- **El canal de venta no pasa por aquí.** `NuevoBoleto` y `BoletoFormalizado` (de
  `boleto-servicios-api`) ya tienen `canalDeVenta`, pero el efecto de `validarBoleto`
  formaliza solo con `importe` y `lineas`, y `apuestaDeServidor` no lo copia a la apuesta
  guardada: ni se informa ni se guarda.

## Trabajar con él

Se instala desde la raíz del proyecto, una vez para todos los paquetes (ver
[_El frontal y los contratos_](../../../README.md#el-frontal-y-los-contratos-npm-workspaces)):

```bash
# En proyecto/
npm ci                                                    # o npm install
npm run build                                             # todos, en orden: este necesita el dist/ de sus vecinos
npm test -w @apuestas-deportivas/boleto-estado            # las unitarias, con tsx
npm run verify -w @apuestas-deportivas/boleto-estado      # tipos, lint, formato y cobertura
npm run build -w @apuestas-deportivas/boleto-estado       # solo este, a dist/
npm run format -w @apuestas-deportivas/boleto-estado
```

O dentro de esta carpeta, los mismos scripts sin `-w`.

| Script         | Qué hace                                                                                     |
| -------------- | -------------------------------------------------------------------------------------------- |
| `build`        | `tsc -p config/tsconfig.build.json`: `src/` a `dist/`, con sus `.d.ts`                       |
| `tipos`        | `tsc --noEmit`                                                                               |
| `lint`         | ESLint con `config/eslint.config.mjs`                                                        |
| `format`       | Prettier, escribiendo                                                                        |
| `format:check` | Prettier, solo comprobando                                                                   |
| `test`         | Las unitarias: Mocha con tsx (`tests/unitarias/**/*.test.ts`)                                |
| `cobertura`    | `configuracion-frontal cobertura`: las unitarias compiladas por tsc, con c8. Umbral, 90 %    |
| `verify`       | `tipos`, `lint`, `format:check` y `cobertura`: lo que tiene que pasar antes de subir         |
| `sonar`        | `configuracion-frontal sonar`: SonarQube, después de `cobertura`. El token, en `SONAR_TOKEN` |

Las pruebas están en `tests/unitarias/`: `boleto.test.ts`, `cuenta.test.ts`,
`reglas.test.ts`, `efectos.test.ts` y `efectos-servicio.test.ts`. La última sustituye el
`ServicioBoletos` por dobles (dummy, stub y spy): no hay servidor.

En Docker, desde `proyecto/`:

```bash
frontal/fases/probar-unitarias.sh --tag=@boleto-estado    # su verify, en la imagen de pruebas
frontal/fases/probar-sistema.sh --tag=@boleto-estado      # npm run sistema de app-consola
```

La segunda funciona porque este paquete está en la fila de `app-consola` de la tabla
`SISTEMAS` (`frontal/docker/pruebas.sh`); necesita la imagen del backend
(`backend/fases/empaquetar.sh`). En `INTEGRACIONES` no está.

**Usa el `dist/` de sus vecinos, y los demás usan el suyo.** Si se cambia un modelo en
`boleto-servicios-api` o un selector en `catalogo-estado-bueno`, hay que reconstruir ese
paquete para que este lo vea. Y los componentes, `resguardos-estado` y las dos aplicaciones
no ven un cambio de aquí hasta que se hace
`npm run build -w @apuestas-deportivas/boleto-estado`.

## Lo que todavía no hay

- **El canal de venta.** El servicio ya admite `canalDeVenta` al formalizar y lo trae en
  cada boleto, pero el efecto de `validarBoleto` no lo informa y `apuestaDeServidor` no lo
  recoge: todo boleto hecho desde las aplicaciones sale sin canal, y no se pinta.
- **Sin servicio**, que es como se usa en las pruebas de los componentes, `validarBoleto`
  no manda nada a ningún sitio y las apuestas solo viven mientras dure la página. Con
  servicio, sí: ver [Con servicio](#con-servicio).
