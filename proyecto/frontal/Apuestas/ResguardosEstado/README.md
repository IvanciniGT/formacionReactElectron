# Estado de los resguardos

El slice «resguardos» de Redux Toolkit: de cada apuesta, qué ha pasado con su papel en
este puesto. Sin React y sin Electron. Como los demás, no crea ningún store: la aplicación
lo inyecta en el suyo.

```ts
const resguardos = crearModuloResguardos(servicio); // un ServicioResguardos
raiz.inject(resguardos);
dinamicos.addMiddleware(resguardos.middleware);
```

Necesita el slice «boleto» en el mismo store, y con servicio: las apuestas están allí, y
sus efectos escuchan su `confirmarApuesta`.

## El estado

```json
{
  "resguardos": {
    "dispositivo": { "impresora": "PDF", "carpetaDeCopias": "/sala/copias" },
    "textoDispositivo": "Impresora: PDF · Copias en /sala/copias",
    "porApuesta": {
      "k3Jd…": {
        "fase": "emitido",
        "texto": "Resguardo impreso en «PDF»",
        "copia": "/sala/copias/7b1c….txt",
        "textoAccion": "Reimprimir",
        "sePuedeEmitir": true
      }
    }
  }
}
```

Los textos y si el botón se puede pulsar van en el estado, escritos por los efectos: quien
lo pinta no decide nada. Una apuesta sin nada apuntado se lee como `pendiente`.

| Fase        | Qué significa                           | El botón dice      |
| ----------- | --------------------------------------- | ------------------ |
| `pendiente` | No se ha pedido en este puesto          | Imprimir resguardo |
| `emitiendo` | En la impresora; no se puede pedir otro | Imprimiendo…       |
| `emitido`   | Papel fuera y copia guardada            | Reimprimir         |
| `sinCopia`  | Papel fuera, sin copia                  | Reimprimir         |
| `fallido`   | No ha salido papel                      | Reintentar         |

## Las acciones

| Acción                       | Qué hace                                                                    |
| ---------------------------- | --------------------------------------------------------------------------- |
| `solicitarDispositivo()`     | Pregunta al servicio con qué cuenta el puesto.                              |
| `emitirResguardo(apuestaId)` | La intención: que salga el papel de esa apuesta. Un efecto decide si puede. |
| `apuntarResguardo(…)`        | El hecho. Solo la emiten los efectos.                                       |

Al confirmarse una apuesta (`confirmarApuesta`, de `boleto-estado`), su resguardo sale
solo. Se apaga con `crearModuloResguardos(servicio, { automatico: false })`.

## Qué lleva escrito un resguardo

`componerResguardo(apuesta, localizador)` da las líneas del papel: una función pura, para
una impresora térmica de 42 caracteres por línea. Recorta los textos largos, nunca una
cuota ni el localizador, y pone la hora de la sala (Europe/Madrid), se imprima donde se
imprima.

## Dónde encaja

```mermaid
flowchart TD
  consola["app-consola"]
  re["resguardos-estado<br/>(este paquete)"]
  be["boleto-estado"]
  rsa["resguardos-servicios-api"]
  rsf["resguardos-servicios-fake"]
  bsa["boleto-servicios-api"]
  ce["catalogo-estado-bueno"]
  config["configuracion-frontal"]

  consola -- dependencies --> re
  re -- dependencies --> be
  re -- dependencies --> rsa
  re -. devDependencies .-> rsf
  re -. devDependencies .-> bsa
  re -. devDependencies .-> ce
  re -. devDependencies .-> config
```

En ejecución solo necesita `boleto-estado` y `resguardos-servicios-api`, más
`@reduxjs/toolkit`. Lo de las líneas de puntos es para sus pruebas: el fake del servicio, y
lo necesario para montar un store con el catálogo y el boleto. Solo lo usa la consola.

## Trabajar con él

Se instala desde la raíz del proyecto, una vez para todos los paquetes (ver
[_El frontal y los contratos_](../../../README.md#el-frontal-y-los-contratos-npm-workspaces)):

```bash
# En proyecto/
npm ci                                                    # o npm install
npm run build -w @apuestas-deportivas/resguardos-servicios-api    # sus vecinos, antes
npm run build -w @apuestas-deportivas/resguardos-servicios-fake
npm run build -w @apuestas-deportivas/boleto-estado
npm run build -w @apuestas-deportivas/resguardos-estado
npm test -w @apuestas-deportivas/resguardos-estado
npm run verify -w @apuestas-deportivas/resguardos-estado
npm run format -w @apuestas-deportivas/resguardos-estado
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
frontal/fases/probar-unitarias.sh --tag=@resguardos-estado    # su verify, en la imagen de pruebas
frontal/fases/probar-sistema.sh --tag=@resguardos-estado      # npm run sistema de app-consola
```

La segunda funciona porque este paquete está en la fila de `app-consola` de la tabla
`SISTEMAS` (`frontal/docker/pruebas.sh`); necesita la imagen del backend
(`backend/fases/empaquetar.sh`). En `INTEGRACIONES` no está.

Sus pruebas están en `tests/unitarias/`: `resguardos.test.ts` (el slice y sus efectos) y
`resguardo.test.ts` (lo que lleva escrito el papel).

**Usa el `dist/` de sus vecinos**, no su `src/`. `boleto-estado` necesita a su vez
construidos `boleto-servicios-api` y `catalogo-estado-bueno`: lo más corto la primera vez es
`npm run build` en `proyecto/`. Y `app-consola` no ve un cambio de aquí hasta que se hace
`npm run build -w @apuestas-deportivas/resguardos-estado`.
