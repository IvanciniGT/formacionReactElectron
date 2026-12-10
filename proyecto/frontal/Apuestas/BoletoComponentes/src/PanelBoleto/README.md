# PanelBoleto

La impresora de tickets pegada al borde derecho de la pantalla, con el [Boleto](../Boleto/README.md)
colgando de ella y la bandeja de los boletos guardados al pie. No sabe de apuestas: sabe
salir, esconderse y avisar.

```tsx
<PanelBoleto
  lineas={lineas}
  onQuitar={…}
  onValidar={…}
  onCortar={…}
  guardados={boletosGuardados}
  saliendo={elJugadorSeVa}
  onQuedarse={…}
  onDescartar={…}
/>
```

## Las props

Las del `Boleto` (`lineas`, `onQuitar`, `onValidar`, `onCortar`), los boletos guardados y
las del aviso:

| Prop          | Tipo                                   | Qué es                                                                                                    |
| ------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `guardados`   | `readonly ApuestaGuardada[]`, opcional | Las apuestas hechas, la última la primera. Son las de la bandeja, salvo la que sigue colgando sin cortar. |
| `saliendo`    | `boolean`, opcional                    | El jugador intenta irse de la página. Lo dice quien sabe de navegación.                                   |
| `onQuedarse`  | `() => void`, opcional                 | Ha respondido «Me quedo».                                                                                 |
| `onDescartar` | `() => void`, opcional                 | Ha respondido «Tirar el boleto»: quien lleva las selecciones las vacía y le deja ir.                      |

## Lo que enseña

De arriba abajo, tres cosas:

- **El boleto actual, sin validar**: las selecciones elegidas, colgando de la impresora.
- **El boleto recién validado**: el mismo ticket, sellado, hasta que el jugador lo corta.
  Ya es una apuesta hecha (está la primera en `guardados`), pero mientras cuelga no se
  enseña en la bandeja: el panel lleva la cuenta en su máquina (`colgados`).
- **Los anteriores**: la bandeja «Mis boletos», al pie. Asoman los tres últimos resguardos;
  al pulsar uno sube el boleto entero para volver a verlo. Sin boletos guardados, no hay
  bandeja.

El panel no guarda ninguno de ellos: le llegan por `lineas` y `guardados`, y avisa con
`onValidar` y `onCortar` para que quien lo usa los guarde.

## Cuándo sale y cuándo se esconde

- **Sale solo** cuando cambian las selecciones: al añadir una y al quitarla, aunque sea la
  última. Al montarse solo sale si ya hay alguna.
- **Se esconde solo** a los 5 segundos (`MS_PARA_OCULTARSE`), salvo que el jugador esté con
  él: con el puntero encima o con el foco dentro, no se esconde. Al dejarlo, la cuenta
  empieza entera.
- **A mano**: la flecha de la impresora lo esconde, y la pestaña «Boleto», que queda en el
  borde con el número de selecciones, lo saca.
- **Si el jugador se va** con selecciones sin validar, sale con el aviso y no se esconde
  hasta que responde. Con el boleto vacío no avisa.

Escondido sigue en el DOM, fuera de la pantalla, con `inert`: no se llega a él con el
tabulador ni lo lee un lector de pantalla.

## La máquina de estados

```mermaid
stateDiagram-v2
  direction LR
  [*] --> OCULTO
  OCULTO --> VISIBLE: ENSENAR (cambian las selecciones) · MOSTRAR (la pestaña)
  VISIBLE --> VISIBLE: ENSENAR · ATENDER · DESATENDER
  VISIBLE --> OCULTO: OCULTAR (a mano, o a los 5 s)
  OCULTO --> AVISANDO: AVISAR
  VISIBLE --> AVISANDO: AVISAR
  AVISANDO --> VISIBLE: QUEDARSE
  AVISANDO --> OCULTO: DESCARTAR
```

Además, `CONTAR`, `COLGAR`, `DESCOLGAR` y `DESTRUIR`.

Cuando llega cuántas selecciones hay, la máquina decide si es noticia. Lo es siempre que
cambian, salvo la primera vez que se dice, si el boleto está vacío: `pendientes` nace en
`null` para saber que nadie lo ha dicho todavía. Si es noticia, `ENSENAR` saca el panel; si
no, o si está avisando, `CONTAR` solo lo apunta. El panel nace siempre `OCULTO`, también con
selecciones: sale en cuanto se lo dicen, por la máquina.

**Entrar y salir de la pantalla no son estados.** Es lo que pasa entre `OCULTO` y `VISIBLE`,
y lo pone el CSS. Entra **de golpe**, como algo que cae de lado: acelera, choca contra su
tope con un fogonazo en el canto, y rebota cada vez menos; con el choque, la impresora da un
bote y el boleto que cuelga se va de lado y vuelve como un péndulo. Sale seco, con una
`transition`.

| Propiedad      | Qué guarda                                                                                                     |
| -------------- | -------------------------------------------------------------------------------------------------------------- |
| `pendientes`   | Cuántas selecciones hay sin validar; `null` hasta que se dice por primera vez. Con cero, `AVISAR` no se puede. |
| `atendido`     | El jugador está con el panel (puntero encima o foco dentro).                                                   |
| `colgados`     | Cuántos boletos validados siguen colgando sin cortar (0 o 1): esos aún no caen a la bandeja.                   |
| `temporizador` | El que lo esconde. Solo corre en `VISIBLE` y sin atender.                                                      |

Todos los efectos acaban en `conTemporizador`, que deja el temporizador como toca en el
estado al que se va: así nunca hay más de uno vivo.

## Las pruebas

| Fichero                                          | Qué prueba                                                                                                                                        |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PanelBoleto/PanelBoleto.MaquinaEstados.test.ts` | La máquina sin React: el temporizador y cuándo se reinicia o se para, atender, el aviso y sus respuestas, destruir.                               |
| `PanelBoleto/PanelBoleto.test.tsx`               | Con relojes falsos: que sale al cambiar las selecciones y se esconde solo, `inert`, la pestaña y la flecha, puntero y foco, el aviso, StrictMode. |
| `PanelBoletoConectado/…test.tsx`                 | Contra el store: las líneas salen del slice, y quitar, validar y tirar vuelven a él.                                                              |
| `TarjetaMercadoConBoleto/…test.tsx`              | Con los dos slices: de la tarjeta al boleto y vuelta, «nunca todas», lo apostado.                                                                 |
