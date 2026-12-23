# Servicio de resguardos de mentira

`ServicioResguardosEnMemoria`: un `ServicioResguardos` que funciona de verdad pero sin
impresora ni disco. Apunta lo que se le pide emitir y se le puede estropear una pieza.

```ts
const servicio = new ServicioResguardosEnMemoria();
await servicio.emitir({ localizador: "b-1", lineas: ["…"] });
servicio.impresos; // lo que ha salido por la «impresora»
servicio.copias; // las copias guardadas, por localizador

servicio.averiar("impresora"); // o "copia", o "servicio"
servicio.reparar();
```

Es un **fake** y no un stub porque cumple el contrato: valida el localizador y, si falla la
impresora, no guarda copia. Por eso tiene sus propias pruebas: si no se comportara como el
de verdad, lo que se pruebe contra él estaría probado contra otra cosa.

## Dónde encaja

```mermaid
flowchart TD
  consola["app-consola"]
  estado["resguardos-estado"]
  fake["resguardos-servicios-fake<br/>(este paquete)"]
  api["resguardos-servicios-api"]
  config["configuracion-frontal"]

  consola -. devDependencies .-> fake
  estado -. devDependencies .-> fake
  fake -- dependencies --> api
  fake -. devDependencies .-> config
```

Quien lo usa lo tiene en `devDependencies`: es para pruebas, y no va en ninguna aplicación
construida.

## Trabajar con él

Se instala desde la raíz del proyecto, una vez para todos los paquetes (ver
[_El frontal y los contratos_](../../../README.md#el-frontal-y-los-contratos-npm-workspaces)):

```bash
# En proyecto/
npm ci                                                    # o npm install
npm run build -w @apuestas-deportivas/resguardos-servicios-api    # su vecino, antes
npm run build -w @apuestas-deportivas/resguardos-servicios-fake
npm test -w @apuestas-deportivas/resguardos-servicios-fake
npm run verify -w @apuestas-deportivas/resguardos-servicios-fake
npm run format -w @apuestas-deportivas/resguardos-servicios-fake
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
frontal/fases/probar-unitarias.sh --tag=@resguardos-servicios-fake    # su verify, en la imagen de pruebas
```

No está en ninguna fila de `INTEGRACIONES` ni de `SISTEMAS` (`frontal/docker/pruebas.sh`):
`probar-integracion.sh` y `probar-sistema.sh` con esta etiqueta no pasan nada.

Sus pruebas están en `tests/unitarias/servicio-resguardos-en-memoria.test.ts`.

**Usa el `dist/` de `resguardos-servicios-api`**, no su `src/`: si se cambia la interfaz, hay
que reconstruir aquel antes de que este lo vea. Y lo mismo hacia arriba: `resguardos-estado`
y `app-consola` usan el `dist/` de este.
