# Estado del boleto

El slice «boleto» de Redux Toolkit: lo que el jugador ha elegido y todavía no ha apostado, y
aquello a lo que ya apostó. Sin React. No crea ningún store: quien lo usa lo inyecta en el
suyo, igual que el del catálogo.

```ts
import { crearModuloBoleto } from "@apuestas-deportivas/boleto-estado";

raiz.inject(crearModuloBoleto()); // raiz = combineSlices(...)
```

## El estado

```json
{
  "boleto": {
    "lineas": [
      {
        "seleccionId": "s-1",
        "mercadoId": "m-1",
        "descripcion": "Real Madrid",
        "evento": "Real Madrid – Betis",
        "cuota": 1.85
      }
    ],
    "apostadas": ["s-7"]
  }
}
```

Cada línea es una **foto** de la selección cuando se eligió: el boleto la sigue teniendo
aunque el jugador se vaya a otro partido y el catálogo ya no tenga ese mercado en pantalla.
La cuota no se actualiza sola.

## Las acciones

| Acción                   | Qué hace                                               |
| ------------------------ | ------------------------------------------------------ |
| `elegirSeleccion(linea)` | Añade la línea. Dos veces la misma no la duplica.      |
| `quitarSeleccion(id)`    | La quita.                                              |
| `vaciarBoleto()`         | Tira lo elegido. Lo ya apostado se queda.              |
| `validarBoleto()`        | Lo elegido pasa a `apostadas` y el boleto queda vacío. |

## Los selectores

| Selector               | Qué da                                                      |
| ---------------------- | ----------------------------------------------------------- |
| `seleccionarLineas`    | Las líneas, para el boleto.                                 |
| `seleccionarElegidas`  | Sus ids, para marcar los botones de una tarjeta de mercado. |
| `seleccionarApostadas` | Los ids de lo ya apostado.                                  |

## Lo que todavía no hay

Efectos. `validarBoleto` no manda nada a ningún servidor: no hay contrato de apuestas. Cuando
lo haya, el envío irá aquí como middleware, como en el catálogo.
