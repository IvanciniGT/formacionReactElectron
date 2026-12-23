# Apuestas.ServiciosApi

Lo que el microservicio de apuestas sabe hacer, **sin decir cómo**: las interfaces de sus
servicios (catálogo, operación y boletos), los modelos que entran y salen de ellos, sus
errores, y los puertos por los que piden a otros lo que no saben hacer.

- Paquete NuGet: `Apuestas.ServiciosApi`.
- Espacio de nombres: `Apuestas.Servicios`. **No** hay ningún `Apuestas.ServiciosApi` en
  el código: el paquete se llama distinto que su espacio de nombres, que comparte con la
  implementación, [`Apuestas.Servicios`](../Servicios/README.md).

## Lo que no es

- **No hace nada.** Solo hay interfaces, registros, un enumerado y excepciones. La
  implementación está en `Apuestas.Servicios`, y no hay nada que registrar en el
  contenedor desde aquí.
- **No es el API HTTP.** Aquí no hay rutas ni status: eso es
  [`Apuestas.RestApi`](../RestApi/README.md). Un servicio lanza
  `EventoNoEncontradoException`; que eso sea un 404 lo decide
  [`Apuestas.Rest`](../Rest/README.md).
- **No sabe de bases de datos.** Lo que se pide a la persistencia está en
  [`Apuestas.RepositoriosApi`](../RepositoriosApi/README.md), y este componente ni lo
  referencia.

## Dónde encaja

```mermaid
flowchart TD
    Rest["Apuestas.Rest"] --> Api["Apuestas.ServiciosApi"]
    Servicios["Apuestas.Servicios<br/>(la implementación)"] --> Api
    Servidor["Apuestas.Servidor"] --> Api
    Simulador["Apuestas.Simulador"] --> Api
    Api --> Dominio["Apuestas.Dominio"]
    Dominio -.-> Invariantes["Apuestas.Invariantes<br/>(CanalDeVenta)"]
```

Su única referencia en el `.csproj` es `Apuestas.Dominio`. `Apuestas.Invariantes` llega a
través de él, y de ahí sale el `CanalDeVenta` de `NuevoBoleto`.

Lo usan cuatro, cada uno para una cosa:

| Quién | Para qué |
|---|---|
| `Apuestas.Rest` | Llama a `IServicioCatalogo` e `IServicioBoletos`, traduce sus excepciones e implementa `INotificadorDeCambios` con el hub. |
| `Apuestas.Servicios` | Implementa las tres interfaces de servicio. |
| `Apuestas.Servidor` | Implementa `ICobradorDeApuestas` con el servicio de jugadores. |
| `Apuestas.Simulador` | Llama a los tres servicios, como harían un operador y unos jugadores. |

## Lo que ofrece

### Servicios

**`IServicioCatalogo`**: lo que un jugador puede ver del catálogo. Solo lectura. Cada
método es una de las operaciones del contrato del catálogo.

| Método | Devuelve | Lanza |
|---|---|---|
| `ListarTipos()` | `IReadOnlyList<TipoEvento>` | — |
| `ListarEventos(FiltroEventos filtro)` | `PaginaEventos` | `ParametroNoValidoException` si la página o el tamaño no valen |
| `ObtenerEvento(Guid eventoId)` | `DetalleEvento` | `EventoNoEncontradoException` |
| `ListarMercados(Guid eventoId, string grupo)` | `MercadosDeGrupo` | `EventoNoEncontradoException` |
| `ObtenerCambios(Guid eventoId, IReadOnlyCollection<Guid>? mercados, string? desde)` | `CambiosDeCuotas` | `EventoNoEncontradoException`; `ParametroNoValidoException` si `desde` no es una marca |

En `ObtenerCambios`: sin `desde`, el estado actual de todo lo pedido; con `desde`, solo lo
que ha cambiado después de esa marca. Sin `mercados`, todos los del evento.

**`IServicioOperacion`**: lo que hace el operador sobre el catálogo vivo. Cada cambio se
guarda, se apunta con su marca y se anuncia a quien esté mirando el evento. Todavía no
tiene API propio: lo usa el simulador.

| Método | Lanza |
|---|---|
| `CambiarCuota(Guid seleccionId, decimal cuota)` | `SeleccionNoEncontradaException` |
| `SuspenderMercado(Guid mercadoId)` | `MercadoNoEncontradoException` |
| `ReabrirMercado(Guid mercadoId)` | `MercadoNoEncontradoException` |

**`IServicioBoletos`**: las apuestas de un jugador.

| Método | Devuelve | Lanza |
|---|---|---|
| `Formalizar(Guid jugadorId, NuevoBoleto datos)` | `Boleto` | `SeleccionNoEncontradaException`; `CobroRechazadoException`; y las del dominio, que son `InvalidOperationException`: cuota cambiada, mercado que no admite apuestas, todas las selecciones de un mercado, selección repetida |
| `ListarDeJugador(Guid jugadorId)` | `IReadOnlyList<Boleto>`, el último el primero | — |

`Formalizar` comprueba contra el catálogo de ahora que todo se puede apostar y a la cuota
que el jugador vio, le cobra y guarda el boleto. Si no llega a guardarlo, le devuelve lo
cobrado.

Todos los métodos son `Task` y acaban con un `CancellationToken cancelacion = default`.

### Modelos (`Modelos.cs`)

| Registro | Qué es |
|---|---|
| `FiltroEventos(TipoId, Estado, Desde, Hasta, Pagina = 1, Tamano = 20)` | Qué eventos se piden. `Desde` incluido, `Hasta` excluido. Sin ellos, de 30 días antes a 30 días después de ahora. |
| `PaginaEventos(Eventos, Pagina, Tamano, Total, Marca, Instante)` | Una página de eventos. |
| `GrupoDeEvento(Clave, Nombre, NumeroMercados)` | Un grupo de mercados de un evento, con cuántos tiene. |
| `DetalleEvento(Evento, Grupos, Marca, Instante)` | El evento trae solo su mercado principal; los demás se piden por grupo. |
| `MercadosDeGrupo(Mercados, Marca, Instante)` | Los mercados de un grupo. |
| `CuotaDeSeleccion(MercadoId, Seleccion)` | Una selección cuya cuota hay que poner al día. |
| `CambiosDeCuotas(Marca, Instante, Cuotas, Mercados)` | Las selecciones y los mercados que hay que poner al día, **como están ahora**. |
| `NuevoBoleto(Importe, Lineas, canalDeVenta)` | Lo que trae el jugador para formalizar. |
| `LineaNueva(SeleccionId, Cuota)` | A qué apuesta, y la cuota que vio. |

Todas las respuestas del catálogo llevan la **marca** (hasta qué cambio están al día, un
texto opaco para quien lo recibe) y el **instante** (la hora del servidor al darlas).

`Evento`, `Mercado`, `Seleccion`, `TipoEvento` y `Boleto` son los del
[dominio](../Dominio/README.md): los servicios no tienen copias propias.

### El canal de venta

`NuevoBoleto.canalDeVenta` es el `CanalDeVenta` **interno**, el de
`Apuestas.Invariantes.Enumerados`: `Mobile`, `Web` y `NO_INFORMADO`. Aquí es obligatorio y
no admite `null`: quien llama tiene que decir uno, aunque sea `NO_INFORMADO`.

No es el del contrato HTTP. Ese es otro enumerado, también llamado `CanalDeVenta`, en
`Apuestas.Rest.Modelos`, con solo `Mobile` y `Web`. `Apuestas.Rest` convierte de uno a
otro; los servicios no conocen el del contrato.

### Errores (`Errores.cs`)

Solo los propios de los servicios. Que una selección o un mercado no exista, o que algo no
se pueda apostar, son errores del dominio (`Apuestas.Dominio.Excepciones`) y los servicios
los dejan pasar tal cual.

| Excepción | Propiedades | Cuándo |
|---|---|---|
| `EventoNoEncontradoException` | `EventoId` | No hay ningún evento visible con ese id. |
| `ParametroNoValidoException` | `Parametro` | Lo que pide quien llama no vale. El mensaje dice por qué. |
| `CobroRechazadoException` | `Motivo` | Al jugador no se le puede cobrar. |

`MotivoRechazoDeCobro` tiene tres valores: `SaldoInsuficiente`, `JugadorNoPuedeApostar` y
`JugadorNoEncontrado`.

### Puertos (`Puertos.cs`)

Lo que los servicios necesitan de fuera y no saben cómo se hace. Lo pone quien monta la
aplicación.

| Interfaz | Métodos | Quién la implementa hoy |
|---|---|---|
| `INotificadorDeCambios` | `Notificar(Guid eventoId, CambiosDeCuotas cambios)` | `NotificadorPorHub`, en `Apuestas.Rest` |
| `ICobradorDeApuestas` | `Cobrar(Guid jugadorId, decimal importe)`, que lanza `CobroRechazadoException`; `Devolver(Guid jugadorId, decimal importe)` | `CobradorPorServicioDeJugadores`, en `Apuestas.Servidor` |

## Cómo está hecho

| Fichero | Qué hay |
|---|---|
| `IServicioCatalogo.cs`, `IServicioOperacion.cs`, `IServicioBoletos.cs` | Una interfaz por fichero. |
| `Modelos.cs` | Los registros. |
| `Errores.cs` | Las excepciones y `MotivoRechazoDeCobro`. |
| `Puertos.cs` | `INotificadorDeCambios` e `ICobradorDeApuestas`. |

**Interfaces e implementación van en componentes distintos.** Así `Apuestas.Rest` y el
simulador dependen de lo que los servicios hacen y no de cómo: no arrastran los
repositorios, y la implementación se puede cambiar sin tocarlos.

**Los puertos están con las interfaces, no con la implementación.** Quien los implementa
(`Apuestas.Rest`, `Apuestas.Servidor`) no tiene por qué conocer `Apuestas.Servicios`.

**Existe `Devolver` porque la cuenta es de otro servicio.** El dinero del jugador es del
servicio de jugadores: no va en la misma transacción que el boleto. Se cobra, y si el
boleto no llega a guardarse, se devuelve.

**`CobroRechazadoException` lleva un motivo y no la excepción original.** Apuestas no
conoce las excepciones de jugadores, solo sus motivos. Quien conecta los dos servicios
traduce.

**Los modelos de respuesta llevan objetos del dominio dentro.** No hay una tercera familia
de modelos entre el dominio y los DTO de `Apuestas.RestApi`: lo que hay son envoltorios
(`PaginaEventos`, `DetalleEvento`…) que añaden la marca y el instante.

**La marca es un `string`.** Para quien la recibe es opaca: solo sirve para devolverla.
Que por dentro sea un contador lo sabe la implementación.

## Pruebas

**No tiene pruebas propias**: no hay carpeta `tests/`, y aquí no hay código que ejecutar
más allá de los constructores de las excepciones. Lo ejercitan las pruebas de sistema del
servidor ([`Apuestas.Servidor.Pruebas.Sistema`](../Servidor/README.md#pruebas)), cuyas dos
características llevan la etiqueta `@Apuestas.ServiciosApi`. En Docker, desde `proyecto/`:

```bash
backend/fases/probar-sistema.sh --tag=@Apuestas.ServiciosApi
```

## Trabajar con él

```bash
# Todo el backend, desde proyecto/backend
dotnet build ApuestasDeportivas.slnx

# Solo este componente, desde su carpeta
dotnet build Apuestas.ServiciosApi.slnx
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

Cambiar la firma de un método o de un registro de aquí rompe a los cuatro componentes que
lo usan: va en `Changed` con `**BREAKING**`.

## Lo que todavía no hay

- **Pruebas propias.** `.gitlab/pruebas.sh unitarias` falla cuando hay código en `src/` y
  ningún proyecto `tests/*.Pruebas`: el pipeline y el hook `pre-push` de este componente
  no pasarían tal como está.
- **`canalDeVenta` empieza por minúscula** en `NuevoBoleto`, al revés que `Importe` y
  `Lineas`.
- **`Formalizar` no documenta `ObjetoInvalidoException`**, que es lo que lanza el dominio
  cuando el boleto no cumple sus invariantes (sin líneas, importe cero).
- **Un API para el operador.** `IServicioOperacion` existe, pero solo lo llama el
  simulador.
- **`JugadorNoEncontrado` no llega a nadie con su nombre.** El motivo existe, pero
  `Apuestas.Rest` lo contesta igual que `JugadorNoPuedeApostar`.
