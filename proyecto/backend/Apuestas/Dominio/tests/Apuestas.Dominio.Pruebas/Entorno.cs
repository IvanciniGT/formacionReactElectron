using System.Globalization;
using Apuestas.Invariantes.Enumerados;
using Comun.Validacion;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Time.Testing;

namespace Apuestas.Dominio.Pruebas;

// Lo que el servicio tendrá inyectado: el validador del contenedor y el reloj del host.
internal static class Entorno
{
    // Fijo y lejos de la fecha real: si coincidiera, algo que usara el reloj del sistema pasaría igual.
    public static readonly DateTimeOffset Ahora = new(2040, 3, 15, 12, 0, 0, TimeSpan.Zero);

    public static readonly FakeTimeProvider Reloj = new(Ahora);

    public static readonly IValidador Validador = new ServiceCollection()
        .AddSingleton<TimeProvider>(Reloj)
        .AgregarValidacion()
        .BuildServiceProvider()
        .GetRequiredService<IValidador>();

    public static readonly Guid JugadorId = new("aaaaaaaa-0000-0000-0000-000000000001");

    public static readonly Guid[] NadaApostado = [];

    // Web y no Mobile: Mobile es el valor por defecto del enumerado, y un boleto que se olvidara
    // de guardar el canal lo daría igual.
    public const CanalDeVenta Canal = CanalDeVenta.Web;

    public static TipoEvento Futbol() => TipoEvento.Reconstruir(Guid.NewGuid(), "Partido de fútbol");

    public static Seleccion UnaSeleccion(string descripcion, decimal cuota) =>
        Seleccion.Reconstruir(Guid.NewGuid(), descripcion, cuota, cuota, Tendencia.Igual, null);

    public static Mercado UnMercado(params Seleccion[] selecciones) => UnMercado(EstadoMercado.Abierto, selecciones);

    public static Mercado UnMercado(EstadoMercado estado, params Seleccion[] selecciones) =>
        Mercado.Reconstruir(Guid.NewGuid(), "1X2", "principales", "Quién gana", estado, false, selecciones);

    public static Evento UnEvento(params Mercado[] mercados) => UnEvento(EstadoEvento.Programado, mercados);

    public static Evento UnEvento(EstadoEvento estado, params Mercado[] mercados) =>
        Evento.Reconstruir(Guid.NewGuid(), "Madrid x Barça", Ahora.AddDays(2), null, Futbol(), estado, mercados);

    // El jugador que elige viendo la cuota que hay ahora mismo: el caso normal.
    public static SeleccionElegida Elegir(Evento evento, Mercado mercado, Seleccion seleccion) =>
        new(evento, mercado, seleccion, seleccion.Cuota);

    public static Boleto Formalizar(decimal importe, params SeleccionElegida[] elegidas) =>
        Boleto.Formalizar(JugadorId, importe, elegidas, NadaApostado, Reloj, Validador, Canal);

    // Los campos que el validador da por malos: para comprobar qué invariante lleva cada propiedad.
    public static IEnumerable<string> CamposConError(object objeto) => Validador.Validar(objeto).Select(e => e.Campo);

    public static decimal Decimal(string valor) => decimal.Parse(valor, CultureInfo.InvariantCulture);
}
