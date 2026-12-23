# Apuestas.RepositoriosApi

Lo que los servicios de apuestas le piden a la persistencia, **sin ninguna base de datos
concreta**: las interfaces de los repositorios del catálogo y de los boletos, y los
modelos con que se les pregunta y contestan.

- Paquete NuGet: `Apuestas.RepositoriosApi`.
- Espacio de nombres: `Apuestas.Repositorios`. **No** hay ningún
  `Apuestas.RepositoriosApi` en el código: el paquete se llama distinto que su espacio de
  nombres.

## Lo que no es

- **No guarda nada.** Son dos interfaces, tres registros y un enumerado. Quien guarda es
  [`Apuestas.RepositoriosPostgres`](../RepositoriosPostgres/README.md), o lo que se ponga
  en su lugar.
- **No sabe de Entity Framework, ni de SQL, ni de tablas.** Su única dependencia es
  [`Apuestas.Dominio`](../Dominio/README.md). Aquí no aparece ningún `IQueryable`, ningún
  `DbContext` ni ningún id numérico.
- **No tiene reglas.** Un repositorio guarda lo que le dan y devuelve lo que hay. Que un
  boleto se pueda formalizar o no lo decide el dominio antes de llegar aquí.

## Dónde encaja

```mermaid
flowchart TD
    Servicios["Apuestas.Servicios<br/>(los usa)"] --> Api["Apuestas.RepositoriosApi"]
    Postgres["Apuestas.RepositoriosPostgres<br/>(los implementa)"] --> Api
    Datos["Apuestas.DatosDePrueba<br/>(carga el catálogo)"] --> Api
    Api --> Dominio["Apuestas.Dominio"]
```

Son las referencias de los `.csproj`. Lo que importa del dibujo es que
`Apuestas.Servicios` y `Apuestas.RepositoriosPostgres` **no se conocen**: los dos dependen
de este componente, y es el [servidor](../Servidor/README.md) quien los junta.

## Lo que ofrece

### `IRepositorioCatalogo`

El catálogo guardado: eventos con sus mercados y selecciones, y el registro de lo que va
cambiando.

**Leer**

| Método | Devuelve | Notas |
|---|---|---|
| `TiposConEventos()` | `IReadOnlyList<TipoEvento>` | Solo los tipos que tienen algún evento: son para filtrar la lista. |
| `Grupos()` | `IReadOnlyList<GrupoMercados>` | Todos los grupos de mercados. |
| `BuscarEventos(CriterioEventos criterio)` | `PaginaDeEventos` | Ordenados por comienzo, y **cada uno solo con su mercado principal**: un partido puede tener cientos de mercados, y una lista no los necesita. |
| `ObtenerEvento(Guid eventoId)` | `Evento?` | Con todos sus mercados. `null` si no existe. |
| `EventosDeSelecciones(IReadOnlyCollection<Guid> seleccionIds)` | `IReadOnlyList<Evento>` | Los eventos de esas selecciones, enteros. Las que no existan, simplemente no traen evento. |
| `EventoDeMercado(Guid mercadoId)` | `Evento?` | El evento de ese mercado, entero. `null` si no existe. |
| `ExisteEvento(Guid eventoId)` | `bool` | |
| `HayEventos()` | `bool` | Si el catálogo tiene algo. |

**Dar de alta.** De momento solo lo usa quien carga datos: el operador no está todavía.

| Método | |
|---|---|
| `GuardarGrupos(IEnumerable<GrupoMercados> grupos)` | |
| `GuardarTipos(IEnumerable<TipoEvento> tipos)` | |
| `GuardarEvento(Evento evento)` | Con sus mercados y selecciones. Su tipo tiene que estar ya guardado. |

**Cambiar, y apuntar el cambio**

| Método | Devuelve | Notas |
|---|---|---|
| `GuardarCambioDeCuota(Guid eventoId, Mercado mercado, Seleccion seleccion)` | `long` | Guarda la cuota nueva y la apunta en el registro. |
| `GuardarCambioDeMercado(Guid eventoId, Mercado mercado)` | `long` | Guarda el estado nuevo del mercado y lo apunta. |
| `MarcaActual()` | `long` | La marca del último cambio; `0` si no ha cambiado nada nunca. |
| `CambiosDesde(Guid eventoId, long marca)` | `IReadOnlyList<Cambio>` | Lo que ha cambiado en un evento **después** de una marca. |

Los dos `GuardarCambio…` hacen dos cosas, **las dos o ninguna**: guardar el cambio y
apuntarlo. Devuelven la marca que le toca: el contador de todo el catálogo, que solo
avanza.

### `IRepositorioBoletos`

| Método | Devuelve | Notas |
|---|---|---|
| `Guardar(Boleto boleto)` | — | |
| `DeJugador(Guid jugadorId)` | `IReadOnlyList<Boleto>` | Los de un jugador, el último el primero. |
| `SeleccionesApostadas(Guid jugadorId, IReadOnlyCollection<Guid> mercadoIds)` | `IReadOnlyCollection<Guid>` | A qué selecciones de esos mercados ha apostado ya el jugador. |

`SeleccionesApostadas` existe para una regla del dominio, la de «nunca todas»: no se puede
apostar a todas las selecciones de un mercado, y eso cuenta también lo apostado en boletos
anteriores.

Todos los métodos de las dos interfaces son `Task` y acaban con un
`CancellationToken cancelacion = default`.

### Modelos (`Modelos.cs`)

| Tipo | Qué es |
|---|---|
| `CriterioEventos(TipoId, Estado, Desde, Hasta, Saltar, Tomar)` | Qué eventos se buscan. `Desde` incluido, `Hasta` excluido. Aquí las fechas son obligatorias: los valores por defecto los pone el servicio. |
| `PaginaDeEventos(Eventos, Total)` | Una página, y cuántos hay en total con ese criterio. |
| `TipoCambio` | `Cuota` o `Mercado`. |
| `Cambio(Marca, EventoId, MercadoId, SeleccionId, Tipo)` | Un apunte del registro de cambios. `SeleccionId` es `null` en un cambio de mercado. |

Lo demás que entra y sale (`Evento`, `Mercado`, `Seleccion`, `TipoEvento`, `GrupoMercados`,
`Boleto`) son los modelos del dominio.

### El canal de venta

Aquí no aparece: viaja dentro de `Boleto`, como su propiedad `CanalDeVenta` (el enumerado
de `Apuestas.Invariantes.Enumerados`: `Mobile`, `Web` y `NO_INFORMADO`). La interfaz no
cambió al añadirlo. Lo que sí cambia es lo que tiene que cumplir quien la implemente:
**el boleto que devuelve `DeJugador` trae el mismo canal con que se guardó**, sea cual
sea de los tres.

## Cómo está hecho

| Fichero | Qué hay |
|---|---|
| `IRepositorioCatalogo.cs` | El catálogo y su registro de cambios. |
| `IRepositorioBoletos.cs` | Los boletos. |
| `Modelos.cs` | `CriterioEventos`, `PaginaDeEventos`, `TipoCambio` y `Cambio`. |

**Los repositorios hablan en dominio.** Reciben y devuelven `Evento` y `Boleto`, no filas.
Los identificadores son los `Guid` del dominio; si la base de datos usa otros por dentro,
no salen de ella.

**El registro no guarda el valor.** Un `Cambio` dice qué cambió y con qué marca, no cuánto
valía. El valor que cuenta es el actual, así que da igual cuántas veces se cuente el mismo
cambio.

**La marca es una sola para todo el catálogo**, no una por evento. Con una marca, un
cliente puede preguntar por cualquier evento.

**El cambio y su apunte van juntos por contrato.** Una marca que anuncia un cambio que no
está guardado, o un cambio sin marca, dejaría a quien mira el evento con datos viejos
para siempre. Por eso no hay un `ApuntarCambio` suelto.

**La lista trae solo el mercado principal.** Es una decisión de la interfaz, no un detalle
de la implementación: quien llama a `BuscarEventos` sabe que `evento.Mercados` no está
entero, y que para eso tiene `ObtenerEvento`.

**Cuenta y página van en la misma respuesta.** `PaginaDeEventos` lleva el `Total` para
que el servicio no tenga que preguntar dos veces.

## Pruebas

**No tiene pruebas propias**: no hay carpeta `tests/`, y una interfaz no se puede probar
sola. Lo que se prueba es que una implementación la cumple, y eso está en las pruebas de
integración de `Apuestas.RepositoriosPostgres`, que llevan la etiqueta
`Apuestas.RepositoriosApi` en su `Etiquetas.cs`. En Docker, desde `proyecto/`:

```bash
backend/fases/probar-integracion.sh --tag=@Apuestas.RepositoriosApi
```

También lo ejercitan, de punta a punta, las pruebas de sistema del servidor, cuyas dos
características llevan `@Apuestas.RepositoriosApi`:

```bash
backend/fases/probar-sistema.sh --tag=@Apuestas.RepositoriosApi
```

Esas pruebas de integración están escritas **contra las interfaces**
(`bd.Con<IRepositorioCatalogo>(…)`, `bd.Con<IRepositorioBoletos>(…)`), no contra las
clases de PostgreSQL. Si mañana hay otra implementación, son el punto de partida para
comprobar que hace lo mismo.

## Trabajar con él

```bash
# Todo el backend, desde proyecto/backend
dotnet build ApuestasDeportivas.slnx

# Solo este componente, desde su carpeta
dotnet build Apuestas.RepositoriosApi.slnx
```

**Referencias en local y en CI.** `Apuestas.Dominio` está dos veces en el `.csproj`: como
`ProjectReference`, si `UsarFuentesLocales` es `true` y el fuente está al lado, y como
`PackageReference` con versión exacta (`[0.1.0-desa.1]`) en otro caso.
`Directory.Build.props` pone `UsarFuentesLocales` a `true` salvo que `CI` valga `true`.
Para compilar como el CI: `dotnet build -p:UsarFuentesLocales=false`, con el registro
NuGet de GitLab configurado (ver
[Restaurar en local](../Dominio/README.md#restaurar-en-local)).

**Versiones.** Se calculan con `proyecto/fases/version.sh` a partir del último tag y
de **Unreleased** en [`CHANGELOG.md`](CHANGELOG.md). Para ver qué versión saldría:
`sh ../../../fases/version.sh calcular`. Las reglas, en el
[README de `Apuestas.Dominio`](../Dominio/README.md#ramas-versiones-y-publicación).

Añadir un método a una interfaz de aquí rompe a quien la implementa: va en `Changed` con
`**BREAKING**`.

## Lo que todavía no hay

- **Pruebas propias.** `.gitlab/pruebas.sh unitarias` falla cuando hay código en `src/` y
  ningún proyecto `tests/*.Pruebas`: el pipeline y el hook `pre-push` de este componente
  no pasarían tal como está.
- **Un TCK.** Las pruebas que dicen qué tiene que cumplir un repositorio viven en el
  componente de PostgreSQL. Una segunda implementación tendría que copiarlas.
- **Dar de alta desde el operador.** `GuardarGrupos`, `GuardarTipos` y `GuardarEvento`
  solo los usa el cargador de datos de prueba. No hay modificar ni borrar.
- **`ExisteEvento` no lo llama nadie** fuera de las pruebas de integración.
- **Liquidar.** No hay nada para guardar el resultado de una selección ni para cerrar un
  mercado.
