# API del servicio de resguardos

Lo único que una aplicación sabe de emitir el resguardo de una apuesta: la interfaz
`ServicioResguardos`, sus modelos y sus errores. Sin implementación.

```ts
interface ServicioResguardos {
  consultarDispositivo(): Promise<Dispositivo>;
  emitir(resguardo: Resguardo): Promise<ResguardoEmitido>;
}
```

Un `Resguardo` es un localizador y las líneas de texto del papel, ya compuestas: qué dice
un resguardo lo decide quien conoce la apuesta (`resguardos-estado`), no el servicio.

Emitir es **imprimir y, si ha salido, guardar la copia de la sala**. Cuando falla, lanza
`ResguardoNoEmitidoError` con el motivo, que es lo que decide qué puede hacer el operador:

| Motivo      | Qué ha pasado                                 |
| ----------- | --------------------------------------------- |
| `impresora` | No ha salido papel. No se guarda copia.       |
| `copia`     | El papel ha salido; lo que falta es la copia. |
| `resguardo` | Lo que se pide emitir no es un resguardo.     |

Quién lo implementa:

| Implementación                | Dónde                       | Para qué                        |
| ----------------------------- | --------------------------- | ------------------------------- |
| `ServicioResguardosLocal`     | `app-consola`, principal    | La de verdad: impresora y disco |
| `ServicioResguardosPuente`    | `app-consola`, ventana      | Se lo pide al proceso principal |
| `ServicioResguardosEnMemoria` | `resguardos-servicios-fake` | Pruebas                         |

## Dónde encaja

```mermaid
flowchart TD
  consola["app-consola"]
  estado["resguardos-estado"]
  fake["resguardos-servicios-fake"]
  api["resguardos-servicios-api<br/>(este paquete)"]
  config["configuracion-frontal"]

  consola -- dependencies --> api
  estado -- dependencies --> api
  fake -- dependencies --> api
  api -. devDependencies .-> config
```

No depende de ningún paquete en ejecución (`dependencies` está vacío). La aplicación web no
lo usa: los resguardos son solo de la consola.

## Trabajar con él

Se instala desde la raíz del proyecto, una vez para todos los paquetes (ver
[_El frontal y los contratos_](../../../README.md#el-frontal-y-los-contratos-npm-workspaces)):

```bash
# En proyecto/
npm ci                                                    # o npm install
npm run build -w @apuestas-deportivas/resguardos-servicios-api
npm test -w @apuestas-deportivas/resguardos-servicios-api
npm run verify -w @apuestas-deportivas/resguardos-servicios-api
npm run format -w @apuestas-deportivas/resguardos-servicios-api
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
| `sonar`        | `configuracion-frontal sonar`: SonarQube, después de `cobertura`. El token, en `SONAR_TOKEN` |

En Docker, desde `proyecto/`:

```bash
frontal/fases/probar-unitarias.sh --tag=@resguardos-servicios-api      # su verify, en la imagen de pruebas
frontal/fases/probar-integracion.sh --tag=@resguardos-servicios-api    # npm run integracion de app-consola
frontal/fases/probar-sistema.sh --tag=@resguardos-servicios-api        # npm run sistema de app-consola
```

Las dos últimas funcionan porque este paquete está en la fila de `app-consola` de las tablas
`INTEGRACIONES` y `SISTEMAS` (`frontal/docker/pruebas.sh`). Necesitan la imagen del backend
(`backend/fases/empaquetar.sh`).

Sus pruebas están en `tests/unitarias/contrato.test.ts`.

**Hay que reconstruirlo para que los demás vean un cambio.** `resguardos-servicios-fake`,
`resguardos-estado` y `app-consola` no leen `src/`: leen `dist/`, que es a donde apunta
`exports` en `package.json`.
