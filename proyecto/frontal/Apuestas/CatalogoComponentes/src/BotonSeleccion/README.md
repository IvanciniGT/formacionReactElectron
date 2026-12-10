# BotonSeleccion

El botón de **una selección de un mercado** (dia9.md, «COMPONENTE SELECCION»): su
descripción, su cuota y hacia dónde se movió, y además si se puede elegir, si está en el
boleto o cómo acabó.

<img src="imagenes/ciclo.gif" width="547" alt="Una selección: libre, sube la cuota, elegida, suspendida, apostada, cerrada y ganadora">

Normalmente no se usa suelto, sino dentro de [TarjetaMercado](../TarjetaMercado/README.md),
que es la que sabe cuáles se pueden elegir.

## Índice

- [De un vistazo](#de-un-vistazo)
- [Usarlo](#usarlo)
- [Cómo se ve, estado a estado](#cómo-se-ve-estado-a-estado)
- [En movimiento](#en-movimiento)
- [La máquina de estados](#la-máquina-de-estados)
- [Los ficheros](#los-ficheros)
- [Las pruebas](#las-pruebas)
- [Las imágenes de este README](#las-imágenes-de-este-readme)

## De un vistazo

Un mismo momento visto de tres formas. La selección es «Sí» de «¿Marcan los dos equipos?»:
la cuota ha subido a 2,75, el jugador la tiene en el boleto y ya le había apostado antes.

### La marca

```tsx
<BotonSeleccion
  descripcion="Sí"
  cuota={2.75}
  tendencia="sube"
  resultado={null}
  estadoMercado="abierto"
  elegida
  apostable
  apostada
  onElegir={() => elegir("si")}
  onQuitar={() => quitar("si")}
/>
```

Pinta este HTML. Las clases salen de CSS Modules y llevan un sufijo de Vite; lo que el CSS
mira de verdad son los `data-…`:

```html
<button
  type="button"
  class="_seleccion_9k2xa"
  data-estado="ELEGIDA"
  data-tendencia="sube"
  data-apostada="true"
  aria-pressed="true"
  title="Quitar del boleto"
>
  <span class="_descripcion_9k2xa">Sí</span>
  <span class="_cuota_9k2xa" data-cambiada="true">2,75</span>
  <span class="_apostada_9k2xa">Tu apuesta</span>
</button>
```

- La flecha ▲ no está en el HTML: la pone el CSS (`::after`) según `data-tendencia`.
- `data-cambiada="true"`: la cuota no es la que tenía al montarse, y destella.
- `aria-pressed`: para un lector de pantalla, es un botón que está pulsado (en el boleto).

### El estado interno: la máquina

Lo que guarda el botón (`MaquinaInternaDeEstados`), en un `useState` del hook:

```json
{
  "estado": "ELEGIDA",
  "propiedades": {
    "descripcion": "Sí",
    "cuota": 2.75,
    "tendencia": "sube",
    "apostada": true
  }
}
```

`elegida`, `apostable`, `estadoMercado` y `resultado` no se guardan: deciden el **estado**.
`apostada` sí, porque se combina con cualquiera.

Además, el hook se acuerda de dos cosas que no son de la máquina: la cuota que vio al
montarse (`2.5`, para saber si destellar) y los últimos datos que recibió, para no
transicionar si llegan los mismos otra vez.

### El estado global

**Ninguno.** El botón no lee del store: todo le llega por props. El catálogo
(`catalogo-estado-bueno`) le llega a través de `TarjetaMercadoConectada`, y el boleto, de
quien lo lleve; en las páginas de pruebas, un `useState`. Ver
[TarjetaMercado](../TarjetaMercado/README.md#de-un-vistazo).

## Usarlo

```tsx
import { BotonSeleccion } from "@apuestas-deportivas/catalogo-componentes";

<BotonSeleccion
  {...seleccion} //                  descripcion, cuota, tendencia, resultado
  estadoMercado={mercado.estado}
  elegida={boleto.includes(seleccion.id)}
  apostable={sePuede}
  apostada={misApuestas.includes(seleccion.id)}
  onElegir={() => elegir(seleccion.id)}
  onQuitar={() => quitar(seleccion.id)}
/>;
```

### Las props

Son lo que la máquina recibe de fuera (`DatosSeleccion`), más los dos avisos.

| Prop            | Tipo                                           | Qué es                                                                                    |
| --------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `descripcion`   | `string`                                       | «Sí», «Gana el Madrid»…                                                                   |
| `cuota`         | `number`                                       | La vigente. Se pinta con dos decimales, a la española: 2,75.                              |
| `tendencia`     | `"sube" \| "baja" \| "igual"`                  | Hacia dónde se movió en su último cambio (lo dice el backend).                            |
| `resultado`     | `"ganadora" \| "perdedora" \| "anulada" \| null` | null mientras no se sabe.                                                               |
| `estadoMercado` | `"abierto" \| "suspendido" \| "cerrado" \| "anulado"` | El del mercado al que pertenece.                                                   |
| `elegida`       | `boolean`                                      | Está en el boleto. Lo decide quien lleva el boleto.                                       |
| `apostable`     | `boolean`, opcional (true)                     | Si se puede elegir según las demás del mercado (la regla de «nunca todas», de la tarjeta). |
| `apostada`      | `boolean`, opcional (false)                    | El jugador ya tiene dinero en ella.                                                       |
| `onElegir`      | `() => void`, opcional                         | Se ha pulsado para añadirla al boleto.                                                    |
| `onQuitar`      | `() => void`, opcional                         | Se ha pulsado para quitarla.                                                              |

### Pulsar no la marca

Al pulsar, el botón **avisa** (`onElegir` u `onQuitar`) y no cambia. Se marca cuando quien
lleva el boleto se lo devuelve en `elegida`. Es lo mismo que la píldora con el backend: la
píldora no se inventa que un evento ha empezado, y el botón no se inventa que está en el
boleto. Si el boleto dice que no (porque está lleno, porque el mercado acaba de cerrarse),
el botón no se queda marcado por error.

## Cómo se ve, estado a estado

Capturas reales de la app de pruebas (`/boton-seleccion`).

### Mercado abierto

| Estado      | Cuándo                                                  | Se ve                                                                                  |
| ----------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `LIBRE`     | Se puede elegir                                         | <img src="imagenes/caso-LIBRE.png" width="144" alt="Sí 2,50">                           |
| `LIBRE`     | …con la cuota subiendo                                  | <img src="imagenes/caso-LIBRE-sube.png" width="144" alt="Sí 2,75 ▲">                    |
| `LIBRE`     | …o bajando                                              | <img src="imagenes/caso-LIBRE-baja.png" width="144" alt="Sí 2,20 ▼">                    |
| `ELEGIDA`   | Está en el boleto; pulsar la quita                      | <img src="imagenes/caso-ELEGIDA.png" width="144" alt="Sí 2,50, marcada">                |
| `BLOQUEADA` | Elegirla completaría todas las del mercado              | <img src="imagenes/caso-BLOQUEADA.png" width="144" alt="Sí 2,50, apagada">              |

La tendencia no es un estado: es un dato que cambia dentro de `LIBRE` (o de `ELEGIDA`), como
los minutos dentro de la cuenta atrás de la píldora.

### Mercado suspendido

| Estado               | Cuándo                                      | Se ve                                                                                              |
| -------------------- | ------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `SUSPENDIDA`         | Por un rato no se apuesta                   | <img src="imagenes/caso-SUSPENDIDA.png" width="152" alt="Sí 2,50 Suspendida">                       |
| `SUSPENDIDA_ELEGIDA` | …y estaba en el boleto: se puede quitar     | <img src="imagenes/caso-SUSPENDIDA_ELEGIDA.png" width="152" alt="Sí 2,50 Suspendida, marcada">      |

### Mercado cerrado o anulado

| Estado      | Cuándo                                 | Se ve                                                                               |
| ----------- | -------------------------------------- | ----------------------------------------------------------------------------------- |
| `PENDIENTE` | Cerrado, falta el resultado            | <img src="imagenes/caso-PENDIENTE.png" width="152" alt="Sí 2,50 Pendiente">          |
| `GANADORA`  | Ha ganado                              | <img src="imagenes/caso-GANADORA.png" width="152" alt="Sí 2,50 Ganadora">            |
| `PERDEDORA` | Ha perdido                             | <img src="imagenes/caso-PERDEDORA.png" width="152" alt="Sí 2,50 tachado, Perdedora"> |
| `ANULADA`   | Anulada: se devuelve lo apostado       | <img src="imagenes/caso-ANULADA.png" width="152" alt="Sí 2,50 tachado, Anulada">     |

### Con dinero del jugador

«Tu apuesta» se combina con cualquier estado:

| Caso                     | Se ve                                                                                                |
| ------------------------ | ---------------------------------------------------------------------------------------------------- |
| `ELEGIDA` + apostada     | <img src="imagenes/caso-ELEGIDA-Tu-apuesta.png" width="152" alt="Marcada, con Tu apuesta">            |
| `GANADORA` + apostada    | <img src="imagenes/caso-GANADORA-Tu-apuesta.png" width="152" alt="Ganadora, con Tu apuesta">          |
| `PERDEDORA` + apostada   | <img src="imagenes/caso-PERDEDORA-Tu-apuesta.png" width="152" alt="Perdedora, con Tu apuesta">        |

<details>
<summary>La tabla de casos de la app de pruebas</summary>

<img src="imagenes/todos-los-casos.png" width="768" alt="Todos los casos del botón">

</details>

## En movimiento

<img src="imagenes/ciclo.gif" width="547" alt="El ciclo de una selección">

En el laboratorio de `/boton-seleccion`, la página hace de catálogo y de boleto:

1. `LIBRE`.
2. Sube la cuota: ▲ y un destello, sin cambiar de estado.
3. Se pulsa: el botón avisa con `onElegir`, la página la mete en el boleto y se lo devuelve:
   `ELEGIDA`.
4. El mercado se suspende: `SUSPENDIDA_ELEGIDA`. Sigue marcada, y se puede quitar.
5. Se reabre: `ELEGIDA` otra vez.
6. Baja la cuota: ▼ y otro destello.
7. Ya está apostada, y se quita del boleto: `LIBRE` con «Tu apuesta».
8. El mercado se cierra: `PENDIENTE`.
9. Llega el resultado: `GANADORA`, y era tu apuesta.
10. Llega un dato viejo que dice «abierto»: se ignora. `GANADORA` es final.

## La máquina de estados

En `BotonSeleccion.MaquinaEstados.ts`, con los pasos de dia8.md, como la del contador y la de
la píldora.

dia9.md cuenta **varias máquinas** independientes: elegida, apostada, apostable, ganada o
perdida, y el estado del mercado. No lo son tanto: un mercado cerrado no deja elegir, y una
selección elegida no está bloqueada. Aquí se juntan en **una**, con un estado por cada
aspecto distinto del botón. Solo «apostada» va aparte, en las propiedades: se combina con
todos y no cambia lo que hace el botón.

```mermaid
stateDiagram-v2
  direction LR

  [*] --> SIN_DATOS
  SIN_DATOS --> Vivas: los datos

  state "Mercado abierto o suspendido (los datos mandan)" as Vivas {
    LIBRE --> ELEGIDA: elegida
    ELEGIDA --> LIBRE: quitada
    LIBRE --> BLOQUEADA: las demás la cubren
    BLOQUEADA --> LIBRE: ya no
    LIBRE --> SUSPENDIDA: suspendido
    SUSPENDIDA --> LIBRE: abierto
    ELEGIDA --> SUSPENDIDA_ELEGIDA: suspendido
    SUSPENDIDA_ELEGIDA --> ELEGIDA: abierto
  }

  Vivas --> PENDIENTE: CERRAR
  Vivas --> GANADORA: GANAR
  Vivas --> PERDEDORA: PERDER
  Vivas --> ANULADA: ANULAR
  PENDIENTE --> GANADORA: GANAR
  PENDIENTE --> PERDEDORA: PERDER
  PENDIENTE --> ANULADA: ANULAR

  GANADORA --> [*]
  PERDEDORA --> [*]
  ANULADA --> [*]
```

Dentro del cuadro, **cualquiera va a cualquiera**: el dibujo enseña las flechas habituales,
pero `BLOQUEADA` puede pasar a `SUSPENDIDA`, o `SIN_DATOS` directamente a `ELEGIDA`. Lo
deciden los datos. Lo que **no** se puede es volver al cuadro desde abajo: un mercado
cerrado ya no se reabre (contrato), así que un dato viejo que lo diga abierto se ignora.

`GANADORA`, `PERDEDORA` y `ANULADA` son finales: dejan de **cambiar de estado**, pero no de
**datos**. Si llega que está apostada, se entera. Por eso cada transición vale también desde
su propio destino.

### En qué estado tocan unos datos: `situar`

Una función pura, como `situar` en la píldora. El orden importa: lo definitivo (el
resultado) manda sobre lo pasajero (si está elegida).

| Si…                                                | Estado               |
| -------------------------------------------------- | -------------------- |
| el mercado está anulado, o la selección anulada     | `ANULADA`            |
| `resultado` es `ganadora`                          | `GANADORA`           |
| `resultado` es `perdedora`                         | `PERDEDORA`          |
| el mercado está cerrado (sin resultado)            | `PENDIENTE`          |
| suspendido y elegida                               | `SUSPENDIDA_ELEGIDA` |
| suspendido                                         | `SUSPENDIDA`         |
| abierto y elegida                                  | `ELEGIDA`            |
| abierto y `apostable === false`                    | `BLOQUEADA`          |
| abierto                                            | `LIBRE`              |

### Las transiciones

Una por estado de destino, con la forma de `@apuestas-deportivas/maquina-estados` (la misma de la píldora). Su
origen: los estados de la tabla, y además su propio destino, para poder actualizar la cuota
sin cambiar de estado. Su guarda: «`situar` dice mi destino». Su efecto, `anotar`: guarda
descripción, cuota, tendencia y si está apostada.

| Transición          | Destino              | Desde                                                    |
| ------------------- | -------------------- | -------------------------------------------------------- |
| `QUEDAR_LIBRE`      | `LIBRE`              | `SIN_DATOS` y las del cuadro (abiertas y suspendidas)    |
| `ELEGIR`            | `ELEGIDA`            | ídem                                                     |
| `BLOQUEAR`          | `BLOQUEADA`          | ídem                                                     |
| `SUSPENDER`         | `SUSPENDIDA`         | ídem                                                     |
| `SUSPENDER_ELEGIDA` | `SUSPENDIDA_ELEGIDA` | ídem                                                     |
| `CERRAR`            | `PENDIENTE`          | ídem                                                     |
| `GANAR`             | `GANADORA`           | ídem, y `PENDIENTE`                                      |
| `PERDER`            | `PERDEDORA`          | ídem, y `PENDIENTE`                                      |
| `ANULAR`            | `ANULADA`            | ídem, y `PENDIENTE`                                      |

### Quién elige la transición

Como en la píldora, `alRecibir`: mira con `situar` qué estado toca, toma su transición de la
tabla `HACIA`, y la hace si se puede (origen y guarda). Si no, el dato se ignora y no es un
error: es un dato que llega tarde.

### Qué hace una pulsación

En el hook, `alPulsar`, un `switch` sobre el estado como en el contador:

| Estado                            | Al pulsar          |
| --------------------------------- | ------------------ |
| `LIBRE`                           | `onElegir()`       |
| `ELEGIDA`, `SUSPENDIDA_ELEGIDA`   | `onQuitar()`       |
| los demás                         | (deshabilitado)    |

### Sin `crear…` ni efectos

La píldora necesitaba `crearPildora`, porque sus temporizadores disparan transiciones cuando
nadie tiene la máquina a mano. Aquí no hay temporizadores: de `@apuestas-deportivas/maquina-estados` se usan
solo las funciones puras (`sePuede`, `transicionar`) y no `crearMaquina`, y el hook guarda la
máquina en un `useState`.

Y la transición se hace **durante el render**, no en un `useEffect`: el hook compara los
datos con los anteriores y, si cambian, transiciona ahí mismo. Es lo que recomienda React
para ajustar el estado cuando cambian las props («You Might Not Need an Effect»); se ahorra
un render y un fotograma vacío al montarse.

## Los ficheros

```
BotonSeleccion/
├── BotonSeleccion.tsx                la plantilla: un <button> con data-estado
├── useBotonSeleccion.ts              la lógica: la máquina en React, los textos (uno por
│                                     estado), qué hace una pulsación y el destello
├── BotonSeleccion.MaquinaEstados.ts  la máquina: Pasos 0 a 3, y situar
├── BotonSeleccion.module.css         el aspecto: por data-estado, data-tendencia y
│                                     data-apostada
├── README.md
└── imagenes/
```

Los colores son variables con un valor por defecto que la aplicación puede cambiar:
`--catalogo-elegida`, `--catalogo-apostada`, `--catalogo-sube`, `--catalogo-baja`,
`--catalogo-aviso`… Con «reducir movimiento», no destella.

## Las pruebas

En `tests/unitarias/BotonSeleccion/`:

| Fichero                                    | Qué prueba                                                                                                                         |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `BotonSeleccion.MaquinaEstados.test.ts`    | `situar` caso a caso; que dentro del cuadro se va a donde digan los datos; que los finales no se mueven pero se enteran de `apostada`. |
| `BotonSeleccion.test.tsx`                  | Lo que pinta cada estado, a quién avisa al pulsar (y que no se marca solo), el destello, que un objeto nuevo con lo mismo no cambia nada, y que un dato viejo se ignora. |

## Las imágenes de este README

Capturas reales de la app de pruebas (`npm run app`, ruta `/boton-seleccion`), con Playwright
en Chromium y a doble resolución: una por fila de la tabla de casos. El GIF, pulsando los
mandos del laboratorio, un fotograma por paso, montado con `ffmpeg` a 1,8 s por fotograma.

Si cambia el aspecto o un texto, hay que volver a hacerlas.
