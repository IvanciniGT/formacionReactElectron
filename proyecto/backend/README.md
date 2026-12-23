# Backend

El servidor de la casa de apuestas: .NET 10, ASP.NET Core, Entity Framework Core sobre
PostgreSQL y SignalR para el tiempo real. Son veintitrés componentes pequeños que se
compilan juntos en un solo ejecutable, `Apuestas.Servidor`.

- [Cómo está partido](#cómo-está-partido)
- [Quién depende de quién](#quién-depende-de-quién)
- [El viaje de una petición](#el-viaje-de-una-petición)
- [Los modelos de un mismo dato, y los mapeadores](#los-modelos-de-un-mismo-dato-y-los-mapeadores)
- [Trabajar en local](#trabajar-en-local)
- [Pruebas](#pruebas)
- [La base de datos y las migraciones](#la-base-de-datos-y-las-migraciones)
- [El contrato](#el-contrato)
- [Las imágenes de Docker y las fases](#las-imágenes-de-docker-y-las-fases)
- [Versiones y changelog](#versiones-y-changelog)
- [Añadir un campo, de la tabla al API](#añadir-un-campo-de-la-tabla-al-api)
- [Lo que todavía no hay](#lo-que-todavía-no-hay)

## Cómo está partido

Dos cortes a la vez.

**Por dominio**, en carpetas: cada uno podría ser un microservicio.

| Carpeta | Qué lleva |
|---|---|
| `Comun/` | Lo que comparten todos: la validación y las anotaciones de campos comunes |
| `Apuestas/` | El catálogo (eventos, mercados, selecciones, cuotas) y los boletos |
| `Jugadores/` | Los jugadores y su saldo |
| `Operadores/` | Solo el andamiaje, todavía sin modelos |

**Por capa**, dentro de cada dominio. Y cada capa, partida en dos componentes: lo que
ofrece (su API) y cómo lo hace (su implementación).

| Capa | API | Implementación | Qué resuelve |
|---|---|---|---|
| Entrada HTTP | `RestApi`: rutas, DTO, códigos de error | `Rest`: controladores, hub, manejo de errores | Hablar con el exterior |
| Casos de uso | `ServiciosApi`: interfaces, modelos, excepciones | `Servicios` | Lo que el sistema sabe hacer |
| Persistencia | `RepositoriosApi`: interfaces | `RepositoriosPostgres`: EF Core, migraciones | Guardar y leer |
| Dominio | `Dominio`: los modelos y sus reglas | | Lo que es verdad siempre |
| Invariantes | `Invariantes`: anotaciones, enumerados, límites | | Qué forma tiene un dato para poder existir |

¿Por qué en dos? Porque quien usa una capa solo debe depender de lo que ofrece. `Rest`
conoce `ServiciosApi`, no `Servicios`; `Servicios` conoce `RepositoriosApi`, no
`RepositoriosPostgres`. Cambiar PostgreSQL por otra cosa es escribir otro
`Repositorios…` y cambiar una línea en el servidor. Y en las pruebas, la implementación
se sustituye por un doble sin tocar a quien la usa.

Además, en `Apuestas/` hay tres componentes que no son capas:

| Componente | Qué es |
|---|---|
| [`Servidor`](Apuestas/Servidor/README.md) | El ejecutable. Junta las implementaciones de los dos dominios y arranca |
| [`Simulador`](Apuestas/Simulador/README.md) | Mueve cuotas y hace apuestas, para que un servidor de pruebas tenga vida. Se compila dentro, o no |
| [`DatosDePrueba`](Apuestas/DatosDePrueba/README.md) | Los eventos y el jugador con los que arranca un servidor de pruebas. Se compila dentro, o no |

## Quién depende de quién

Sacado de los `.csproj`. Las flechas van de quien usa a lo que usa.

```mermaid
flowchart TB
    subgraph Ejecutable
        Servidor[Apuestas.Servidor]
        Simulador[Apuestas.Simulador]
        Datos[Apuestas.DatosDePrueba]
    end

    subgraph Apuestas
        ARest[Rest] --> ARestApi[RestApi]
        ARest --> AServApi[ServiciosApi]
        AServ[Servicios] --> AServApi
        AServ --> ARepoApi[RepositoriosApi]
        ARepoPg[RepositoriosPostgres] --> ARepoApi
        ARestApi --> ADom[Dominio]
        AServApi --> ADom
        ARepoApi --> ADom
        ADom --> AInv[Invariantes]
    end

    subgraph Jugadores
        JRest[Rest] --> JRestApi[RestApi]
        JRest --> JServApi[ServiciosApi]
        JServ[Servicios] --> JServApi
        JServ --> JRepoApi[RepositoriosApi]
        JRepoPg[RepositoriosPostgres] --> JRepoApi
        JRestApi --> JDom[Dominio]
        JServApi --> JDom
        JRepoApi --> JDom
        JDom --> JInv[Invariantes]
    end

    subgraph Comun
        CInv[Invariantes] --> CVal[Validacion]
    end

    Servidor --> ARest & AServ & ARepoPg
    Servidor --> JRest & JServ & JRepoPg
    Simulador --> AServApi & JServApi
    Datos --> ARepoApi & JRepoApi
    ADom --> CInv
    JDom --> CInv
    AInv --> CVal
    JInv --> CVal
```

Tres cosas que se leen en el dibujo:

- **Solo `Servidor` conoce las implementaciones.** Es el único sitio donde se dice «los
  repositorios son los de PostgreSQL».
- **Nada de `Apuestas` depende de `Jugadores`, salvo en el ejecutable.** Formalizar un
  boleto cobra al jugador, pero el servicio de apuestas lo hace a través de una interfaz
  suya (`ICobradorDeApuestas`), y es el servidor quien le pone detrás el servicio de
  jugadores.
- **El dominio no depende de nadie más que de sus invariantes.** Ni de la base de datos
  ni de HTTP.

## El viaje de una petición

Formalizar un boleto, `POST /v1/boletos`:

```mermaid
sequenceDiagram
    participant C as Cliente (web o consola)
    participant R as Rest · ControladorBoletos
    participant S as Servicios · ServicioBoletos
    participant D as Dominio · Boleto
    participant J as Jugadores (cobrador)
    participant P as RepositoriosPostgres

    C->>R: NuevoBoletoDto (JSON)
    R->>S: Formalizar(jugador, NuevoBoleto)
    S->>P: el catálogo de ahora y lo ya apostado
    S->>D: Boleto.Formalizar(…)
    Note over D: reglas: cuota vigente, mercado abierto,<br/>nunca todas las selecciones
    D-->>S: Boleto, ya validado
    S->>J: Cobrar(total apostado)
    S->>P: Guardar(boleto)
    Note over S,J: si no se guarda, se devuelve lo cobrado
    S-->>R: Boleto
    R-->>C: 201 + BoletoDto
```

Si algo no se puede, el dominio o el servicio lanzan una excepción con nombre
(`CuotaCambiadaException`, `CobroRechazadoException`…) y la capa `Rest` la convierte en
un problema HTTP con su código (`CuotaCambiada`, `SaldoInsuficiente`…). Ni el dominio ni
los servicios saben qué es un 409.

## Los modelos de un mismo dato, y los mapeadores

Un boleto existe cuatro veces, una por capa que lo toca, y entre cada dos hay un
mapeador.

| Dónde | Tipo | Para qué es así |
|---|---|---|
| `RestApi` | `NuevoBoletoDto`, `BoletoDto` | Lo que viaja: es el contrato, y cambia despacio |
| `ServiciosApi` | `NuevoBoleto` | Lo que pide el caso de uso |
| `Dominio` | `Boleto` | El que tiene las reglas; inmutable una vez formalizado |
| `RepositoriosPostgres` | `BoletoBd` | La fila: con su id numérico y sus claves ajenas |

| Mapeador | De → a |
|---|---|
| `Rest/…/ControladorBoletos.cs` | `NuevoBoletoDto` → `NuevoBoleto` |
| `Rest/…/Mapeadores.cs` | `Boleto` → `BoletoDto` |
| `RepositoriosPostgres/…/Modelo/Mapeadores.cs` | `Boleto` ↔ `BoletoBd` |

Parece repetición y es un cortafuegos: un cambio en la tabla no llega al contrato, y un
cambio en el contrato no llega al dominio. El ejemplo que hay en el código es el canal de
venta: el del contrato tiene dos valores (`mobile`, `web`) y el interno tres (añade
`NO_INFORMADO`). Son dos enumerados distintos, y los mapeadores de `Rest` traducen entre
ellos; «no informado» hacia fuera es no decir nada.

## Trabajar en local

Hace falta el SDK de .NET 10. Para pruebas que tocan base de datos o servidor, Docker.

```bash
cd proyecto/backend
dotnet tool restore                              # una vez: trae dotnet-ef
dotnet build ApuestasDeportivas.slnx             # todo lo de la solución; regenera el contrato
```

`ApuestasDeportivas.slnx` abre todos los proyectos juntos en el IDE. Cada componente tiene
además su propio `.slnx`, porque está hecho para vivir en su repositorio.

**Los dos proyectos de pruebas de integración no están en ninguna solución**
(`Apuestas.RepositoriosPostgres.Pruebas.Integracion` y el de `Jugadores`): `dotnet build`
de la solución no los compila, y un `dotnet test` a secas en la carpeta del componente no
los pasa. Se compilan y se pasan con su fase (`fases/probar-integracion.sh`), o diciendo
el proyecto:

```bash
dotnet build Apuestas/RepositoriosPostgres/tests/Apuestas.RepositoriosPostgres.Pruebas.Integracion
```

Arrancar el servidor contra una base de datos en Docker:

```bash
cd proyecto && docker compose up -d bbdd
cd backend && dotnet run --project Apuestas/Servidor/src/Apuestas.Servidor
```

Escucha en <http://localhost:5080>. Con `appsettings.Development.json` crea las tablas al
arrancar, carga los datos de prueba y atiende como el jugador de prueba.

```bash
curl -s http://localhost:5080/salud
curl -s http://localhost:5080/v1/eventos
curl -s http://localhost:5080/v1/jugador
curl -s http://localhost:5080/v1/boletos
```

**En local cada componente usa el código de sus vecinos; en el CI, su paquete.** Cada
dependencia entre componentes propios está declarada dos veces en el `.csproj`: como
proyecto y como paquete con versión exacta. Decide `UsarFuentesLocales`, que es `true`
salvo que exista `CI=true`. Para compilar como el CI:

```bash
dotnet test -p:UsarFuentesLocales=false
```

**Cuidado con limpiar con el servidor arrancado.** Borrar la salida de compilación deja
al proceso sin poder cargar clases nuevas: sigue vivo pero deja de responder, sin dar
error. Tras limpiar, se reinicia.

## Pruebas

El tipo de prueba lo dice el nombre del proyecto. Es una convención, y de ella cuelgan la
cobertura y las fases.

| Proyecto | Tipo | Necesita | Cobertura |
|---|---|---|---|
| `X.Pruebas` | Unitarias | Nada | Se mide y se exige el 90 % |
| `X.Pruebas.Integracion` | Integración | PostgreSQL (`CADENA_BBDD_PRUEBAS`) | Se mide |
| `X.Pruebas.Sistema` | Sistema | El servidor arrancado (`URL_BACKEND`) | Se mide |

Lo que hay hoy:

| Proyecto de pruebas | Tipo | Prueba |
|---|---|---|
| `Comun.Validacion.Pruebas` | Unitarias | El validador y las anotaciones compuestas |
| `Comun.Invariantes.Pruebas` | Unitarias | Las anotaciones comunes |
| `Apuestas.Invariantes.Pruebas` | Unitarias | Las anotaciones de apuestas |
| `Apuestas.Dominio.Pruebas` | Unitarias | Eventos, mercados, cuotas y todas las reglas del boleto |
| `Jugadores.Invariantes.Pruebas` | Unitarias | Las anotaciones de jugadores |
| `Jugadores.Dominio.Pruebas` | Unitarias | El jugador y su saldo |
| `Apuestas.RepositoriosPostgres.Pruebas.Integracion` | Integración | Catálogo y boletos contra PostgreSQL |
| `Jugadores.RepositoriosPostgres.Pruebas.Integracion` | Integración | Jugadores contra PostgreSQL |
| `Apuestas.Servidor.Pruebas.Sistema` | Sistema | Escenarios en Gherkin por HTTP: `Catalogo.feature` y `Boletos.feature` |

En la máquina, las unitarias de un componente:

```bash
cd proyecto/backend/Apuestas/Dominio && dotnet test
```

Cada `dotnet test` mide la cobertura, genera el informe en
`artifacts/cobertura/<proyecto>/informe/index.html` y falla si no llega al mínimo. El
informe se genera aunque falle, que es cuando hace falta verlo.

En Docker, desde la raíz del repositorio:

```bash
proyecto/backend/fases/probar-unitarias.sh                    # todas
proyecto/backend/fases/probar-unitarias.sh --tag=@Apuestas.Dominio
proyecto/backend/fases/probar-integracion.sh                  # levanta PostgreSQL y lo tira
proyecto/backend/fases/probar-sistema.sh                      # levanta el servidor entero
proyecto/backend/fases/probar-sistema.sh --tag=@Jugadores.Dominio
```

**Las etiquetas** dicen qué componentes ejercita cada prueba:

- En unitarias e integración, el fichero `Etiquetas.cs` de cada proyecto de pruebas:
  `[assembly: Xunit.AssemblyTrait("Category", "Apuestas.Dominio")]`.
- En las de sistema, las `@etiquetas` de la cabecera de cada `.feature`. Reqnroll las
  convierte en la misma categoría de xUnit al generar el `.feature.cs`.

Con `--tag=@Apuestas.Rest` no se lanza ninguna unitaria (ese componente no tiene) pero sí
todos los escenarios de sistema, porque toda petición pasa por él. Explicado entero en
[../fases/README.md](../fases/README.md).

**Los escenarios de sistema** se escriben en castellano
(`Caracteristicas/*.feature`) y sus pasos están en `Pasos/PasosDelApi.cs`. Al compilar
se regenera el `.feature.cs`, que también se sube. Dos cosas a tener en cuenta al añadir
uno:

- Las apuestas se acumulan de un escenario a otro y el orden no está garantizado. Para
  que ninguno dependa de otro, del fútbol nunca se apuesta a «Gana el Barça».
- El simulador va parado en estas pruebas: con las cuotas moviéndose solas no habría
  resultado que esperar.

## La base de datos y las migraciones

PostgreSQL, con un esquema por dominio (`apuestas`, `jugadores`) y Entity Framework Core.
Los enumerados se guardan como texto: se leen en la tabla y no dependen del orden que
tengan en el código.

Las tablas se crean o se ponen al día al arrancar si `BaseDeDatos:MigrarAlArrancar` es
`true`. En un entorno real las migraciones se aplican aparte, antes de desplegar.

Crear una migración tras cambiar una entidad o su configuración, desde `proyecto/backend`:

```bash
dotnet ef migrations add <Nombre> --project Apuestas/RepositoriosPostgres/src/Apuestas.RepositoriosPostgres
dotnet ef migrations add <Nombre> --project Jugadores/RepositoriosPostgres/src/Jugadores.RepositoriosPostgres
```

Genera dos ficheros en `Migraciones/` y actualiza el `…ModelSnapshot.cs`. Se suben los
tres.

**La migración generada se abre y se lee siempre.** Al añadir una columna no nula, EF no
sabe qué poner en las filas que ya existen y propone el valor vacío del tipo. Para un
enumerado guardado como texto eso es `defaultValue: ""`, que no es ningún valor del
enumerado: esas filas no se podrían volver a leer. Se corrige a mano por un valor que
exista.

Para deshacer la última, si aún no se ha aplicado en ningún sitio:

```bash
dotnet ef migrations remove --project Apuestas/RepositoriosPostgres/src/Apuestas.RepositoriosPostgres
```

## El contrato

El API se describe solo. Al compilar `Apuestas.Servidor` se arranca la aplicación sin
servidor y se escribe el OpenAPI en
[`../contratos/Apuestas/Api/openapi.json`](../contratos/Apuestas/Api/README.md).

```bash
cd proyecto/backend && dotnet build ApuestasDeportivas.slnx
git diff ../contratos/Apuestas/Api/openapi.json
```

- **No se edita a mano.** Se cambia un DTO de `RestApi` o una anotación de un
  controlador, se compila y se mira el diff.
- **Se sube con el commit.** La imagen de Docker compila con
  `-p:OpenApiGenerateDocuments=false`: dentro del contenedor no se regenera.
- **Es lo primero que se libera** cuando un cambio afecta al frontal: con el contrato
  publicado, el frontal puede avanzar mientras el backend termina.
- El servidor arrancado lo sirve también en `/openapi/v1.json`.

## Las imágenes de Docker y las fases

Cuatro imágenes en cadena (`docker/*.Dockerfile`, orquestadas por `docker/docker-bake.hcl`):

| Imagen | Qué lleva |
|---|---|
| `apuestas-backend-entorno` | El SDK y las herramientas. Cambia casi nunca |
| `apuestas-backend-codigo` | Los fuentes compilados y el servidor publicado |
| `apuestas-backend-pruebas` | Lo anterior más los proyectos de pruebas y `docker/pruebas.sh` |
| `apuestas-backend` | Lo que se despliega: solo el servidor publicado, sobre el runtime |

Construir la imagen de pruebas no pasa ninguna prueba: se pasan al ejecutarla, porque las
de integración y las de sistema necesitan al lado algo que al construir no existe.

| Guion (`fases/`) | Qué hace |
|---|---|
| `construir.sh` | Compila: deja `apuestas-backend-codigo` |
| `probar-unitarias.sh` | Unitarias, con su umbral de cobertura |
| `probar-integracion.sh` | Repositorios contra un PostgreSQL que levanta y tira |
| `probar-sistema.sh` | El servidor entero con su base de datos, y los escenarios desde otro contenedor |
| `analizar.sh` | SonarQube, un proyecto de Sonar por componente |
| `empaquetar.sh` | La imagen que se despliega |
| `publicar.sh` | La sube a un registro: `REGISTRO=… VERSION=1.2.3` |

Variables:

| Variable | Por defecto | Para qué |
|---|---|---|
| `VERSION` | `local` | La etiqueta de las imágenes |
| `CON_DATOS_DE_PRUEBA` | `true` | Si los datos de prueba se compilan dentro del servidor |
| `CON_SIMULADOR` | `true` | Si el simulador se compila dentro |
| `SIMULADOR_ACTIVO` | `true` | Con el simulador dentro, si se mueve o está quieto |

Para entregar, sin nada de pruebas dentro:

```bash
CON_DATOS_DE_PRUEBA=false CON_SIMULADOR=false VERSION=1.2.3 proyecto/backend/fases/empaquetar.sh
```

## Versiones y changelog

Cada componente lleva su `CHANGELOG.md` en formato *Keep a Changelog*, y de él y de los
tags de git sale su versión: nadie la escribe.

| Lo que hay en *Unreleased* | Sube | En una 0.x |
|---|---|---|
| `Removed`, o una entrada con `**BREAKING**` | MAJOR | MINOR |
| `Added`, `Changed`, `Deprecated` | MINOR | PATCH |
| `Fixed`, `Security` | PATCH | PATCH |

```bash
proyecto/fases/versiones.sh --pendientes                 # qué componentes tienen algo sin aceptar
cd proyecto/backend/Apuestas/RestApi
sh ../../../fases/version.sh comprobar       # que el CHANGELOG tiene el formato que se entiende
sh ../../../fases/version.sh ultima          # la última aceptada
sh ../../../fases/version.sh nivel           # major, minor, patch o nada
sh ../../../fases/version.sh calcular        # la versión que toca
```

- Cada cambio se anota en *Unreleased*, **en el mismo commit** que lo introduce, una
  entrada por línea.
- La última versión aceptada de un componente es su tag: `Apuestas.RestApi/v1.1.1`. Sin
  ninguno, la primera es el `VersionPrefix` del `.csproj`.
- Las versiones se aceptan con `proyecto/fases/versionar.sh`: formaliza los changelog,
  hace un commit y pone los tags. Lo explica el [README de proyecto](../README.md#versiones).
- **La versión del contrato es la de `Apuestas.RestApi`.** La averigua la compilación del
  servidor (el target `AveriguarLaVersionDelContrato` de su `.csproj`) y la pone en
  `info.version`. En la imagen de Docker no se puede calcular, y se le pasa la que dice
  el `openapi.json` del repositorio.
- Un mismo cambio puede ser incompatible para unos y compatible para otros: añadir un
  parámetro a `Boleto.Formalizar` es **BREAKING** en `Dominio`, y el campo opcional que
  lo alimenta es un simple *Added* en `RestApi`.
- El `.gitlab/version.sh` de cada componente es el mismo cálculo para cuando tenga
  repositorio propio (tags `vX.Y.Z` a secas). Aquí no ve los tags con nombre: se usa el
  de `fases/`.

## Añadir un campo, de la tabla al API

El orden que desbloquea antes al frontal es empezar por fuera:

1. **`RestApi`**: el campo en el DTO, opcional. Compilar y **liberar el contrato**.
2. **`Invariantes` / `Dominio`**: el dato y su regla, con sus pruebas unitarias.
3. **`ServiciosApi` y `Servicios`**: que el caso de uso lo traiga.
4. **`RepositoriosPostgres`**: entidad, configuración, mapeadores, migración (revisada) y
   prueba de integración.
5. **`Rest`**: los mapeadores, en los dos sentidos.
6. **`Servidor`**: escenarios de sistema que lo prueben de punta a punta.
7. **`CHANGELOG.md`** de cada componente tocado.

Al cambiar una firma del dominio, el compilador señala todos los sitios que la usan,
también el `Simulador`, que crea boletos. Hecho entero y paso a paso en
[el ejercicio del canal de venta](../../notas/ejercicio-canal-de-venta.md).

## Lo que todavía no hay

- **Pruebas unitarias de `Servicios`, `Rest` y `Simulador`**, en ninguno de los dos
  dominios. Hoy los cubren solo las de sistema.
- **Inicio de sesión.** El servidor atiende a todo el mundo como un jugador de prueba.
- **`Operadores`** tiene solo el andamiaje.
- **Aplicar migraciones aparte del arranque**, como se haría en producción.
- **Los proyectos de pruebas de integración en la solución**: hoy un error de compilación
  en ellos no se ve hasta pasar su fase.
