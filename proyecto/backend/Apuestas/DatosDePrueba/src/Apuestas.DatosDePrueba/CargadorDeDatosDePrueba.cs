using System.Reflection;
using System.Text.Json;
using Apuestas.Dominio;
using Apuestas.Repositorios;
using Comun.Validacion;
using Jugadores.Dominio;
using Jugadores.Repositorios;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Apuestas.DatosDePrueba;

// Al arrancar, si la base de datos está vacía, carga los datos. Si ya tiene algo, no toca
// nada: se puede arrancar las veces que haga falta.
//
// Todo pasa por el dominio y por el validador, como si lo hubiera dado de alta un operador:
// unos datos de prueba que no cumplen las invariantes no entran.
internal sealed class CargadorDeDatosDePrueba(IServiceScopeFactory ambitos, ILogger<CargadorDeDatosDePrueba> registro) : IHostedService
{
    private static readonly JsonSerializerOptions Lectura = new(JsonSerializerDefaults.Web);

    public async Task StartAsync(CancellationToken cancelacion)
    {
        await using var ambito = ambitos.CreateAsyncScope();
        var servicios = ambito.ServiceProvider;
        var validador = servicios.GetRequiredService<IValidador>();

        await CargarCatalogo(servicios.GetRequiredService<IRepositorioCatalogo>(), validador, cancelacion);
        await CargarJugador(servicios.GetRequiredService<IRepositorioJugadores>(), validador, servicios.GetRequiredService<TimeProvider>(), cancelacion);
    }

    public Task StopAsync(CancellationToken cancelacion) => Task.CompletedTask;

    private async Task CargarCatalogo(IRepositorioCatalogo catalogo, IValidador validador, CancellationToken cancelacion)
    {
        if (await catalogo.HayEventos(cancelacion)) return;

        var datos = LeerCatalogo();
        var grupos = datos.Grupos.Select(g => GrupoMercados.Reconstruir(g.Key, g.Value)).ToList();
        var tipos = datos.Tipos.Select(t => TipoEvento.Reconstruir(t.Id, t.Nombre)).ToList();
        var eventos = datos.Eventos.Select(e => AEvento(e, tipos)).ToList();

        // El validador no baja a los hijos: cada cosa se valida por su cuenta.
        foreach (var objeto in grupos.Cast<object>().Concat(tipos).Concat(eventos)
                     .Concat(eventos.SelectMany(e => e.Mercados)).Concat(eventos.SelectMany(e => e.Mercados).SelectMany(m => m.Selecciones)))
            validador.ExigirValido(objeto);

        await catalogo.GuardarGrupos(grupos, cancelacion);
        await catalogo.GuardarTipos(tipos, cancelacion);
        foreach (var evento in eventos)
            await catalogo.GuardarEvento(evento, cancelacion);
        registro.LogInformation("Datos de prueba: cargados {Eventos} eventos.", eventos.Count);
    }

    // Activo, con su documento de identidad validado y un depósito: listo para apostar.
    private async Task CargarJugador(IRepositorioJugadores jugadores, IValidador validador, TimeProvider reloj, CancellationToken cancelacion)
    {
        if (await jugadores.Obtener(Datos.JugadorId, cancelacion) is not null) return;

        var ahora = reloj.GetUtcNow();
        var jugador = Jugador.Reconstruir(
            Datos.JugadorId, "Ana", "Pérez Gómez", "ana@ejemplo.es", "12345678Z", new DateOnly(1990, 5, 1), EstadoJugador.Activo, null,
            [Documento.Reconstruir(Guid.NewGuid(), TipoDocumento.Identidad, "documentos/dni.pdf", ahora, EstadoDocumento.Validado, null)],
            Cuenta.Reconstruir(Datos.SaldoDelJugador, [Movimiento.Reconstruir(TipoMovimiento.Deposito, Datos.SaldoDelJugador, ahora)]));
        validador.ExigirValido(jugador);

        await jugadores.Guardar(jugador, cancelacion);
        registro.LogInformation("Datos de prueba: creado el jugador {Jugador}, con {Saldo} de saldo.", jugador.Id, jugador.Cuenta.Saldo);
    }

    private static Evento AEvento(EventoDeDatos e, List<TipoEvento> tipos) => Evento.Reconstruir(
        e.Id, e.Nombre, e.Comienzo, null, tipos.First(t => t.Id == e.TipoId), Enum.Parse<EstadoEvento>(e.Estado, ignoreCase: true),
        e.Mercados.Select(m => Mercado.Reconstruir(
            m.Id, m.Tipo, m.Grupo, m.Descripcion, Enum.Parse<EstadoMercado>(m.Estado, ignoreCase: true), m.Principal,
            // Recién cargada, la cuota es la inicial y todavía no se ha movido.
            m.Selecciones.Select(s => Seleccion.Reconstruir(
                s.Id, s.Descripcion, s.Cuota, s.Cuota, Tendencia.Igual,
                s.Resultado is null ? null : Enum.Parse<ResultadoSeleccion>(s.Resultado, ignoreCase: true))))));

    private static CatalogoDeDatos LeerCatalogo()
    {
        using var fichero = Assembly.GetExecutingAssembly().GetManifestResourceStream("catalogo.json")
            ?? throw new InvalidOperationException("Faltan los datos de prueba del catálogo.");
        return JsonSerializer.Deserialize<CatalogoDeDatos>(fichero, Lectura)
            ?? throw new InvalidOperationException("Los datos de prueba del catálogo están vacíos.");
    }

    // La forma del fichero de datos del TCK. No es la del contrato: es la mínima para escribirlos a mano.
    private sealed record CatalogoDeDatos(Dictionary<string, string> Grupos, List<TipoDeDatos> Tipos, List<EventoDeDatos> Eventos);
    private sealed record TipoDeDatos(Guid Id, string Nombre);
    private sealed record EventoDeDatos(Guid Id, string Nombre, Guid TipoId, DateTimeOffset Comienzo, string Estado, List<MercadoDeDatos> Mercados);
    private sealed record MercadoDeDatos(Guid Id, string Tipo, string Grupo, string Descripcion, string Estado, bool Principal, List<SeleccionDeDatos> Selecciones);
    private sealed record SeleccionDeDatos(Guid Id, string Descripcion, decimal Cuota, string? Resultado);
}
