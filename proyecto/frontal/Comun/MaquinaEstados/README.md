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

## Dónde encaja

```mermaid
flowchart TD
  cc["catalogo-componentes"]
  bc["boleto-componentes"]
  me["maquina-estados<br/>(este paquete)"]
  config["configuracion-frontal"]

  cc -- dependencies --> me
  bc -- dependencies --> me
  me -. devDependencies .-> config
```

No depende de ningún paquete en ejecución (`dependencies` está vacío): ni de React, ni de
Redux. Lo usan los dos paquetes de componentes.

## Trabajar con él

Se instala desde la raíz del proyecto, una vez para todos los paquetes (ver
[_El frontal y los contratos_](../../../README.md#el-frontal-y-los-contratos-npm-workspaces)):

```bash
# En proyecto/
npm ci                                                    # o npm install
npm run build -w @apuestas-deportivas/maquina-estados
npm test -w @apuestas-deportivas/maquina-estados
npm run verify -w @apuestas-deportivas/maquina-estados
npm run format -w @apuestas-deportivas/maquina-estados
```

O dentro de esta carpeta, los mismos scripts sin `-w`. `npm run build` en `proyecto/`
construye todos los paquetes en el orden de la lista de workspaces.

| Script         | Qué hace                                                                                  |
| -------------- | ----------------------------------------------------------------------------------------- |
| `build`        | `tsc -p config/tsconfig.build.json`: `src/` a `dist/`, con sus `.d.ts`                    |
| `tipos`        | `tsc --noEmit`                                                                            |
| `lint`         | ESLint con `config/eslint.config.mjs`                                                     |
| `format`       | Prettier, escribiendo                                                                     |
| `format:check` | Prettier, solo comprobando                                                                |
| `test`         | Las unitarias: Mocha con tsx (`tests/unitarias/**/*.test.ts`)                             |
| `cobertura`    | `configuracion-frontal cobertura`: las unitarias compiladas por tsc, con c8. Umbral, 90 % |
| `verify`       | `tipos`, `lint`, `format:check` y `cobertura`: lo que tiene que pasar antes de subir      |

En Docker, desde `proyecto/`:

```bash
frontal/fases/probar-unitarias.sh --tag=@maquina-estados    # su verify, en la imagen de pruebas
```

No está en ninguna fila de `INTEGRACIONES` ni de `SISTEMAS` (`frontal/docker/pruebas.sh`):
`probar-integracion.sh` y `probar-sistema.sh` con esta etiqueta no pasan nada.

**Hay que reconstruirlo para que los componentes vean un cambio.** `catalogo-componentes` y
`boleto-componentes` no leen `src/`: leen `dist/`, que es a donde apunta `exports` en
`package.json`. Después de tocarlo, `npm run build -w @apuestas-deportivas/maquina-estados`.

No tiene script `sonar`.
