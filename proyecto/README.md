# Apuestas deportivas

Proyecto del curso *Arquitectura frontend profesional con TypeScript, React y
Electron*. Junta todos los componentes, para tenerlo todo de una vez y abrirlo
junto.

**Por ahora, todos viven en este mismo repo**, como carpetas normales. Cada uno
volverá a ser un repo propio, con su versión, sus pruebas y sus pipelines, y este
pasará a juntarlos como submódulos. Entonces, en el CI se consumirán entre ellos
como paquetes (NuGet o npm) con versión; en local, cada componente usa el código
de sus vecinos directamente, sin publicar nada, y así sigue funcionando hoy: lo
explica el README de cada uno.

- [El sistema, de un vistazo](#el-sistema-de-un-vistazo)
- [Lo que hace falta instalado](#lo-que-hace-falta-instalado)
- [Arrancarlo](#arrancarlo)
- [Componentes](#componentes)
- [Cómo se hablan backend y frontal: el contrato](#cómo-se-hablan-backend-y-frontal-el-contrato)
- [Pruebas](#pruebas)
- [Las fases: lo mismo en tu máquina que en Jenkins](#las-fases-lo-mismo-en-tu-máquina-que-en-jenkins)
- [Ramas, Jenkins y SonarQube](#ramas-jenkins-y-sonarqube)
- [Versiones](#versiones)
- [Chuleta de comandos](#chuleta-de-comandos)
- [El frontal y los contratos (npm workspaces)](#el-frontal-y-los-contratos-npm-workspaces)
- [Si algo falla](#si-algo-falla)

Documentación de cada bloque: [backend](backend/README.md), [frontal](frontal/README.md),
[pruebas por etiquetas](fases/README.md), [Jenkins y SonarQube](ci/jenkins/README.md),
[ponerlo en marcha paso a paso](install.md).

## El sistema, de un vistazo

Una casa de apuestas: un catálogo de eventos con mercados y cuotas que se mueven, y
jugadores que formalizan boletos. Un servidor, una base de datos y dos aplicaciones que le
hablan por el mismo API.

```mermaid
flowchart LR
    jugador([Jugador]) --> web
    operador([Operador de sala]) --> consola

    subgraph Frontal
        web["AppWeb<br/>React, en el navegador"]
        consola["AppConsola<br/>Electron: imprime y guarda resguardos"]
    end

    subgraph Backend
        servidor["Apuestas.Servidor<br/>.NET 10 · REST + SignalR"]
        simulador["Simulador<br/>mueve cuotas y apuesta"]
    end

    bbdd[("PostgreSQL<br/>esquemas apuestas y jugadores")]

    web -- "HTTP /v1 · hub de cuotas" --> servidor
    consola -- "HTTP /v1 · hub de cuotas" --> servidor
    simulador -. "dentro del servidor" .-> servidor
    servidor --> bbdd
    consola --> disco[("Disco e impresora<br/>del puesto")]
```

| Pieza | Tecnología | En Docker Compose | Puerto en tu máquina |
|---|---|---|---|
| Base de datos | PostgreSQL 17, en memoria: cada arranque empieza vacía | `bbdd` | 5432 |
| Servidor | .NET 10, ASP.NET Core, Entity Framework Core, SignalR | `backend` | 5080 |
| Aplicación web | React 19, Redux Toolkit, Vite; servida por nginx | `frontal` | 8080 |
| Consola de sala | Electron, con los mismos paquetes que la web | no va en Compose: se arranca en el puesto | — |
| Jenkins | Multibranch, con el `Jenkinsfile` de la raíz | `ci/jenkins` | 8081 |
| SonarQube | Análisis y cobertura | `ci/jenkins` | 9000 |

## Lo que hace falta instalado

| Para | Hace falta |
|---|---|
| Arrancar el sistema y pasar las pruebas como Jenkins | Docker (con `buildx` y `compose`) y git. Nada más: todo corre en contenedores |
| Trabajar en el frontal | Node 24 y npm 11 |
| Trabajar en el backend | SDK de .NET 10 |
| La consola de sala | Lo del frontal; Electron lo trae npm |

## Arrancarlo

Desde la raíz del repositorio. Las imágenes las construyen las fases; `compose.yaml` solo
las arranca.

```bash
proyecto/backend/fases/empaquetar.sh      # la imagen apuestas-backend:local
proyecto/frontal/fases/empaquetar.sh      # la imagen apuestas-frontal:local
cd proyecto && docker compose up -d       # base de datos, servidor y web
```

| Qué | Dónde |
|---|---|
| La aplicación web | <http://localhost:8080> |
| El API | <http://localhost:5080/v1/eventos> |
| El contrato, servido por el propio servidor | <http://localhost:5080/openapi/v1.json> |
| ¿Está vivo? | <http://localhost:5080/salud> |

```bash
docker compose ps                         # qué está arriba
docker compose logs -f backend            # lo que dice el servidor
docker compose down                       # para y lo borra todo (la base de datos también)
```

Variables, todas opcionales: `VERSION` (la etiqueta de las imágenes, `local`),
`PUERTO_FRONTAL` (8080), `PUERTO_BACKEND` (5080), `PUERTO_BBDD` (5432) y
`SIMULADOR_ACTIVO` (`true`; con `false` el servidor lleva el simulador pero quieto).

La consola de sala, contra ese mismo servidor:

```bash
cd proyecto
npm ci && npm run build
npm run arrancar -w @apuestas-deportivas/app-consola
```

**En desarrollo**, sin imágenes: la base de datos en Docker, el servidor con `dotnet` y la
web con Vite, que recarga al guardar.

```bash
cd proyecto && docker compose up -d bbdd
cd backend && dotnet run --project Apuestas/Servidor/src/Apuestas.Servidor    # http://localhost:5080
cd proyecto && npm run dev -w @apuestas-deportivas/app-web                    # http://localhost:5173
cd proyecto && npm run dev -w @apuestas-deportivas/app-consola                # la consola, con recarga
```

No hay inicio de sesión: el servidor atiende todas las peticiones como un jugador de
prueba (`Autenticacion:JugadorDePrueba`), el mismo para la web y para la consola.

## Componentes

Cada carpeta es un componente con su README. Hoy viven todos en este repositorio; están
hechos para poder separarse.

### Backend

Por capas, y cada capa partida en dos: lo que ofrece (`…Api`) y cómo lo hace. Quien usa
una capa depende solo de su API. Detalle y diagrama completo en [backend/README.md](backend/README.md).

```mermaid
flowchart TB
    Servidor["Servidor<br/>el ejecutable: lo junta todo"]
    Rest["Rest<br/>controladores, hub, errores"] --> RestApi["RestApi<br/>rutas, DTO: de aquí sale el contrato"]
    Servicios["Servicios<br/>casos de uso"] --> ServiciosApi["ServiciosApi<br/>interfaces y modelos"]
    Repos["RepositoriosPostgres<br/>EF Core y migraciones"] --> ReposApi["RepositoriosApi<br/>interfaces"]
    Dominio["Dominio<br/>Boleto, Evento, Mercado…"] --> Invariantes["Invariantes<br/>anotaciones y enumerados"]
    Invariantes --> Validacion["Comun.Validacion"]

    Servidor --> Rest & Servicios & Repos
    Rest --> ServiciosApi
    Servicios --> ReposApi
    RestApi & ServiciosApi & ReposApi --> Dominio
```

| Carpeta | Qué es |
|---|---|
| [`backend/Comun/Validacion`](backend/Comun/Validacion/README.md) | Validación inyectable, para cualquier capa y dominio |
| [`backend/Comun/Invariantes`](backend/Comun/Invariantes/README.md) | Anotaciones de los campos que comparten todos los dominios |
| [`backend/Apuestas/Invariantes`](backend/Apuestas/Invariantes/README.md) | Anotaciones y enumerados de los campos de apuestas |
| [`backend/Apuestas/Dominio`](backend/Apuestas/Dominio/README.md) | Los modelos y sus reglas: evento, mercado, selección, boleto |
| [`backend/Apuestas/RepositoriosApi`](backend/Apuestas/RepositoriosApi/README.md) | Lo que hay que saber guardar y leer, sin decir cómo |
| [`backend/Apuestas/RepositoriosPostgres`](backend/Apuestas/RepositoriosPostgres/README.md) | Cómo: Entity Framework Core sobre PostgreSQL, con sus migraciones |
| [`backend/Apuestas/ServiciosApi`](backend/Apuestas/ServiciosApi/README.md) | Lo que el microservicio sabe hacer: interfaces, modelos y errores |
| [`backend/Apuestas/Servicios`](backend/Apuestas/Servicios/README.md) | Cómo lo hace: catálogo, operación y boletos |
| [`backend/Apuestas/RestApi`](backend/Apuestas/RestApi/README.md) | El API HTTP sin implementación: rutas, modelos y códigos de error |
| [`backend/Apuestas/Rest`](backend/Apuestas/Rest/README.md) | Controladores, hub de tiempo real y cómo se dicen los errores |
| [`backend/Apuestas/Servidor`](backend/Apuestas/Servidor/README.md) | La aplicación que se arranca, y sus pruebas de sistema |
| [`backend/Apuestas/Simulador`](backend/Apuestas/Simulador/README.md) | Mueve cuotas y apuesta, para que un servidor de pruebas tenga vida |
| [`backend/Apuestas/DatosDePrueba`](backend/Apuestas/DatosDePrueba/README.md) | Los eventos y el jugador con los que arranca un servidor de pruebas |
| `backend/Jugadores/*` | Lo mismo, por capas, para los jugadores y su saldo: [Invariantes](backend/Jugadores/Invariantes/README.md), [Dominio](backend/Jugadores/Dominio/README.md), [RepositoriosApi](backend/Jugadores/RepositoriosApi/README.md), [RepositoriosPostgres](backend/Jugadores/RepositoriosPostgres/README.md), [ServiciosApi](backend/Jugadores/ServiciosApi/README.md), [Servicios](backend/Jugadores/Servicios/README.md), [RestApi](backend/Jugadores/RestApi/README.md), [Rest](backend/Jugadores/Rest/README.md) |
| `backend/Operadores/*` | Solo el andamiaje, todavía sin modelos: [Invariantes](backend/Operadores/Invariantes/README.md), [Dominio](backend/Operadores/Dominio/README.md) |

`backend/ApuestasDeportivas.slnx` abre todos los proyectos juntos en el IDE.

### Contratos

| Carpeta | Qué es |
|---|---|
| [`contratos/Apuestas/Api`](contratos/Apuestas/Api/README.md) | `openapi.json`: lo **genera el backend** al compilar. De él salen los tipos del boleto y del jugador en el frontal |
| [`contratos/Apuestas/Catalogo`](contratos/Apuestas/Catalogo/README.md) | `openapi.yaml` y `asyncapi.yaml` del catálogo, **escritos a mano**. De ellos salen los tipos del catálogo en el frontal |

### Frontal

Paquetes npm (`@apuestas-deportivas/*`), en tres familias con las mismas capas. Detalle y
diagrama completo en [frontal/README.md](frontal/README.md).

```mermaid
flowchart LR
    contrato[("Contrato")] --> modelos["…ModelosServidor<br/>tipos generados"]
    modelos --> impl["…ServiciosImpl<br/>HTTP y mappers"]
    api["…ServiciosApi<br/>modelos propios e interfaz"] --> impl
    api --> estado["…Estado<br/>slice de Redux"]
    estado --> componentes["…Componentes<br/>React"]
    componentes --> apps["AppWeb · AppConsola"]
    impl --> apps
```

| Carpeta | Paquete | Qué es |
|---|---|---|
| [`frontal/Comun/Configuracion`](frontal/Comun/Configuracion/README.md) | `configuracion-frontal` | ESLint, Prettier, TypeScript, Mocha y c8 comunes, y las tareas de cobertura y SonarQube |
| [`frontal/Comun/MaquinaEstados`](frontal/Comun/MaquinaEstados/README.md) | `maquina-estados` | Lo genérico de las máquinas de estados de los componentes |
| [`frontal/Apuestas/CatalogoModelosServidor`](frontal/Apuestas/CatalogoModelosServidor/README.md) | `catalogo-modelos-servidor` | Tipos del servidor para el catálogo, generados de su contrato |
| [`frontal/Apuestas/CatalogoServiciosApi`](frontal/Apuestas/CatalogoServiciosApi/README.md) | `catalogo-servicios-api` | Modelos del frontal, límites, errores e interfaz del servicio de eventos; y el detector de divergencias |
| [`frontal/Apuestas/CatalogoServiciosApiPruebas`](frontal/Apuestas/CatalogoServiciosApiPruebas/README.md) | `catalogo-servicios-api-pruebas` | El TCK: las pruebas que tiene que pasar cualquier implementación del servicio |
| [`frontal/Apuestas/CatalogoBackendFake`](frontal/Apuestas/CatalogoBackendFake/README.md) | `catalogo-backend-fake` | Un backend de mentira, HTTP y hub, que cumple el contrato |
| [`frontal/Apuestas/CatalogoServiciosImpl`](frontal/Apuestas/CatalogoServiciosImpl/README.md) | `catalogo-servicios-impl` | El servicio de eventos de verdad: fetch y SignalR |
| [`frontal/Apuestas/CatalogoEstado`](frontal/Apuestas/CatalogoEstado/README.md) y [`CatalogoEstadoBueno`](frontal/Apuestas/CatalogoEstadoBueno/README.md) | `catalogo-estado`, `catalogo-estado-bueno` | El slice del catálogo: la primera versión y la que se usa |
| [`frontal/Apuestas/CatalogoComponentes`](frontal/Apuestas/CatalogoComponentes/README.md) | `catalogo-componentes` | Componentes React del catálogo: tarjetas de mercado, botones de selección, píldora de estado |
| [`frontal/Apuestas/BoletoModelosServidor`](frontal/Apuestas/BoletoModelosServidor/README.md) | `api-modelos-servidor` | Tipos del servidor para boletos y jugador, generados del contrato del backend |
| [`frontal/Apuestas/BoletoServiciosApi`](frontal/Apuestas/BoletoServiciosApi/README.md) | `boleto-servicios-api` | Modelos del frontal, errores e interfaz del servicio de boletos |
| [`frontal/Apuestas/BoletoServiciosImpl`](frontal/Apuestas/BoletoServiciosImpl/README.md) | `boleto-servicios-impl` | El servicio de boletos por HTTP y sus mappers |
| [`frontal/Apuestas/BoletoEstado`](frontal/Apuestas/BoletoEstado/README.md) | `boleto-estado` | El slice «boleto»: lo elegido, las cuentas, las reglas y lo ya apostado |
| [`frontal/Apuestas/BoletoComponentes`](frontal/Apuestas/BoletoComponentes/README.md) | `boleto-componentes` | El ticket, el panel lateral y la bandeja de boletos |
| [`frontal/Apuestas/ResguardosServiciosApi`](frontal/Apuestas/ResguardosServiciosApi/README.md) | `resguardos-servicios-api` | La interfaz del servicio que emite el resguardo en papel |
| [`frontal/Apuestas/ResguardosServiciosFake`](frontal/Apuestas/ResguardosServiciosFake/README.md) | `resguardos-servicios-fake` | Ese servicio en memoria, para pruebas |
| [`frontal/Apuestas/ResguardosEstado`](frontal/Apuestas/ResguardosEstado/README.md) | `resguardos-estado` | El slice «resguardos»: emite al confirmarse una apuesta |
| [`frontal/Apuestas/AppWeb`](frontal/Apuestas/AppWeb/README.md) | `app-web` | La aplicación web del jugador |
| [`frontal/Apuestas/AppConsola`](frontal/Apuestas/AppConsola/README.md) | `app-consola` | La consola de sala, en Electron |

## Cómo se hablan backend y frontal: el contrato

El frontal no conoce el código del backend. Conoce su contrato, y de él genera tipos.

```mermaid
flowchart LR
    dto["DTO en C#<br/>Apuestas.RestApi"] -- "dotnet build" --> json[("contratos/Apuestas/Api<br/>openapi.json")]
    json -- "npm run build -w …api-modelos-servidor" --> ts["contrato.ts<br/>tipos generados"]
    ts --> mapper["mappers.ts<br/>BoletoServiciosImpl"]
    propios["modelos.ts<br/>BoletoServiciosApi"] --> mapper
    propios --> resto["estado, componentes, aplicaciones"]
```

Cambiar el API, en orden:

```bash
# 1. Se cambia un DTO en backend/Apuestas/RestApi y se compila: el contrato se regenera.
cd proyecto/backend && dotnet build ApuestasDeportivas.slnx
git diff ../contratos/Apuestas/Api/openapi.json      # lo que se va a liberar

# 2. Se regeneran los tipos del frontal.
cd proyecto && npm run build -w @apuestas-deportivas/api-modelos-servidor
git diff frontal/Apuestas/BoletoModelosServidor/src/generado/contrato.ts
```

- **El `openapi.json` se sube con el commit.** La imagen de Docker compila con la
  generación apagada: el contrato que cuenta es el del repositorio.
- **Liberado el contrato, las dos mitades avanzan en paralelo.** El frontal trabaja con
  dobles hasta que el backend guarde el dato de verdad; solo sus pruebas de integración y
  de sistema tienen que esperar.
- **Un campo nuevo opcional es un cambio compatible** (minor): quien no lo manda sigue
  funcionando. Uno obligatorio, o quitar algo, es incompatible (major).
- **El catálogo va por otro camino**: su contrato está escrito a mano en
  `contratos/Apuestas/Catalogo` y sus tipos se generan con
  `npm run build -w @apuestas-deportivas/catalogo-modelos-servidor`.

Un ejercicio completo, paso a paso y con sus pruebas: [añadir el canal de venta al
boleto](../notas/ejercicio-canal-de-venta.md).

## Pruebas

Tres niveles, y cada uno responde a una pregunta distinta.

| Nivel | Pregunta | Qué hay al lado | Backend | Frontal |
|---|---|---|---|---|
| **Unitarias** | ¿Hace esta pieza lo suyo? | Nada: dobles | xUnit, proyectos `X.Pruebas`, cobertura mínima 90 % | Mocha + c8 o Vitest, dentro del `verify` de cada paquete, cobertura mínima 90 % |
| **Integración** | ¿Se entiende con lo que tiene al lado de verdad? | Una base de datos, o el servidor | `X.Pruebas.Integracion`: los repositorios contra PostgreSQL | Los servicios contra el backend real; la consola contra el disco |
| **Sistema** | ¿Funciona todo junto, como lo usa una persona? | El sistema entero | `X.Pruebas.Sistema`: escenarios en Gherkin (Reqnroll) por HTTP | La consola de Electron arrancada (Playwright), en una pantalla virtual |

En la máquina, mientras se escribe:

```bash
cd proyecto/backend/Apuestas/Dominio && dotnet test             # un componente del backend
cd proyecto && npm run verify -w @apuestas-deportivas/boleto-estado   # un paquete del frontal
cd proyecto && npm run verify                                         # todo el frontal
```

En Docker, antes de subir: las [fases](#las-fases-lo-mismo-en-tu-máquina-que-en-jenkins).

Las pruebas llevan **etiquetas** con los componentes que ejercitan, y con ellas se pasan
solo las que un cambio puede haber roto. Cómo funciona, con ejemplos:
[fases/README.md](fases/README.md).

## Las fases: lo mismo en tu máquina que en Jenkins

Cada paso de la cadena es un guion. Jenkins no sabe compilar ni probar: llama a estos
guiones, los mismos que lanza quien desarrolla. Todo ocurre en contenedores.

| Fase | Backend | Frontal | Qué deja o comprueba |
|---|---|---|---|
| Construir | `backend/fases/construir.sh` | `frontal/fases/construir.sh` | La imagen `…-codigo`: compilado, sin pruebas |
| Unitarias | `backend/fases/probar-unitarias.sh` | `frontal/fases/probar-unitarias.sh` | Pruebas y umbral de cobertura; en el frontal, además tipos, lint y formato |
| Integración | `backend/fases/probar-integracion.sh` | `frontal/fases/probar-integracion.sh` | Levanta lo que haga falta, prueba y lo tira |
| Sistema | `backend/fases/probar-sistema.sh` | `frontal/fases/probar-sistema.sh` | El servidor entero; la consola entera |
| Calidad | `backend/fases/analizar.sh` | `frontal/fases/analizar.sh` | Análisis en SonarQube; falla si no pasa el *quality gate* |
| Empaquetar | `backend/fases/empaquetar.sh` | `frontal/fases/empaquetar.sh` | La imagen que se despliega: `apuestas-backend`, `apuestas-frontal` |
| Publicar | `backend/fases/publicar.sh` | `frontal/fases/publicar.sh` | Sube la imagen a un registro: `REGISTRO=… VERSION=1.2.3` |

Todas las de pruebas y la de calidad admiten `--tag=@Componente`, las veces que haga
falta:

```bash
proyecto/backend/fases/probar-unitarias.sh --tag=@Apuestas.Dominio
proyecto/backend/fases/probar-sistema.sh --tag=@Apuestas.Rest
proyecto/frontal/fases/probar-unitarias.sh --tag=@boleto-estado --tag=@boleto-componentes
```

Y un guion que deduce las etiquetas de lo que ha cambiado en git y pasa solo eso:

```bash
proyecto/fases/probar-cambios.sh develop...HEAD unitarias integracion
```

Las imágenes se construyen en cadena, y cada una reutiliza la anterior:

```mermaid
flowchart LR
    entorno["entorno<br/>SDK o Node: las herramientas"] --> codigo["codigo<br/>dependencias y compilado"]
    codigo --> pruebas["pruebas<br/>los tests y el guion que los lanza"]
    codigo --> ejecucion["ejecucion<br/>lo que se despliega: sin SDK ni fuentes"]
```

Las pruebas que necesitan algo al lado (`compose.pruebas.yaml`) corren en un proyecto de
Compose aparte y sin puertos publicados: no chocan con el sistema que tengas arrancado ni
le tocan los datos.

## Ramas, Jenkins y SonarQube

Cada paso hacia producción exige un tipo de prueba más. Lo decide el `Jenkinsfile` de la
raíz del repositorio según la rama.

| Rama | Unitarias | Integración | Calidad | Sistema | Empaqueta | Publica |
|---|---|---|---|---|---|---|
| De trabajo (`feature/*`…) | de lo que cambia | | | | | |
| *Pull request* | ✔ | ✔ | | | | |
| `develop` | ✔ | ✔ | ✔ | | | |
| `release*` | ✔ | ✔ | | ✔ | ✔ | |
| `main` | ✔ | ✔ | | ✔ | ✔ | ✔ |

La aceptación del cliente, que es lo que deja pasar de `release` a `main`, no es una etapa:
es el merge a `main`.

```bash
proyecto/ci/jenkins/arrancar.sh           # levanta Jenkins y SonarQube y los deja listos
```

| | Dirección | Usuario |
|---|---|---|
| Jenkins | <http://localhost:8081> | `admin` / `admin` |
| SonarQube | <http://localhost:9000> | `admin` / la clave que dice `arrancar.sh` |

Son credenciales de un entorno local de formación. Todo el detalle, en
[ci/jenkins/README.md](ci/jenkins/README.md).

**Los hooks de git** adelantan en tu máquina lo que Jenkins comprobará después. Se activan
una vez por clon:

```bash
git config core.hooksPath .githooks
```

| Hook | Cuándo | Qué hace |
|---|---|---|
| `pre-commit` | Antes de cada commit | Prettier a los ficheros del frontal que entran en él |
| `pre-merge-commit` | Antes de cerrar un `git merge --no-ff` | Las pruebas que exige la rama de destino, solo de los componentes que trae el merge |

Sin el `pre-commit`, un fichero sin formato pasa en tu máquina y rompe el pipeline: el
`verify` de cada paquete incluye la comprobación de formato.

## Versiones

Nadie escribe una versión a mano. Cada componente, del backend y del frontal, tiene su
`CHANGELOG.md`, y su versión sale de él y de los tags de git.

```mermaid
flowchart LR
    cambio["Un cambio"] --> anotar["Se anota en Unreleased<br/>del CHANGELOG.md del componente"]
    anotar --> calcular["version.sh calcular<br/>última aceptada + lo pendiente"]
    calcular --> contrato["El contrato dice ya<br/>la versión que viene"]
    calcular --> aceptar["versionar.sh<br/>(una persona, en main)"]
    aceptar --> tag["CHANGELOG formalizado<br/>y tag Componente/vX.Y.Z"]
```

| Lo que hay en *Unreleased* | Sube | En una 0.x |
|---|---|---|
| `Removed`, o una entrada con `**BREAKING**` | MAJOR | MINOR |
| `Added`, `Changed`, `Deprecated` | MINOR | PATCH |
| `Fixed`, `Security` | PATCH | PATCH |

Tres guiones, en `fases/`:

```bash
proyecto/fases/versiones.sh                     # las de todos: última, cuánto sube, siguiente
proyecto/fases/versiones.sh --pendientes        # solo los que tienen algo sin aceptar
proyecto/fases/version.sh -C proyecto/backend/Apuestas/RestApi calcular    # la de uno
proyecto/fases/versionar.sh --simular           # qué versiones se aceptarían
proyecto/fases/versionar.sh                     # aceptarlas: formaliza, hace un commit y pone los tags
```

Así se ve, con el canal de venta anotado y sin aceptar todavía:

```
COMPONENTE                         ULTIMA    SUBE      SIGUIENTE
Apuestas.Dominio                   0.1.0     minor     0.2.0
Apuestas.Invariantes               1.0.0     minor     1.1.0
Apuestas.RestApi                   1.1.1     minor     1.2.0
Apuestas.Rest                      0.1.0     patch     0.1.1
boleto-servicios-api               0.1.0     patch     0.1.1
…
```

Cómo funciona:

- **Cada cambio se anota en *Unreleased*, en el mismo commit que lo introduce.** Una
  entrada por línea, bajo su epígrafe. Eso es todo lo que hace quien desarrolla.
- **Los tags llevan el nombre del componente**, porque aquí viven todos en un mismo
  repositorio y cada uno tiene su versión: `Apuestas.RestApi/v1.2.0`,
  `boleto-estado/v0.1.1`. El nombre es el mismo que la etiqueta de las pruebas.
- **La versión de un componente** es su último tag más lo que diga su *Unreleased*.
- **Aceptar una versión es una decisión**, no un paso automático. `versionar.sh` pasa las
  entradas de *Unreleased* a `## [X.Y.Z] - fecha`, hace un commit solo con los
  `CHANGELOG.md` y pone un tag por componente. No sube nada: `git push --follow-tags`.
- **El contrato lleva la versión de `Apuestas.RestApi`**, que es de donde sale el API. Se
  calcula al compilar: anotar un cambio en ese changelog y compilar ya mueve el
  `info.version` del `openapi.json`. Un campo opcional nuevo (`Added`) lo pasa de 1.1.1 a
  1.2.0; quitar un campo (`Removed`), a 2.0.0.
- **Un mismo cambio sube distinto en cada componente.** El canal de venta es un campo
  opcional en `RestApi` (compatible) y un parámetro obligatorio nuevo en `Dominio`
  (incompatible para quien use sus clases).

Lo que conviene saber:

- **En el frontal, el `package.json` sigue diciendo `0.0.0`.** Los paquetes se enlazan
  entre sí por esa versión dentro del monorepo, igual que en el backend se usa el código
  vecino. La versión de verdad es la del changelog y los tags, y es la que habría que
  poner al publicar un paquete suelto.
- **La versión de las imágenes de Docker es otra cosa**: la de la entrega entera
  (`VERSION`), no la de un componente.
- **Cada componente del backend lleva además un `.gitlab/version.sh`**: es el mismo
  cálculo para el día que tenga repositorio propio, con tags `vX.Y.Z` a secas. En este
  repositorio no sirve (no ve los tags con nombre): aquí se usa `fases/version.sh`.
- **Jenkins enseña las versiones pendientes** en su primera etapa, pero no acepta ninguna.

## Chuleta de comandos

Desde la raíz del repositorio, salvo que se diga otra cosa.

| Quiero… | Comando |
|---|---|
| **Preparar el clon** | `git config core.hooksPath .githooks` · `cd proyecto && npm ci` · `cd proyecto/backend && dotnet tool restore` |
| **Arrancar todo** | `proyecto/backend/fases/empaquetar.sh && proyecto/frontal/fases/empaquetar.sh && (cd proyecto && docker compose up -d)` |
| Pararlo | `cd proyecto && docker compose down` |
| Arrancar la consola | `cd proyecto && npm run build && npm run arrancar -w @apuestas-deportivas/app-consola` |
| **Compilar el backend** (y regenerar el contrato) | `cd proyecto/backend && dotnet build ApuestasDeportivas.slnx` |
| Pruebas de un componente del backend | `cd proyecto/backend/Apuestas/Dominio && dotnet test` |
| Crear una migración | `cd proyecto/backend && dotnet ef migrations add <Nombre> --project Apuestas/RepositoriosPostgres/src/Apuestas.RepositoriosPostgres` |
| **Construir el frontal** | `cd proyecto && npm run build` |
| Construir un paquete | `cd proyecto && npm run build -w @apuestas-deportivas/<paquete>` |
| Todo lo de un paquete: tipos, lint, formato, pruebas | `cd proyecto && npm run verify -w @apuestas-deportivas/<paquete>` |
| Todo el frontal | `cd proyecto && npm run verify` |
| Dar formato | `cd proyecto && npm run format` |
| Regenerar los tipos del boleto | `cd proyecto && npm run build -w @apuestas-deportivas/api-modelos-servidor` |
| Divergencias de modelos del catálogo | `cd proyecto && npm run divergencias -w @apuestas-deportivas/catalogo-servicios-api` |
| **Unitarias en Docker** | `proyecto/backend/fases/probar-unitarias.sh` · `proyecto/frontal/fases/probar-unitarias.sh` |
| Integración en Docker | `proyecto/backend/fases/probar-integracion.sh` · `proyecto/frontal/fases/probar-integracion.sh` |
| Sistema en Docker | `proyecto/backend/fases/probar-sistema.sh` · `proyecto/frontal/fases/probar-sistema.sh` |
| Solo lo de un componente | añadir `--tag=@Apuestas.Dominio` o `--tag=@boleto-estado` |
| Solo lo que ha cambiado | `proyecto/fases/probar-cambios.sh develop...HEAD unitarias integracion` |
| Qué etiquetas toca un cambio | `git diff --name-only develop...HEAD \| proyecto/fases/etiquetas-de-cambios.sh backend` |
| **Jenkins y SonarQube** | `proyecto/ci/jenkins/arrancar.sh` |
| Análisis de calidad | `proyecto/backend/fases/analizar.sh` · `proyecto/frontal/fases/analizar.sh` |
| Las versiones de todo | `proyecto/fases/versiones.sh` |
| Qué versión le toca a un componente | `proyecto/fases/version.sh -C <carpeta> calcular` |
| Aceptar versiones | `proyecto/fases/versionar.sh --simular`, y sin `--simular` para hacerlo |

## Clonar

Hoy, el repositorio del curso, con todo dentro:

```bash
git clone https://github.com/IvanciniGT/formacionReactElectron.git
```

Cuando los componentes se separen, el que los junta será este:

```bash
git clone https://gitlab.ivanosuna.com/apuestas-deportivas/proyecto.git
```

Con todo clonado desde aquí no hace falta ninguna credencial: se usan los proyectos
vecinos. Solo hace falta para compilar como el CI (`-p:UsarFuentesLocales=false`) o un
componente clonado suelto.

## El frontal y los contratos (npm workspaces)

Los paquetes npm se juntan como *workspaces* en el `package.json` de esta carpeta, igual
que `ApuestasDeportivas.slnx` junta los proyectos del backend. Una sola instalación para
todos, y cada paquete usa el código de sus vecinos enlazado, sin publicar nada.

```bash
npm install          # todos los paquetes, con un solo package-lock.json aquí
npm run verify       # construye en orden y pasa el verify de cada paquete
```

### Ponerlo en marcha desde cero

Con el repositorio recién clonado, desde esta carpeta (`proyecto/`):

```bash
npm install          # una vez: instala todo y enlaza los paquetes entre sí
npm run build        # construye los paquetes en orden: cada uno usa el dist/ de sus vecinos
npm run app -w @apuestas-deportivas/boleto-componentes
```

Lo último arranca la app de pruebas del boleto (los mercados y el panel del boleto, con el
store): abre la dirección que dice Vite, normalmente <http://localhost:5173/>. La del
catálogo, con una página por componente, es
`npm run app -w @apuestas-deportivas/catalogo-componentes`.

No hace falta backend ni ninguna credencial: las apps de pruebas llevan sus datos de ejemplo.
Probado con Node 24 y npm 11.

Si se cambia el código de un paquete del que depende otro (los de estado, la máquina de
estados), hay que volver a construirlo para que el otro lo vea: `npm run build`, o
`npm run build -w <paquete>`.

Desde aquí, para uno solo: `npm run test -w frontal/Apuestas/CatalogoServiciosApi`. O
entrando en su carpeta, como siempre: `npm` sube a buscar los workspaces.

| Script | Qué hace |
|---|---|
| `build` | Construye los paquetes que lo necesitan, en orden |
| `verify` | `build`, y el `verify` de todos: lo que tiene que pasar antes de subir |
| `format` | Prettier en todos |
| `sonar` | SonarQube en los que lo tienen; antes, `verify`, que deja la cobertura. El token, en `SONAR_TOKEN` |

**Los workspaces van en orden de dependencias y sin comodines**, a propósito: npm ejecuta
los scripts de `--workspaces` en el orden en que están escritos, y cada paquete necesita
construidos los anteriores. Un paquete nuevo se añade en su sitio de la lista.

**Cada paquete sigue declarando sus herramientas** (`typescript`, `mocha`…) en sus
`devDependencies`, aunque npm las instale una sola vez aquí: así cada uno puede vivir en su
propio repo el día que se separe, como los del backend. Lo que es configuración, y no
herramienta, está en [`frontal/Comun/Configuracion`](frontal/Comun/Configuracion/README.md).
Para subir una herramienta, se cambia su versión en los `package.json` que la usan y
`npm install` aquí; `npm ls typescript` dice si alguno se ha quedado atrás.

**En Windows** funciona igual: los scripts no usan nada propio de bash, y el
`.gitattributes` del repo hace que git descargue con saltos de línea LF, que es lo que pide
Prettier.

## Si algo falla

| Síntoma | Causa | Arreglo |
|---|---|---|
| Jenkins falla en *Unitarias* con «Code style issues found» | Un fichero del frontal sin formato de Prettier | `cd proyecto && npm run format`, y activar los hooks para que no vuelva a pasar |
| `docker compose up` dice que no encuentra `apuestas-backend:local` | Compose no construye: las imágenes las hacen las fases | `proyecto/backend/fases/empaquetar.sh` y `proyecto/frontal/fases/empaquetar.sh` |
| El frontal no ve un campo nuevo del API | No se han regenerado los tipos, o el `openapi.json` no se regeneró | `dotnet build` en `proyecto/backend`, y luego `npm run build -w @apuestas-deportivas/api-modelos-servidor` |
| «Failed to resolve import "@apuestas-deportivas/…"» | No se ha construido, o se construyó antes de un cambio | `cd proyecto && npm run build` |
| Un paquete no ve el cambio hecho en otro | Cada uno usa el `dist/` del vecino | `npm run build -w <el paquete cambiado>` |
| El backend deja de responder tras limpiar la compilación | Se borraron los binarios bajo un servidor en marcha | Reiniciar el servidor |
| La web o la consola dan error de CORS | Su origen no está en `Cors:Origenes` | Añadirlo en `compose.yaml` (`Cors__Origenes__N`) o en `appsettings.Development.json` |
| Una migración nueva deja boletos que no se pueden leer | EF pone `defaultValue: ""` en una columna no nula de un enumerado | Abrir la migración y poner un valor que exista |
| Las pruebas de sistema de la consola no arrancan en Linux | Falta pantalla | Se pasan con `proyecto/frontal/fases/probar-sistema.sh`, que la pone (xvfb) |
