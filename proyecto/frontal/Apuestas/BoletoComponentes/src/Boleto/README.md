# Boleto

El ticket de la apuesta. Las selecciones **no se eligen aquí**: se eligen en las tarjetas de
mercado y le llegan como líneas. Lo suyo es el importe, la cuenta y validar.

```tsx
<Boleto
  lineas={lineas}
  onQuitar={(seleccionId) => …}
  onValidar={(apuesta) => …}
/>
```

## Las props

| Prop        | Tipo                              | Qué es                                                                                           |
| ----------- | --------------------------------- | ------------------------------------------------------------------------------------------------ |
| `lineas`    | `readonly DatosLinea[]`           | Las selecciones elegidas, todas las que hay ahora, en el orden en que se imprimen.               |
| `onQuitar`  | `(seleccionId) => void`, opcional | Se ha pulsado la × de una línea. El boleto no la quita: se la quita quien lleva las selecciones. |
| `onValidar` | `(apuesta) => void`, opcional     | El boleto se ha validado: lo que se apuesta (tipo, líneas, importe, total y ganancia).           |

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
  ABIERTO --> ABIERTO: ANOTAR · SUBIR_IMPORTE · BAJAR_IMPORTE
  VACIO --> VACIO: SUBIR_IMPORTE · BAJAR_IMPORTE
  ABIERTO --> VALIDANDO: PULSAR
  VALIDANDO --> ABIERTO: SOLTAR · ANOTAR
  VALIDANDO --> VACIO: VACIAR
  VALIDANDO --> VALIDADO: VALIDAR (a los 900 ms)
  ABIERTO --> VALIDADO: VALIDAR (teclado)
  VALIDADO --> VACIO: CORTAR
  VALIDADO --> ABIERTO: CORTAR_Y_SEGUIR
```

Además, desde cualquiera, `DESTRUIR` → `DESTRUIDO`, al salir del DOM: para el temporizador.

| Estado      | Qué se ve                                           | Qué se puede hacer                          |
| ----------- | --------------------------------------------------- | ------------------------------------------- |
| `VACIO`     | «Pulsa una cuota y sale impresa aquí.»              | Elegir el importe.                          |
| `ABIERTO`   | Las líneas y la cuenta.                             | Quitar líneas, cambiar el importe, validar. |
| `VALIDANDO` | El papel tiembla, el sello baja, el botón se llena. | Soltar.                                     |
| `VALIDADO`  | El sello puesto y el código de barras.              | Cortarlo y pedir otro.                      |

Que la apuesta sea **combinada o simples no es un estado**: es una cuenta sobre las líneas,
y vale igual abierto, validando y validado. Va en las propiedades (`tipo`).

### Las transiciones

| Transición                       | Destino           | Desde                           | Guarda                   |
| -------------------------------- | ----------------- | ------------------------------- | ------------------------ |
| `ANOTAR`                         | `ABIERTO`         | `VACIO`, `ABIERTO`, `VALIDANDO` | llegan líneas            |
| `VACIAR`                         | `VACIO`           | ídem                            | no llega ninguna         |
| `SUBIR_IMPORTE`, `BAJAR_IMPORTE` | el mismo (`null`) | `VACIO`, `ABIERTO`              | hay otro importe al lado |
| `PULSAR`                         | `VALIDANDO`       | `ABIERTO`                       | —                        |
| `SOLTAR`                         | `ABIERTO`         | `VALIDANDO`                     | —                        |
| `VALIDAR`                        | `VALIDADO`        | `ABIERTO`, `VALIDANDO`          | —                        |
| `CORTAR`                         | `VACIO`           | `VALIDADO`                      | fuera no hay selecciones |
| `CORTAR_Y_SEGUIR`                | `ABIERTO`         | `VALIDADO`                      | fuera hay selecciones    |
| `DESTRUIR`                       | `DESTRUIDO`       | cualquiera menos él             | —                        |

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
| `importe`                                                                | Uno de `IMPORTES`: 1, 2, 5, 10, 20, 50, 100. Empieza en 10.                                                                |
| `tipo`                                                                   | `combinada`, `simples` o `null` (vacío).                                                                                   |
| `textoTipo`                                                              | «Simple», «Doble», «Triple», «Combinada de 4», «2 simples»…                                                                |
| `cuotaTotal`                                                             | En una combinada, el producto de las cuotas.                                                                               |
| `totalApostado`                                                          | El importe, o el importe por cada línea en simples.                                                                        |
| `ganancia`                                                               | Lo que se puede ganar.                                                                                                     |
| `etiquetaGanancia`                                                       | «Puedes ganar», o «Ganas hasta» en simples.                                                                                |
| `textoCuotaTotal`, `textoImporte`, `textoTotalApostado`, `textoGanancia` | Lo que se lee en el ticket, ya con su formato.                                                                             |
| `textoValidar`                                                           | Lo que dice el botón de validar: «Elige una cuota para jugar», «¡Mantén pulsado y a por 38,85 €!» o «¡Aguanta, aguanta…!». |
| `temporizador`                                                           | El de validar. Se guarda para pararlo.                                                                                     |

## Las cuentas: `calcular`

- **Combinada**: todas las líneas son de mercados distintos. Se apuesta una vez y la
  ganancia es el importe por el producto de las cuotas.
- **Simples**: hay dos líneas del mismo mercado, que no pueden ganar las dos. Va una apuesta
  por línea, y la ganancia es **lo máximo**: el importe por la mejor cuota de cada mercado.
- El dinero se redondea **al céntimo**: `1,85 × 2,1 × 10` no da `38,85` en coma flotante.

| Líneas                                     | Tipo      | Apostado (a 10 €) | Ganancia |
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

| Fichero                                | Qué prueba                                                                                                                                                                                            |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Boleto/Boleto.MaquinaEstados.test.ts` | La máquina sin React: las cuentas caso a caso, el importe y sus extremos, el temporizador de validar, que soltar o cambiar las líneas lo cancela, que validado no cambia, cortar y destruir.          |
| `Boleto/Boleto.test.tsx`               | El componente con relojes falsos: lo que pinta en cada estado, que sigue a las líneas, la ×, el importe, validar manteniendo pulsado y con el teclado, el boleto sellado, StrictMode y el desmontaje. |
| `LineaBoleto/LineaBoleto.test.tsx`     | Lo que pinta, la × y la línea sin ×.                                                                                                                                                                  |

Comprobado rompiendo el código a propósito: sumar todas las cuotas en simples, no parar el
temporizador al soltar, dejar que el validado siga a las selecciones, no avisar al validar,
no redondear al céntimo y dejar pulsar un boleto vacío. Cada cambio lo detecta al menos un
test.
