# PildoraEstadoEvento

La píldora que dice **cuándo empieza o cómo va un evento**, contado como lo quiere leer el
jugador (dia9.md): «Mañana a las 20:00», «Empieza en 34 minutos», «Debía empezar hace 5
minutos», «EN JUEGO», «Aplazado · el sábado a las 18:30»…

<img src="imagenes/ciclo.gif" width="734" alt="Un evento desde una hora antes de empezar hasta que finaliza">

El texto cambia solo, **justo en el momento en que tiene que cambiar**: ni antes ni después,
y sin refrescar cada X segundos.

## De un vistazo

Un mismo momento visto de tres formas: lo que se escribe, lo que la píldora guarda dentro y
lo que hay en el store. El evento es el `e1` de los dobles de prueba
(«Atlético Ribera - Deportivo Norte»), que empieza a las **19:00 UTC** (21:00 en Madrid). En el
servidor son las **18:26:00 UTC**, y el reloj del navegador va 1,5 s por detrás.

### La marca

```tsx
// Con los datos sueltos
<PildoraEstadoEvento
  estado="programado"
  comienzo={new Date("2030-05-11T19:00:00Z")}
  desfaseMs={1500}
/>

// Conectada: los mismos datos, sacados del store por el id
<PildoraEstadoEventoConectada eventoId="e1" />
```

Las dos pintan el mismo HTML. La clase sale de CSS Modules y lleva un sufijo que pone Vite
(`_pildora_1x2ab`); lo que el CSS mira de verdad es `data-estado`:

```html
<span class="_pildora_1x2ab" data-estado="CUENTA_ATRAS_MINUTOS">
  <time datetime="2030-05-11T19:00:00.000Z">Empieza en 34 minutos</time>
</span>
```

### El estado interno: la máquina

Lo que guarda la píldora (`MaquinaInternaDeEstados`): el estado y sus propiedades. No sale de
ella: React lo tiene en un `useState` del hook. Las fechas son `Date`; aquí, en ISO.

```json
{
  "estado": "CUENTA_ATRAS_MINUTOS",
  "propiedades": {
    "comienzo": "2030-05-11T19:00:00.000Z",
    "nuevoComienzo": null,
    "desfaseMs": 1500,
    "minutos": 34,
    "temporizador": 17,
    "texto": "Empieza en 34 minutos",
    "fecha": "2030-05-11T19:00:00.000Z"
  }
}
```

- `minutos: 34`: faltan 34 minutos exactos, y el texto los dice.
- `texto` y `fecha`: lo que se pinta. Lo dejó escrito la transición que trajo la píldora a
  este estado; el hook solo lo saca.
- `temporizador`: el id del único `setTimeout` vivo. Vence a las 18:26:30 UTC, cuando el
  redondeo pasa a dar 33.

### El estado global: el store

Solo lo usa la **conectada**: lee el slice `catalogo` de `catalogo-estado-bueno`. Lo que no le
hace falta a la píldora va como `…`.

```json
{
  "catalogo": {
    "listado": {
      "filtro": {},
      "eventos": [
        {
          "id": "e1",
          "nombre": "Atlético Ribera - Deportivo Norte",
          "comienzo": "2030-05-11T19:00:00.000Z",
          "nuevoComienzo": null,
          "tipo": { "id": "futbol", "nombre": "Fútbol" },
          "estado": "programado",
          "enDirecto": false,
          "mercadoPrincipal": { "…": "…" }
        }
      ],
      "desfaseRelojMs": 1500,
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

Lo que lee la conectada, con estos datos:

| Selector                       | Lee                                                   | Da                                |
| ------------------------------ | ----------------------------------------------------- | --------------------------------- |
| `seleccionarEventoPorId`       | `evento.detalle` si es `e1`; si no, `listado.eventos` | el evento `e1` del listado        |
| `seleccionarDesfaseRelojPorId` | el desfase del sitio de donde salió el evento         | `1500` (el del listado)           |
| `seleccionarCargandoEventos`   | `listado.carga`, `evento.carga`                       | `false`: no se está cargando nada |
| `seleccionarCargaCatalogo`     | `listado.carga`                                       | `"listo"`                         |
| `seleccionarCargaEvento`       | `evento.carga`                                        | `"inactivo"`                      |

Con eso arma las props de arriba: `estado`, `comienzo`, `nuevoComienzo` y `desfaseMs`. Si el
evento abierto fuera `e1`, el que manda es `evento.detalle`, porque es el que se mantiene al
día en tiempo real. Si `e1` no está y no se está cargando nada, la píldora recibe
`estado="noEncontrado"` y dice «No disponible».

## Índice

- [De un vistazo](#de-un-vistazo)
- [Usarla](#usarla)
- [Cómo se ve, estado a estado](#cómo-se-ve-estado-a-estado)
- [En movimiento](#en-movimiento)
- [La máquina de estados](#la-máquina-de-estados)
- [Las reglas del reloj](#las-reglas-del-reloj)
- [La hora del servidor: el desfase](#la-hora-del-servidor-el-desfase)
- [Los ficheros](#los-ficheros)
- [Las pruebas](#las-pruebas)
- [Las imágenes de este README](#las-imágenes-de-este-readme)

## Usarla

Hay dos versiones. La de **datos sueltos** (esta carpeta) no sabe nada de Redux: se le dan
los datos del evento por props.

```tsx
import { PildoraEstadoEvento } from "@apuestas-deportivas/catalogo-componentes";

<PildoraEstadoEvento
  estado="programado"
  comienzo={new Date("2026-12-11T19:00:00Z")}
/>

// Aplazado, con la fecha nueva
<PildoraEstadoEvento
  estado="aplazado"
  comienzo={evento.comienzo}
  nuevoComienzo={evento.nuevoComienzo}
/>

// Con la hora del servidor (ver «El desfase», más abajo)
<PildoraEstadoEvento estado={e.estado} comienzo={e.comienzo} desfaseMs={desfase} />

// Quien la usa no tiene el evento
<PildoraEstadoEvento estado="noEncontrado" />
```

La **conectada** (`../PildoraEstadoEventoConectada`) recibe solo el id, busca el evento en el
slice `catalogo` y le pasa a esta lo que necesita, desfase incluido:

```tsx
<PildoraEstadoEventoConectada eventoId="e1" />
```

### Las props

Son lo que la máquina recibe de fuera, tal cual (`EntradaPildora`), como en el contador las
props son los parámetros de `iniciarConteo`.

| Prop            | Tipo                                                                                                                                             | Qué es                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `estado`        | `EstadoEvento` (de `catalogo-servicios-api`): `programado`, `enJuego`, `interrumpido`, `finalizado`, `aplazado`, `cancelado`; o `"noEncontrado"` | El estado del **evento**, el que dice el backend.                                          |
| `comienzo`      | `Date`                                                                                                                                           | Cuándo empieza. Obligatorio salvo en `noEncontrado`.                                       |
| `nuevoComienzo` | `Date \| null`, opcional                                                                                                                         | Solo en un aplazado: la fecha nueva, si ya se sabe.                                        |
| `desfaseMs`     | `number`, opcional (0)                                                                                                                           | Cuánto va el reloj del servidor por delante del navegador, calculado al recibir los datos. |

No tiene salidas (`on…`): solo informa.

### Dos «estados» que no hay que confundir

- El estado del **evento** (`programado`, `enJuego`…) lo manda el backend y viene de la
  librería de modelos, `catalogo-servicios-api`. La píldora no lo define: lo importa.
- El estado de la **píldora** (`HOY`, `CUENTA_ATRAS_MINUTOS`, `CON_RETRASO`…) es del
  componente: **uno por cada texto distinto que enseña**. Un evento `programado` pasa por
  diez estados de la píldora sin que el backend diga nada: los mueve el reloj.

## Cómo se ve, estado a estado

Capturas reales de la app de pruebas, con el reloj de la página parado el **jueves 10 de
diciembre de 2026 a las 10:00** (hora de Madrid).

### Programado, a más de 6 horas: el día y la hora

| Estado        | Cuándo                                | Se ve                                                                                 |
| ------------- | ------------------------------------- | ------------------------------------------------------------------------------------- |
| `OTRO_MES`    | Otro mes (o el mismo mes de otro año) | <img src="imagenes/estado-OTRO_MES.png" width="273" alt="El 19 de enero a las 21:00"> |
| `ESTE_MES`    | Este mes, dentro de 7 días o más      | <img src="imagenes/estado-ESTE_MES.png" width="273" alt="El día 18 a las 22:00">      |
| `ESTA_SEMANA` | Dentro de 2 a 6 días                  | <img src="imagenes/estado-ESTA_SEMANA.png" width="273" alt="El domingo a las 20:00">  |
| `MANANA`      | Mañana                                | <img src="imagenes/estado-MANANA.png" width="273" alt="Mañana a las 20:00">           |
| `HOY`         | Hoy, a más de 6 horas                 | <img src="imagenes/estado-HOY.png" width="273" alt="Hoy a las 23:59">                 |

Lo lejano se ve discreto, sin fondo; «Hoy» algo más marcado.

### Programado, a 6 horas o menos: la cuenta atrás

| Estado                 | Cuándo                | Se ve                                                                                         |
| ---------------------- | --------------------- | --------------------------------------------------------------------------------------------- |
| `CUENTA_ATRAS_HORAS`   | De 6 h a 59 min 30 s  | <img src="imagenes/estado-CUENTA_ATRAS_HORAS.png" width="273" alt="Empieza en 2 h 15 min">    |
| `CUENTA_ATRAS_MINUTOS` | De 59 min 30 s a 30 s | <img src="imagenes/estado-CUENTA_ATRAS_MINUTOS.png" width="273" alt="Empieza en 34 minutos">  |
| `ULTIMO_MINUTO`        | Menos de 30 s (late)  | <img src="imagenes/estado-ULTIMO_MINUTO.png" width="273" alt="Empieza en menos de un minuto"> |

### Programado, pero ya debería haber empezado

El backend todavía no ha dicho `enJuego`. Pasar a «En juego» solo lo decide el backend: la
píldora no se lo inventa.

| Estado            | Cuándo                         | Se ve                                                                                      |
| ----------------- | ------------------------------ | ------------------------------------------------------------------------------------------ |
| `DEBERIA_EMPEZAR` | De la hora justa a 1 min tarde | <img src="imagenes/estado-DEBERIA_EMPEZAR.png" width="273" alt="Debería estar empezando">  |
| `CON_RETRASO`     | 1 min tarde o más              | <img src="imagenes/estado-CON_RETRASO.png" width="273" alt="Debía empezar hace 5 minutos"> |

### Lo que dice el backend

| Estado         | El evento      | Se ve                                                                       |
| -------------- | -------------- | --------------------------------------------------------------------------- |
| `EN_JUEGO`     | `enJuego`      | <img src="imagenes/estado-EN_JUEGO.png" width="273" alt="EN JUEGO">         |
| `INTERRUMPIDO` | `interrumpido` | <img src="imagenes/estado-INTERRUMPIDO.png" width="273" alt="Interrumpido"> |
| `FINALIZADO`   | `finalizado`   | <img src="imagenes/estado-FINALIZADO.png" width="273" alt="Finalizado">     |
| `CANCELADO`    | `cancelado`    | <img src="imagenes/estado-CANCELADO.png" width="273" alt="Cancelado">       |

### Aplazado

Sin fecha, solo «Aplazado». Con fecha nueva, se dice como la de un programado, y también
cambia a medianoche (de «el sábado» a «mañana», y de «mañana» a «hoy»).

| Estado                       | Cuándo                   | Se ve                                                                                                           |
| ---------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `APLAZADO`                   | Sin fecha nueva          | <img src="imagenes/estado-APLAZADO.png" width="273" alt="Aplazado">                                             |
| `APLAZADO_HASTA_OTRO_MES`    | La fecha nueva, otro mes | <img src="imagenes/estado-APLAZADO_HASTA_OTRO_MES.png" width="273" alt="Aplazado · el 19 de enero a las 21:00"> |
| `APLAZADO_HASTA_ESTE_MES`    | Este mes, a 7 días o más | <img src="imagenes/estado-APLAZADO_HASTA_ESTE_MES.png" width="273" alt="Aplazado · el día 18 a las 22:00">      |
| `APLAZADO_HASTA_ESTA_SEMANA` | Dentro de 2 a 6 días     | <img src="imagenes/estado-APLAZADO_HASTA_ESTA_SEMANA.png" width="273" alt="Aplazado · el sábado a las 18:30">   |
| `APLAZADO_HASTA_MANANA`      | Mañana                   | <img src="imagenes/estado-APLAZADO_HASTA_MANANA.png" width="273" alt="Aplazado · mañana a las 18:30">           |
| `APLAZADO_HASTA_HOY`         | Hoy                      | <img src="imagenes/estado-APLAZADO_HASTA_HOY.png" width="273" alt="Aplazado · hoy a las 23:59">                 |

### Sin evento

| Estado          | Cuándo                                            | Se ve                                                                         |
| --------------- | ------------------------------------------------- | ----------------------------------------------------------------------------- |
| `SIN_DATOS`     | Antes de que lleguen los datos                    | (no se pinta)                                                                 |
| `NO_ENCONTRADO` | `estado="noEncontrado"`: quien la usa no lo tiene | <img src="imagenes/estado-NO_ENCONTRADO.png" width="273" alt="No disponible"> |
| `DESTRUIDO`     | La píldora ha salido del DOM                      | (no se pinta)                                                                 |

### Todos a la vez

<details>
<summary>La tabla de casos de la app de pruebas</summary>

<img src="imagenes/todos-los-casos.png" width="768" alt="Todos los casos de la píldora">

</details>

## En movimiento

Grabado en el laboratorio de la app de pruebas (`/pildora-estado-evento`), en el que la
página hace de backend, adelantando el reloj de la página a saltos. Encima de cada fotograma,
la hora de la página y lo que acaba de pasar.

### De una hora antes a finalizado

<img src="imagenes/ciclo.gif" width="734" alt="Cuenta atrás, retraso y estados del backend">

1. A las 20:00, un evento de las 21:01: **«Empieza en 1 h 1 min»** (`CUENTA_ATRAS_HORAS`).
2. Cada minuto cambia el texto; a 59 min 30 s pasa a **minutos** (`CUENTA_ATRAS_MINUTOS`).
3. Con menos de 30 s, **«menos de un minuto»** (`ULTIMO_MINUTO`), y late.
4. Llega la hora y el backend no dice nada: **«Debería estar empezando»**, y a partir del
   minuto, **«Debía empezar hace N minutos»**, cada minuto uno más.
5. El backend manda `enJuego`, `interrumpido`, `enJuego` y `finalizado`.

### Medianoche

<img src="imagenes/medianoche.gif" width="734" alt="De Mañana a Hoy a medianoche, y a 6 horas la cuenta atrás">

A las 23:59:30, «Mañana a las 07:59». A las 00:00 pasa a **«Hoy a las 07:59»**: lo que cuenta
son días de calendario, no de 24 horas. A las 01:59, a 6 horas, empieza la cuenta atrás.

### Aplazado

<img src="imagenes/aplazado.gif" width="734" alt="Aplazado sin fecha, con fecha, y la fecha cada medianoche">

Programado; el backend lo aplaza **sin fecha** («Aplazado»); después llega la **fecha nueva**,
el sábado («Aplazado · el sábado…»); a medianoche el sábado ya es **mañana**, y a la
siguiente, **hoy**.

### El reloj del servidor

<img src="imagenes/desfase.gif" width="734" alt="El mismo evento con el reloj del servidor en hora, por delante y por detrás">

El mismo evento, de dentro de 61 minutos según el navegador. Si el servidor va 10 minutos
por delante, en realidad faltan 51; si va por detrás, 71. La píldora cuenta con la hora del
servidor (ver [el desfase](#la-hora-del-servidor-el-desfase)).

## La máquina de estados

En `PildoraEstadoEvento.MaquinaEstados.ts`, con los pasos de dia8.md, como la del contador:

- **Paso 0, los tipos**: `DatosPildora` (las props), `PropiedadesPildora` y los parámetros de
  las transiciones.
- **Paso 1, los estados**: el `enum EstadoPildora`, y después las cuentas del reloj que deciden
  en cuál está un evento programado o aplazado.
- **Paso 2, las transiciones**: cada una, un objeto con nombre, origen, destino, guarda y
  efecto; todas juntas en `TransicionPildora`.
- **Paso 3, la lógica**: `crearPildora`, que arranca la máquina genérica desde `SIN_DATOS`.

Lo que no es de la píldora sino de cualquier máquina está aparte, en `MaquinaEstados.ts`: la
forma de una transición (`Transicion`, con sus contextos de guarda y efecto), `sePuede`,
`transicionar` y `crearMaquina`, que da la máquina con sus tres operaciones: `ejecutar`,
`ejecutarSiSePuede` y `sePuede`. Es genérico en los estados, las
propiedades y los parámetros; la píldora le pone los suyos y deja el resto igual.

### El dibujo completo

Los cuadros grandes agrupan estados: el detalle de cada uno, más abajo.

```mermaid
stateDiagram-v2
  direction LR

  [*] --> SIN_DATOS

  state "Programado (lo mueve el reloj)" as Programado
  state "Aplazado" as Aplazado

  SIN_DATOS --> Programado: programado
  SIN_DATOS --> EN_JUEGO: enJuego
  SIN_DATOS --> INTERRUMPIDO: interrumpido
  SIN_DATOS --> FINALIZADO: finalizado
  SIN_DATOS --> Aplazado: aplazado
  SIN_DATOS --> CANCELADO: cancelado

  Programado --> EN_JUEGO: EMPEZAR
  Programado --> Aplazado: APLAZAR…
  Programado --> CANCELADO: CANCELAR

  EN_JUEGO --> INTERRUMPIDO: INTERRUMPIR
  INTERRUMPIDO --> EN_JUEGO: EMPEZAR
  EN_JUEGO --> FINALIZADO: FINALIZAR
  INTERRUMPIDO --> FINALIZADO: FINALIZAR
  EN_JUEGO --> Aplazado: APLAZAR…
  INTERRUMPIDO --> Aplazado: APLAZAR…
  EN_JUEGO --> CANCELADO: CANCELAR
  INTERRUMPIDO --> CANCELADO: CANCELAR

  Aplazado --> Programado: programado
  Aplazado --> CANCELADO: CANCELAR

  FINALIZADO --> [*]
  CANCELADO --> [*]
```

Además, desde **cualquier** estado:

- **`PERDER`** → `NO_ENCONTRADO`, cuando llega `estado="noEncontrado"`. Olvida los datos: si el
  evento vuelve, entra como la primera vez, igual que desde `SIN_DATOS`.
- **`DESTRUIR`** → `DESTRUIDO`, cuando la píldora sale del DOM. Para el temporizador. Es final.

`FINALIZADO` y `CANCELADO` son finales: lo que llegue después se ignora (una respuesta vieja que
todavía dice `programado`, por ejemplo). Un aplazado **no** es final: puede volver con fecha.

### Programado: lo mueve el reloj

```mermaid
stateDiagram-v2
  direction LR

  OTRO_MES --> ESTE_MES: medianoche
  ESTE_MES --> ESTA_SEMANA: medianoche
  ESTA_SEMANA --> MANANA: medianoche
  MANANA --> HOY: medianoche

  OTRO_MES --> CUENTA_ATRAS_HORAS: a 6 h
  ESTE_MES --> CUENTA_ATRAS_HORAS: a 6 h
  ESTA_SEMANA --> CUENTA_ATRAS_HORAS: a 6 h
  MANANA --> CUENTA_ATRAS_HORAS: a 6 h
  HOY --> CUENTA_ATRAS_HORAS: a 6 h

  CUENTA_ATRAS_HORAS --> CUENTA_ATRAS_HORAS: cada minuto
  CUENTA_ATRAS_HORAS --> CUENTA_ATRAS_MINUTOS: a 59 min 30 s
  CUENTA_ATRAS_MINUTOS --> CUENTA_ATRAS_MINUTOS: cada minuto
  CUENTA_ATRAS_MINUTOS --> ULTIMO_MINUTO: a 30 s
  ULTIMO_MINUTO --> DEBERIA_EMPEZAR: a la hora
  DEBERIA_EMPEZAR --> CON_RETRASO: 1 min tarde
  CON_RETRASO --> CON_RETRASO: cada minuto
```

No es una cadena fija: **se puede saltar**. Si hoy es día 30, algo del día 3 del mes que viene
pasa de `OTRO_MES` a `ESTA_SEMANA` sin pasar por `ESTE_MES`; y un evento que llega con
2 horas de antelación entra directamente en `CUENTA_ATRAS_HORAS`. Por eso a cada estado del
reloj se llega **desde cualquiera** de ellos: el `origen` de todas es la misma lista, los
programables (las entradas, los del reloj y los aplazados), y lo que decide es la guarda:
«¿el reloj dice que toca este estado?».

Las flechas que vuelven al mismo estado («cada minuto») son la misma transición otra vez:
cambian los minutos del texto («30 minutos» → «29 minutos») sin cambiar de estado.

| Transición             | Destino                | Su guarda: el reloj dice…                 |
| ---------------------- | ---------------------- | ----------------------------------------- |
| `PASAR_A_OTRO_MES`     | `OTRO_MES`             | otro mes, a más de 6 h                    |
| `PASAR_A_ESTE_MES`     | `ESTE_MES`             | este mes, a 7 días o más                  |
| `PASAR_A_ESTA_SEMANA`  | `ESTA_SEMANA`          | de 2 a 6 días                             |
| `PASAR_A_MANANA`       | `MANANA`               | mañana, a más de 6 h                      |
| `PASAR_A_HOY`          | `HOY`                  | hoy, a más de 6 h                         |
| `CONTAR_HORAS`         | `CUENTA_ATRAS_HORAS`   | 60 minutos o más (redondeados), hasta 6 h |
| `CONTAR_MINUTOS`       | `CUENTA_ATRAS_MINUTOS` | de 1 a 59 minutos (redondeados)           |
| `APURAR_ULTIMO_MINUTO` | `ULTIMO_MINUTO`        | menos de 30 s                             |
| `LLEGAR_LA_HORA`       | `DEBERIA_EMPEZAR`      | la hora, hasta 1 min tarde                |
| `RETRASARSE`           | `CON_RETRASO`          | 1 min tarde o más                         |

Todas valen desde las entradas (`SIN_DATOS`, `NO_ENCONTRADO`), desde las del reloj y desde
los aplazados (un aplazado que vuelve a `programado`). Su efecto es el mismo,
`situarYProgramar`: anota los datos si llegan, guarda los minutos, escribe el texto y
**programa un temporizador para el siguiente cambio**.

### Aplazado: lo mueve el calendario

```mermaid
stateDiagram-v2
  direction LR

  APLAZADO --> APLAZADO_HASTA_ESTA_SEMANA: llega la fecha nueva
  APLAZADO_HASTA_ESTA_SEMANA --> APLAZADO: se pierde la fecha

  APLAZADO_HASTA_OTRO_MES --> APLAZADO_HASTA_ESTE_MES: medianoche
  APLAZADO_HASTA_ESTE_MES --> APLAZADO_HASTA_ESTA_SEMANA: medianoche
  APLAZADO_HASTA_ESTA_SEMANA --> APLAZADO_HASTA_MANANA: medianoche
  APLAZADO_HASTA_MANANA --> APLAZADO_HASTA_HOY: medianoche
```

(La flecha de «llega la fecha nueva» va a uno cualquiera de los cinco con fecha, el que diga
el día; y desde cualquiera de ellos se puede perder.)

| Transición              | Destino                      | Su guarda                                |
| ----------------------- | ---------------------------- | ---------------------------------------- |
| `APLAZAR`               | `APLAZADO`                   | llega `aplazado` **sin** fecha nueva     |
| `APLAZAR_A_OTRO_MES`    | `APLAZADO_HASTA_OTRO_MES`    | con fecha nueva, y es otro mes           |
| `APLAZAR_A_ESTE_MES`    | `APLAZADO_HASTA_ESTE_MES`    | con fecha nueva, este mes a 7 días o más |
| `APLAZAR_A_ESTA_SEMANA` | `APLAZADO_HASTA_ESTA_SEMANA` | con fecha nueva, de 2 a 6 días           |
| `APLAZAR_A_MANANA`      | `APLAZADO_HASTA_MANANA`      | con fecha nueva, mañana                  |
| `APLAZAR_A_HOY`         | `APLAZADO_HASTA_HOY`         | con fecha nueva, hoy                     |

Valen desde cualquier estado no final. Las `APLAZAR_A_…` programan un temporizador a
medianoche, que vuelve a mirar el día.

### Las del backend

| Transición    | Destino        | Desde                                                   |
| ------------- | -------------- | ------------------------------------------------------- |
| `EMPEZAR`     | `EN_JUEGO`     | las entradas, las del reloj e `INTERRUMPIDO` (reanudar) |
| `INTERRUMPIR` | `INTERRUMPIDO` | las entradas y `EN_JUEGO`                               |
| `FINALIZAR`   | `FINALIZADO`   | las entradas, `EN_JUEGO` e `INTERRUMPIDO`               |
| `CANCELAR`    | `CANCELADO`    | cualquiera no final                                     |

El «desde» es el `origen` de la transición, una lista de estados. No tienen guarda (`siempre`):
basta con el estado en el que está la píldora.

Su efecto, `anotar`: guarda los datos que llegan y para el temporizador que hubiera.

### Quién elige la transición

La máquina no decide qué transición toca con cada dato: lo hace el hook, en `alRecibir`, igual
que en el contador lo hace `alPulsar`. Un `switch` sobre el estado del evento:

| Llega          | Se intenta                                                        |
| -------------- | ----------------------------------------------------------------- |
| `noEncontrado` | `PERDER`                                                          |
| `programado`   | la del estado que diga el reloj (`HACIA_RELOJ[situar(…).estado]`) |
| `enJuego`      | `EMPEZAR`                                                         |
| `interrumpido` | `INTERRUMPIR`                                                     |
| `finalizado`   | `FINALIZAR`                                                       |
| `aplazado`     | sin fecha, `APLAZAR`; con fecha, la del día que toque             |
| `cancelado`    | `CANCELAR`                                                        |

Si el origen o la guarda no dejan, el dato **se ignora**, y no es un error: o la píldora ya está ahí (llega
otra vez `enJuego` estando en `EN_JUEGO`), o el dato llega tarde (un `programado` de un
evento que ya finalizó).

### Las propiedades

| Propiedad       | Qué guarda                                                                   |
| --------------- | ---------------------------------------------------------------------------- |
| `comienzo`      | La hora de comienzo (null hasta que llegan datos).                           |
| `nuevoComienzo` | La fecha nueva de un aplazado.                                               |
| `desfaseMs`     | El desfase con el que llegaron los datos.                                    |
| `minutos`       | Los minutos del texto: los que faltan, o los de retraso. 0 si no lleva.      |
| `temporizador`  | El único temporizador vivo, el del siguiente cambio. Se guarda para pararlo. |
| `texto`         | Lo que se lee en la píldora. Lo escribe el efecto de cada transición.        |
| `fecha`         | La fecha de la que habla el texto, para el `<time>`; null si no habla.       |

El texto no se calcula al pintar: cada efecto acaba en `pintar`, que mira la tabla `TEXTO`
(un texto por estado) con el destino de la transición y los datos ya al día. El efecto sabe
a qué estado va porque la máquina genérica se lo da en su contexto (`destino`).

## Las reglas del reloj

- **6 horas**: a más, el día y la hora; a 6 horas o menos, la cuenta atrás (dia9.md).
- **Redondeo al minuto más cercano** en la cuenta atrás: con 29 min 59 s dice «30 minutos»,
  que es lo que espera leer quien ve algo «dentro de media hora». Por debajo de 30 s, «menos
  de un minuto».
- **El retraso cuenta minutos enteros** ya pasados: con 5 min 59 s, «hace 5 minutos».
- **Días de calendario, no de 24 horas**: a las 23:50, algo de las 00:10 ya es «mañana». Los
  días de 23 y 25 horas de los cambios de hora no lo descuadran.
- **La hora del jugador**: los textos («a las 20:00») van en la hora del navegador, que es la
  suya; las cuentas, con la hora del servidor.

### Un solo temporizador, justo a tiempo

Cada estado del reloj programa **un único** `setTimeout`, para el instante exacto en que el
texto puede cambiar (`proximoCambio`):

| Ahora                           | El temporizador vence                            |
| ------------------------------- | ------------------------------------------------ |
| «Empieza en 34 minutos»         | cuando el redondeo pase a dar 33 (a 33 min 30 s) |
| «Empieza en menos de un minuto» | a la hora                                        |
| «Debería estar empezando»       | 1 minuto después de la hora                      |
| «Debía empezar hace 5 minutos»  | cuando sean 6                                    |
| «Mañana a las 20:00»            | a medianoche, o a 6 horas de empezar si es antes |

Al vencer, **vuelve a mirar la hora**, y no da por hecha la prevista: una pestaña en segundo
plano puede despertar tarde, y entonces salta directamente al estado que toque.

## La hora del servidor: el desfase

Si el reloj del navegador va mal, «Empieza en 60 minutos» puede ser mentira. Por eso cada
respuesta del backend trae su hora (`instante`), y quien la recibe calcula **en ese momento**:

```
desfaseMs = instante del servidor − Date.now()
```

La píldora cuenta con `Date.now() + desfaseMs`. Lo calcula quien recibe los datos (en Redux,
el `prepare` de las acciones de `catalogo-estado-bueno`) y no la píldora al montarse: un dato
que lleva cinco minutos en el store daría un desfase falso de cinco minutos.

Con `desfaseMs` en 0 (o sin pasarlo), la píldora se fía del reloj del navegador.

## Los ficheros

```
PildoraEstadoEvento/
├── PildoraEstadoEvento.tsx                la plantilla: un <span data-estado> con el texto,
│                                          dentro de un <time> si habla de una fecha
├── usePildoraEstadoEvento.ts              la lógica: da vida a la máquina y elige la
│                                          transición con cada dato (alRecibir)
├── PildoraEstadoEvento.MaquinaEstados.ts  la máquina: Pasos 0 a 3, las cuentas del reloj
│                                          y los textos, uno por estado (TEXTO)
├── MaquinaEstados.ts                      lo genérico de una máquina de estados, sin nada
│                                          de la píldora: se podría usar en otro componente
├── PildoraEstadoEvento.module.css         el aspecto, por estado: .pildora[data-estado="…"]
├── README.md
└── imagenes/                              las capturas de este README
```

El aspecto lo elige el CSS por el nombre del estado (`data-estado`), como en el contador: la
plantilla no decide clases. Los colores son variables (`--catalogo-cercano`,
`--catalogo-directo`…) que la aplicación puede cambiar sin tocar el componente. Con «reducir
movimiento» activado, nada late.

## Las pruebas

En `tests/unitarias/PildoraEstadoEvento/`:

| Fichero                                      | Qué prueba                                                                                                                                                                                                                                          |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PildoraEstadoEvento.Reloj.test.ts`          | Las cuentas, sin temporizadores: cada frontera al milisegundo, y que el temporizador no se adelante ni se atrase.                                                                                                                                   |
| `PildoraEstadoEvento.MaquinaEstados.test.ts` | La máquina sin React: origen, guardas, qué cambia, `PERDER`, `DESTRUIR`.                                                                                                                                                                            |
| `PildoraEstadoEvento.test.tsx`               | El componente con relojes falsos: que el texto cambia solo y a su hora (medianoche, cambio de mes, cuenta atrás, retraso), un solo temporizador vivo, el que vence tarde, el desfase, los del backend, los aplazados, «no encontrado» y StrictMode. |

## Las imágenes de este README

Son capturas reales de la app de pruebas (`npm run app-pruebas`, ruta
`/pildora-estado-evento`), hechas con Playwright en Chromium, a doble resolución, en la zona
horaria de Madrid y con el **reloj de la página controlado** (`page.clock`):

- **Las fijas**: con el reloj parado el jueves 10/12/2026 a las 10:00, una por fila de la tabla
  de casos (la celda de la píldora). `ULTIMO_MINUTO` y `DEBERIA_EMPEZAR`, adelantando el reloj
  sobre la fila del evento que empieza en un minuto.
- **Los GIF**: en el laboratorio, pulsando sus botones y adelantando el reloj con
  `page.clock.runFor`, un fotograma por paso; montados con `ffmpeg` a 1,8 s por fotograma.

Si cambia el aspecto o un texto, hay que volver a hacerlas.
