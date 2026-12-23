# Frontal

Las dos aplicaciones que usan la casa de apuestas y todo lo que comparten: la web del
jugador (React) y la consola de sala (Electron). Son veintiún paquetes npm
(`@apuestas-deportivas/*`) en un monorepo de *workspaces*, y las aplicaciones son los dos
últimos: casi todo lo demás es común a ambas.

- [La idea: capas que no se saltan](#la-idea-capas-que-no-se-saltan)
- [Los paquetes](#los-paquetes)
- [Quién depende de quién](#quién-depende-de-quién)
- [Cómo viaja un dato](#cómo-viaja-un-dato)
- [Trabajar en local](#trabajar-en-local)
- [Lo que tiene que pasar un paquete: verify](#lo-que-tiene-que-pasar-un-paquete-verify)
- [Pruebas](#pruebas)
- [Las imágenes de Docker y las fases](#las-imágenes-de-docker-y-las-fases)
- [Añadir un campo que viene del servidor](#añadir-un-campo-que-viene-del-servidor)
- [Versiones](#versiones)
- [Reglas de la casa](#reglas-de-la-casa)
- [Lo que todavía no hay](#lo-que-todavía-no-hay)

## La idea: capas que no se saltan

Cada familia (catálogo, boleto, resguardos) repite las mismas capas, y cada capa es un
paquete.

```mermaid
flowchart LR
    contrato[("Contrato<br/>OpenAPI")] -- genera --> ms["ModelosServidor<br/>los tipos del servidor"]
    ms --> impl["ServiciosImpl<br/>fetch, SignalR y mappers"]
    api["ServiciosApi<br/>modelos propios,<br/>errores e interfaz"] --> impl
    api --> estado["Estado<br/>slice de Redux:<br/>hechos, reglas y textos"]
    estado --> comp["Componentes<br/>React: solo pintan"]
    comp --> app["Aplicación<br/>junta e inyecta"]
    impl -. "la aplicación elige<br/>la implementación" .-> app
```

| Capa | Qué sabe | Qué no sabe |
|---|---|---|
| **ModelosServidor** | Cómo es lo que manda el servidor | Nada más: son tipos generados |
| **ServiciosApi** | Qué necesita el frontal: sus modelos, sus errores, la interfaz del servicio | Que existe HTTP |
| **ServiciosImpl** | HTTP, SignalR y cómo se convierte lo del servidor en lo del frontal | Que existe Redux o React |
| **Estado** | Los hechos, las reglas del negocio y los textos ya hechos para pintar | Que existe React; de dónde vienen los datos |
| **Componentes** | Pintar y avisar de lo que hace la persona | Calcular, dar formato, pedir datos |
| **Aplicación** | Qué implementaciones se usan, dónde está el backend, las rutas | Cómo se hace nada de lo anterior |

Lo que se gana: la consola de Electron se hizo reutilizando servicios, estado y
componentes tal cual; solo añadió lo suyo (imprimir y guardar). Y cada capa se prueba
sola, con dobles de la de abajo.

## Los paquetes

En el orden en que se construyen, que es el de `proyecto/package.json`.

| Carpeta | Paquete | Qué es | Pruebas |
|---|---|---|---|
| [`Comun/Configuracion`](Comun/Configuracion/README.md) | `configuracion-frontal` | ESLint, Prettier, TypeScript, Mocha y c8 comunes; las tareas `cobertura` y `sonar` | — |
| [`Comun/MaquinaEstados`](Comun/MaquinaEstados/README.md) | `maquina-estados` | Lo genérico de las máquinas de estados de los componentes | Mocha |
| [`../contratos/Apuestas/Catalogo`](../contratos/Apuestas/Catalogo/README.md) | `catalogo-contrato` | El contrato del catálogo, escrito a mano | Validación |
| [`Apuestas/CatalogoModelosServidor`](Apuestas/CatalogoModelosServidor/README.md) | `catalogo-modelos-servidor` | Tipos y esquemas del servidor para el catálogo, generados | Mocha |
| [`Apuestas/CatalogoServiciosApi`](Apuestas/CatalogoServiciosApi/README.md) | `catalogo-servicios-api` | Modelos, límites, errores e interfaz del servicio de eventos | Mocha |
| [`Apuestas/CatalogoServiciosApiPruebas`](Apuestas/CatalogoServiciosApiPruebas/README.md) | `catalogo-servicios-api-pruebas` | El TCK: lo que tiene que cumplir cualquier implementación | Es un juego de pruebas |
| [`Apuestas/CatalogoBackendFake`](Apuestas/CatalogoBackendFake/README.md) | `catalogo-backend-fake` | Un backend de mentira que cumple el contrato | Mocha |
| [`Apuestas/CatalogoServiciosImpl`](Apuestas/CatalogoServiciosImpl/README.md) | `catalogo-servicios-impl` | El servicio de eventos: fetch y SignalR | Mocha; integración |
| [`Apuestas/CatalogoEstado`](Apuestas/CatalogoEstado/README.md) | `catalogo-estado` | El slice del catálogo, primera versión | Mocha |
| [`Apuestas/CatalogoEstadoBueno`](Apuestas/CatalogoEstadoBueno/README.md) | `catalogo-estado-bueno` | El slice del catálogo que se usa | Mocha |
| [`Apuestas/BoletoModelosServidor`](Apuestas/BoletoModelosServidor/README.md) | `api-modelos-servidor` | Tipos del servidor para boletos y jugador, generados | — |
| [`Apuestas/BoletoServiciosApi`](Apuestas/BoletoServiciosApi/README.md) | `boleto-servicios-api` | Modelos, errores e interfaz del servicio de boletos | — |
| [`Apuestas/BoletoServiciosImpl`](Apuestas/BoletoServiciosImpl/README.md) | `boleto-servicios-impl` | El servicio de boletos por HTTP y sus mappers | Mocha; integración |
| [`Apuestas/BoletoEstado`](Apuestas/BoletoEstado/README.md) | `boleto-estado` | El slice «boleto» | Mocha |
| [`Apuestas/ResguardosServiciosApi`](Apuestas/ResguardosServiciosApi/README.md) | `resguardos-servicios-api` | La interfaz del servicio de resguardos en papel | Mocha |
| [`Apuestas/ResguardosServiciosFake`](Apuestas/ResguardosServiciosFake/README.md) | `resguardos-servicios-fake` | Ese servicio, en memoria | Mocha |
| [`Apuestas/ResguardosEstado`](Apuestas/ResguardosEstado/README.md) | `resguardos-estado` | El slice «resguardos» | Mocha |
| [`Apuestas/CatalogoComponentes`](Apuestas/CatalogoComponentes/README.md) | `catalogo-componentes` | Componentes React del catálogo | Vitest |
| [`Apuestas/BoletoComponentes`](Apuestas/BoletoComponentes/README.md) | `boleto-componentes` | El ticket, el panel y la bandeja | Vitest |
| [`Apuestas/AppWeb`](Apuestas/AppWeb/README.md) | `app-web` | La aplicación web del jugador | — |
| [`Apuestas/AppConsola`](Apuestas/AppConsola/README.md) | `app-consola` | La consola de sala, en Electron | Vitest; integración; sistema |

La carpeta y el paquete no siempre se llaman igual: `BoletoModelosServidor` contiene
`api-modelos-servidor`, porque sus tipos son de todo el API del backend (boletos y
jugador), no solo del boleto.

## Quién depende de quién

Sacado de los `package.json` (dependencias de ejecución; las de desarrollo, como los
fakes que usan las pruebas, no están dibujadas).

```mermaid
flowchart TB
    subgraph Aplicaciones
        web[app-web]
        consola[app-consola]
    end

    subgraph Componentes
        bc[boleto-componentes] --> cc[catalogo-componentes]
    end

    subgraph Estado
        re[resguardos-estado] --> be[boleto-estado]
        be --> ce[catalogo-estado-bueno]
    end

    subgraph Servicios
        bi[boleto-servicios-impl] --> ba[boleto-servicios-api]
        bi --> bm[api-modelos-servidor]
        ci[catalogo-servicios-impl] --> ca[catalogo-servicios-api]
        ci --> cm[catalogo-modelos-servidor]
        ra[resguardos-servicios-api]
    end

    web --> bc & bi & ci
    consola --> bc & bi & ci & re
    bc --> be
    cc --> be & ce
    bc & cc --> me[maquina-estados]
    be --> ba
    ce --> ca
    re --> ra
```

- **Los paquetes de estado dependen de la API del servicio, nunca de la implementación.**
  Quién pone la implementación lo decide la aplicación.
- **`resguardos-estado` depende de `boleto-estado`**: escucha su acción
  `confirmarApuesta`, que es cuando hay que emitir el resguardo.
- **Las dos aplicaciones comparten todo salvo los resguardos**, que son de la consola.

## Cómo viaja un dato

Un boleto que llega del servidor:

```mermaid
sequenceDiagram
    participant S as Servidor
    participant I as ServiciosImpl
    participant E as Estado (efectos y reducer)
    participant C as Componente

    S-->>I: BoletoServidor (JSON del contrato)
    Note over I: mapper: formalizadoEn texto → Date,<br/>gananciaPosible → ganancia
    I-->>E: BoletoFormalizado (modelo del frontal)
    Note over E: el efecto escribe los textos:<br/>«Doble», «38,85 €»…
    E-->>C: ApuestaGuardada, con sus textos hechos
    Note over C: pinta lo que recibe,<br/>no calcula ni da formato
```

Hay dos juegos de modelos a propósito. El del servidor se genera y cambia cuando cambia
el contrato; el del frontal se escribe a mano y es el que usa todo lo demás. El único
sitio que conoce los dos es el fichero `mappers.ts` de cada `ServiciosImpl`.

## Trabajar en local

Hace falta Node 24 y npm 11. Todo se lanza desde `proyecto/`, que es donde está el
`package.json` de los workspaces.

```bash
cd proyecto
npm ci                    # una vez: instala todo y enlaza los paquetes entre sí
npm run build             # construye todos, en orden
```

**Cada paquete usa el `dist/` de sus vecinos**, no sus fuentes. Si cambias uno del que
depende otro, hay que reconstruirlo para que el otro lo vea:

```bash
npm run build -w @apuestas-deportivas/boleto-estado
```

Arrancar algo:

| Qué | Comando | Necesita |
|---|---|---|
| La web, con recarga | `npm run dev -w @apuestas-deportivas/app-web` | El backend en <http://localhost:5080> |
| La consola, con recarga | `npm run dev -w @apuestas-deportivas/app-consola` | El backend |
| La consola, construida | `npm run build -w @apuestas-deportivas/app-consola && npm run arrancar -w @apuestas-deportivas/app-consola` | El backend |
| Banco de pruebas del boleto | `npm run app -w @apuestas-deportivas/boleto-componentes` | Nada: lleva sus datos |
| Banco de pruebas del catálogo | `npm run app -w @apuestas-deportivas/catalogo-componentes` | Nada |

El backend se levanta con `docker compose up -d` desde `proyecto/` (ver el
[README de proyecto](../README.md#arrancarlo)). La web en desarrollo lo busca en
`http://localhost:5080`, o donde diga `VITE_URL_BACKEND`; la consola, donde diga
`CONSOLA_URL_BACKEND`.

## Lo que tiene que pasar un paquete: verify

```bash
npm run verify -w @apuestas-deportivas/boleto-estado     # uno
npm run verify                                           # todos: construye y los pasa en orden
```

`verify` es siempre lo mismo, en este orden, y se para en el primero que falle:

| Paso | Script | Qué comprueba |
|---|---|---|
| Tipos | `tipos` | `tsc --noEmit`, con las pruebas incluidas |
| Lint | `lint` | ESLint con las reglas estrictas con tipos |
| Formato | `format:check` | Prettier. Se arregla con `npm run format` |
| Pruebas y cobertura | `cobertura` | Las pruebas, y que la cobertura llega al 90 % |

Algunos paquetes añaden un paso: los del catálogo pasan además sus pruebas de `sistema`
contra el backend fake, y `catalogo-servicios-api` lanza `divergencias`, que avisa (sin
fallar) de en qué no coinciden sus modelos con los del servidor.

**El formato es lo que más rompe un pipeline sin que se note en la máquina.** Para que no
pase, se activa una vez el hook que formatea al hacer commit:

```bash
git config core.hooksPath .githooks
```

## Pruebas

| Nivel | Qué prueba | Qué tiene al lado | Con qué |
|---|---|---|---|
| **Unitarias** | Un paquete solo | Dobles | Mocha + chai + sinon en servicios y estado; Vitest + Testing Library en componentes y en la consola |
| **Integración** | Los servicios contra el backend de verdad; la consola contra el disco | El backend levantado, o una carpeta temporal | Mocha; Vitest |
| **Sistema** | La consola de Electron entera, usada con el ratón | El backend levantado y una pantalla | Playwright sobre Electron |

Los dobles, cada uno para lo suyo. Cada prueba dice en un comentario cuál usa:

| Doble | Qué es | Dónde verlo |
|---|---|---|
| *Dummy* | Se pasa porque hace falta pasarlo; nadie lo usa | `BoletoEstado/tests/unitarias/efectos-servicio.test.ts`, `AppConsola/tests/unitarias/principal/servicio-resguardos-local.test.ts` |
| *Stub* | Responde lo que la prueba le dice | `fetch` en `BoletoServiciosImpl/tests/unitarias` |
| *Spy* | Además, se le pregunta después cómo lo llamaron | El mismo `fetch`, mirado tras la llamada |
| *Mock* | Trae sus expectativas y falla si no se cumplen | `ResguardosEstado/tests/unitarias/resguardos.test.ts` |
| *Fake* | Una implementación de verdad, pero sencilla | `ResguardosServiciosFake`, `CatalogoBackendFake` |

En la máquina:

```bash
npm test -w @apuestas-deportivas/boleto-estado                        # solo las pruebas
npm run cobertura -w @apuestas-deportivas/boleto-estado               # con cobertura
URL_BACKEND=http://localhost:5080 npm run integracion -w @apuestas-deportivas/boleto-servicios-impl
URL_BACKEND=http://localhost:5080 npm run sistema -w @apuestas-deportivas/app-consola
```

El informe de cobertura de cada paquete queda en su carpeta `artifacts/cobertura/`.

En Docker, desde la raíz del repositorio, que es como las pasa Jenkins:

```bash
proyecto/frontal/fases/probar-unitarias.sh                          # el verify de todos
proyecto/frontal/fases/probar-unitarias.sh --tag=@boleto-estado     # el de uno
proyecto/backend/fases/empaquetar.sh                                # las dos siguientes necesitan la imagen del backend
proyecto/frontal/fases/probar-integracion.sh
proyecto/frontal/fases/probar-sistema.sh
```

Las de integración y sistema levantan el backend con su base de datos para ellas y lo
tiran al acabar, con el simulador parado. La de sistema arranca Electron en una pantalla
virtual (xvfb).

**Las etiquetas** en el frontal son el nombre del paquete sin el ámbito. Para integración
y sistema, qué paquetes intervienen en cada prueba está en dos tablas de
`docker/pruebas.sh` (`INTEGRACIONES` y `SISTEMAS`): un cambio en cualquiera de ellos
relanza la prueba. Explicado entero en [../fases/README.md](../fases/README.md).

## Las imágenes de Docker y las fases

Cuatro imágenes en cadena (`docker/*.Dockerfile`, orquestadas por `docker/docker-bake.hcl`):

| Imagen | Qué lleva |
|---|---|
| `apuestas-frontal-entorno` | Node, y lo que necesita Electron para arrancar en Linux: bibliotecas de Chromium y xvfb |
| `apuestas-frontal-codigo` | Dependencias instaladas, paquetes construidos y la web lista en `AppWeb/dist` |
| `apuestas-frontal-pruebas` | Lo anterior más las carpetas `tests/` y `docker/pruebas.sh` |
| `apuestas-frontal` | Lo que se despliega: los ficheros estáticos y un nginx sin privilegios que los sirve en el 8080 |

Dónde está el backend se le dice a la imagen **al arrancar**, no al construir
(`URL_BACKEND`): la misma imagen vale para cualquier entorno.

| Guion (`fases/`) | Qué hace |
|---|---|
| `construir.sh` | Deja `apuestas-frontal-codigo` |
| `probar-unitarias.sh` | El `verify` de cada paquete |
| `probar-integracion.sh` | Servicios contra el backend real; consola contra el disco |
| `probar-sistema.sh` | La consola de Electron entera |
| `analizar.sh` | SonarQube de los paquetes que tienen el script `sonar` |
| `empaquetar.sh` | La imagen que se despliega |
| `publicar.sh` | La sube a un registro: `REGISTRO=… VERSION=1.2.3` |

## Añadir un campo que viene del servidor

Con el contrato ya liberado por el backend:

1. **Regenerar los tipos**: `npm run build -w @apuestas-deportivas/api-modelos-servidor`.
   No se escribe nada a mano en `src/generado/`.
2. **`…ServiciosApi`**: el campo en el modelo del frontal.
3. **`…ServiciosImpl`**: el mapper, y su prueba. TypeScript señala aquí lo que falta en
   cuanto el modelo del paso 2 lo exige.
4. **`…Estado`**: el hecho en el estado y el texto ya hecho para pintarlo, escrito por el
   efecto. Sus pruebas.
5. **`…Componentes`**: pintarlo. Sus pruebas.
6. **Aplicaciones**: lo que cada una tenga que decir o configurar.
7. **`npm run verify`** entero, y las fases de integración y sistema cuando el backend
   guarde el dato de verdad.

Hasta el paso 6 no hace falta el backend terminado: basta el contrato. Hecho entero y
paso a paso en [el ejercicio del canal de venta](../../notas/ejercicio-canal-de-venta.md).

## Versiones

Cada paquete tiene su `CHANGELOG.md`, y su versión sale de él y de sus tags de git
(`boleto-estado/v0.1.1`), igual que en el backend. Cada cambio se anota en *Unreleased*
en el mismo commit que lo introduce.

```bash
proyecto/fases/versiones.sh --pendientes
proyecto/fases/version.sh -C proyecto/frontal/Apuestas/BoletoEstado calcular
```

**El `package.json` de cada paquete dice `0.0.0`, y es a propósito.** Dentro del monorepo
los paquetes se enlazan entre sí por esa versión; si cada uno llevara la suya, habría que
tocar a todos los que dependen de él cada vez que sube. La versión de verdad es la del
changelog y los tags, y es la que hay que escribir al publicar un paquete suelto. Todo el
detalle, en el [README de proyecto](../README.md#versiones).

## Reglas de la casa

- **Una pieza por fichero.** En React, el `.tsx` que pinta, el hook que prepara y el
  `.css` van separados. En Redux, un slice por paquete con `estado.ts`, `acciones.ts`,
  `reducer.ts`, `efectos.ts`, `selectores.ts` y `modulo.ts`.
- **El negocio vive en los paquetes de estado, una sola vez.** Los de componentes solo
  llevan componentes.
- **Los textos y los valores derivados se guardan en el estado**, escritos por los
  efectos. No se calcula al pintar.
- **Los workspaces van en orden de dependencias y sin comodines**: npm ejecuta los
  scripts de `--workspaces` en el orden en que están escritos.
- **Cada paquete declara sus herramientas**, aunque npm las instale una vez: así puede
  vivir en su propio repositorio el día que se separe.
- **Código y nombres en español**, y comentarios que explican el porqué.

## Lo que todavía no hay

- **Pruebas en `app-web`, `boleto-servicios-api` y `api-modelos-servidor`.** Los dos
  últimos son tipos; la web solo tiene tipos, lint y formato.
- **Detector de divergencias en el boleto.** Lo tiene el catálogo
  (`npm run divergencias -w @apuestas-deportivas/catalogo-servicios-api`); en el boleto,
  si el servidor añade un campo y el frontal no lo recoge, nadie avisa.
- **Las páginas de eventos están duplicadas** entre `AppWeb` y `AppConsola`.
- **Instalador de la consola.** Se construye y se arranca, pero no se empaqueta.
- **El canal de venta** llega hasta los mappers; el estado, los componentes y las
  aplicaciones todavía no lo usan.
