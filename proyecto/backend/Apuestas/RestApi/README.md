# Apuestas.RestApi

El API HTTP del microservicio de apuestas, **sin implementación**: las operaciones del
catálogo y de los boletos, sus rutas, sus nombres de operación, los modelos que viajan y
los códigos con que se dicen los errores. De aquí sale el contrato (OpenAPI).

- Paquete NuGet: `Apuestas.RestApi`.
- Espacios de nombres: `Apuestas.Rest` (interfaces, rutas y códigos) y
  `Apuestas.Rest.Modelos` (lo que viaja). **No** hay ningún `Apuestas.RestApi` en el
  código: el paquete se llama distinto que su espacio de nombres, que comparte con
  [`Apuestas.Rest`](../Rest/README.md).

## Lo que no es

- **No atiende nada.** No hay controladores, ni ASP.NET, ni una sola dependencia de un
  marco web: solo interfaces, registros y constantes. Quien atiende es
  [`Apuestas.Rest`](../Rest/README.md).
- **No es el dominio.** Los modelos de aquí se parecen a los de
  [`Apuestas.Dominio`](../Dominio/README.md), pero son otra cosa: los nombres y la forma
  que ve el frontal. Cambiarlos es cambiar el contrato.
- **No es el fichero OpenAPI.** El `openapi.json` lo genera el
  [servidor](../Servidor/README.md) al compilar, a partir de los controladores que
  implementan estas interfaces.

## Dónde encaja

```mermaid
flowchart TD
    Rest["Apuestas.Rest<br/>(controladores y hub)"] --> RestApi["Apuestas.RestApi"]
    RestApi --> Dominio["Apuestas.Dominio"]
    Dominio -.-> Invariantes["Apuestas.Invariantes"]
    Servidor["Apuestas.Servidor"] -.-> Rest
```

Las flechas continuas son las referencias del `.csproj`. Su única dependencia es
`Apuestas.Dominio`, de donde toma los enumerados que viajan (`EstadoEvento`,
`EstadoMercado`, `ResultadoSeleccion`, `Tendencia`, `TipoApuesta`). El único que lo
referencia es `Apuestas.Rest`.

## Lo que ofrece

### Operaciones

Dos interfaces. Cada método es una operación del contrato; los controladores las
implementan, así que no pueden cambiar una firma sin que se note aquí.

**`IApiCatalogo`**

| Método | Ruta (`RutasDeApuestas`) | `operationId` (`OperacionesDeApuestas`) | Devuelve | Errores |
|---|---|---|---|---|
| `ListarTipos` | `GET /v1/tipos` | `listarTipos` | `IReadOnlyList<TipoEventoDto>` | — |
| `ListarEventos` | `GET /v1/eventos` | `listarEventos` | `PaginaEventosDto` | 400 `ParametroNoValido` |
| `ObtenerEvento` | `GET /v1/eventos/{eventoId}` | `obtenerEvento` | `EventoDetalleDto` | 404 `EventoNoEncontrado` |
| `ListarMercados` | `GET /v1/eventos/{eventoId}/mercados` | `listarMercados` | `MercadosDeGrupoDto` | 400 `ParametroNoValido`, 404 `EventoNoEncontrado` |
| `ObtenerCambiosDeCuotas` | `GET /v1/eventos/{eventoId}/cuotas` | `obtenerCambiosDeCuotas` | `CambiosDeCuotasDto` | 400 `ParametroNoValido`, 404 `EventoNoEncontrado` |

Parámetros de consulta, todos `string?` en la interfaz:

| Operación | Parámetros |
|---|---|
| `ListarEventos` | `tipo`, `estado`, `desde`, `hasta`, `pagina`, `tamano` |
| `ListarMercados` | `grupo` |
| `ObtenerCambiosDeCuotas` | `mercados`, `desde` |

Qué valores valen lo decide quien atiende: está en el
[README de `Apuestas.Rest`](../Rest/README.md#parámetros).

**`IApiBoletos`**

| Método | Ruta | `operationId` | Devuelve | Errores |
|---|---|---|---|---|
| `ListarBoletos` | `GET /v1/boletos` | `listarBoletos` | `IReadOnlyList<BoletoDto>` | — |
| `FormalizarBoleto` | `POST /v1/boletos` | `formalizarBoleto` | `BoletoDto` (201) | 400 `PeticionNoValida`; 403 `JugadorNoPuedeApostar`; 409 `CuotaCambiada`, `MercadoNoAdmiteApuestas`, `SaldoInsuficiente`; 422 `BoletoNoValido`, `SeleccionNoEncontrada`, `SeleccionRepetida`, `TodasLasSelecciones` |

De quién son los boletos no se dice: del jugador que hace la petición, que es cosa de la
autenticación y no del API.

Hay una ruta más, `RutasDeApuestas.HubDelCatalogo` (`/v1/hubs/catalogo`), que no es de
ninguna de las dos interfaces: es el hub de tiempo real.

### Códigos de problema

Los errores viajan como `application/problem+json` (RFC 9457) con un **código**, que es
por lo que decide quien lo recibe, no por el status. Todos están en `CodigosDeProblema`:

| Constante | Cuándo |
|---|---|
| `TipoDeContenido` | No es un código: es `"application/problem+json"`. |
| `EventoNoEncontrado` | El evento no existe o no es visible. |
| `ParametroNoValido` | Un parámetro de la URL no vale. |
| `PeticionNoValida` | El cuerpo no se ha podido leer. |
| `CuotaCambiada`, `MercadoNoAdmiteApuestas`, `SaldoInsuficiente` | Al formalizar, 409: algo ha cambiado desde que el jugador hizo el boleto y puede volver a intentarlo viendo lo de ahora. |
| `JugadorNoPuedeApostar` | Al formalizar, 403. |
| `SeleccionNoEncontrada`, `SeleccionRepetida`, `TodasLasSelecciones`, `BoletoNoValido` | Al formalizar, 422: el boleto no se puede formalizar nunca tal como viene. |

Qué excepción produce cada uno lo decide `Apuestas.Rest`: ver
[su tabla](../Rest/README.md#errores).

### Modelos (`Apuestas.Rest.Modelos`)

| Fichero | Registros |
|---|---|
| `Modelos/Catalogo.cs` | `TipoEventoDto`, `SeleccionDto`, `MercadoDto`, `GrupoMercadosDto`, `EventoResumenDto`, `EventoDetalleDto` (hereda de `EventoResumenDto`), `PaginaEventosDto`, `MercadosDeGrupoDto`, `CambioDeCuotaDto`, `CambioDeResultadoDto`, `CambioDeMercadoDto`, `CambiosDeCuotasDto` |
| `Modelos/Boletos.cs` | `NuevoBoletoDto`, `NuevaLineaDto`, `LineaBoletoDto`, `BoletoDto` y el enumerado `CanalDeVenta` |
| `Modelos/Hub.cs` | `SuscripcionDto`, `CancelacionDto`, `CambiosDto`: el único argumento de cada mensaje del hub |
| `Modelos/Problema.cs` | `ProblemaDto` y `ErrorDeCampoDto` |

Cosas que hay que saber de ellos:

- **Las fechas viajan en UTC** y son `DateTime`, no `DateTimeOffset`.
- **Los enumerados viajan como texto con la primera en minúscula** (`enJuego`). Eso no lo
  hace este componente: lo configura `Apuestas.Rest`.
- **Todas las respuestas del catálogo llevan `Marca` e `Instante`**: hasta qué cambio
  están al día, y la hora del servidor al darlas.
- **Lo que no toca, no viaja.** `NuevaFechaHora` de `EventoResumenDto`, `Resultados` de
  `CambioDeMercadoDto` y todos los campos opcionales de `ProblemaDto` llevan
  `[JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]`. En cambio `Resultado`
  de `SeleccionDto` viaja siempre, aunque sea `null`.
- **`ProblemaDto`** lleva lo del RFC (`Type`, `Title`, `Status`, `Detail`), el `Codigo`, y
  los datos de cada código: `Parametro`, `EventoId`, `MercadoId`, `SeleccionId`,
  `CuotaVigente` y `Errores` (una lista de `ErrorDeCampoDto(Campo, Mensaje)`).

### El canal de venta

`CanalDeVenta` (de `Apuestas.Rest.Modelos`) tiene dos valores: `Mobile` y `Web`. Es
opcional en lo que entra y en lo que sale:

```csharp
public sealed record NuevoBoletoDto(decimal Importe, IReadOnlyList<NuevaLineaDto> Lineas, CanalDeVenta? canalDeVenta = null);

public sealed record BoletoDto(
    Guid Id, TipoApuesta Tipo, decimal Importe, decimal? CuotaTotal, decimal TotalApostado, decimal GananciaPosible, DateTime FormalizadoEn,
    IReadOnlyList<LineaBoletoDto> Lineas, CanalDeVenta? canalDeVenta = null);
```

**No es el mismo enumerado que usa el servidor por dentro.** Hay otro `CanalDeVenta` en
`Apuestas.Invariantes.Enumerados`, con un valor más: `NO_INFORMADO`. Ese valor es interno
y no está en el contrato: un cliente no lo puede mandar y nunca lo recibe. La conversión
entre los dos la hace `Apuestas.Rest`: al entrar, un canal que no viene se convierte en
`NO_INFORMADO`; al salir, `NO_INFORMADO` se dice no diciendo nada (`null`).

Es opcional y con valor por defecto para no romper a los clientes que ya existían: uno que
no dice por dónde vende sigue pudiendo formalizar.

### Mensajes del hub

`MensajesDelHubDelCatalogo` da nombre a lo que el hub manda (`Cambios`) y a lo que se le
puede pedir (`Suscribir`, `Cancelar`).

## Cómo está hecho

| Fichero | Qué hay |
|---|---|
| `IApiCatalogo.cs`, `IApiBoletos.cs` | Las operaciones. |
| `Rutas.cs` | `RutasDeApuestas`, `OperacionesDeApuestas` y `MensajesDelHubDelCatalogo`. |
| `Problemas.cs` | `CodigosDeProblema`. |
| `Modelos/` | Lo que viaja. |

**Las rutas están aquí y no al lado del código que las atiende.** Son parte del contrato:
cambiarlas es cambiar el API.

**Los nombres de operación también.** Con el `operationId` genera el frontal su cliente:
cambiar uno le cambia el nombre de una función.

**Los parámetros de consulta son texto a propósito.** Los lee y los comprueba quien
atiende, para poder decir cuál no vale y por qué con el código del contrato. Si fueran
`int` o `Guid`, el enlazado de ASP.NET contestaría antes y con su propio formato.

**Los errores se documentan en `<remarks>`.** Una interfaz de C# no puede declarar qué
status devuelve; lo dice el comentario de cada método, y lo declaran de verdad los
atributos del controlador.

## Pruebas

**No tiene pruebas propias**: no hay carpeta `tests/`. No hay nada que ejecutar aquí
(interfaces, registros y constantes); lo que se puede romper es el contrato, y eso lo
ejercitan las pruebas de sistema del servidor
([`Apuestas.Servidor.Pruebas.Sistema`](../Servidor/README.md#pruebas)), cuyos escenarios
llevan la etiqueta `@Apuestas.RestApi`. En Docker, desde `proyecto/`:

```bash
backend/fases/probar-sistema.sh --tag=@Apuestas.RestApi
```

## Trabajar con él

```bash
# Todo el backend, desde proyecto/backend
dotnet build ApuestasDeportivas.slnx

# Solo este componente, desde su carpeta
dotnet build Apuestas.RestApi.slnx
```

Ojo con la primera: compila también el servidor, y eso **regenera
`proyecto/contratos/Apuestas/Api/openapi.json`**. Si has tocado un modelo o una ruta, ese
fichero cambia y va en el mismo commit.

**Referencias en local y en CI.** `Apuestas.Dominio` está declarado dos veces en el
`.csproj`: como proyecto (`ProjectReference`), si `UsarFuentesLocales` es `true` y el
fuente está al lado, y como paquete con versión exacta (`[0.1.0-desa.1]`) en otro caso.
`Directory.Build.props` pone `UsarFuentesLocales` a `true` salvo que `CI` valga `true`.
Para compilar como el CI: `dotnet build -p:UsarFuentesLocales=false`, que necesita el
registro NuGet de GitLab configurado (ver
[Restaurar en local](../Dominio/README.md#restaurar-en-local)).

**Versiones.** No las escribe nadie: se calculan con `proyecto/fases/version.sh` a
partir del último tag y de lo que haya en **Unreleased** en [`CHANGELOG.md`](CHANGELOG.md).
Cada cambio se anota allí en el mismo commit que lo introduce. Para ver qué versión
saldría: `sh ../../../fases/version.sh calcular`. Las reglas completas están en el
[README de `Apuestas.Dominio`](../Dominio/README.md#ramas-versiones-y-publicación).

En este componente el CHANGELOG importa más que en otros: **quitar un campo, una ruta o
un valor de un enumerado rompe a los clientes** y va en `Changed` con `**BREAKING**` o en
`Removed`.

## Lo que todavía no hay

- **Pruebas propias**, ni unitarias ni de contrato. `.gitlab/pruebas.sh unitarias` falla
  cuando hay código en `src/` y ningún proyecto `tests/*.Pruebas`, así que el pipeline y
  el hook `pre-push` de este componente no pasarían tal como está.
- **El 401 no está en la interfaz.** Los `<remarks>` de `IApiBoletos` no lo mencionan,
  aunque el controlador lo declara en las dos operaciones.
- **`canalDeVenta` empieza por minúscula** en `NuevoBoletoDto` y en `BoletoDto`, al revés
  que el resto de parámetros de los registros. En el JSON no se nota (viaja en minúscula
  de todas formas), en C# sí.
- **`Modelos/Boletos.cs` acaba con notas de clase** (líneas 25 a 28: «¿Qué estamos
  generando? MAJOR versión…») que no describen el código.
- **Los errores del hub no tienen códigos aquí.** `Apuestas.Rest` los manda como texto
  (`ParametroNoValido: …`, `EventoNoEncontrado: …`, `DemasiadasSuscripciones: …`) y el
  último ni siquiera existe en `CodigosDeProblema`.
- **Consultar un boleto por su id.** No hay ruta, aunque la respuesta de formalizar trae
  una cabecera `Location` que apunta a `/v1/boletos/{id}`.
