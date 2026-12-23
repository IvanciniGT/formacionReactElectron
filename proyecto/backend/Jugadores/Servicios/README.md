# Jugadores.Servicios

La implementación del servicio de **jugadores**: los casos de uso que declara
[`Jugadores.ServiciosApi`](../ServiciosApi/README.md), hechos con el dominio y un
repositorio. Registro, documentación y movimientos de la cuenta.

| | |
|---|---|
| Paquete NuGet | `Jugadores.Servicios` |
| Espacio de nombres | `Jugadores.Servicios`; el registro, en `Microsoft.Extensions.DependencyInjection` |
| Solución | `Jugadores.Servicios.slnx` |
| Proyecto | `src/Jugadores.Servicios/Jugadores.Servicios.csproj` (`net10.0`) |

**Qué no es.** No decide nada del negocio: quién puede depositar, cuánto se puede apostar
o qué datos son válidos lo sabe `Jugadores.Dominio`. No sabe de HTTP (eso es
`Jugadores.Rest`) ni de qué base de datos hay debajo (solo conoce la interfaz
`IRepositorioJugadores`). Y no ofrece nada público salvo una línea de registro: la clase
`ServicioJugadores` es `internal`.

## Dónde encaja

```mermaid
flowchart LR
    Servidor["Apuestas.Servidor"] --> Servicios["Jugadores.Servicios"]
    Servicios --> ServiciosApi["Jugadores.ServiciosApi<br/>IServicioJugadores"]
    Servicios --> RepositoriosApi["Jugadores.RepositoriosApi<br/>IRepositorioJugadores"]
    Servicios --> Dominio["Jugadores.Dominio"]
    Servicios --> Validacion["Comun.Validacion<br/>IValidador"]
    Servicios --> DI["Microsoft.Extensions.<br/>DependencyInjection.Abstractions"]
    Postgres["Jugadores.RepositoriosPostgres"] -. "lo pone el servidor" .-> RepositoriosApi
```

- **Depende de** `Jugadores.ServiciosApi` (lo que implementa), `Jugadores.RepositoriosApi`
  (dónde guarda), `Jugadores.Dominio` (quién decide) y `Comun.Validacion` (el `IValidador`
  que el dominio pide como parámetro). De fuera, solo
  `Microsoft.Extensions.DependencyInjection.Abstractions` `10.0.13`, para el registro.
- **No depende de** `Jugadores.RepositoriosPostgres`: el repositorio concreto lo registra
  quien monta la aplicación.
- **Depende de él** `Apuestas.Servidor`, y nadie más. Los demás (`Jugadores.Rest`, el
  simulador, el cobrador de apuestas) usan la interfaz, no esta implementación.

## Lo que ofrece

### El registro

```csharp
servicios.AgregarServiciosDeJugadores();
```

`AgregarServiciosDeJugadores` (clase `RegistroServiciosDeJugadores`) registra
`IServicioJugadores` con `ServicioJugadores`, por petición (`TryAddScoped`). Es lo único
público del componente.

**Necesita, registrados por quien monta la aplicación:**

| Qué | Quién lo pone en `Apuestas.Servidor` |
|---|---|
| `IRepositorioJugadores` | `AgregarRepositoriosPostgresDeJugadores(cadenaDeConexion)` |
| `IValidador` | `AgregarValidacion()` |
| `TimeProvider` | `TryAddSingleton(TimeProvider.System)`, o el reloj de los datos de prueba |

Así queda en `Program.cs`:

```csharp
servicios.TryAddSingleton(TimeProvider.System);
servicios.AgregarValidacion();

servicios.AgregarRepositoriosPostgresDeJugadores(cadenaDeConexion);
servicios.AgregarServiciosDeJugadores();
servicios.AgregarRestDeJugadores();
```

### Qué hace cada operación

| Operación | Método del dominio | Guarda |
|---|---|---|
| `Obtener` | — (lee del repositorio) | No |
| `BuscarPorEmail` | — (lee del repositorio) | No |
| `Registrar` | `Jugador.Registrar` | Sí |
| `SubirDocumento` | `jugador.SubirDocumento` | Sí |
| `ValidarDocumento` | `jugador.ValidarDocumento` | Sí |
| `Depositar` | `jugador.Depositar` | Sí |
| `CobrarApuesta` | `jugador.Apostar` | Sí |
| `DevolverApuesta` | `jugador.DevolverApuesta` | Sí |

### Errores

El servicio solo lanza uno propio: `JugadorNoEncontradoException`, cuando el repositorio
devuelve `null` para un id. Todo lo demás es del dominio y pasa sin tocar:

| Excepción | Cuándo |
|---|---|
| `JugadorNoEncontradoException` | Cualquier operación con un `jugadorId` que no existe |
| `ObjetoInvalidoException` | `Registrar` con datos no válidos; un importe o una referencia que no vale |
| `TransicionNoPermitidaException` | `Depositar` o `CobrarApuesta` a un jugador que no está `Activo`; `SubirDocumento` a uno `Bloqueado`; `ValidarDocumento` sobre un documento ya revisado |
| `SaldoInsuficienteException` | `CobrarApuesta` por más del saldo |
| `DocumentoNoEncontradoException` | `ValidarDocumento` con un documento que no es de ese jugador |

Si una operación lanza, **no se guarda nada**: la excepción sale antes de llegar a
`Guardar`.

`DevolverApuesta` no exige ningún estado: el dominio la permite aunque al jugador lo hayan
bloqueado entre el cobro y la devolución, porque el dinero es suyo.

## Cómo está hecho

| Fichero | Qué tiene |
|---|---|
| `ServicioJugadores.cs` | La implementación de `IServicioJugadores` |
| `RegistroServicios.cs` | `AgregarServiciosDeJugadores` |

`ServicioJugadores` recibe por constructor tres cosas: `IRepositorioJugadores`,
`IValidador` y `TimeProvider`.

Las decisiones:

- **Traer, pedir el cambio, guardar.** Casi todas las operaciones son la misma secuencia,
  y está escrita una vez, en el método privado `Cambiar`:

  ```csharp
  private async Task Cambiar(Guid jugadorId, Action<Jugador> cambio, CancellationToken cancelacion)
  {
      var jugador = await Obtener(jugadorId, cancelacion);
      cambio(jugador);
      await jugadores.Guardar(jugador, cancelacion);
  }
  ```

  El servicio no pregunta si el cambio se puede hacer: se lo pide al agregado, que es
  quien lo sabe, y si no se puede el agregado lanza.
- **El servicio le pasa al dominio lo que el dominio no puede tener inyectado.** `Jugador`
  se crea con `new`, no lo crea el contenedor, así que el `IValidador` y el `TimeProvider`
  le llegan como parámetros en cada llamada. Quien los tiene inyectados es este servicio.
- **El reloj es un `TimeProvider`**, no `DateTime.Now`: las fechas de los documentos y de
  los movimientos salen de él, y con los datos de prueba el servidor pone el suyo
  (`RelojDeLosDatos`, de `Apuestas.DatosDePrueba`).
- **`SubirDocumento` no usa `Cambiar`** porque tiene que devolver el id del documento que
  crea el agregado.
- **La clase es `internal sealed`.** Fuera del componente solo existe la interfaz; no se
  puede hacer `new ServicioJugadores(...)` desde otro ensamblado.
- **`TryAddScoped`, no `AddScoped`.** Si quien monta la aplicación ya registró otro
  `IServicioJugadores`, este no lo pisa. Y por petición, que es la vida del `DbContext`
  del repositorio que usa.
- **El registro va en el espacio de nombres `Microsoft.Extensions.DependencyInjection`**:
  quien configura el host lo tiene a mano.

### El cobro de una apuesta, de punta a punta

```mermaid
sequenceDiagram
    participant B as ServicioBoletos (Apuestas.Servicios)
    participant C as CobradorPorServicioDeJugadores (Apuestas.Servidor)
    participant S as ServicioJugadores
    participant J as Jugador (dominio)
    participant R as IRepositorioJugadores
    B->>C: Cobrar(jugadorId, importe)
    C->>S: CobrarApuesta(jugadorId, importe)
    S->>R: Obtener(jugadorId)
    S->>J: Apostar(importe, reloj, validador)
    S->>R: Guardar(jugador)
    Note over B: guarda el boleto, y si falla…
    B->>C: Devolver(jugadorId, importe)
    C->>S: DevolverApuesta(jugadorId, importe)
```

El cobro y el boleto no van en la misma transacción: la cuenta es de jugadores y el boleto
de apuestas. `ServicioBoletos` cobra primero y, si el boleto no llega a guardarse,
devuelve.

## Pruebas

**No tiene pruebas propias**: no hay carpeta `tests/`.

Lo ejercitan las pruebas de sistema del servidor. `Boletos.feature`
(`backend/Apuestas/Servidor/tests/Apuestas.Servidor.Pruebas.Sistema/Caracteristicas/`)
lleva la etiqueta `@Jugadores.Servicios`. De este servicio recorren:

| Escenario | Qué pasa por aquí |
|---|---|
| «Una sola selección», la combinada, los del canal de venta | `CobrarApuesta`, y `Obtener` al leer el saldo |
| «No se puede apostar más de lo que hay en la cuenta» | `CobrarApuesta` lanza `SaldoInsuficienteException`; el saldo no cambia |
| Los que acaban en `409`, `422` o `400` por otro motivo | `Obtener`, para comprobar que «el saldo del jugador no cambia» |

```bash
# Desde la raíz del repositorio:
proyecto/backend/fases/probar-sistema.sh --tag=@Jugadores.Servicios
```

`Registrar`, `SubirDocumento`, `ValidarDocumento`, `Depositar`, `BuscarPorEmail` y
`DevolverApuesta` no los recorre ningún escenario: las pruebas de sistema se pasan con el
simulador parado, y el jugador de prueba lo carga `Apuestas.DatosDePrueba` directamente
por el repositorio.

Con `probar-unitarias.sh` y `probar-integracion.sh` y esta etiqueta no se lanza nada
(«nada que pasar»). En la máquina, `dotnet test` en esta carpeta compila pero no pasa
ninguna prueba: la solución solo tiene el proyecto de `src/`.

## Trabajar con él

```bash
# En esta carpeta:
dotnet build
```

**Referencias locales frente a CI.** Las cuatro dependencias propias están declaradas dos
veces en el `.csproj`: como `ProjectReference`, si `UsarFuentesLocales` vale `true` y el
proyecto existe en el disco, y como `PackageReference` a una versión exacta en cualquier
otro caso:

| Paquete | Versión fija |
|---|---|
| `Jugadores.ServiciosApi` | `[0.1.0-desa.1]` |
| `Jugadores.RepositoriosApi` | `[0.1.0-desa.1]` |
| `Jugadores.Dominio` | `[0.1.0-desa.1]` |
| `Comun.Validacion` | `[1.0.0-desa.1]` |

`Directory.Build.props` pone `UsarFuentesLocales=true` cuando no está definida la variable
`CI`. Para compilar como el CI:

```bash
dotnet build -p:UsarFuentesLocales=false
```

Eso necesita credenciales del registro NuGet de GitLab (origen `gitlab-apuestas` de
`nuget.config`). Cómo ponerlas, en
[el README de Jugadores.Dominio](../Dominio/README.md#restaurar-en-local).

**Versión y CHANGELOG.** La versión la calcula `proyecto/fases/version.sh` desde el último tag
`vX.Y.Z` y lo que haya en **Unreleased** de [`CHANGELOG.md`](CHANGELOG.md). Cada cambio se
anota allí en el mismo commit que lo introduce.

```bash
sh ../../../fases/version.sh comprobar   # que el CHANGELOG tiene el formato esperado
sh ../../../fases/version.sh calcular    # la versión que saldría ahora
```

## Lo que todavía no hay

- **Pruebas unitarias.** Es el componente donde más falta hacen: con un repositorio en
  memoria se probaría cada caso de uso sin base de datos. Además, `.gitlab/pruebas.sh
  unitarias` falla cuando hay código en `src/` y ningún proyecto `tests/*.Pruebas`: tal
  como está, el pipeline de GitLab del componente no pasaría esa etapa.
- **`Registrar` no comprueba si el correo ya existe.** Dos registros con el mismo correo
  dan dos jugadores; el simulador lo evita preguntando antes con `BuscarPorEmail`.
- **Dos cambios a la vez sobre el mismo jugador.** El servicio lee, cambia y guarda sin
  llevar de la lectura al guardado ninguna versión de lo leído. Qué protección hay y hasta
  dónde llega, en
  [`Jugadores.RepositoriosPostgres`](../RepositoriosPostgres/README.md#lo-que-todavía-no-hay).
- **Cobro idempotente.** `CobrarApuesta` no recibe ninguna referencia del boleto: si quien
  llama reintenta, cobra dos veces.
- **Lo que el dominio sabe y aquí no se ofrece**: rechazar un documento, bloquear,
  desbloquear, retirar y cambiar el correo.
