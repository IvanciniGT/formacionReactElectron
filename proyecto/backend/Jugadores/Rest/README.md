# Jugadores.Rest

La cara HTTP del servicio de **jugadores**: el controlador que atiende `GET /v1/jugador`,
la traducción de su único error a una respuesta HTTP y el registro de todo ello en el
contenedor. Implementa lo que declara [`Jugadores.RestApi`](../RestApi/README.md).

| | |
|---|---|
| Paquete NuGet | `Jugadores.Rest` |
| Espacios de nombres | `Jugadores.Rest` y `Jugadores.Rest.Controladores`; el registro, en `Microsoft.Extensions.DependencyInjection` |
| Solución | `Jugadores.Rest.slnx` |
| Proyecto | `src/Jugadores.Rest/Jugadores.Rest.csproj` (`net10.0`, con `FrameworkReference` a `Microsoft.AspNetCore.App`) |

**Qué no es.** No es una aplicación: no tiene `Program.cs` ni se arranca. Es una
biblioteca con controladores que un servidor carga; hoy ese servidor es
`Apuestas.Servidor`. No decide quién es el jugador (eso es la autenticación, que pone el
servidor), no tiene lógica de negocio (la tiene el dominio, a través del servicio) y no
conoce la base de datos.

## Dónde encaja

```mermaid
flowchart LR
    Servidor["Apuestas.Servidor"] --> Rest["Jugadores.Rest"]
    Rest --> RestApi["Jugadores.RestApi<br/>IApiJugadores, JugadorDto, rutas"]
    Rest --> ServiciosApi["Jugadores.ServiciosApi<br/>IServicioJugadores"]
    Rest --> Dominio["Jugadores.Dominio"]
    Rest --> AspNet["Microsoft.AspNetCore.App<br/>(marco compartido)"]
    Servicios["Jugadores.Servicios"] -. "lo pone el servidor" .-> ServiciosApi
```

- **Depende de** `Jugadores.RestApi` (lo que implementa), `Jugadores.ServiciosApi` (a
  quién llama) y `Jugadores.Dominio` (lo que devuelve el servicio es un `Jugador`).
  ASP.NET Core entra como marco compartido, no como paquete: viene con el SDK.
- **No depende de** `Jugadores.Servicios` ni de ningún repositorio: solo conoce la
  interfaz `IServicioJugadores`. La implementación la registra quien monta la aplicación.
- **Depende de él** `Apuestas.Servidor`, y nadie más.

## Lo que ofrece

### La ruta

| Método y ruta | Operación | Respuestas |
|---|---|---|
| `GET /v1/jugador` | `obtenerJugador` | `200` con `JugadorDto` · `401` · `404` |

Respuesta `200`:

```json
{
  "id": "7b1c0e52-4a3d-4f6e-9a21-5d8c3e9f0a11",
  "nombre": "Ana",
  "apellidos": "Pérez Gómez",
  "estado": "activo",
  "saldo": 500
}
```

Los datos del ejemplo son los del jugador de prueba que carga `Apuestas.DatosDePrueba`.

### Errores

| Estado | `codigo` | Cuándo | Quién lo produce |
|---|---|---|---|
| `401` | — | La petición no trae jugador autenticado | `[Authorize]`, con la autenticación del servidor |
| `404` | `JugadorNoEncontrado` | El jugador de la petición no existe (`JugadorNoEncontradoException`) | `ManejadorDeErrores` |

El `404` va como `application/problem+json`, con esta forma:

```json
{
  "type": "urn:apuestas-deportivas:problema:JugadorNoEncontrado",
  "title": "Jugador no encontrado",
  "status": 404,
  "codigo": "JugadorNoEncontrado",
  "detail": "No hay ningún jugador con id …"
}
```

Es el mismo criterio que el resto del sistema: el `type` es `urn:apuestas-deportivas:problema:`
más el código, y el código se repite en `codigo` para que el frontal no tenga que partir
una URN.

### El registro

```csharp
servicios.AgregarRestDeJugadores();
```

`AgregarRestDeJugadores` (clase `RegistroRestDeJugadores`) hace tres cosas:

1. Añade los controladores de este ensamblado con `AddApplicationPart`: están en una
   biblioteca, y ASP.NET Core por defecto solo busca en el ensamblado del host.
2. Hace que los enumerados viajen como texto con la primera en minúscula
   (`JsonStringEnumConverter` con `JsonNamingPolicy.CamelCase` y
   `allowIntegerValues: false`). Lo configura dos veces, en `AddJsonOptions` y en
   `ConfigureHttpJsonOptions`: una vale para la respuesta de los controladores y la otra
   para el contrato que se genera.
3. Registra `ManejadorDeErrores` con `AddExceptionHandler`.

Lo que **no** hace y tiene que poner el servidor: `MapControllers` (las rutas),
`UseExceptionHandler`, la autenticación y la autorización, e `IServicioJugadores`
(`AgregarServiciosDeJugadores`, de `Jugadores.Servicios`). Así está en
`Apuestas.Servidor/Program.cs`:

```csharp
servicios.AgregarRepositoriosPostgresDeJugadores(cadenaDeConexion);
servicios.AgregarServiciosDeJugadores();
servicios.AgregarRestDeJugadores();
```

## Cómo está hecho

| Fichero | Qué tiene |
|---|---|
| `Controladores/ControladorJugador.cs` | El controlador: implementa `IApiJugadores` |
| `ManejadorDeErrores.cs` | `IExceptionHandler` para `JugadorNoEncontradoException` |
| `RegistroRest.cs` | `AgregarRestDeJugadores` |

Las decisiones:

- **El controlador implementa la interfaz del API** (`ControllerBase, IApiJugadores`). Si
  el API cambia, esto no compila. La ruta y el nombre de operación no se escriben aquí:
  se usan las constantes `RutasDeJugadores.Jugador` y `OperacionesDeJugadores.ObtenerJugador`.
- **El jugador es el de la petición.** El controlador lee el `ClaimTypes.NameIdentifier`
  del usuario y lo convierte en `Guid`. No sabe cómo se autenticó: hoy lo hace
  `JugadorDePrueba`, en el servidor, con el id de la configuración
  `Autenticacion:JugadorDePrueba`; el día que haya inicio de sesión, este fichero no cambia.
- **`[Authorize]` en la clase.** Sin jugador configurado nadie está autenticado, y la
  respuesta es `401` sin llegar al controlador.
- **El controlador hace el mapeo a mano**, en una línea: de `Jugador` (dominio) a
  `JugadorDto`. El saldo sale de `jugador.Cuenta.Saldo`.
- **Los errores no se capturan en el controlador.** El servicio lanza
  `JugadorNoEncontradoException` y `ManejadorDeErrores` la convierte en `404`. Para
  cualquier otra excepción devuelve `false` y la deja al siguiente manejador (el de
  `Apuestas.Rest`, o el de serie de ASP.NET Core).
- **El registro va en el espacio de nombres `Microsoft.Extensions.DependencyInjection`**:
  quien configura el host lo tiene a mano sin añadir un `using`.
- **Las respuestas se declaran con atributos** (`ProducesResponseType`, `EndpointSummary`,
  `Tags("Jugador")`): de ahí sale lo que el contrato generado dice de esta ruta.

## Pruebas

**No tiene pruebas propias**: no hay carpeta `tests/`.

Lo ejercitan las pruebas de sistema del servidor. `Boletos.feature`
(`backend/Apuestas/Servidor/tests/Apuestas.Servidor.Pruebas.Sistema/Caracteristicas/`)
lleva la etiqueta `@Jugadores.Rest`: sus pasos llaman a `GET /v1/jugador` para leer el
saldo antes y después de formalizar cada boleto («el saldo del jugador baja 10.00 euros»,
«el saldo del jugador no cambia»). Eso prueba el camino feliz, de la ruta a la base de
datos. `Catalogo.feature` no lleva la etiqueta: no toca jugadores.

```bash
# Desde la raíz del repositorio:
proyecto/backend/fases/probar-sistema.sh --tag=@Jugadores.Rest
```

Ningún escenario prueba el `401` ni el `404`.

Con las otras fases y esta etiqueta no se lanza nada («Ninguna prueba de este tipo lleva
esas etiquetas: nada que pasar»). En la máquina, `dotnet test` en esta carpeta compila
pero no pasa ninguna prueba: la solución solo tiene el proyecto de `src/`.

## Trabajar con él

```bash
# En esta carpeta:
dotnet build
```

**Referencias locales frente a CI.** Las tres dependencias propias (`Jugadores.RestApi`,
`Jugadores.ServiciosApi`, `Jugadores.Dominio`) están declaradas dos veces en el `.csproj`:
como `ProjectReference`, si `UsarFuentesLocales` vale `true` y el proyecto existe en el
disco, y como `PackageReference` a la versión exacta `[0.1.0-desa.1]` en cualquier otro
caso. `Directory.Build.props` pone `UsarFuentesLocales=true` cuando no está definida la
variable `CI`. Para compilar como el CI:

```bash
dotnet build -p:UsarFuentesLocales=false
```

Eso necesita credenciales del registro NuGet de GitLab (origen `gitlab-apuestas` de
`nuget.config`). Cómo ponerlas, en
[el README de Jugadores.Dominio](../Dominio/README.md#restaurar-en-local).

**Para verlo funcionar** hay que arrancar el servidor, que es quien lo carga. Y después de
cambiar un atributo del controlador, recompilar el servidor para que se regenere el
contrato:

```bash
cd proyecto/backend && dotnet build ApuestasDeportivas.slnx
```

**Versión y CHANGELOG.** La versión la calcula `proyecto/fases/version.sh` desde el último tag
`vX.Y.Z` y lo que haya en **Unreleased** de [`CHANGELOG.md`](CHANGELOG.md). Cada cambio se
anota allí en el mismo commit que lo introduce.

```bash
sh ../../../fases/version.sh comprobar   # que el CHANGELOG tiene el formato esperado
sh ../../../fases/version.sh calcular    # la versión que saldría ahora
```

## Lo que todavía no hay

- **Una sola ruta.** El servicio sabe registrar, subir y validar documentos y depositar,
  pero nada de eso tiene controlador.
- **Autenticación de verdad.** Depende de la de prueba del servidor.
- **Pruebas propias.** Ni unitarias del controlador y del manejador, ni escenarios para el
  `401` y el `404`. Además, `.gitlab/pruebas.sh unitarias` falla cuando hay código en
  `src/` y ningún proyecto `tests/*.Pruebas`: tal como está, el pipeline de GitLab del
  componente no pasaría esa etapa.
- **El `404` del contrato no coincide con el real.** El controlador lo declara como
  `ProblemDetails`, y lo que devuelve `ManejadorDeErrores` lleva además `codigo`. Quien
  genere un cliente desde el contrato no verá ese campo.
- **Un jugador mal formado en la autenticación no está tratado.** Si el `NameIdentifier`
  no es un `Guid`, `Guid.Parse` lanza y la respuesta es un error del servidor, no un `401`.
  Con `JugadorDePrueba` no puede pasar, porque solo autentica si el id es un `Guid`.
- **Los errores del dominio no se traducen.** `ManejadorDeErrores` solo conoce
  `JugadorNoEncontradoException`; cuando haya operaciones que cambien al jugador harán
  falta `TransicionNoPermitidaException`, `SaldoInsuficienteException` y
  `ObjetoInvalidoException`.
