# Componentes del boleto

Los componentes React del boleto de apuesta, para las aplicaciones del jugador. No es una
aplicación: cada una los monta en la suya.

```tsx
import { Boleto } from "@apuestas-deportivas/boleto-componentes";
import "@apuestas-deportivas/boleto-componentes/estilos.css";
```

| Componente                | Qué es                                                                                                                                             |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Boleto`                  | El ticket: las selecciones impresas, el importe, la cuenta y validar manteniendo pulsado.                                                          |
| `LineaBoleto`             | Una selección impresa, con su ×. La usa el boleto.                                                                                                 |
| `PanelBoleto`             | La impresora pegada al borde derecho, con el boleto colgando y la bandeja al pie. Sale y se esconde sola, y avisa si el jugador se va sin validar. |
| `BandejaBoletos`          | Los boletos ya validados y cortados, apilados. Asoman los tres últimos; al pulsar uno se enseña entero.                                            |
| `ResguardoBoleto`         | Lo que asoma de un boleto guardado en la bandeja. Al aparecer, cae.                                                                                |
| `BoletoSellado`           | Un boleto validado, quieto, para volver a verlo.                                                                                                   |
| `PanelBoletoConectado`    | El mismo panel, con las líneas del slice «boleto» (`boleto-estado`).                                                                               |
| `TarjetaMercadoConBoleto` | La `TarjetaMercadoConectada` del catálogo, enganchada al boleto: une los slices «catalogo» y «boleto».                                             |

- [Boleto](src/Boleto/README.md): la máquina de estados, las cuentas y las pruebas.
- [PanelBoleto](src/PanelBoleto/README.md): cuándo sale, cuándo se esconde y el aviso al irse.

## Cómo se montan en una aplicación

```tsx
import {
  PanelBoletoConectado,
  TarjetaMercadoConBoleto,
} from "@apuestas-deportivas/boleto-componentes";
import "@apuestas-deportivas/boleto-componentes/estilos.css";
import "@apuestas-deportivas/catalogo-componentes/estilos.css";

// Dentro de un <Provider> con los slices «catalogo» y «boleto» inyectados, y los efectos
// del boleto puestos como middleware:
<TarjetaMercadoConBoleto mercadoId="…" />
<PanelBoletoConectado saliendo={…} onValidar={…} onQuedarse={…} onDescartar={…} />
```

Las tarjetas y el panel no se conocen: se hablan a través del store. Al pulsar una cuota, la
tarjeta despacha `elegirSeleccionDeMercado`; un efecto de `boleto-estado` mira el catálogo,
comprueba que se puede y hace la línea (mercado, partido y cuota de ese momento); el panel la
lee y sale a imprimirla. La × del boleto despacha `quitarSeleccion`, y
la tarjeta desmarca su botón.

`saliendo` lo pone la aplicación, que es quien sabe de navegación: cuando el jugador intenta
irse con selecciones sin validar, en vez de dejarle ir lo pone a `true`, y responde a
`onQuedarse` y `onDescartar`.

## Qué hay aquí y qué no

Aquí solo hay componentes: plantillas, hooks, estilos y sus máquinas de estados, que llevan
lo que es de la pantalla (mantener pulsado, salir y esconderse, la bandeja abierta o cerrada,
los textos). Lo que es del boleto y no de pintarlo está en `boleto-estado`: los modelos (una
línea, una apuesta), las cuentas, los importes, la regla de «nunca todas», el estado y sus
efectos.

## Lo que ya no falta

Estas tres cosas faltaban cuando se escribieron los componentes, y hoy las pone quien los
usa:

- **Enviar la apuesta al servidor.** Lo hace `boleto-estado` cuando se le da un servicio:
  validar formaliza el boleto, y el servidor puede rechazarlo (el panel enseña el aviso).
- **Enganchar el aviso al enrutador y al cierre de la pestaña.** Lo hace la aplicación web
  (`AppWeb/src/Marco/useMarco.ts`), que es quien sabe cuándo se va el jugador.
- **Guardar los boletos de verdad.** Con servicio, la bandeja enseña los que tiene el
  servidor, no solo los de la sesión.

En la app de pruebas de este paquete (`npm run app`) no hay servicio: ahí el boleto sigue
viviendo solo en la página, que es para lo que está.

## Lo que todavía no hay

- **Decir por qué canal se vendió un boleto.** El servidor ya lo guarda y lo devuelve
  (`canalDeVenta`), y llega hasta los mappers del servicio; ni el estado ni estos
  componentes lo usan todavía.
- **Móvil.** El panel es lateral; en pantallas estrechas ocupa todo el ancho.

## Ficheros

```
src/
├── Boleto/                    el ticket: tsx, hook, máquina, css y README
├── LineaBoleto/               una línea impresa: tsx, hook y css
├── PanelBoleto/               el panel: tsx, hook, máquina, css y README
├── BandejaBoletos/            la bandeja: tsx, hook, máquina y css
├── ResguardoBoleto/           lo que asoma de un boleto guardado: tsx y css
├── BoletoSellado/             un boleto validado, para volver a verlo: tsx
├── PanelBoletoConectado/      el panel con el store: tsx y hook
├── TarjetaMercadoConBoleto/   la tarjeta del catálogo con el boleto: tsx y hook
└── index.ts
dobles/                        partidos de ejemplo y un store con los dos slices
app-pruebas/                   npm run app: todo junto; en /#suelto, el boleto solo
tests/unitarias/               las máquinas sin React, y los componentes con relojes falsos
```

## Tareas

| Tarea            | Qué hace                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `npm run app`    | La app de pruebas, en el navegador.                                                                                           |
| `npm test`       | Las pruebas.                                                                                                                  |
| `npm run verify` | Tipos, lint, formato y cobertura (mínimo, 90 %).                                                                              |
| `npm run build`  | La librería (`dist/`). Antes hay que construir los paquetes de los que depende (`npm run build` en la raíz lo hace en orden). |

## Dónde encaja

```mermaid
flowchart TD
  web["app-web"]
  consola["app-consola"]
  bc["boleto-componentes<br/>(este paquete)"]
  be["boleto-estado"]
  cc["catalogo-componentes"]
  ce["catalogo-estado-bueno"]
  csa["catalogo-servicios-api"]
  me["maquina-estados"]
  config["configuracion-frontal"]

  web -- dependencies --> bc
  consola -- dependencies --> bc
  bc -- dependencies --> be
  bc -- dependencies --> cc
  bc -- dependencies --> ce
  bc -- dependencies --> csa
  bc -- dependencies --> me
  bc -. devDependencies .-> config
```

No depende de `boleto-servicios-api` ni de `boleto-servicios-impl`: los componentes no saben
que hay un servidor. Lo montan las dos aplicaciones.

## Trabajar con él

Se instala desde la raíz del proyecto, una vez para todos los paquetes (ver
[_El frontal y los contratos_](../../../README.md#el-frontal-y-los-contratos-npm-workspaces)):

```bash
# En proyecto/
npm ci                                                      # o npm install
npm run build                                               # todos, en orden: este necesita el dist/ de cinco vecinos
npm run app -w @apuestas-deportivas/boleto-componentes      # la app de pruebas, sin backend
npm test -w @apuestas-deportivas/boleto-componentes
npm run verify -w @apuestas-deportivas/boleto-componentes
npm run build -w @apuestas-deportivas/boleto-componentes    # solo este, a dist/
npm run format -w @apuestas-deportivas/boleto-componentes
```

O dentro de esta carpeta, los mismos scripts sin `-w`.

| Script         | Qué hace                                                                                     |
| -------------- | -------------------------------------------------------------------------------------------- |
| `app`          | `vite --config app-pruebas/vite.config.ts`: la app de pruebas. La dirección la escribe Vite  |
| `build`        | `vite build && tsc -p config/tsconfig.build.json`: `dist/index.js`, `dist/estilos.css` y los `.d.ts` |
| `tipos`        | `tsc --noEmit`                                                                               |
| `lint`         | ESLint con `config/eslint.config.mjs`                                                        |
| `format`       | Prettier, escribiendo (`src`, `tests`, `dobles`, `app-pruebas`, `config`)                    |
| `format:check` | Prettier, solo comprobando                                                                   |
| `test`         | `vitest run`: las pruebas, en jsdom                                                          |
| `cobertura`    | `vitest run --coverage`. Umbral, 90 %. Informe en `artifacts/cobertura`                      |
| `verify`       | `tipos`, `lint`, `format:check` y `cobertura`: lo que tiene que pasar antes de subir         |
| `sonar`        | `configuracion-frontal sonar`: SonarQube, después de `cobertura`. El token, en `SONAR_TOKEN` |

En Docker, desde `proyecto/`:

```bash
frontal/fases/probar-unitarias.sh --tag=@boleto-componentes    # su verify, en la imagen de pruebas
frontal/fases/probar-sistema.sh --tag=@boleto-componentes      # npm run sistema de app-consola
```

La segunda funciona porque este paquete está en la fila de `app-consola` de la tabla
`SISTEMAS` (`frontal/docker/pruebas.sh`); necesita la imagen del backend
(`backend/fases/empaquetar.sh`). En `INTEGRACIONES` no está.

**Usa el `dist/` de sus vecinos, y las aplicaciones usan el suyo.** Si se cambia
`boleto-estado` (o cualquiera de los cinco), hay que reconstruirlo para que este lo vea:
`npm run build -w @apuestas-deportivas/boleto-estado`. Y `app-web` y `app-consola` no ven un
cambio de un componente hasta que se hace
`npm run build -w @apuestas-deportivas/boleto-componentes`. La app de pruebas sí ve al
guardar lo que es de `src/` de este paquete.
