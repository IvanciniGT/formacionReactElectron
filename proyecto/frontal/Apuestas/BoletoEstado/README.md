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
├── modulo.ts      lo que se inyecta
└── index.ts
```

## Lo que todavía no hay

`validarBoleto` no manda nada a ningún servidor: no hay contrato de apuestas. Cuando lo haya,
el envío irá en `efectos.ts`. Las apuestas hechas solo viven mientras dure la página.
