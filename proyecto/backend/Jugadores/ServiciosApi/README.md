# Jugadores.ServiciosApi

Lo que el servicio de **jugadores** sabe hacer, dicho como interfaz: los casos de uso
sobre un jugador, los datos que piden y el error propio del servicio. Sin implementación.

| | |
|---|---|
| Paquete NuGet | `Jugadores.ServiciosApi` |
| Espacio de nombres | `Jugadores.Servicios` (el mismo que usa la implementación) |
| Solución | `Jugadores.ServiciosApi.slnx` |
| Proyecto | `src/Jugadores.ServiciosApi/Jugadores.ServiciosApi.csproj` (`net10.0`) |

**Qué no es.** No hay ni una línea de lógica: es un solo fichero,
`IServicioJugadores.cs`. No sabe de HTTP, ni de bases de datos, ni del contenedor de
dependencias. La implementación es [`Jugadores.Servicios`](../Servicios/README.md). Y no
es el API HTTP: ese es [`Jugadores.RestApi`](../RestApi/README.md), que hoy expone solo
una de estas operaciones.

## Dónde encaja

```mermaid
flowchart LR
    Servicios["Jugadores.Servicios<br/>(lo implementa)"] --> ServiciosApi["Jugadores.ServiciosApi"]
    Rest["Jugadores.Rest<br/>(controlador)"] --> ServiciosApi
    Servidor["Apuestas.Servidor<br/>(CobradorPorServicioDeJugadores)"] --> ServiciosApi
    Simulador["Apuestas.Simulador"] --> ServiciosApi
    ServiciosApi --> Dominio["Jugadores.Dominio"]
```

- **Depende de** `Jugadores.Dominio`, y solo de él: las operaciones devuelven `Jugador` y
  reciben `TipoDocumento`.
- **Dependen de él**, según los `.csproj`:
  - `Jugadores.Servicios`, que lo implementa.
  - `Jugadores.Rest`, cuyo controlador llama a `Obtener`.
  - `Apuestas.Servidor`, que conecta el cobro de apuestas con `CobrarApuesta` y
    `DevolverApuesta`.
  - `Apuestas.Simulador`, que crea sus jugadores por el mismo camino que uno de verdad:
    `BuscarPorEmail`, `Registrar`, y a partir de ahí el resto.

Todos ellos dependen de la interfaz, no de la implementación. Es lo que permite que el día
que jugadores sea un servicio aparte, quien lo llama no cambie.

## Lo que ofrece

### `IServicioJugadores`

| Operación | Qué hace | Devuelve |
|---|---|---|
| `Obtener(jugadorId)` | Trae el jugador. Lanza `JugadorNoEncontradoException` si no existe | `Jugador` |
| `BuscarPorEmail(email)` | Lo busca por su correo | `Jugador?`: `null` si nadie se ha registrado con él |
| `Registrar(datos)` | Crea el jugador y lo guarda | `Jugador` |
| `SubirDocumento(jugadorId, tipo, referencia)` | Añade un documento pendiente de revisar | `Guid`: el id del documento, para validarlo o rechazarlo después |
| `ValidarDocumento(jugadorId, documentoId)` | Da por bueno un documento | — |
| `Depositar(jugadorId, importe)` | Ingresa en la cuenta | — |
| `CobrarApuesta(jugadorId, importe)` | Cobra lo que cuesta un boleto | — |
| `DevolverApuesta(jugadorId, importe)` | Devuelve lo cobrado si el boleto no llega a formalizarse | — |

Todas son asíncronas (`Task`) y aceptan un `CancellationToken` opcional como último
parámetro.

### `DatosDeRegistro`

```csharp
public sealed record DatosDeRegistro(string Nombre, string Apellidos, string Email, string DocumentoIdentidad, DateOnly FechaNacimiento);
```

Lo que hace falta para registrarse. No se valida aquí: lo valida el dominio en
`Jugador.Registrar`.

### Errores

| Excepción | De dónde es | Cuándo |
|---|---|---|
| `JugadorNoEncontradoException` | **De aquí.** Lleva `JugadorId` | No hay jugador con ese id. La lanzan todas las operaciones que reciben un `jugadorId` |
| `ObjetoInvalidoException` | `Comun.Validacion` | Un dato no es válido (un nombre vacío, un menor de edad, un importe que no vale) |
| `TransicionNoPermitidaException` | `Jugadores.Dominio.Excepciones` | La acción no vale en el estado del jugador: depositar o apostar sin estar `Activo` |
| `SaldoInsuficienteException` | `Jugadores.Dominio.Excepciones` | `CobrarApuesta` por más de lo que hay |
| `DocumentoNoEncontradoException` | `Jugadores.Dominio.Excepciones` | `ValidarDocumento` con un documento que no es de ese jugador |

Solo la primera es del servicio. Las demás son del dominio y el servicio **las deja pasar
tal cual**: quien llama las conoce porque también depende de `Jugadores.Dominio`.

### Cómo lo usa apuestas para cobrar

El servicio de apuestas no depende de este componente. Define su propio puerto,
`ICobradorDeApuestas` (en `Apuestas.ServiciosApi`), y es el servidor quien los une, en
`Apuestas.Servidor/CobradorPorServicioDeJugadores.cs`:

| `ICobradorDeApuestas` | Llama a | Si falla |
|---|---|---|
| `Cobrar` | `CobrarApuesta` | Traduce la excepción a `CobroRechazadoException` con su motivo |
| `Devolver` | `DevolverApuesta` | No traduce nada |

| Excepción de jugadores | `MotivoRechazoDeCobro` | Respuesta de `POST /v1/boletos` |
|---|---|---|
| `SaldoInsuficienteException` | `SaldoInsuficiente` | `409`, código `SaldoInsuficiente` |
| `TransicionNoPermitidaException` | `JugadorNoPuedeApostar` | `403`, código `JugadorNoPuedeApostar` |
| `JugadorNoEncontradoException` | `JugadorNoEncontrado` | `403`, código `JugadorNoPuedeApostar` |

La última columna la decide `Apuestas.Rest` (`Problemas.cs`): solo distingue el saldo
insuficiente; cualquier otro motivo de rechazo sale como `JugadorNoPuedeApostar`.

## Cómo está hecho

Un fichero, `src/Jugadores.ServiciosApi/IServicioJugadores.cs`, con la interfaz, el
registro `DatosDeRegistro` y la excepción.

Las decisiones:

- **Cada operación es un caso de uso entero.** Lo dice el comentario de la interfaz: trae
  el agregado, le pide el cambio (que es quien sabe si se puede) y lo guarda. Quien llama
  no maneja repositorios ni transacciones.
- **Devuelve el modelo de dominio**, `Jugador`, no un DTO. Pasarlo a lo que viaja es cosa
  de quien lo expone (`Jugadores.Rest` lo convierte en `JugadorDto`).
- **`Obtener` lanza y `BuscarPorEmail` devuelve `null`.** Pedir por id un jugador que no
  existe es un error; que un correo no esté registrado es una respuesta normal: es lo que
  pregunta el simulador antes de registrar.
- **`CobrarApuesta` y `DevolverApuesta` van en pareja.** La cuenta es de jugadores y el
  boleto es de apuestas: no van en la misma transacción. Si el boleto no llega a guardarse
  después de cobrar, hay que deshacer el cobro, y por eso existe la devolución.
- **API e implementación en dos componentes**, y con el mismo espacio de nombres
  (`Jugadores.Servicios`): quien usa el servicio escribe un solo `using`.

## Pruebas

**No tiene pruebas propias**: no hay carpeta `tests/`, ni nada ejecutable que probar.

Lo ejercitan las pruebas de sistema del servidor: `Boletos.feature`
(`backend/Apuestas/Servidor/tests/Apuestas.Servidor.Pruebas.Sistema/Caracteristicas/`)
lleva la etiqueta `@Jugadores.ServiciosApi`. Cada boleto formalizado pasa por
`CobrarApuesta`, y el escenario «No se puede apostar más de lo que hay en la cuenta»
recorre el camino de `SaldoInsuficienteException` hasta el `409`.

```bash
# Desde la raíz del repositorio:
proyecto/backend/fases/probar-sistema.sh --tag=@Jugadores.ServiciosApi
```

Con `probar-unitarias.sh` y `probar-integracion.sh` y esta etiqueta no se lanza nada
(«nada que pasar»). En la máquina, `dotnet test` en esta carpeta compila pero no pasa
ninguna prueba: la solución solo tiene el proyecto de `src/`.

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
CI:

```bash
dotnet build -p:UsarFuentesLocales=false
```

Eso necesita credenciales del registro NuGet de GitLab (origen `gitlab-apuestas` de
`nuget.config`). Cómo ponerlas, en
[el README de Jugadores.Dominio](../Dominio/README.md#restaurar-en-local).

**Un cambio aquí lo notan cuatro componentes.** Añadir una operación a la interfaz obliga
a implementarla en `Jugadores.Servicios`. Para ver que todo sigue compilando:

```bash
cd proyecto/backend && dotnet build ApuestasDeportivas.slnx
```

La solución incluye los cuatro, también `Apuestas.Simulador`.

**Versión y CHANGELOG.** La versión la calcula `proyecto/fases/version.sh` desde el último tag
`vX.Y.Z` y lo que haya en **Unreleased** de [`CHANGELOG.md`](CHANGELOG.md). En una interfaz
pública, quitar una operación o cambiarle la firma es un `**BREAKING**`; añadir una, un
`Added`.

```bash
sh ../../../fases/version.sh comprobar   # que el CHANGELOG tiene el formato esperado
sh ../../../fases/version.sh calcular    # la versión que saldría ahora
```

## Lo que todavía no hay

- **No todo lo que sabe el dominio.** `Jugador` tiene `RechazarDocumento`, `Bloquear`,
  `Desbloquear`, `Retirar` y `CambiarEmail`; el servicio no ofrece ninguna de las cinco.
- **Nada para consultar movimientos** ni listar jugadores: solo se llega a un jugador por
  su id o por su correo.
- **Ninguna garantía de que el correo sea único.** `Registrar` no dice qué pasa si ya hay
  un jugador con ese correo, y no hay excepción para ello.
- **Pruebas propias.** `.gitlab/pruebas.sh unitarias` falla cuando hay código en `src/` y
  ningún proyecto `tests/*.Pruebas`: tal como está, el pipeline de GitLab del componente
  no pasaría esa etapa.
