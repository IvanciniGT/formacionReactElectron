# Apuestas.Rest

La cara HTTP del microservicio de apuestas: los controladores que atienden el API de
[`Apuestas.RestApi`](../RestApi/README.md), el hub de tiempo real (SignalR) y la
traducción de las excepciones a respuestas de error.

- Paquete NuGet: `Apuestas.Rest`.
- Espacios de nombres: `Apuestas.Rest`, `Apuestas.Rest.Controladores` y
  `Apuestas.Rest.TiempoReal`. El registro en el contenedor (`RegistroRestDeApuestas`) está
  en `Microsoft.Extensions.DependencyInjection`, para que quien configura el host lo tenga
  a mano sin añadir un `using`.

## Lo que no es

- **No tiene reglas.** Lee lo que llega, llama al servicio y traduce lo que vuelve. Las
  reglas están en los servicios y en el [dominio](../Dominio/README.md).
- **No define el API.** Las rutas, los nombres de operación, los modelos y los códigos son
  de `Apuestas.RestApi`. Aquí solo se atienden.
- **No es una aplicación.** Es una librería: no tiene `Program.cs`, no autentica a nadie
  y no pone las rutas. Eso lo hace el [servidor](../Servidor/README.md) con
  `MapControllers()`.
- **No conoce la implementación de los servicios.** Depende de `Apuestas.ServiciosApi`,
  de las interfaces, no de `Apuestas.Servicios`.

## Dónde encaja

```mermaid
flowchart TD
    Servidor["Apuestas.Servidor"] --> Rest["Apuestas.Rest"]
    Rest --> RestApi["Apuestas.RestApi<br/>(rutas, modelos, códigos)"]
    Rest --> ServiciosApi["Apuestas.ServiciosApi<br/>(IServicioCatalogo, IServicioBoletos,<br/>INotificadorDeCambios)"]
    Rest --> Dominio["Apuestas.Dominio"]
    Rest --> Validacion["Comun.Validacion"]
    Rest --> AspNet["Microsoft.AspNetCore.App<br/>(FrameworkReference)"]
    Dominio -.-> Invariantes["Apuestas.Invariantes<br/>(CanalDeVenta interno)"]
```

Las flechas continuas son las del `.csproj`. `Apuestas.Invariantes` no está referenciado
directamente: llega a través de `Apuestas.Dominio`, y de él se usa
`Apuestas.Invariantes.Enumerados.CanalDeVenta`. De `Comun.Validacion` solo se usa
`ObjetoInvalidoException`, para traducirla. El único que referencia este componente es
`Apuestas.Servidor`.

## Lo que ofrece

### Registro

```csharp
servicios.AgregarRestDeApuestas();   // controladores, JSON, SignalR, manejador de errores
// …
aplicacion.UseExceptionHandler();
aplicacion.MapControllers();         // las rutas de los controladores: las pone el host
aplicacion.MapearHubDeApuestas();    // el hub, en RutasDeApuestas.HubDelCatalogo
```

`AgregarRestDeApuestas` registra además `RegistroDeSuscripciones` e
`INotificadorDeCambios` (con `NotificadorPorHub`), los dos como *singleton*. Necesita que
alguien haya registrado `IServicioCatalogo` e `IServicioBoletos`.

### Rutas

**`ControladorCatalogo`** (implementa `IApiCatalogo`, sin autenticación):

| Verbo y ruta | Operación | Respuesta | Errores |
|---|---|---|---|
| `GET /v1/tipos` | `listarTipos` | 200 `TipoEventoDto[]` | — |
| `GET /v1/eventos` | `listarEventos` | 200 `PaginaEventosDto` | 400 |
| `GET /v1/eventos/{eventoId}` | `obtenerEvento` | 200 `EventoDetalleDto` | 404 |
| `GET /v1/eventos/{eventoId}/mercados` | `listarMercados` | 200 `MercadosDeGrupoDto` | 400, 404 |
| `GET /v1/eventos/{eventoId}/cuotas` | `obtenerCambiosDeCuotas` | 200 `CambiosDeCuotasDto` | 400, 404 |

**`ControladorBoletos`** (implementa `IApiBoletos`, con `[Authorize]`):

| Verbo y ruta | Operación | Respuesta | Errores |
|---|---|---|---|
| `GET /v1/boletos` | `listarBoletos` | 200 `BoletoDto[]`, el último el primero | 401 |
| `POST /v1/boletos` | `formalizarBoleto` | 201 `BoletoDto`, con cabecera `Location` | 400, 401, 403, 409, 422 |

El jugador es el de la petición: `Identidad.Id()` lo saca del *claim*
`ClaimTypes.NameIdentifier`. Quién pone ese *claim* es cosa del host.

### Parámetros

| Operación | Parámetro | Qué vale | Si falta |
|---|---|---|---|
| `listarEventos` | `tipo` | Un `Guid` que no sea el vacío. | Todos los tipos. |
| | `estado` | El nombre de un `EstadoEvento` con la primera en minúscula (`enJuego`). Los números no valen. | Todos los estados. |
| | `desde`, `hasta` | Una fecha. Sin zona se toma como UTC. | Lo decide el servicio: de 30 días antes a 30 días después. |
| | `pagina` | Un entero de 1 en adelante. | 1 |
| | `tamano` | Un entero entre 1 y 100. | 20 |
| `listarMercados` | `grupo` | **Obligatorio.** Hasta 50 caracteres, `^[a-z][a-z0-9-]*$`. | 400 |
| `obtenerCambiosDeCuotas` | `mercados` | Ids separados por comas, hasta 100. | Todos los del evento. |
| | `desde` | Una marca. La comprueba el servicio. | El estado actual de todo lo pedido. |

Un `{eventoId}` que no es un `Guid` no es un 400: tampoco hay ningún evento con él, y se
contesta 404 `EventoNoEncontrado`.

### Errores

Los servicios y el dominio lanzan excepciones. `Problemas.De` decide, y **solo ahí se
decide**, qué status y qué código le toca a cada una. Todas las respuestas son un
`ProblemaDto` con tipo de contenido `application/problem+json` y
`type` = `urn:apuestas-deportivas:problema:{codigo}`.

| Excepción | De dónde es | Status | Código | Datos que añade |
|---|---|---|---|---|
| `EventoNoEncontradoException` | `Apuestas.Servicios` | 404 | `EventoNoEncontrado` | `eventoId` |
| `IdDeEventoNoValidoException` | de aquí, interna | 404 | `EventoNoEncontrado` | `eventoId` (el texto que llegó) |
| `ParametroNoValidoException` | `Apuestas.Servicios` | 400 | `ParametroNoValido` | `parametro` |
| `BadHttpRequestException` | ASP.NET | 400 | `PeticionNoValida` | — |
| *(estado del modelo no válido)* | ASP.NET | 400 | `PeticionNoValida` | — |
| `CobroRechazadoException` con `Motivo` = `SaldoInsuficiente` | `Apuestas.Servicios` | 409 | `SaldoInsuficiente` | — |
| `CobroRechazadoException` con cualquier otro `Motivo` | `Apuestas.Servicios` | 403 | `JugadorNoPuedeApostar` | — |
| `CuotaCambiadaException` | `Apuestas.Dominio.Excepciones` | 409 | `CuotaCambiada` | `seleccionId`, `cuotaVigente` |
| `MercadoNoAdmiteApuestasException` | `Apuestas.Dominio.Excepciones` | 409 | `MercadoNoAdmiteApuestas` | `mercadoId` |
| `SeleccionNoEncontradaException` | `Apuestas.Dominio.Excepciones` | 422 | `SeleccionNoEncontrada` | `seleccionId` |
| `SeleccionRepetidaException` | `Apuestas.Dominio.Excepciones` | 422 | `SeleccionRepetida` | `seleccionId` |
| `TodasLasSeleccionesException` | `Apuestas.Dominio.Excepciones` | 422 | `TodasLasSelecciones` | `mercadoId` |
| `ObjetoInvalidoException` | `Comun.Validacion` | 422 | `BoletoNoValido` | `errores`: una lista de `campo` y `mensaje` |
| Cualquier otra | — | — | — | `Problemas.De` devuelve `null`: sigue su camino y acaba en un 500 |

El criterio entre 409 y 422: con un **409** el boleto era correcto, pero el catálogo o la
cuenta ya no están como cuando el jugador lo hizo, y puede volver a intentarlo viendo lo
de ahora. Con un **422** el boleto no se puede formalizar nunca tal como viene.

`PeticionNoValida` llega por dos caminos y los dos dicen lo mismo: el manejador de
excepciones (`BadHttpRequestException`) y `InvalidModelStateResponseFactory`, que es por
donde ASP.NET contestaría con su propio formato un cuerpo que no puede leer. Por ahí sale,
por ejemplo, un `canalDeVenta` que no es ninguno de los del contrato.

El **401** no lo produce este componente: lo pone la autorización de ASP.NET cuando la
petición no trae jugador. En el contrato está declarado como `ProblemDetails`, no como
`ProblemaDto`.

### El hub de tiempo real

`HubCatalogo`, en `/v1/hubs/catalogo`. Cada mensaje lleva un único argumento.

| Sentido | Mensaje | Argumento | Qué hace |
|---|---|---|---|
| Cliente → servidor | `Suscribir` | `SuscripcionDto(EventoId, Desde, Mercados)` | Suscribe la conexión al evento. `Desde` es obligatorio: la marca con la que el frontal pintó el evento. `Mercados`, los que tiene en pantalla; sin él, todos. |
| Cliente → servidor | `Cancelar` | `CancelacionDto(EventoId)` | Cancela la suscripción. Cancelar sin estar suscrito no es un error. |
| Servidor → cliente | `Cambios` | `CambiosDto(EventoId, Marca, Instante, Cuotas, Mercados)` | Las cuotas y los mercados que han cambiado, con su valor actual. |

- Al suscribirse, el hub manda de inmediato lo que haya cambiado desde `Desde` hasta
  ahora. De paso comprueba que el evento existe y que la marca vale.
- Una conexión admite **50 eventos** (`RegistroDeSuscripciones.MaximoPorConexion`).
  Suscribirse otra vez al mismo sustituye la suscripción anterior y no cuenta dos veces.
- Al desconectarse se olvidan todas sus suscripciones.
- **Los errores viajan como `HubException`**, con un código al principio del texto, que es
  lo único que SignalR deja llegar al otro lado: `ParametroNoValido: …`,
  `EventoNoEncontrado: …` y `DemasiadasSuscripciones: …`.

### El canal de venta

Hay dos enumerados llamados `CanalDeVenta` y este componente es el único que conoce los
dos:

| | Dónde | Valores |
|---|---|---|
| El del contrato | `Apuestas.Rest.Modelos` (en `Apuestas.RestApi`) | `Mobile`, `Web` |
| El interno | `Apuestas.Invariantes.Enumerados` | `Mobile`, `Web`, `NO_INFORMADO` |

- **Al entrar**, en `ControladorBoletos.FormalizarBoleto`: `Mobile` y `Web` pasan tal
  cual, y lo demás (el campo no viene) se convierte en `NO_INFORMADO`.
- **Al salir**, en `Mapeadores.ADto(this CanalInterno canal)`: `Mobile` y `Web` pasan tal
  cual, y `NO_INFORMADO` sale como `null`. «No informado» es cosa de dentro, y hacia fuera
  se dice no diciendo nada.

Mandar `nO_INFORMADO` o un canal inventado es un 400 `PeticionNoValida`: no son valores
del contrato.

## Cómo está hecho

| Fichero | Qué hay |
|---|---|
| `Controladores/ControladorCatalogo.cs` | Las cinco operaciones del catálogo. |
| `Controladores/ControladorBoletos.cs` | Listar y formalizar. |
| `Parametros.cs` | Extensiones de `IQueryCollection` para leer la URL a mano: `Entero`, `Fecha`, `Id`, `Estado`, `Ids`. |
| `Mapeadores.cs` | Del dominio y de los modelos de los servicios a lo que viaja (`ADto`, `ACambio`). Funciones puras. |
| `Problemas.cs` | `ManejadorDeErrores` (un `IExceptionHandler`), `Problemas` (la tabla de arriba) e `IdDeEventoNoValidoException`. |
| `Identidad.cs` | `Id()`: el jugador de la petición. |
| `RegistroRest.cs` | `AgregarRestDeApuestas` y `MapearHubDeApuestas`. |
| `TiempoReal/HubCatalogo.cs` | El hub, y `AMensaje`, que hace el `CambiosDto`. |
| `TiempoReal/RegistroDeSuscripciones.cs` | Quién está mirando qué, en memoria. |
| `TiempoReal/NotificadorPorHub.cs` | `INotificadorDeCambios` hecho con el hub. |

**Los parámetros de la URL se leen a mano**, no con el enlazado de ASP.NET. Así, cuando
uno no vale, la respuesta dice cuál y por qué, con el código del contrato.

**Los controladores están en una librería.** `AddApplicationPart` le dice a ASP.NET dónde
buscarlos, porque por defecto solo mira el ensamblado del host.

**La respuesta 200 se declara a mano** con `ProducesResponseType`. En cuanto se declaran
las de error, ASP.NET deja de deducirla de lo que devuelve el método y desaparecería del
contrato.

**El JSON se configura dos veces, y tiene que decir lo mismo.** Los controladores usan
unas opciones (`AddJsonOptions`) y el contrato se genera con otras
(`ConfigureHttpJsonOptions`). Por eso hay una función local `Json` que se aplica a las
dos. El hub lleva el mismo conversor de enumerados.

**Los números son estrictos** (`JsonNumberHandling.Strict`). Por defecto ASP.NET acepta
`"1.85"` donde va `1.85`, y el contrato generado lo cuenta: cada número saldría como
«número o texto».

**Un texto no anulable no es obligatorio en la petición**
(`SuppressImplicitRequiredAttributeForNonNullableReferenceTypes`). Lo que falta lo dicen
las reglas del dominio, con su código.

**ASP.NET no añade errores por su cuenta al contrato** (`SuppressMapClientErrors`).

**El status 201 lo pone el controlador.** La firma del API devuelve el boleto, no un
`IActionResult`, así que `FormalizarBoleto` escribe `Response.StatusCode` y
`Response.Headers.Location` antes de devolverlo.

**Un cambio puede llegar dos veces por el hub** (por la suscripción y por el aviso) y no
importa: lo que viaja es el valor actual, no «cuánto ha cambiado».

**Cada conexión recibe solo lo suyo.** `NotificadorPorHub` filtra las cuotas y los
mercados por los que esa conexión tiene en pantalla, y si no le queda nada no manda nada.

**Las suscripciones están en memoria y son de este proceso.** Con varias réplicas del
servidor haría falta un sitio común.

## Pruebas

**No tiene pruebas propias**: no hay carpeta `tests/`. Lo ejercitan las pruebas de
sistema del servidor
([`Apuestas.Servidor.Pruebas.Sistema`](../Servidor/README.md#pruebas)), que le hablan por
HTTP. Sus dos características (`Catalogo.feature` y `Boletos.feature`) llevan la etiqueta
`@Apuestas.Rest`. En Docker, desde `proyecto/`:

```bash
backend/fases/probar-sistema.sh --tag=@Apuestas.Rest
```

Esos escenarios cubren las rutas del catálogo y de los boletos, casi todos los códigos de
problema y el canal de venta en los dos sentidos. **No cubren el hub**, ni
`obtenerCambiosDeCuotas`, ni los códigos `SeleccionNoEncontrada`, `SeleccionRepetida` y
`JugadorNoPuedeApostar`.

## Trabajar con él

```bash
# Todo el backend, desde proyecto/backend
dotnet build ApuestasDeportivas.slnx

# Solo este componente, desde su carpeta
dotnet build Apuestas.Rest.slnx
```

La primera compila también el servidor y **regenera
`proyecto/contratos/Apuestas/Api/openapi.json`**. Un cambio en un atributo de un
controlador (una ruta, un `ProducesResponseType`, un `EndpointSummary`) cambia ese
fichero, y va en el mismo commit.

**Referencias en local y en CI.** Cada dependencia propia está dos veces en el `.csproj`:
como `ProjectReference`, si `UsarFuentesLocales` es `true` y el fuente está al lado, y
como `PackageReference` con versión exacta (`Apuestas.RestApi`, `Apuestas.ServiciosApi` y
`Apuestas.Dominio` en `[0.1.0-desa.1]`; `Comun.Validacion` en `[1.0.0-desa.1]`) en otro
caso. `Directory.Build.props` pone `UsarFuentesLocales` a `true` salvo que `CI` valga
`true`. Para compilar como el CI: `dotnet build -p:UsarFuentesLocales=false`, con el
registro NuGet de GitLab configurado (ver
[Restaurar en local](../Dominio/README.md#restaurar-en-local)).

**Versiones.** Se calculan con `proyecto/fases/version.sh` a partir del último tag y
de **Unreleased** en [`CHANGELOG.md`](CHANGELOG.md). Para ver qué versión saldría:
`sh ../../../fases/version.sh calcular`. Las reglas, en el
[README de `Apuestas.Dominio`](../Dominio/README.md#ramas-versiones-y-publicación).

## Lo que todavía no hay

- **Pruebas propias.** Ni unitarias de `Parametros`, `Mapeadores` y `Problemas`, que son
  funciones puras y se dejarían probar bien, ni de integración de los controladores.
  `.gitlab/pruebas.sh unitarias` falla cuando hay código en `src/` y ningún proyecto
  `tests/*.Pruebas`: el pipeline y el hook `pre-push` de este componente no pasarían tal
  como está.
- **Ninguna prueba del hub.**
- **El mapeo del canal al entrar está dentro del controlador**, entre dos comentarios
  `// MAPEADOR` y `// FIN MAPEADOR`, con un `// Todo: Sacar de aqui a un fichero propio`
  (`ControladorBoletos.cs`, línea 45). El de salida ya está en `Mapeadores.cs`.
- **La cabecera `Location` de formalizar apunta a `/v1/boletos/{id}`, y esa ruta no
  existe.**
- **Los códigos de error del hub son textos escritos a mano**, no las constantes de
  `CodigosDeProblema`, y `DemasiadasSuscripciones` no está en ellas.
- **El hub no pide autenticación.** `HubCatalogo` no lleva `[Authorize]`; el catálogo
  tampoco, y probablemente es a propósito, pero no está dicho en ningún sitio.
- **Suscripciones compartidas entre réplicas.** Hoy, en memoria.
