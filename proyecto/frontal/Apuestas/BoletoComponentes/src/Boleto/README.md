# Boleto

El ticket de la apuesta. Las selecciones **no se eligen aquí**: se eligen en las tarjetas de
mercado y le llegan como líneas, igual que el importe. Lo suyo es lo que pasa en la pantalla:
cómo se dice la cuenta, y validar.

No guarda nada del negocio. Los modelos (una línea, una apuesta), las cuentas y los importes
son de `@apuestas-deportivas/boleto-estado`; aquí están las palabras y el temporizador.

```tsx
<Boleto
  lineas={lineas}
  importe={importe}
  onQuitar={(seleccionId) => …}
  onSubirImporte={() => …}
  onBajarImporte={() => …}
  onValidar={(apuesta) => …}
/>
```

## Las props

| Prop                               | Tipo                              | Qué es                                                                                                        |
| ---------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `lineas`                           | `readonly DatosLinea[]`           | Las selecciones elegidas, todas las que hay ahora, en el orden en que se imprimen.                            |
| `importe`                          | `number`, opcional                | Cuánto se apuesta. Lo lleva quien usa el boleto; sin él, 10 €.                                                |
| `onQuitar`                         | `(seleccionId) => void`, opcional | Se ha pulsado la × de una línea. El boleto no la quita: se la quita quien lleva las selecciones.              |
| `onSubirImporte`, `onBajarImporte` | `() => void`, opcional            | Se ha pulsado + o −. El boleto no cambia el importe: lo cambia quien lo lleva.                                |
| `onValidar`                        | `(apuesta) => void`, opcional     | El boleto se ha validado: lo que se apuesta (tipo, líneas, importe, total, ganancia y los textos del ticket). |
| `onCortar`                         | `() => void`, opcional            | El validado se ha cortado: queda un boleto nuevo, y el cortado hay que guardarlo.                             |

Una `DatosLinea` lleva `seleccionId`, `mercadoId`, `descripcion`, `evento` y `cuota`. El
`mercadoId` es para saber si dos líneas son del mismo mercado.

## La máquina de estados

En `Boleto.MaquinaEstados.ts`, con los pasos de dia8.md y la lógica de
`@apuestas-deportivas/maquina-estados`. Con `crearMaquina`, como la píldora, porque tiene un
temporizador: el que valida al mantener pulsado.

```mermaid
stateDiagram-v2
  direction LR
  [*] --> VACIO
  VACIO --> ABIERTO: ANOTAR (llegan líneas)
  ABIERTO --> VACIO: VACIAR (se quedan en ninguna)
  ABIERTO --> ABIERTO: ANOTAR (otras líneas, u otro importe)
  VACIO --> VACIO: VACIAR (otro importe)
  ABIERTO --> VALIDANDO: PULSAR
  VALIDANDO --> ABIERTO: SOLTAR · ANOTAR
  VALIDANDO --> VACIO: VACIAR
  VALIDANDO --> VALIDADO: VALIDAR (a los 900 ms)
  ABIERTO --> VALIDADO: VALIDAR (teclado)
  VALIDADO --> VACIO: CORTAR
  VALIDADO --> ABIERTO: CORTAR_Y_SEGUIR
```

Además, desde cualquiera, `DESTRUIR` → `DESTRUIDO`, al salir del DOM: para el temporizador.

| Estado      | Qué se ve                                           | Qué se puede hacer                                      |
| ----------- | --------------------------------------------------- | ------------------------------------------------------- |
| `VACIO`     | «Pulsa una cuota y sale impresa aquí.»              | Pedir otro importe.                                     |
| `ABIERTO`   | Las líneas y la cuenta.                             | Pedir que se quite una línea u otro importe, y validar. |
| `VALIDANDO` | El papel tiembla, el sello baja, el botón se llena. | Soltar.                                                 |
| `VALIDADO`  | El sello puesto y el código de barras.              | Cortarlo y pedir otro.                                  |

Que la apuesta sea **combinada o simples no es un estado**: es una cuenta sobre las líneas,
y vale igual abierto, validando y validado. Va en las propiedades (`tipo`).

### Las transiciones

| Transición        | Destino     | Desde                           | Guarda                   |
| ----------------- | ----------- | ------------------------------- | ------------------------ |
| `ANOTAR`          | `ABIERTO`   | `VACIO`, `ABIERTO`, `VALIDANDO` | llegan líneas            |
| `VACIAR`          | `VACIO`     | ídem                            | no llega ninguna         |
| `PULSAR`          | `VALIDANDO` | `ABIERTO`                       | —                        |
| `SOLTAR`          | `ABIERTO`   | `VALIDANDO`                     | —                        |
| `VALIDAR`         | `VALIDADO`  | `ABIERTO`, `VALIDANDO`          | —                        |
| `CORTAR`          | `VACIO`     | `VALIDADO`                      | fuera no hay selecciones |
| `CORTAR_Y_SEGUIR` | `ABIERTO`   | `VALIDADO`                      | fuera hay selecciones    |
| `DESTRUIR`        | `DESTRUIDO` | cualquiera menos él             | —                        |

- **`PULSAR`** programa un temporizador de `MS_PARA_VALIDAR` (900 ms) que dispara `VALIDAR`.
  Cualquier otra transición lo para.
- **Si cambian las líneas con el botón pulsado, se cancela**: lo que se iba a validar ya no
  es lo que se ve.
- **`VALIDADO` no sigue a las selecciones**: el ticket sellado conserva lo que se apostó
  aunque fuera se vacíen. Al cortarlo se le dicen las que haya entonces, y la máquina
  decide: sin ninguna, `CORTAR` lo deja vacío; con alguna, `CORTAR_Y_SEGUIR` lo deja
  abierto con ellas.
- **`VALIDAR` avisa desde su efecto**: `PULSAR` y `VALIDAR` llevan como parámetro a quién
  avisar (`alValidar`), y el efecto de `VALIDAR` le da la apuesta. El hook no mira el estado
  para saber si se ha validado.
- **Con el teclado no se mantiene pulsado**: Intro o espacio validan en el acto.
- **Con el botón pulsado nada cambia de tamaño**: las líneas conservan su × hasta que el
  boleto está validado. Si se quitaran al pulsar, las líneas encogerían, el botón se
  escaparía de debajo del dedo y el navegador lo daría por soltado.

### Las propiedades

Todo lo que se pinta lo dejan escrito los efectos, también los textos con su formato: el
hook no calcula ni da formato a nada.

| Propiedad                                                                | Qué guarda                                                                                                                 |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `lineas`                                                                 | Las selecciones impresas.                                                                                                  |
| `importe`                                                                | El que llega de fuera.                                                                                                     |
| `puedeSubir`, `puedeBajar`                                               | Si hay un importe vecino al que pasar y el boleto está para tocarse (ni pulsado ni validado).                              |
| `tipo`                                                                   | `combinada`, `simples` o `null` (vacío).                                                                                   |
| `textoTipo`                                                              | «Simple», «Doble», «Triple», «Combinada de 4», «2 simples»…                                                                |
| `cuotaTotal`                                                             | En una combinada, el producto de las cuotas.                                                                               |
| `totalApostado`                                                          | El importe, o el importe por cada línea en simples.                                                                        |
| `ganancia`                                                               | Lo que se puede ganar.                                                                                                     |
| `etiquetaGanancia`                                                       | «Puedes ganar», o «Ganas hasta» en simples.                                                                                |
| `textoCuotaTotal`, `textoImporte`, `textoTotalApostado`, `textoGanancia` | Lo que se lee en el ticket, ya con su formato.                                                                             |
| `textoValidar`                                                           | Lo que dice el botón de validar: «Elige una cuota para jugar», «¡Mantén pulsado y a por 38,85 €!» o «¡Aguanta, aguanta…!». |
| `cortes`                                                                 | Cuántos boletos se han cortado ya. Cada corte deja papel nuevo.                                                            |
| `temporizador`                                                           | El de validar. Se guarda para pararlo.                                                                                     |

## Cortar y pedir otro

El boleto validado cuelga hasta que el jugador pulsa «Cortar y pedir otro». Entonces:

- **Una cuchilla cruza el papel** por arriba, y **sale papel nuevo** de la ranura. La
  propiedad `cortes` cuenta los cortes; la plantilla la usa de `key`, así que React crea el
  ticket de nuevo y sus animaciones de entrada vuelven a pasar.
- **El efecto de cortar avisa** (`onCortar`): el cortado ya no es cosa de esta máquina.
  Quien lo usa lo guarda, y aparece en la bandeja (`BandejaBoletos`) cayendo: la caída es
  la animación de entrada del resguardo, no una de salida del ticket.

## El botón que llama

Con algo que apostar (`ABIERTO`), del botón de validar salen dos ondas, como un radar. Son
sombras (`box-shadow`) y no elementos: el botón recorta lo que se sale de él, por la carga
que lo llena al pulsar, pero no su sombra.

## Las cuentas

Los números no se hacen aquí: los hace `calcularCuenta`, de `boleto-estado` (combinada o
simples, total apostado, ganancia, al céntimo). `calcular`, en la máquina, le añade cómo se
dice: «Simple», «Doble», «Triple», «Combinada de 4», «2 simples», y «Puedes ganar» o «Ganas
hasta». Los efectos lo dejan todo escrito en las propiedades, con su formato.

| Líneas                                     | Se dice   | Apostado (a 10 €) | Ganancia |
| ------------------------------------------ | --------- | ----------------- | -------- |
| Real Madrid (1,85)                         | Simple    | 10 €              | 18,50 €  |
| Real Madrid + Más de 2,5 (2,10)            | Doble     | 10 €              | 38,85 €  |
| Real Madrid + Empate (3,60), mismo mercado | 2 simples | 20 €              | 36,00 €  |

## El aspecto

Por `data-estado` y `data-tipo`, en `Boleto.module.css`. Colores en variables `--boleto-…`
con valor por defecto.

- **Cada línea se imprime** al montarse (`LineaBoleto.module.css`): aparece a saltos y un
  cabezal negro la recorre.
- **El papel da un tirón** cada vez que cambia el número de líneas (`data-tiron`).
- **La ganancia se subraya** con rotulador cada vez que cambia la cifra: el `<dd>` lleva la
  cifra como `key`, así que React lo crea de nuevo y la animación vuelve a pasar.
- **El sello** baja mientras se mantiene pulsado (`data-fase="bajando"`) y cae de golpe al
  validarse (`data-fase="puesto"`), con una sacudida del boleto entero.
- Con `prefers-reduced-motion`, las animaciones se quedan en nada.

## Las pruebas

| Fichero                                | Qué prueba                                                                                                                                                                                                       |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Boleto/Boleto.MaquinaEstados.test.ts` | La máquina sin React: cómo se dice cada cuenta, el importe que llega de fuera y sus extremos, el temporizador de validar, que soltar o cambiar las líneas lo cancela, que validado no cambia, cortar y destruir. |
| `Boleto/Boleto.test.tsx`               | El componente con relojes falsos: lo que pinta en cada estado, que sigue a las líneas, la ×, el importe, validar manteniendo pulsado y con el teclado, el boleto sellado, StrictMode y el desmontaje.            |
| `LineaBoleto/LineaBoleto.test.tsx`     | Lo que pinta, la × y la línea sin ×.                                                                                                                                                                             |

Comprobado rompiendo el código a propósito (las cuentas, ahora en `boleto-estado`): sumar
todas las cuotas en simples, no parar el
temporizador al soltar, dejar que el validado siga a las selecciones, no avisar al validar,
no redondear al céntimo y dejar pulsar un boleto vacío. Cada cambio lo detecta al menos un
test.
