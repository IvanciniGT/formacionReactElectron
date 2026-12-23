# Apuestas.Servicios

La implementación de los servicios del microservicio de apuestas: el catálogo que ve el
jugador, la operación sobre él y los boletos. Es donde se **orquesta**: se lee del
repositorio, se le pide al dominio que decida, se guarda y se avisa.

- Paquete NuGet: `Apuestas.Servicios`.
- Espacio de nombres: `Apuestas.Servicios`, el mismo que el de las interfaces que
  implementa ([`Apuestas.ServiciosApi`](../ServiciosApi/README.md)). El registro en el
  contenedor (`RegistroServiciosDeApuestas`) está en
  `Microsoft.Extensions.DependencyInjection`.

## Lo que no es

- **No tiene las reglas.** Qué boleto es válido, cuándo una cuota ha cambiado o cuándo un
  mercado se puede suspender lo decide el [dominio](../Dominio/README.md)
  (`Boleto.Formalizar`, `Evento.CambiarCuota`, `Evento.SuspenderMercado`…). Aquí se le
  llama.
- **No se ve desde fuera.** Las tres clases son `internal`. Lo único público es
  `AgregarServiciosDeApuestas`. Quien usa los servicios depende de `Apuestas.ServiciosApi`.
- **No sabe de HTTP ni de PostgreSQL.** No referencia ASP.NET ni Entity Framework: habla
  con [`Apuestas.RepositoriosApi`](../RepositoriosApi/README.md) y con dos puertos.

## Dónde encaja

```mermaid
flowchart TD
    Servidor["Apuestas.Servidor"] --> Servicios["Apuestas.Servicios"]
    Servicios --> ServiciosApi["Apuestas.ServiciosApi<br/>(lo que implementa, y sus puertos)"]
    Servicios --> RepositoriosApi["Apuestas.RepositoriosApi<br/>(IRepositorioCatalogo, IRepositorioBoletos)"]
    Servicios --> Dominio["Apuestas.Dominio"]
    Servicios --> Validacion["Comun.Validacion<br/>(IValidador)"]
    Servicios --> DI["Microsoft.Extensions.<br/>DependencyInjection.Abstractions"]
```

Son las referencias del `.csproj`. El único que referencia este componente es
`Apuestas.Servidor`, y solo para registrarlo.

## Lo que ofrece

### Registro

```csharp
servicios.AgregarServiciosDeApuestas();
```

Registra, con `TryAddScoped`:

| Interfaz | Implementación |
|---|---|
| `IServicioCatalogo` | `ServicioCatalogo` |
| `IServicioOperacion` | `ServicioOperacion` |
| `IServicioBoletos` | `ServicioBoletos` |

**No registra lo que necesitan.** Lo tiene que haber puesto quien monta la aplicación:

| Qué | Quién lo pone en el servidor |
|---|---|
| `IRepositorioCatalogo`, `IRepositorioBoletos` | `AgregarRepositoriosPostgresDeApuestas`, de [`Apuestas.RepositoriosPostgres`](../RepositoriosPostgres/README.md) |
| `IValidador` | `AgregarValidacion`, de [`Comun.Validacion`](../../Comun/Validacion/README.md) |
| `TimeProvider` | `Program.cs` (`TimeProvider.System`), o los datos de prueba, que traen el suyo |
| `INotificadorDeCambios` | `AgregarRestDeApuestas`, de [`Apuestas.Rest`](../Rest/README.md) |
| `ICobradorDeApuestas` | `Program.cs`, con `CobradorPorServicioDeJugadores` |

### `ServicioCatalogo`

Depende de `IRepositorioCatalogo` y `TimeProvider`.

| Método | Qué hace |
|---|---|
| `ListarTipos` | Los tipos que tienen algún evento (`TiposConEventos`). |
| `ListarEventos` | Comprueba la página (1 o más) y el tamaño (entre 1 y 100) y, si no valen, lanza `ParametroNoValidoException`. Sin fechas en el filtro, busca de 30 días antes a 30 días después de ahora. Convierte página y tamaño en `Saltar` y `Tomar`. |
| `ObtenerEvento` | El evento entero, y sus grupos de mercados **en el orden en que aparecen sus mercados**, con cuántos tiene cada uno. El nombre del grupo sale de `Grupos()`; si un grupo no está dado de alta, se usa su clave. |
| `ListarMercados` | Los mercados del evento cuyo `Grupo` es el pedido. Un grupo que no existe da una lista vacía, no un error. |
| `ObtenerCambios` | Sin `desde`: todas las selecciones y todos los mercados pedidos, como están. Con `desde`: lee el registro de cambios posterior a esa marca y devuelve solo las selecciones y los mercados que aparecen en él, **con el valor de ahora**. Si `desde` no es un entero, `ParametroNoValidoException`. |

Si el evento no existe, los tres últimos lanzan `EventoNoEncontradoException`.

Todas las respuestas llevan la marca actual (`MarcaActual()` del repositorio, pasada a
texto) y la hora del reloj inyectado.

### `ServicioOperacion`

Depende de `IRepositorioCatalogo`, `INotificadorDeCambios`, `IValidador` y `TimeProvider`.

| Método | Qué hace |
|---|---|
| `CambiarCuota` | Busca el evento de la selección (`SeleccionNoEncontradaException` si no lo hay), le pide al dominio `evento.CambiarCuota`, guarda con `GuardarCambioDeCuota` y anuncia la selección. |
| `SuspenderMercado`, `ReabrirMercado` | Buscan el evento del mercado (`MercadoNoEncontradoException` si no lo hay), le piden al dominio `evento.SuspenderMercado` o `evento.ReabrirMercado`, guardan con `GuardarCambioDeMercado` y anuncian el mercado. |

Cada cambio sigue el mismo orden: **lo decide el dominio, se guarda con su apunte en el
registro, y se anuncia.** No se anuncia nada que no esté guardado. La marca que se anuncia
es la que devuelve el repositorio al guardar.

### `ServicioBoletos`

Depende de `IRepositorioCatalogo`, `IRepositorioBoletos`, `ICobradorDeApuestas`,
`IValidador` y `TimeProvider`.

`Formalizar`, paso a paso:

```mermaid
flowchart TD
    A["Lee del catálogo los eventos<br/>de las selecciones pedidas"] --> B{"¿Están todas?"}
    B -- no --> X1["SeleccionNoEncontradaException"]
    B -- sí --> C["Lee a qué selecciones de esos mercados<br/>apostó ya el jugador"]
    C --> D["Boleto.Formalizar: las reglas"]
    D -- no se puede --> X2["Excepción del dominio.<br/>No se ha tocado nada"]
    D -- se puede --> E["cobrador.Cobrar(TotalApostado)"]
    E -- rechazado --> X3["CobroRechazadoException.<br/>No se guarda"]
    E -- cobrado --> F["boletos.Guardar"]
    F -- falla --> G["cobrador.Devolver, sin token<br/>de cancelación, y relanza"]
    F -- guardado --> H["Devuelve el boleto"]
```

- **El catálogo que se consulta es el de ahora**, no el que vio el jugador. Lo que vio
  viene en cada línea (`LineaNueva.Cuota`), y el dominio lo compara.
- **El canal de venta pasa tal cual** de `NuevoBoleto.canalDeVenta` a `Boleto.Formalizar`.
  El servicio no lo interpreta ni lo valida: es el `CanalDeVenta` interno, de
  `Apuestas.Invariantes.Enumerados`.

`ListarDeJugador` delega en `IRepositorioBoletos.DeJugador`.

## Cómo está hecho

| Fichero | Qué hay |
|---|---|
| `ServicioCatalogo.cs` | Lo que ve el jugador. |
| `ServicioOperacion.cs` | Lo que hace el operador. |
| `ServicioBoletos.cs` | Formalizar y listar. |
| `RegistroServicios.cs` | `AgregarServiciosDeApuestas`. |

**Se cobra primero y se guarda después.** La cuenta del jugador es de otro servicio y no
entra en la transacción del boleto. Si se guardara primero y el cobro fallara, quedaría un
boleto sin pagar. Al revés, lo peor que puede pasar es tener que devolver.

**La devolución no se cancela.** `Devolver` se llama con `CancellationToken.None`: aunque
quien llamaba se haya ido, el dinero vuelve.

**Las reglas van antes de tocar nada.** `Boleto.Formalizar` lanza si algo no se puede, y
en ese punto ni se ha cobrado ni se ha guardado.

**El registro dice qué cambió; el valor que se da es el de ahora.** `ObtenerCambios` no
reconstruye la historia: mira qué selecciones y qué mercados aparecen en el registro
desde la marca y devuelve su estado actual. Por eso no importa contar el mismo cambio dos
veces.

**La marca es opaca hacia fuera.** Por dentro es un `long`; el servicio la pasa a texto
con cultura invariante, y al recibirla la lee con `NumberStyles.None`: ni signos ni
espacios.

**El servicio vuelve a comprobar la página y el tamaño**, aunque el controlador ya lo
hace. No todo el que llama viene por HTTP: el simulador llama directamente.

**El reloj se inyecta.** Los servicios no llaman a `DateTime.UtcNow`: usan el
`TimeProvider` del host. Con los datos de prueba, ese reloj está en 2030.

**`TryAddScoped` y no `AddScoped`.** Si quien monta la aplicación ha registrado antes otra
implementación, esa se respeta.

## Pruebas

**No tiene pruebas propias**: no hay carpeta `tests/`. Lo ejercitan las pruebas de sistema
del servidor ([`Apuestas.Servidor.Pruebas.Sistema`](../Servidor/README.md#pruebas)), cuyas
dos características llevan la etiqueta `@Apuestas.Servicios`. En Docker, desde
`proyecto/`:

```bash
backend/fases/probar-sistema.sh --tag=@Apuestas.Servicios
```

Qué alcanzan esos escenarios y qué no:

| | |
|---|---|
| `ServicioCatalogo` | Listar tipos, listar eventos (con y sin filtro de estado), detalle con sus grupos y mercados de un grupo. **No** `ObtenerCambios`. |
| `ServicioBoletos` | Formalizar (bien, y con casi todos sus errores) y listar. **No** la devolución cuando falla el guardado: no hay forma de provocarla desde fuera. |
| `ServicioOperacion` | **Nada.** Las pruebas de sistema corren con el simulador parado, y nadie más lo llama. |

## Trabajar con él

```bash
# Todo el backend, desde proyecto/backend
dotnet build ApuestasDeportivas.slnx

# Solo este componente, desde su carpeta
dotnet build Apuestas.Servicios.slnx
```

**Referencias en local y en CI.** Cada dependencia propia está dos veces en el `.csproj`:
como `ProjectReference`, si `UsarFuentesLocales` es `true` y el fuente está al lado, y
como `PackageReference` con versión exacta (`Apuestas.ServiciosApi`,
`Apuestas.RepositoriosApi` y `Apuestas.Dominio` en `[0.1.0-desa.1]`; `Comun.Validacion` en
`[1.0.0-desa.1]`) en otro caso. `Directory.Build.props` pone `UsarFuentesLocales` a `true`
salvo que `CI` valga `true`. Para compilar como el CI:
`dotnet build -p:UsarFuentesLocales=false`, con el registro NuGet de GitLab configurado
(ver [Restaurar en local](../Dominio/README.md#restaurar-en-local)).

**Versiones.** Se calculan con `proyecto/fases/version.sh` a partir del último tag y
de **Unreleased** en [`CHANGELOG.md`](CHANGELOG.md). Para ver qué versión saldría:
`sh ../../../fases/version.sh calcular`. Las reglas, en el
[README de `Apuestas.Dominio`](../Dominio/README.md#ramas-versiones-y-publicación).

## Lo que todavía no hay

- **Pruebas unitarias**, y este es el componente donde más se echan en falta: el orden
  cobrar–guardar–devolver de `ServicioBoletos` y el guardar–anunciar de
  `ServicioOperacion` solo se pueden comprobar con dobles de los repositorios y de los
  puertos. `.gitlab/pruebas.sh unitarias` falla cuando hay código en `src/` y ningún
  proyecto `tests/*.Pruebas`: el pipeline y el hook `pre-push` de este componente no
  pasarían tal como está.
- **Qué pasa si falla la devolución.** Si `Devolver` lanza, esa excepción sustituye a la
  del guardado y el jugador se queda cobrado y sin boleto. No hay reintento ni registro.
- **Qué pasa si falla el anuncio.** En `ServicioOperacion`, si `Notificar` lanza, el
  cambio ya está guardado: quien mira el evento no se entera hasta que vuelva a pedir los
  cambios desde su marca.
- **`ListarMercados` no distingue un grupo vacío de uno que no existe.**
