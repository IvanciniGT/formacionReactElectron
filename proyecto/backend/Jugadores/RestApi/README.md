# Jugadores.RestApi

El API HTTP del servicio de **jugadores**, sin implementación: qué operaciones hay, en qué
ruta está cada una, cómo se llaman y qué modelos viajan. Hoy es una sola operación: que el
jugador que hace la petición vea quién es y cuánto saldo tiene.

| | |
|---|---|
| Paquete NuGet | `Jugadores.RestApi` |
| Espacio de nombres | `Jugadores.Rest` (el mismo que usa la implementación, `Jugadores.Rest`) |
| Solución | `Jugadores.RestApi.slnx` |
| Proyecto | `src/Jugadores.RestApi/Jugadores.RestApi.csproj` (`net10.0`) |

**Qué no es.** Aquí no hay controladores, ni ASP.NET Core, ni manejo de errores, ni
autenticación: el proyecto es una biblioteca normal (`Microsoft.NET.Sdk`) que solo depende
del dominio. Quien atiende las peticiones es [`Jugadores.Rest`](../Rest/README.md). Tampoco
es el fichero OpenAPI: ese lo genera el servidor al compilar, a partir de lo que se declara
aquí (ver [el contrato generado](../../../contratos/Apuestas/Api/README.md)).

## Dónde encaja

```mermaid
flowchart LR
    Rest["Jugadores.Rest<br/>(controladores)"] --> RestApi["Jugadores.RestApi"]
    RestApi --> Dominio["Jugadores.Dominio"]
    Servidor["Apuestas.Servidor"] --> Rest
    Servidor -. "al compilar" .-> Contrato["contratos/Apuestas/Api/openapi.json"]
```

- **Depende de** `Jugadores.Dominio`, y solo de él: el modelo que viaja usa el enumerado
  `EstadoJugador` del dominio.
- **Depende de él** `Jugadores.Rest`, que implementa la interfaz. `Apuestas.Servidor` no lo
  referencia directamente: le llega a través de `Jugadores.Rest`.

Las flechas salen de los `.csproj`. La línea de puntos no es una referencia: es el
contrato que el servidor escribe al compilar con lo que ve en sus controladores.

## Lo que ofrece

### La operación

| Método y ruta | Nombre de la operación | Devuelve | Constante |
|---|---|---|---|
| `GET /v1/jugador` | `obtenerJugador` | `JugadorDto` | `RutasDeJugadores.Jugador`, `OperacionesDeJugadores.ObtenerJugador` |

```csharp
public interface IApiJugadores
{
    /// <remarks>404 JugadorNoEncontrado: la autenticación dice un jugador que no existe.</remarks>
    Task<JugadorDto> ObtenerJugador(CancellationToken cancelacion);
}
```

No recibe ningún id: el jugador es **el de la petición**. De dónde sale ese jugador lo
decide el servidor (hoy, una autenticación de prueba), no este componente.

### El modelo

```csharp
public sealed record JugadorDto(Guid Id, string Nombre, string Apellidos, EstadoJugador Estado, decimal Saldo);
```

| Campo en JSON | Tipo | Qué es |
|---|---|---|
| `id` | UUID | El id del jugador |
| `nombre`, `apellidos` | texto | |
| `estado` | `pendienteVerificacion`, `activo` o `bloqueado` | `EstadoJugador`, como texto con la primera en minúscula |
| `saldo` | número | El saldo de su cuenta |

El estado viaja como texto y no como número porque así lo configura `Jugadores.Rest`
(`JsonStringEnumConverter` con `JsonNamingPolicy.CamelCase`). Aquí solo está el tipo.

### Los nombres del contrato

Todo lo que es parte del contrato y podría escribirse dos veces está aquí como constante,
en `Rutas.cs`:

| Clase | Constante | Valor |
|---|---|---|
| `RutasDeJugadores` | `Jugador` | `/v1/jugador` |
| `OperacionesDeJugadores` | `ObtenerJugador` | `obtenerJugador` |
| `CodigosDeProblemaDeJugadores` | `TipoDeContenido` | `application/problem+json` |
| `CodigosDeProblemaDeJugadores` | `JugadorNoEncontrado` | `JugadorNoEncontrado` |

### Errores

| Estado | Código de problema | Cuándo |
|---|---|---|
| `401` | — | La petición no trae jugador |
| `404` | `JugadorNoEncontrado` | La autenticación dice un jugador que no existe |

El cuerpo del `404`, con su `type` `urn:apuestas-deportivas:problema:JugadorNoEncontrado` y
su campo `codigo`, lo construye `Jugadores.Rest`. Aquí solo se fija el nombre del código.

## Cómo está hecho

Tres ficheros, en `src/Jugadores.RestApi/`:

| Fichero | Qué tiene |
|---|---|
| `IApiJugadores.cs` | La interfaz con las operaciones, tal como se ven desde fuera |
| `Modelos.cs` | `JugadorDto` |
| `Rutas.cs` | `RutasDeJugadores`, `OperacionesDeJugadores` y `CodigosDeProblemaDeJugadores` |

Las decisiones:

- **API e implementación van en dos componentes.** Quien quiera saber qué ofrece el
  servicio lee este, que no arrastra ASP.NET Core. El controlador implementa
  `IApiJugadores`, así que si la interfaz cambia, el controlador deja de compilar.
- **Las rutas y los nombres de operación están en el API**, no en el controlador: son
  parte del contrato (lo dice el comentario de `Rutas.cs`). El nombre de operación acaba
  siendo el `operationId` del OpenAPI, y de él salen los nombres en el cliente generado.
- **El espacio de nombres es `Jugadores.Rest`, no `Jugadores.RestApi`.** API e
  implementación comparten espacio de nombres: quien usa la implementación tiene los
  modelos a mano con un solo `using`.
- **El modelo usa `EstadoJugador` del dominio** en vez de un enumerado propio. Es la única
  razón de la dependencia de `Jugadores.Dominio`, y significa que un cambio en ese
  enumerado cambia el contrato.

## Pruebas

**No tiene pruebas propias**: no hay carpeta `tests/`. No hay lógica que probar, solo
declaraciones.

Lo ejercitan las pruebas de sistema del servidor. `Boletos.feature`
(`backend/Apuestas/Servidor/tests/Apuestas.Servidor.Pruebas.Sistema/Caracteristicas/`)
lleva la etiqueta `@Jugadores.RestApi`: sus pasos piden `GET /v1/jugador` para anotar el
saldo antes y después de cada boleto.

```bash
# Desde la raíz del repositorio. En Docker, con el servidor y su base de datos levantados para la prueba:
proyecto/backend/fases/probar-sistema.sh --tag=@Jugadores.RestApi
```

Las otras dos fases no encuentran nada con esta etiqueta y lo dicen:

```bash
proyecto/backend/fases/probar-unitarias.sh --tag=@Jugadores.RestApi     # «nada que pasar»
proyecto/backend/fases/probar-integracion.sh --tag=@Jugadores.RestApi   # «nada que pasar»
```

En la máquina, `dotnet test` en esta carpeta compila pero no pasa ninguna prueba: la
solución solo tiene el proyecto de `src/`.

## Trabajar con él

```bash
# En esta carpeta:
dotnet build
```

**Referencias locales frente a CI.** La dependencia de `Jugadores.Dominio` está declarada
dos veces en el `.csproj`: como `ProjectReference`, si `UsarFuentesLocales` vale `true` y
el proyecto existe en el disco, y como `PackageReference` a la versión exacta
`[0.1.0-desa.1]` en cualquier otro caso. `Directory.Build.props` pone
`UsarFuentesLocales=true` cuando no está definida la variable `CI`. Para compilar como el
CI, contra los paquetes:

```bash
dotnet build -p:UsarFuentesLocales=false
```

Eso necesita credenciales del registro NuGet de GitLab: el origen `gitlab-apuestas` está
en `nuget.config` sin ellas. Cómo ponerlas, en
[el README de Jugadores.Dominio](../Dominio/README.md#restaurar-en-local).

**Versión y CHANGELOG.** La versión no se escribe: la calcula `proyecto/fases/version.sh` desde
el último tag `vX.Y.Z` y lo que haya en **Unreleased** de [`CHANGELOG.md`](CHANGELOG.md).
Cada cambio se anota allí en el mismo commit. Como esto es un API, lo que se anota decide
si la versión es compatible o no: quitar un campo de `JugadorDto` o cambiar la ruta es un
`**BREAKING**`.

```bash
sh ../../../fases/version.sh comprobar   # que el CHANGELOG tiene el formato esperado
sh ../../../fases/version.sh calcular    # la versión que saldría ahora
```

El `VersionPrefix` del `.csproj` (`0.1.0`) solo cuenta para la primera publicación.

**Después de cambiar algo aquí**, hay que recompilar el servidor para que el contrato
generado se ponga al día, y commitear el `openapi.json` con el cambio:

```bash
cd proyecto/backend && dotnet build ApuestasDeportivas.slnx
```

## Lo que todavía no hay

- **Solo una operación.** Registrarse, subir un documento, depositar o cambiar el correo
  existen en el servicio (`IServicioJugadores`) pero no tienen operación HTTP.
- **Nada del operador.** Validar o rechazar documentos y bloquear jugadores no se exponen.
- **Sin pruebas propias.** El guion `.gitlab/pruebas.sh unitarias` falla cuando hay código
  en `src/` y ningún proyecto `tests/*.Pruebas`, que es justo como está este componente:
  su pipeline de GitLab, tal como está escrito, no pasaría la etapa de unitarias.
- **El `404` no está descrito con su `codigo`.** El controlador lo declara con el esquema
  `ProblemDetails`, que no tiene ese campo, así que el contrato generado no dice que la
  respuesta lo lleva.
- **Sin modelo de problema propio.** A diferencia de `Apuestas.RestApi`, que tiene su
  `ProblemaDto`, aquí el problema no tiene un tipo que lo describa.
