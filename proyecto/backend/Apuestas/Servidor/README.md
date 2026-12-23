# Apuestas.Servidor

El servidor: junta los componentes de apuestas y de jugadores en una aplicación web
(ASP.NET Core, .NET 10) que se puede arrancar. Es el único componente del backend que es
un ejecutable, y lo que acaba dentro de la imagen de Docker.

- **No es un paquete NuGet**: el `.csproj` tiene `IsPackable` a `false`. Lo que se entrega
  es la imagen `apuestas-backend`.
- Espacio de nombres: `Apuestas.Servidor`.

## Lo que no es

- **No tiene lógica.** En `Program.cs` solo se decide qué piezas se juntan y con qué
  configuración. Las reglas están en los dominios, la orquestación en los servicios y el
  HTTP en los componentes `Rest`.
- **No tiene controladores.** Los de apuestas son de [`Apuestas.Rest`](../Rest/README.md)
  y los de jugadores de `Jugadores.Rest`. Aquí se ponen sus rutas, todas de una vez, con
  `MapControllers()`.
- **No lleva los datos de prueba ni el simulador**, salvo que se compile con ellos. No son
  una opción que se apague en la configuración: sin ellos, el servidor no lleva ni una
  línea de su código.
- **No tiene inicio de sesión.** La autenticación que hay es de prueba: todas las
  peticiones son del jugador que diga la configuración.

## Dónde encaja

```mermaid
flowchart TD
    Servidor["Apuestas.Servidor"]

    subgraph Apuestas
        ARest["Apuestas.Rest"]
        AServicios["Apuestas.Servicios"]
        AServiciosApi["Apuestas.ServiciosApi"]
        APostgres["Apuestas.RepositoriosPostgres"]
    end
    subgraph Jugadores
        JRest["Jugadores.Rest"]
        JServicios["Jugadores.Servicios"]
        JServiciosApi["Jugadores.ServiciosApi"]
        JPostgres["Jugadores.RepositoriosPostgres"]
        JDominio["Jugadores.Dominio"]
    end
    subgraph Opcionales["Solo si se compilan dentro"]
        Datos["Apuestas.DatosDePrueba"]
        Simulador["Apuestas.Simulador"]
    end

    Servidor --> ARest & AServicios & AServiciosApi & APostgres
    Servidor --> JRest & JServicios & JServiciosApi & JPostgres & JDominio
    Servidor --> Validacion["Comun.Validacion"]
    Servidor --> OpenApi["Microsoft.AspNetCore.OpenApi 10.0.16<br/>Microsoft.Extensions.ApiDescription.Server 10.0.16"]
    Servidor -. "-p:ConDatosDePrueba=true" .-> Datos
    Servidor -. "-p:ConSimulador=true" .-> Simulador
    Sistema["Apuestas.Servidor.Pruebas.Sistema"] -. "HTTP, sin referencia" .-> Servidor
```

Son las referencias del `.csproj`. Nadie depende del servidor: es el final de la cadena.
Sus pruebas de sistema le hablan por HTTP y no referencian ni una clase suya.

Por qué referencia directamente cada cosa:

| Referencia | Para qué |
|---|---|
| `Apuestas.Rest`, `Jugadores.Rest` | `AgregarRestDeApuestas`, `AgregarRestDeJugadores`, `MapearHubDeApuestas`. |
| `Apuestas.Servicios`, `Jugadores.Servicios` | `AgregarServiciosDeApuestas`, `AgregarServiciosDeJugadores`. |
| `Apuestas.RepositoriosPostgres`, `Jugadores.RepositoriosPostgres` | Registrar los repositorios, migrar y vaciar. |
| `Apuestas.ServiciosApi`, `Jugadores.ServiciosApi`, `Jugadores.Dominio` | `CobradorPorServicioDeJugadores`: implementa `ICobradorDeApuestas` llamando a `IServicioJugadores` y traduciendo sus excepciones. |
| `Comun.Validacion` | `AgregarValidacion`. |

## Lo que ofrece

### Rutas

| Ruta | De quién es |
|---|---|
| `/v1/tipos`, `/v1/eventos`, `/v1/eventos/{eventoId}`, `/v1/eventos/{eventoId}/mercados`, `/v1/eventos/{eventoId}/cuotas` | `Apuestas.Rest`, sin autenticación. |
| `/v1/boletos` (`GET` y `POST`) | `Apuestas.Rest`, con jugador. |
| `/v1/hubs/catalogo` | El hub de SignalR de `Apuestas.Rest`. |
| `/v1/jugador` | `Jugadores.Rest`, con jugador. |
| `/salud` | De aquí. Contesta 200 con `{"estado":"ok"}`. No está en el contrato. |
| `/openapi/v1.json` | De aquí. El contrato, servido por el propio servidor. |

`/salud` es lo que espera la imagen de pruebas antes de lanzar las de sistema. No
comprueba la base de datos: dice que el proceso atiende.

### Configuración

Se lee de `appsettings.json`, de `appsettings.Development.json` cuando el entorno es
`Development`, y de variables de entorno, que mandan sobre los ficheros. En una variable,
cada `:` se escribe `__`.

| Clave | Variable de entorno | Qué es | Si no se dice |
|---|---|---|---|
| `ConnectionStrings:Apuestas` | `ConnectionStrings__Apuestas` | La base de datos PostgreSQL. **Una sola para apuestas y jugadores**: cada uno en su esquema. | El servidor no arranca: «Falta la cadena de conexión «Apuestas»». |
| `BaseDeDatos:MigrarAlArrancar` | `BaseDeDatos__MigrarAlArrancar` | Crear o poner al día las tablas al arrancar. | `false` |
| `Autenticacion:JugadorDePrueba` | `Autenticacion__JugadorDePrueba` | El id del jugador que hace todas las peticiones. | Nadie está autenticado: lo que pide jugador contesta 401. |
| `Cors:Origenes` | `Cors__Origenes__0`, `Cors__Origenes__1`… | Desde qué direcciones puede llamar un navegador. | Ninguna. |
| `Logging:LogLevel:…` | | Lo habitual de .NET. | `Information`; `Warning` para ASP.NET y Entity Framework. |

Solo existen si el servidor se ha compilado con el componente correspondiente:

| Clave | Variable de entorno | Qué es | Si no se dice |
|---|---|---|---|
| `DatosDePrueba:Reiniciar` | `DatosDePrueba__Reiniciar` | Vaciar la base de datos en cada arranque. | **`true`** |
| `DatosDePrueba:RelojDeLosDatos` | `DatosDePrueba__RelojDeLosDatos` | Usar el reloj de los datos (2030) en vez del de verdad. | `true` |
| `Simulador:Activo` | `Simulador__Activo` | Si el simulador se mueve. | `true` |
| `Simulador:CuotasCadaMs` | `Simulador__CuotasCadaMs` | Cada cuánto mueve el catálogo. | `3000` |
| `Simulador:ApuestasCadaMs` | `Simulador__ApuestasCadaMs` | Cada cuánto apuesta. | `8000` |
| `Simulador:Jugadores` | `Simulador__Jugadores` | Cuántos jugadores simulados. | `3` |

Lo que trae cada sitio:

| | `appsettings.json` | `appsettings.Development.json` | `proyecto/compose.yaml` |
|---|---|---|---|
| Cadena de conexión | — | `Host=localhost;Port=5432;Database=apuestas;…` | `Host=bbdd;Port=5432;Database=apuestas;…` |
| `MigrarAlArrancar` | `false` | `true` | `true` |
| `JugadorDePrueba` | — | `7b1c0e52-4a3d-4f6e-9a21-5d8c3e9f0a11` | el mismo |
| `Cors:Origenes` | `[]` | `http://localhost:5173`, `http://127.0.0.1:5173`, `http://localhost:8080`, `consola://app`, `http://127.0.0.1:5174` | los mismos menos `http://localhost:8080` |
| `Simulador:Activo` | — | — | `${SIMULADOR_ACTIVO:-true}` |

Ese jugador es el de los datos de prueba (`Datos.JugadorId`). Sin ellos compilados, el id
se sigue aceptando, pero el jugador no existe en la base de datos.

### Cors:Origenes

El frontal se sirve desde otra dirección, y sin esto el navegador no le deja llamar. La
política por defecto admite **solo los orígenes de la lista**, con cualquier cabecera y
método, y **con credenciales**, que es como llama el cliente de SignalR.

Quién necesita estar en la lista: la web en desarrollo (Vite, puerto 5173), la consola de
Electron, que tiene su propio origen (`consola://app`) y, en desarrollo, también Vite
(5174). La imagen del frontal no lo necesita: pasa por su nginx y llega desde el mismo
origen.

### La autenticación de prueba

`JugadorDePrueba` es un esquema de autenticación que da por autenticada **toda** petición,
como el jugador de `Autenticacion:JugadorDePrueba`. Si esa clave no es un `Guid`, no
autentica a nadie.

Todavía no hay inicio de sesión. Lo que cambie el día que lo haya está en `Program.cs` y
en ningún otro sitio: los controladores solo saben que la petición trae un jugador.

### El cobrador

`CobradorPorServicioDeJugadores` es el puerto por el que apuestas cobra
(`ICobradorDeApuestas`), conectado a `IServicioJugadores`. También traduce: apuestas no
conoce las excepciones de jugadores, solo sus motivos.

| Lo que lanza jugadores | Lo que recibe apuestas (`CobroRechazadoException`) |
|---|---|
| `SaldoInsuficienteException` | `MotivoRechazoDeCobro.SaldoInsuficiente` |
| `TransicionNoPermitidaException` | `MotivoRechazoDeCobro.JugadorNoPuedeApostar` |
| `JugadorNoEncontradoException` | `MotivoRechazoDeCobro.JugadorNoEncontrado` |

Hoy los dos servicios van en el mismo proceso y es una llamada. El día que jugadores sea
otro servicio, esta clase será la que le llame por la red, y apuestas no se entera.

## Cómo arranca

`Program.cs`, en orden:

1. Lee la cadena de conexión `Apuestas`. Sin ella, no sigue.
2. Si están compilados, registra los **datos de prueba** y el **simulador**. Antes que el
   reloj del sistema: los datos de prueba traen el suyo, y el primero que se registra es
   el que vale.
3. Registra el reloj del sistema (`TryAddSingleton`: si ya hay uno, no lo pisa) y la
   validación.
4. Registra jugadores: repositorios, servicios y REST.
5. Registra apuestas: repositorios, servicios, REST y el cobrador.
6. Autenticación de prueba, autorización, CORS, `AddProblemDetails` y `AddOpenApi`.
7. Si `BaseDeDatos:MigrarAlArrancar`, **migra** jugadores y luego apuestas.
8. Si lleva los datos de prueba y `DatosDePrueba:Reiniciar`, **vacía** las dos.
9. Pone la cadena de peticiones: manejador de errores, CORS, autenticación, autorización.
10. Pone las rutas: controladores, hub, `/openapi/v1.json` y `/salud`.
11. Arranca. Es entonces cuando el cargador de datos rellena la base de datos y el
    simulador se pone en marcha.

### Datos de prueba

[`Apuestas.DatosDePrueba`](../DatosDePrueba/README.md) y
[`Apuestas.Simulador`](../Simulador/README.md) se añaden al construir:

```bash
dotnet build -p:ConDatosDePrueba=true -p:ConSimulador=true
```

Cada propiedad hace dos cosas en el `.csproj`: añade la referencia al proyecto y define
un símbolo (`DATOS_DE_PRUEBA`, `SIMULADOR`) que activa en `Program.cs` el `#if` que lo
registra.

> **⚠️ Un servidor compilado con los datos de prueba vacía la base de datos en cada
> arranque.** `DatosDePrueba:Reiniciar` vale `true` si no se dice otra cosa, y borra todas
> las filas de apuestas y de jugadores. Es a propósito: así cada arranque parte de lo
> mismo, sin los boletos ni las cuotas movidas del anterior. Un servidor compilado sin
> ellos no borra nada, porque ese código no existe en él.

En Docker lo deciden dos variables, `CON_DATOS_DE_PRUEBA` y `CON_SIMULADOR`, que
`docker-bake.hcl` pasa como argumentos a `codigo.Dockerfile` y este a `dotnet publish`.
**Con las fases valen `true` si no se dice otra cosa.** Para una imagen que se entrega:

```bash
CON_DATOS_DE_PRUEBA=false CON_SIMULADOR=false VERSION=1.2.3 backend/fases/empaquetar.sh
```

## El contrato (OpenAPI)

**No se escribe a mano.** Al compilar el servidor se genera el OpenAPI de lo que expone de
verdad y se deja en `proyecto/contratos/Apuestas/Api/openapi.json`, que es de donde lo
coge el frontal para generar sus modelos (`frontal/Apuestas/BoletoModelosServidor`).

Cómo:

- `Microsoft.Extensions.ApiDescription.Server` añade a la compilación un paso que arranca
  esta misma aplicación con una herramienta, `GetDocument.Insider`, y le pide el
  documento. Lo configuran tres propiedades del `.csproj`: `OpenApiGenerateDocuments`,
  `OpenApiDocumentsDirectory` y `OpenApiGenerateDocumentsOptions` (`--file-name openapi`).
- `Program.cs` lo detecta (`generandoContrato`: el ensamblado de entrada se llama
  `GetDocument.Insider`) y entonces **no se conecta a nada**: usa una cadena de conexión
  con forma de cadena, no migra, no vacía y no registra ni los datos de prueba ni el
  simulador. Si exigiera la base de datos de verdad, compilar dependería de en qué
  entorno se compila.
- El objetivo `RegenerarElContratoSiempre` borra la marca del generador antes de cada
  compilación. Sin eso solo se volvía a ejecutar si cambiaba el ensamblado del servidor, y
  el API vive en otros (`Apuestas.Rest`, `Jugadores.Rest`): se cambiaba un modelo y el
  contrato se quedaba como estaba, sin avisar.

Consecuencias prácticas:

- **Compilar el servidor escribe en un fichero que está en git.** Si has cambiado el API,
  `openapi.json` cambia y va en el mismo commit. Si no lo has cambiado y aun así cambia,
  algo has tocado sin querer.
- **La imagen de Docker compila con la generación apagada**
  (`-p:OpenApiGenerateDocuments=false` en `codigo.Dockerfile`): allí solo haría falta para
  tirarlo.
- El contrato lleva las rutas de apuestas **y** la de jugadores. No lleva `/salud` ni el
  hub: SignalR no se describe con OpenAPI.
- El mismo documento se sirve en `/openapi/v1.json` con el servidor arrancado.

No hay que confundirlo con `proyecto/contratos/Apuestas/Catalogo/`, que es el contrato del
catálogo escrito a mano antes que su implementación
([su README](../../../contratos/Apuestas/Catalogo/README.md)).

## Cómo está hecho

| Fichero | Qué hay |
|---|---|
| `Program.cs` | Todo lo de arriba. |
| `CobradorPorServicioDeJugadores.cs` | El cobrador. |
| `JugadorDePrueba.cs` | El esquema de autenticación de prueba. |
| `appsettings.json`, `appsettings.Development.json` | La configuración. |
| `Properties/launchSettings.json` | Un perfil: `http://localhost:5080`, entorno `Development`. |
| `Apuestas.Servidor.csproj` | Las referencias, los dos componentes opcionales y la generación del contrato. |

**Añadir o no, en vez de encender o apagar.** Los datos de prueba borran la base de datos
y el simulador apuesta solo. No son una opción que se apague en la configuración: en un
servidor compilado sin ellos, ese código no está, y lo que no está no se puede activar por
error.

**Los componentes se registran solos.** Cada uno trae su `Agregar…` en el espacio de
nombres de `IServiceCollection`. `Program.cs` no conoce ninguna clase de dentro de ellos.

**Jugadores y apuestas se conectan aquí.** Ninguno de los dos referencia al otro. El
único punto donde se tocan es el cobrador, y vive en el servidor.

**Se migra jugadores antes que apuestas**, y se vacían en el mismo orden. Cada uno tiene
su esquema y su tabla de migraciones.

### Las imágenes

Las construye `backend/docker/docker-bake.hcl`, cada una sobre la anterior:

```mermaid
flowchart LR
    entorno["entorno<br/>SDK de .NET 10, dotnet-ef,<br/>scanner de Sonar"] --> codigo["codigo<br/>fuentes sin tests/,<br/>servidor publicado en /aplicacion"]
    codigo --> pruebas["pruebas<br/>+ tests/ compilados<br/>y el guion «pruebas»"]
    codigo --> ejecucion["ejecucion<br/>runtime de ASP.NET<br/>y /aplicacion"]
```

| Imagen | Etiqueta | Fase |
|---|---|---|
| `entorno` | `apuestas-backend-entorno:${VERSION}` | — |
| `codigo` | `apuestas-backend-codigo:${VERSION}` | `backend/fases/construir.sh` |
| `pruebas` | `apuestas-backend-pruebas:${VERSION}` | la construyen las fases `probar-*.sh` |
| `ejecucion` | `apuestas-backend:${VERSION}` | `backend/fases/empaquetar.sh` |

De `codigo` salen las dos, la de pruebas y la de ejecución: lo que se prueba es lo mismo
que se entrega. La de ejecución escucha en el **8080**, con un usuario sin privilegios, y
no lleva SDK, ni fuentes, ni pruebas. `VERSION` vale `local` si no se dice.

## Arrancarlo

### En Docker

Desde `proyecto/`:

```bash
backend/fases/empaquetar.sh && frontal/fases/empaquetar.sh
docker compose up -d          # la aplicación, en http://localhost:8080
docker compose down           # para y lo borra todo
```

El servidor queda en `http://localhost:5080` (`PUERTO_BACKEND`), y PostgreSQL en el 5432
(`PUERTO_BBDD`). La base de datos no tiene volumen: vive en memoria y cada arranque
empieza vacía. `SIMULADOR_ACTIVO=false docker compose up -d` deja el simulador quieto.

```bash
curl http://localhost:5080/salud
curl http://localhost:5080/v1/eventos
curl http://localhost:5080/openapi/v1.json
```

### En la máquina

Hace falta un PostgreSQL en `localhost:5432` con la base de datos, el usuario y la
contraseña `apuestas`: el servicio `bbdd` del `compose.yaml` vale. El perfil de
`launchSettings.json` pone el entorno `Development` y el puerto 5080. Desde
`proyecto/backend`:

```bash
dotnet run --project Apuestas/Servidor/src/Apuestas.Servidor \
  --property:ConDatosDePrueba=true --property:ConSimulador=true
```

Este comando no está en ningún guion del repositorio: lo que está escrito, en el
`.csproj`, es el `dotnet build` con esas dos propiedades. Sin ellas el servidor arranca
igual, pero con el catálogo vacío y sin el jugador de prueba.

## Pruebas

Tiene **pruebas de sistema**, y solo de sistema:
`tests/Apuestas.Servidor.Pruebas.Sistema`. Son escenarios en castellano (Reqnroll, sobre
xUnit) que le hablan por HTTP a un servidor ya arrancado, como el frontal. No levantan
nada ni conocen su código, y por eso no miden cobertura (`CollectCoverage` a `false`).

| Característica | Escenarios | Qué recorre |
|---|---|---|
| `Caracteristicas/Catalogo.feature` | 7 | Tipos, listado de eventos, filtro por estado, un estado que no existe (400), detalle con sus grupos, mercados de un grupo, un evento que no existe (404). |
| `Caracteristicas/Boletos.feature` | 12, uno de ellos con dos ejemplos | Formalizar una selección y una combinada; el canal de venta (`web`, `mobile`, ninguno, uno inventado, `nO_INFORMADO`); todas las selecciones (422); cuota cambiada, evento terminado y saldo insuficiente (409); sin selecciones e importe cero (422); cuerpo ilegible (400). |

Los pasos están en `Pasos/PasosDelApi.cs`. Los `.feature.cs` los genera Reqnroll al
compilar.

**Dan por hecho los datos de prueba recién cargados**: 500 € de saldo, las cuotas
iniciales, ninguna apuesta, y el simulador parado. `Sistema.ExigirSistemaRecienArrancado`
lo comprueba antes de empezar y, si el jugador ya tiene boletos, se niega a seguir en vez
de fallar por motivos que no tienen que ver con lo que se prueba.

**Etiquetas.** Cada característica lleva las de los componentes que intervienen: un cambio
en cualquiera de ellos pide volver a pasarla.

| Característica | Etiquetas |
|---|---|
| Las dos | `@Apuestas.Servidor`, `@Apuestas.DatosDePrueba`, `@Apuestas.Rest`, `@Apuestas.RestApi`, `@Apuestas.Servicios`, `@Apuestas.ServiciosApi`, `@Apuestas.RepositoriosPostgres`, `@Apuestas.RepositoriosApi`, `@Apuestas.Dominio`, `@Apuestas.Invariantes` |
| Solo `Boletos.feature` | `@Jugadores.Rest`, `@Jugadores.RestApi`, `@Jugadores.Servicios`, `@Jugadores.ServiciosApi`, `@Jugadores.RepositoriosPostgres`, `@Jugadores.RepositoriosApi`, `@Jugadores.Dominio`, `@Jugadores.Invariantes` |

Ninguna lleva `@Apuestas.Simulador`: el simulador va parado.

### En Docker

Construye las imágenes, levanta la base de datos y el servidor en un proyecto de compose
aparte y sin puertos publicados, pasa los escenarios desde otro contenedor y lo tira todo.
Desde `proyecto/`:

```bash
backend/fases/probar-sistema.sh                             # todos
backend/fases/probar-sistema.sh --tag=@Apuestas.Servidor    # los de un componente
```

### En la máquina

Con el sistema recién arrancado y el simulador parado. Desde `proyecto/`:

```bash
SIMULADOR_ACTIVO=false docker compose up -d
```

Y desde la carpeta del componente:

```bash
dotnet test tests/Apuestas.Servidor.Pruebas.Sistema

# Contra otro servidor
URL_BACKEND=http://otro:5080 dotnet test tests/Apuestas.Servidor.Pruebas.Sistema

# Solo los escenarios de un componente
dotnet test tests/Apuestas.Servidor.Pruebas.Sistema --filter "Category=Apuestas.Rest"
```

`URL_BACKEND` vale `http://localhost:5080` si no se dice. Hay que señalar el proyecto:
`Apuestas.Servidor.slnx` solo lleva el de `src/`.

Para pasarlas una segunda vez hay que reiniciar el servidor: las primeras dejan boletos.

## Trabajar con él

```bash
# Todo el backend, desde proyecto/backend
dotnet build ApuestasDeportivas.slnx

# Solo el servidor, desde su carpeta
dotnet build Apuestas.Servidor.slnx
```

Las dos regeneran `proyecto/contratos/Apuestas/Api/openapi.json`.

Ojo: `ApuestasDeportivas.slnx` **sí** incluye `Apuestas.Servidor.Pruebas.Sistema`. Un
`dotnet test ApuestasDeportivas.slnx` intenta pasar las pruebas de sistema, que fallan si
no hay un servidor recién arrancado en `URL_BACKEND`.

**Referencias en local y en CI.** Cada dependencia propia está dos veces en el `.csproj`:
como `ProjectReference`, si `UsarFuentesLocales` es `true` y el fuente está al lado, y
como `PackageReference` con versión exacta (`[0.1.0-desa.1]` las de `Apuestas.*` y
`Jugadores.*`; `[1.0.0-desa.1]` `Comun.Validacion`) en otro caso. `Directory.Build.props`
pone `UsarFuentesLocales` a `true` salvo que `CI` valga `true`. Para compilar como el CI:
`dotnet build -p:UsarFuentesLocales=false`, con el registro NuGet de GitLab configurado
(ver [Restaurar en local](../Dominio/README.md#restaurar-en-local)).

**Versiones.** Se calculan con `proyecto/fases/version.sh` a partir del último tag y
de **Unreleased** en [`CHANGELOG.md`](CHANGELOG.md). Para ver qué versión saldría:
`sh ../../../fases/version.sh calcular`. Las reglas, en el
[README de `Apuestas.Dominio`](../Dominio/README.md#ramas-versiones-y-publicación). La
versión de la imagen es otra cosa: la que se le pase en `VERSION` a las fases.

## Lo que todavía no hay

- **Inicio de sesión.** La autenticación es `JugadorDePrueba`.
- **Pruebas unitarias.** `CobradorPorServicioDeJugadores` y `JugadorDePrueba` no tienen
  ninguna. `.gitlab/pruebas.sh unitarias` falla cuando hay código en `src/` y ningún
  proyecto `tests/*.Pruebas`: el pipeline y el hook `pre-push` de este componente no
  pasarían tal como está.
- **Un pipeline que encaje.** El `.gitlab-ci.yml` es el de los demás componentes y acaba
  en `dotnet pack` de este proyecto, que tiene `IsPackable` a `false`. Lo que el servidor
  publica es una imagen, y de eso se ocupan las fases, no ese pipeline.
- **Los dos componentes opcionales solo existen como proyecto.** `Apuestas.DatosDePrueba`
  y `Apuestas.Simulador` no tienen el par `ProjectReference`/`PackageReference` de los
  demás: con `-p:UsarFuentesLocales=false` se siguen buscando en el disco.
- **El contrato se sirve siempre.** `/openapi/v1.json` está en todos los entornos, sin
  condición.
- **`/salud` no mira la base de datos.**
- **La cabecera de `Program.cs` no lista toda la configuración**: faltan
  `DatosDePrueba:Reiniciar` y las claves del simulador.
- **El id del jugador de prueba está escrito tres veces**: en `Datos.JugadorId`, en
  `appsettings.Development.json` y en `compose.yaml`.
- **Escenarios del tiempo real.** Ninguno toca el hub ni `/v1/eventos/{eventoId}/cuotas`.
- **Las pruebas de sistema no se pueden repetir** sin reiniciar el servidor, y sus
  escenarios comparten el saldo y las apuestas del mismo jugador: el propio
  `Boletos.feature` explica qué selecciones evita cada uno para no pisarse.
