using Apuestas.Invariantes.Enumerados;
using Apuestas.Dominio;
using Apuestas.Servicios;
using Jugadores.Dominio;
using Jugadores.Servicios;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Apuestas.Simulador;

// Hace lo que harían un operador y unos cuantos jugadores, a través de los mismos servicios
// que usarían ellos: nada de tocar la base de datos por detrás. Así lo que provoca recorre
// el mismo camino que lo de verdad: se valida, se guarda, se apunta con su marca y se
// anuncia por el hub.
internal sealed class SimuladorDeActividad(
    IServiceScopeFactory ambitos, IOptions<OpcionesDelSimulador> opciones, ILogger<SimuladorDeActividad> registro) : BackgroundService
{
    // Lo que puede moverse una cuota de una vez, hacia arriba o hacia abajo.
    private const double VariacionMaxima = 0.06;
    private static readonly decimal[] Importes = [1m, 2m, 5m, 10m, 20m];
    private const string LetrasDeControl = "TRWAGMYFPDXBNJZSQVHLCKE";

    private readonly Random azar = Random.Shared;

    protected override async Task ExecuteAsync(CancellationToken parada)
    {
        try
        {
            var jugadores = await CrearJugadores(parada);
            await Task.WhenAll(
                Repetir(opciones.Value.CuotasCadaMs, MoverElCatalogo, parada),
                Repetir(opciones.Value.ApuestasCadaMs, servicios => Apostar(servicios, jugadores, parada), parada));
        }
        catch (OperationCanceledException)
        {
            // El servidor se para.
        }
    }

    // Una vuelta falla y la siguiente sigue: un simulador que se muere al primer tropiezo
    // deja el servidor sin vida sin que nadie se entere.
    private async Task Repetir(int cadaMs, Func<IServiceProvider, Task> vuelta, CancellationToken parada)
    {
        using var reloj = new PeriodicTimer(TimeSpan.FromMilliseconds(cadaMs));
        while (await reloj.WaitForNextTickAsync(parada))
        {
            try
            {
                await using var ambito = ambitos.CreateAsyncScope();
                await vuelta(ambito.ServiceProvider);
            }
            catch (Exception error) when (error is not OperationCanceledException)
            {
                registro.LogWarning(error, "El simulador ha tropezado; sigue en la próxima vuelta.");
            }
        }
    }

    // De vez en cuando suspende un mercado o reabre uno suspendido; lo normal, mueve una cuota.
    private async Task MoverElCatalogo(IServiceProvider servicios)
    {
        var operacion = servicios.GetRequiredService<IServicioOperacion>();
        var evento = await UnEventoApostable(servicios);
        if (evento is null) return;

        var suspendido = Uno(evento.Mercados.Where(m => m.Estado == EstadoMercado.Suspendido));
        if (suspendido is not null && azar.Next(3) == 0)
        {
            await operacion.ReabrirMercado(suspendido.Id);
            return;
        }

        var abierto = Uno(evento.Mercados.Where(m => m.Estado == EstadoMercado.Abierto));
        if (abierto is null) return;
        // El principal no se suspende: es el que se ve en la lista, y la dejaría apagada.
        if (!abierto.Principal && azar.Next(20) == 0)
        {
            await operacion.SuspenderMercado(abierto.Id);
            return;
        }

        var seleccion = Uno(abierto.Selecciones)!;
        var nueva = Math.Max(1.01m, Math.Round(seleccion.Cuota * (decimal)(1 + (azar.NextDouble() * 2 - 1) * VariacionMaxima), 2));
        if (nueva != seleccion.Cuota)
            await operacion.CambiarCuota(seleccion.Id, nueva);
    }

    // Un boleto de una a tres selecciones, cada una de un partido distinto.
    private async Task Apostar(IServiceProvider servicios, IReadOnlyList<Guid> jugadores, CancellationToken parada)
    {
        if (jugadores.Count == 0) return;
        var lineas = new List<LineaNueva>();
        var vistos = new HashSet<Guid>();
        for (var i = azar.Next(1, 4); i > 0; i--)
        {
            var evento = await UnEventoApostable(servicios);
            if (evento is null || !vistos.Add(evento.Id)) continue;
            var seleccion = Uno(evento.Mercados.Where(m => m.AdmiteApuestas).SelectMany(m => m.Selecciones.Take(1)));
            if (seleccion is not null) lineas.Add(new LineaNueva(seleccion.Id, seleccion.Cuota));
        }
        if (lineas.Count == 0) return;

        var jugador = jugadores[azar.Next(jugadores.Count)];
        try
        {
            var boleto = await servicios.GetRequiredService<IServicioBoletos>()
                .Formalizar(jugador, new NuevoBoleto(Importes[azar.Next(Importes.Length)], lineas, CanalDeVenta.Web), parada);
            registro.LogDebug("El simulador ha apostado {Total} en {Lineas} selecciones.", boleto.TotalApostado, boleto.Lineas.Count);
        }
        catch (Exception error) when (error is InvalidOperationException or CobroRechazadoException)
        {
            // Lo normal entre jugadores de verdad: la cuota se movió, el mercado se
            // suspendió, ya había apostado a las demás… No se apuesta, y ya.
            registro.LogDebug("El simulador no ha podido apostar: {Motivo}", error.Message);
        }
    }

    private async Task<Evento?> UnEventoApostable(IServiceProvider servicios)
    {
        var catalogo = servicios.GetRequiredService<IServicioCatalogo>();
        var eventos = (await catalogo.ListarEventos(new FiltroEventos(Tamano: 100))).Eventos.Where(e => e.AdmiteApuestas).ToList();
        if (eventos.Count == 0) return null;
        // La lista trae solo el mercado principal: el evento entero, con todos, aparte.
        return (await catalogo.ObtenerEvento(eventos[azar.Next(eventos.Count)].Id)).Evento;
    }

    // Los jugadores del simulador, por el mismo camino que uno de verdad: se registran, suben
    // su documento, se les valida y depositan. Siempre los mismos: se les reconoce por el
    // correo, porque si no cada arranque dejaba otros tantos jugadores en la base de datos.
    private async Task<IReadOnlyList<Guid>> CrearJugadores(CancellationToken parada)
    {
        await using var ambito = ambitos.CreateAsyncScope();
        var servicio = ambito.ServiceProvider.GetRequiredService<IServicioJugadores>();
        var ids = new List<Guid>();
        for (var n = 1; n <= opciones.Value.Jugadores; n++)
        {
            var email = $"simulado-{n}@ejemplo.es";
            var conocido = await servicio.BuscarPorEmail(email, parada);
            if (conocido is not null)
            {
                ids.Add(conocido.Id);
                continue;
            }

            var numero = 10_000_000 + n;
            var jugador = await servicio.Registrar(
                new DatosDeRegistro(
                    "Simulado", "Jugador De Prueba", email, $"{numero}{LetrasDeControl[numero % 23]}",
                    new DateOnly(1990, 1, 1)),
                parada);
            var documento = await servicio.SubirDocumento(jugador.Id, TipoDocumento.Identidad, "simulador/dni.pdf", parada);
            await servicio.ValidarDocumento(jugador.Id, documento, parada);
            await servicio.Depositar(jugador.Id, 100_000m, parada);
            ids.Add(jugador.Id);
        }
        registro.LogInformation("Simulador en marcha, con {Jugadores} jugadores.", ids.Count);
        return ids;
    }

    private T? Uno<T>(IEnumerable<T> candidatos) where T : class
    {
        var lista = candidatos.ToList();
        return lista.Count == 0 ? null : lista[azar.Next(lista.Count)];
    }
}
