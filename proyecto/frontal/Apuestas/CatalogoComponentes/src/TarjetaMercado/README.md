# TarjetaMercado

La tarjeta de **un mercado** (dia9.md, «Mercado?»): su nombre, sus selecciones (cada una, un
[BotonSeleccion](../BotonSeleccion/README.md)) y qué ha pasado con él: «Suspendido»,
«Cerrado · pendiente de resultado», «Ganó: Local», «Anulado · se devuelve lo apostado».

<img src="imagenes/ciclo.gif" width="547" alt="Un mercado: se eligen dos, la tercera se bloquea, se apuesta, se suspende y se resuelve">

Lo que solo sabe la tarjeta, porque ve el mercado entero, es **qué selecciones se pueden
elegir**: cualquiera, menos la última que falta, porque elegirlas todas no es apostar.

## Índice

- [De un vistazo](#de-un-vistazo)
- [Usarla](#usarla)
- [La regla: nunca todas](#la-regla-nunca-todas)
- [Cómo se ve, estado a estado](#cómo-se-ve-estado-a-estado)
- [En movimiento](#en-movimiento)
- [La máquina de estados](#la-máquina-de-estados)
- [Los ficheros](#los-ficheros)
- [Las pruebas](#las-pruebas)
- [Las imágenes de este README](#las-imágenes-de-este-readme)

## De un vistazo

Un mismo momento visto de tres formas. Es el mercado principal del evento `e1` de los dobles
de prueba, «Resultado final». El jugador tiene «1» y «X» en el boleto, así que «2»
completaría todas.

### La marca

```tsx
// Con los datos sueltos: un Mercado entero vale como props
<TarjetaMercado
  {...mercado}
  elegidas={["e1-1", "e1-x"]}
  apostadas={[]}
  onElegir={elegir}
  onQuitar={quitar}
/>

// Conectada: el mismo mercado, sacado del store por su id
<TarjetaMercadoConectada
  mercadoId="e1-1x2"
  elegidas={["e1-1", "e1-x"]}
  onElegir={elegir}
  onQuitar={quitar}
/>
```

Las dos pintan este HTML (las clases llevan el sufijo de CSS Modules; los botones, abreviados):

```html
<section class="_tarjeta_4fq1c" data-estado="ABIERTO">
  <header class="_cabecera_4fq1c">
    <h3 class="_descripcion_4fq1c">Resultado final</h3>
  </header>
  <div class="_selecciones_4fq1c" role="group" aria-label="Resultado final">
    <button data-estado="ELEGIDA" aria-pressed="true" …>1 · 1,85</button>
    <button data-estado="ELEGIDA" aria-pressed="true" …>X · 3,40</button>
    <button data-estado="BLOQUEADA" aria-pressed="false" disabled …>
      2 · 4,10
    </button>
  </div>
</section>
```

Sin aviso en la cabecera: abierto no dice nada más. Con otro estado, aparece un
`<span class="_aviso_…">` («Suspendido», «Ganó: 1»…).

### El estado interno: las máquinas

La de la tarjeta (`MaquinaInternaDeEstados`), en un `useState` de su hook:

```json
{
  "estado": "ABIERTO",
  "propiedades": {
    "descripcion": "Resultado final",
    "ganadoras": [],
    "selecciones": [
      { "id": "1", "elegida": true, "apostada": false, "apostable": true },
      { "id": "x", "elegida": true, "apostada": false, "apostable": true },
      { "id": "2", "elegida": false, "apostada": false, "apostable": false }
    ]
  }
}
```

Y cada botón tiene la suya. La del «2»:

```json
{
  "estado": "BLOQUEADA",
  "propiedades": {
    "descripcion": "2",
    "cuota": 4.1,
    "tendencia": "igual",
    "apostada": false
  }
}
```

Lo del jugador con cada selección (`elegida`, `apostada`, `apostable`) lo guarda la máquina
de la tarjeta, una entrada por selección, y lo cambian sus transiciones. El hook no calcula
nada: se lo pasa tal cual a cada botón, junto con `estadoMercado`, que es el de **la
tarjeta**, no el que traigan los datos (ver [por qué](#lo-que-ven-los-botones)).

### El estado global: el store

Solo lo usa la **conectada**: lee el slice `catalogo` de `catalogo-estado-bueno`. El boleto no
está en el store todavía: llega por props. Lo que no le hace falta va como `…`.

```json
{
  "catalogo": {
    "listado": {
      "filtro": {},
      "eventos": [
        {
          "id": "e1",
          "nombre": "Atlético Ribera - Deportivo Norte",
          "estado": "programado",
          "…": "…",
          "mercadoPrincipal": {
            "id": "e1-1x2",
            "tipo": "1x2",
            "grupo": "principales",
            "descripcion": "Resultado final",
            "estado": "abierto",
            "seAdmitenApuestas": true,
            "selecciones": [
              {
                "id": "e1-1",
                "descripcion": "1",
                "cuota": 1.85,
                "cuotaInicial": 1.85,
                "tendencia": "igual",
                "resultado": null
              },
              {
                "id": "e1-x",
                "descripcion": "X",
                "cuota": 3.4,
                "cuotaInicial": 3.4,
                "tendencia": "igual",
                "resultado": null
              },
              {
                "id": "e1-2",
                "descripcion": "2",
                "cuota": 4.1,
                "cuotaInicial": 4.1,
                "tendencia": "igual",
                "resultado": null
              }
            ]
          }
        }
      ],
      "desfaseRelojMs": 0,
      "carga": "listo"
    },
    "evento": {
      "desfaseRelojMs": 0,
      "carga": "inactivo",
      "mercados": [],
      "cargaMercados": "inactivo",
      "enVivo": false
    }
  }
}
```

Lo que lee la conectada:

| Selector                      | Lee                                                                                                                       | Da                              |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `seleccionarMercadoPorId`     | `evento.detalle.mercadoPrincipal`, `evento.mercados`, y después el `mercadoPrincipal` de cada evento de `listado.eventos` | el mercado `e1-1x2` del listado |
| `seleccionarMercadosPorSaber` | `listado.carga`, `evento.carga`, `evento.cargaMercados`: si todavía no se puede saber si el mercado existe                |
| (directo)                     | `evento.cargaMercados`: si se está cargando el grupo abierto                                                              | `"inactivo"`                    |
| `seleccionarCargaCatalogo`    | `listado.carga`: si se ha pedido el listado                                                                               | `"listo"`                       |
| `seleccionarCargaEvento`      | `evento.carga`: si se ha pedido un evento                                                                                 | `"inactivo"`                    |

Primero el evento abierto porque es el que se mantiene al día en tiempo real: si el jugador
abre `e1`, un cambio de cuota o un cierre le llega a `evento`, no a `listado`. Mientras no se
sabe si el mercado existe (cargando, o nada pedido), la conectada no pinta nada; si se sabe
que no está, «Mercado no disponible».

## Usarla

```tsx
import {
  TarjetaMercado,
  TarjetaMercadoConectada,
} from "@apuestas-deportivas/catalogo-componentes";
```

### Las props

| Prop          | Tipo                                | Qué es                                                                                                                                  |
| ------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `descripcion` | `string`                            | «Quién gana», «¿Marcan los dos equipos?»…                                                                                               |
| `estado`      | `EstadoMercado`, o `"noEncontrado"` | `abierto`, `suspendido`, `cerrado`, `anulado` (del catálogo); o que quien la usa no lo tiene.                                           |
| `selecciones` | `readonly Seleccion[]`              | Con su cuota, tendencia y resultado.                                                                                                    |
| `apostadas`   | `readonly Id[]`, opcional           | Las selecciones en las que el jugador ya tiene dinero. Solo se sabe fuera. Puede traer las de otros mercados: solo cuentan las de este. |
| `elegidas`    | `readonly Id[]`, opcional           | El boleto, para cambiarlo desde fuera (quitar una, vaciarlo). Si no se pasa, la tarjeta lo lleva sola.                                  |
| `onElegir`    | `(seleccionId) => void`, opcional   | La tarjeta ha elegido una selección.                                                                                                    |
| `onQuitar`    | `(seleccionId) => void`, opcional   | La ha quitado.                                                                                                                          |

`descripcion`, `estado` y `selecciones` son la entrada de la máquina (`EntradaMercado`): un
`Mercado` del catálogo vale entero, y le sobra lo demás. La conectada cambia esos tres por
`mercadoId`.

Al revés que el botón, que solo avisa, la tarjeta **lleva lo elegido**: una pulsación es una
transición suya (`ELEGIR`, `QUITAR`), y `onElegir` / `onQuitar` avisan de algo que ya ha
pasado. Si la regla no deja, ni se hace ni se avisa. Quien lleve el boleto entero puede
escuchar esos avisos y, si quiere cambiarlo desde fuera, pasar `elegidas`: manda él.

## La regla: nunca todas

dia9.md: «¿Puedo apostar a todas las selecciones disponibles? Se permite? **NO**». Elegir todas
las de un mercado es cubrir todos los resultados: ganas seguro y pierdes la diferencia de
cuotas. No es apostar.

La regla es la **guarda de `ELEGIR`**: solo se elige una selección que esté como
`apostable`. Y `apostable` lo deja escrito el efecto de cada transición (`conApostables`),
porque depende del estado del mercado y de lo elegido y apostado en todas las selecciones, y
cualquiera de esas cosas cambia con una transición. La regla en sí no es de la tarjeta: es
del boleto, y está en `@apuestas-deportivas/boleto-estado` (`sePuedeElegir`), que es quien
la hace cumplir al elegir. La tarjeta la usa, añadiendo que el mercado esté abierto, para cada
selección:

1. Si el mercado no está **abierto**, ninguna.
2. Si ya está **cubierta** (en el boleto o apostada), sí: para poder quitarla, o volver a
   apostarle.
3. Un mercado de **una sola** selección: sí. No tiene «todas las demás».
4. Si no, solo si **no es la última que falta**: las cubiertas de este mercado tienen que ser
   menos que todas menos una.

**Cubiertas** son las del boleto **y las ya apostadas**. dia9.md: apostable «viene condicionado
por… el resto de selecciones a las que haya apostado previamente». Si no contasen, bastaría
apostar a dos, vaciar el boleto y apostar a la tercera.

| Mercado de 3                  | 1       | X       | 2             |
| ----------------------------- | ------- | ------- | ------------- |
| nada                          | libre   | libre   | libre         |
| 1 en el boleto                | elegida | libre   | libre         |
| 1 y X en el boleto            | elegida | elegida | **bloqueada** |
| 1 apostada, X en el boleto    | libre   | elegida | **bloqueada** |
| 1 y X apostadas, boleto vacío | libre   | libre   | **bloqueada** |

## Cómo se ve, estado a estado

Capturas reales de la app de pruebas (`/tarjeta-mercado`).

| Estado          | Caso                                 | Se ve                                                                                                                    |
| --------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `ABIERTO`       | Se puede elegir cualquiera           | <img src="imagenes/caso-ABIERTO.png" width="301" alt="Quién gana, tres selecciones libres">                              |
| `ABIERTO`       | Una en el boleto                     | <img src="imagenes/caso-ABIERTO-una-elegida.png" width="301" alt="Local elegida">                                        |
| `ABIERTO`       | Dos de tres: la última, bloqueada    | <img src="imagenes/caso-ABIERTO-la-ultima-bloqueada.png" width="301" alt="Local y Empate elegidas, Visitante bloqueada"> |
| `ABIERTO`       | De dos, solo una                     | <img src="imagenes/caso-ABIERTO-de-dos-solo-una.png" width="301" alt="Sí elegida, No bloqueada">                         |
| `SUSPENDIDO`    | Por un rato no se apuesta            | <img src="imagenes/caso-SUSPENDIDO.png" width="303" alt="Suspendido">                                                    |
| `CERRADO`       | Ya no se apuesta; falta el resultado | <img src="imagenes/caso-CERRADO.png" width="303" alt="Cerrado · pendiente de resultado">                                 |
| `RESUELTO`      | Ganó Local                           | <img src="imagenes/caso-RESUELTO.png" width="303" alt="Ganó: Local">                                                     |
| `RESUELTO`      | Con tus apuestas                     | <img src="imagenes/caso-RESUELTO-con-tus-apuestas.png" width="303" alt="Ganó: Local, con tus apuestas">                  |
| `ANULADO`       | Se devuelve lo apostado              | <img src="imagenes/caso-ANULADO.png" width="305" alt="Anulado · se devuelve lo apostado">                                |
| `NO_ENCONTRADO` | Quien la usa no tiene el mercado     | <img src="imagenes/caso-NO_ENCONTRADO.png" width="305" alt="Mercado no disponible">                                      |
| `SIN_DATOS`     | Antes de los datos                   | (no se pinta)                                                                                                            |

<details>
<summary>La tabla de casos de la app de pruebas</summary>

<img src="imagenes/todos-los-casos.png" width="768" alt="Todos los casos de la tarjeta">

</details>

## En movimiento

<img src="imagenes/ciclo.gif" width="547" alt="El ciclo de un mercado">

En el laboratorio de `/tarjeta-mercado`, la página hace de catálogo y de boleto:

1. `ABIERTO`: se puede elegir cualquiera.
2. Local, al boleto.
3. Empate también: Visitante queda **bloqueada**.
4. Se apuesta lo elegido: el boleto se vacía, pero las apostadas siguen contando, y Visitante
   sigue bloqueada.
5. Se mueve una cuota: destello.
6. `SUSPENDIDO`, y 7. `ABIERTO` otra vez.
7. Cierra y gana Local: `RESUELTO`, «Ganó: Local»; tus dos apuestas, una ganada y otra
   perdida.
8. Llega un dato viejo que lo dice abierto: se ignora.

Con el store, en `/tarjeta-mercado-conectada`: abre un evento y manda los cambios que
llegarían en tiempo real a su mercado principal.

## La máquina de estados

En `TarjetaMercado.MaquinaEstados.ts`, con los pasos de dia8.md, como la del botón.

```mermaid
stateDiagram-v2
  direction LR

  [*] --> SIN_DATOS
  SIN_DATOS --> Vivos: los datos

  state "Mientras no se cierra (los datos mandan)" as Vivos {
    ABIERTO --> SUSPENDIDO: SUSPENDER
    SUSPENDIDO --> ABIERTO: ABRIR
  }

  Vivos --> CERRADO: CERRAR
  Vivos --> RESUELTO: RESOLVER
  Vivos --> ANULADO: ANULAR
  CERRADO --> RESUELTO: RESOLVER
  CERRADO --> ANULADO: ANULAR
  RESUELTO --> RESUELTO: más resultados

  RESUELTO --> [*]
  ANULADO --> [*]
```

Además, desde **cualquier** estado, **`PERDER`** → `NO_ENCONTRADO`, cuando llega
`estado="noEncontrado"`. Olvida lo que sabía: si el mercado vuelve, entra como la primera
vez, igual que desde `SIN_DATOS`.

`CERRADO` ya no se reabre (contrato): solo espera el resultado, o que lo anulen. `RESUELTO` y
`ANULADO` son finales. `RESUELTO` se sigue enterando de resultados nuevos (una segunda
ganadora en un mercado de varias), pero no cambia de estado.

### En qué estado tocan unos datos: `situar`

| `estado` del mercado | Estado                                                           |
| -------------------- | ---------------------------------------------------------------- |
| `abierto`            | `ABIERTO`                                                        |
| `suspendido`         | `SUSPENDIDO`                                                     |
| `cerrado`            | `RESUELTO` si alguna selección tiene resultado; si no, `CERRADO` |
| `anulado`            | `ANULADO`                                                        |

### Las transiciones

| Transición  | Destino         | Desde                             | Efecto                                   |
| ----------- | --------------- | --------------------------------- | ---------------------------------------- |
| `ABRIR`     | `ABIERTO`       | entradas, `ABIERTO`, `SUSPENDIDO` | `anotar`: la descripción y las ganadoras |
| `SUSPENDER` | `SUSPENDIDO`    | ídem                              | ídem                                     |
| `CERRAR`    | `CERRADO`       | ídem                              | ídem                                     |
| `RESOLVER`  | `RESUELTO`      | ídem, `CERRADO` y `RESUELTO`      | ídem                                     |
| `ANULAR`    | `ANULADO`       | ídem y `CERRADO`                  | ídem                                     |
| `PERDER`    | `NO_ENCONTRADO` | todos menos él mismo              | olvida todo, también lo del jugador      |

Y las del jugador, que no vienen del catálogo:

| Transición       | Destino           | Desde                   | Guarda                               | Efecto                                                   |
| ---------------- | ----------------- | ----------------------- | ------------------------------------ | -------------------------------------------------------- |
| `ELEGIR`         | `ABIERTO`         | `ABIERTO`               | es apostable y no está elegida       | la marca como elegida                                    |
| `QUITAR`         | el mismo (`null`) | `ABIERTO`, `SUSPENDIDO` | está elegida                         | la desmarca                                              |
| `RECIBIR_BOLETO` | el mismo (`null`) | cualquiera              | ninguna: manda quien lleva el boleto | pone `elegida` y `apostada` según las listas que lleguen |

Todos los efectos, también los de arriba, acaban recalculando `apostable` de cada selección.
`destino: null` es «se queda en el estado en que esté»: la transición solo cambia
propiedades. Con el mercado suspendido no se puede elegir, pero sí quitar.

`RECIBIR_BOLETO` no tiene guarda a propósito: si quien lleva el boleto trae una lista que
incumple la regla, se acepta, porque rechazarla dejaría a la tarjeta y al boleto diciendo
cosas distintas. La regla protege las pulsaciones.

Como lo del jugador va selección a selección, el hook vuelve a pasar el boleto cada vez que
cambia el mercado: así una selección nueva, o un mercado que vuelve después de perderse,
recupera sus apostadas. Lo elegido solo en la tarjeta (sin `elegidas` por props) se conserva
mientras el mercado siga ahí, y se olvida si se pierde.

Las entradas son `SIN_DATOS` y `NO_ENCONTRADO`. Como en el botón, cada una vale también desde
su propio destino (para actualizar sin cambiar de estado), la guarda pregunta a `situar`, y
`alRecibir` elige la transición con la tabla `HACIA`. La forma de las transiciones, `sePuede`
y `transicionar` son los de `@apuestas-deportivas/maquina-estados`, los mismos de la píldora. Sin `crear…` ni
efectos: funciones puras y la transición durante el render (ver [el botón](../BotonSeleccion/README.md#sin-crear-ni-efectos)).

### Los textos

Uno por estado, en el hook (`TEXTO`):

| Estado          | Texto                                                              |
| --------------- | ------------------------------------------------------------------ |
| `ABIERTO`       | (nada)                                                             |
| `SUSPENDIDO`    | «Suspendido»                                                       |
| `CERRADO`       | «Cerrado · pendiente de resultado»                                 |
| `RESUELTO`      | «Ganó: Local», «Ganó: Local y Empate», o «Resuelto · sin ganadora» |
| `ANULADO`       | «Anulado · se devuelve lo apostado»                                |
| `NO_ENCONTRADO` | «Mercado no disponible»                                            |

### Lo que ven los botones

A cada botón, la tarjeta le pasa como `estadoMercado` **el de su máquina**, no el de los
datos tal cual. Si llega un dato viejo que la tarjeta ignora (un `abierto` de un mercado ya
resuelto), sus botones tienen que ver lo mismo que ella. Los que ya estaban lo ignorarían por
su cuenta, pero uno que **nace** con ese dato (una selección que no se veía) no tiene historia:
sin esto, nacería como si el mercado estuviera abierto.

## Los ficheros

```
TarjetaMercado/
├── TarjetaMercado.tsx                la plantilla: <section data-estado> con su cabecera y
│                                     un BotonSeleccion por selección
├── useTarjetaMercado.ts              la lógica: la máquina en React, los textos, las
│                                     pulsaciones y lo que recibe cada botón
├── TarjetaMercado.MaquinaEstados.ts  la máquina: Pasos 0 a 3, situar, la regla
│                                     (sePuedeElegir) y lo del jugador con cada selección
├── TarjetaMercado.module.css         el marco y el aviso, por data-estado
├── README.md
└── imagenes/

TarjetaMercadoConectada/
├── TarjetaMercadoConectada.tsx       la misma tarjeta, con el mercado sacado del store
└── useTarjetaMercadoConectada.ts     busca el mercado; null mientras no se sabe
```

## Las pruebas

| Fichero                                                    | Qué prueba                                                                                                                                                                                                                                 |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `TarjetaMercado/TarjetaMercado.MaquinaEstados.test.ts`     | `situar`; que cerrado no se reabre; que los finales no se mueven pero `RESUELTO` se entera de más resultados; `PERDER`; `sePuedeElegir` caso a caso; `ELEGIR`, `QUITAR` y `RECIBIR_BOLETO`, y cómo queda `apostable` tras cada transición. |
| `TarjetaMercado/TarjetaMercado.test.tsx`                   | Los textos de cada estado; lo que recibe cada botón; que lo apostado cuenta para «nunca todas»; los avisos con el id; que la tarjeta marca y bloquea sola; el boleto cambiado desde fuera; un botón que nace con un dato viejo.            |
| `TarjetaMercadoConectada/TarjetaMercadoConectada.test.tsx` | Contra el store de verdad: nada mientras no se sabe, el del listado con el boleto, «no disponible», y un cierre en tiempo real.                                                                                                            |
| `catalogo-estado-bueno`: `selectores.test.ts`              | `seleccionarMercadoPorId`: primero el evento abierto, después el listado.                                                                                                                                                                  |

Comprobado rompiendo el código a propósito: dejar elegir todas, no contar las apostadas,
dejar salir de un final, pasar a los botones el estado de los datos o destellar siempre.
Cada cambio lo detecta al menos un test.

## Las imágenes de este README

Capturas reales de la app de pruebas (`npm run app`, ruta `/tarjeta-mercado`), con Playwright
en Chromium y a doble resolución: una por fila de la tabla de casos. El GIF, pulsando los
mandos del laboratorio, un fotograma por paso, montado con `ffmpeg` a 1,8 s por fotograma.

Si cambia el aspecto o un texto, hay que volver a hacerlas.
