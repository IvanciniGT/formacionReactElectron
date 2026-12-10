# Máquina de estados

Lo genérico de una máquina de estados con los pasos de dia8.md. No es de ningún componente:
la usan la píldora, el botón de selección, la tarjeta de mercado y el boleto, cada uno con
sus estados, sus propiedades y sus transiciones.

```ts
import {
  crearMaquina,
  sePuede,
  transicionar,
  type Transicion,
} from "@apuestas-deportivas/maquina-estados";
```

## Una transición

Un objeto con cinco cosas:

| Campo     | Qué es                                                                                          |
| --------- | ----------------------------------------------------------------------------------------------- |
| `nombre`  | Para los mensajes de error.                                                                     |
| `origen`  | La lista de estados desde los que vale. `null`: desde cualquiera.                               |
| `destino` | El estado al que lleva. `null`: se queda en el que esté (solo cambia propiedades).              |
| `guarda`  | Pregunta lo demás: mira la máquina y los parámetros, y dice si se puede.                        |
| `efecto`  | Devuelve las propiedades nuevas. Sabe a qué `destino` va y puede `disparar` otra más tarde.     |

Los tres tipos genéricos: `E`, los estados (cadenas); `Pr`, las propiedades; `P`, los
parámetros de la transición (`void` si no lleva).

## La lógica

| Función        | Qué hace                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------ |
| `sePuede`      | Origen y guarda. No ejecuta nada.                                                                |
| `transicionar` | Si se puede, devuelve la máquina nueva; si no, lanza. Función pura (lo que haga el efecto aparte). |
| `crearMaquina` | La máquina con memoria, para cuando los efectos disparan transiciones más tarde (temporizadores). Da `ejecutar` (lanza si no se puede), `ejecutarSiSePuede` y `sePuede`. |
| `exigir`       | Para las propiedades que son `null` hasta que llegan los datos.                                  |

Quien no tiene temporizadores (el botón, la tarjeta) usa `sePuede` y `transicionar` como
funciones puras y guarda la máquina en un `useState`. Quien los tiene (la píldora, el boleto)
usa `crearMaquina`.

## Las pruebas

`npm test`: una máquina de juguete (un semáforo) para probar la lógica sin ningún componente.
