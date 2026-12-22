using System.ComponentModel.DataAnnotations;
using Apuestas.Dominio.Excepciones;
using Apuestas.Invariantes.Anotaciones;
using Comun.Invariantes.Anotaciones;
using Comun.Validacion;
using Apuestas.Invariantes.Enumerados;

namespace Apuestas.Dominio;

// La apuesta de un jugador: unas selecciones, un importe y la cuenta que sale de ellos.
// Formalizado, no cambia: es lo que se apostó.
public sealed class Boleto
{
    private readonly List<LineaBoleto> lineas;

    [Identificador] public Guid Id { get; }
    [Identificador] public Guid JugadorId { get; }
    [Estado<TipoApuesta>] public TipoApuesta Tipo { get; }
    // Lo que se juega en cada apuesta: una en una combinada, una por línea en simples.
    [Monto] public decimal Importe { get; }
    // Solo en una combinada: el producto de las cuotas.
    public decimal? CuotaTotal { get; }
    [Monto] public decimal TotalApostado { get; }
    public CanalDeVenta CanalDeVenta { get; }
    // Lo que se puede ganar. En simples es lo máximo: de dos líneas del mismo mercado solo
    // puede ganar una, así que cuenta la mejor cuota de cada mercado.
    [Monto] public decimal GananciaPosible { get; }
    [FechaHora] public DateTimeOffset FormalizadoEn { get; }
    [MinLength(1, ErrorMessage = MensajesDominio.BoletoSinSelecciones)]
    public IReadOnlyList<LineaBoleto> Lineas => lineas.AsReadOnly();

    private Boleto(
        Guid id, Guid jugadorId, TipoApuesta tipo, decimal importe, decimal? cuotaTotal, decimal totalApostado, decimal gananciaPosible,
        DateTimeOffset formalizadoEn, IEnumerable<LineaBoleto> lineas, CanalDeVenta canalDeVenta)
    {
        Id = id;
        JugadorId = jugadorId;
        Tipo = tipo;
        Importe = importe;
        CuotaTotal = cuotaTotal;
        TotalApostado = totalApostado;
        GananciaPosible = gananciaPosible;
        FormalizadoEn = formalizadoEn;
        this.lineas = [.. lineas];
        CanalDeVenta = canalDeVenta;
    }

    // yaApostadas: las selecciones a las que el jugador apostó antes, de los mercados que
    // toca este boleto. Cuentan para la regla de «nunca todas».
    public static Boleto Formalizar(
        Guid jugadorId, decimal importe, IReadOnlyList<SeleccionElegida> elegidas, IReadOnlyCollection<Guid> yaApostadas,
        TimeProvider reloj, IValidador validador, CanalDeVenta canalDeVenta)
    {
        ExigirQueSePuedeApostar(elegidas, yaApostadas);

        // Combinada si cada selección es de un mercado distinto. Con dos del mismo no se
        // pueden acertar todas: van como apuestas sueltas.
        var porMercado = elegidas.GroupBy(e => e.Mercado.Id).ToList();
        var esCombinada = porMercado.Count == elegidas.Count;
        var cuotaTotal = elegidas.Aggregate(1m, (producto, e) => producto * e.Seleccion.Cuota);
        var boleto = esCombinada
            ? new Boleto(
                Guid.NewGuid(), jugadorId, TipoApuesta.Combinada, importe, AlCentimo(cuotaTotal), importe, AlCentimo(cuotaTotal * importe),
                reloj.GetUtcNow(), elegidas.Select(LineaBoleto.De), canalDeVenta)
            : new Boleto(
                Guid.NewGuid(), jugadorId, TipoApuesta.Simples, importe, null, AlCentimo(importe * elegidas.Count),
                AlCentimo(porMercado.Sum(m => m.Max(e => e.Seleccion.Cuota)) * importe),
                reloj.GetUtcNow(), elegidas.Select(LineaBoleto.De), canalDeVenta);

        validador.ExigirValido(boleto);
        return boleto;
    }

    public static Boleto Reconstruir(
        Guid id, Guid jugadorId, TipoApuesta tipo, decimal importe, decimal? cuotaTotal, decimal totalApostado, decimal gananciaPosible,
        DateTimeOffset formalizadoEn, IEnumerable<LineaBoleto> lineas, CanalDeVenta canalDeVenta) =>
        new(id, jugadorId, tipo, importe, cuotaTotal, totalApostado, gananciaPosible, formalizadoEn, lineas, canalDeVenta);

    // Lo que no dicen las anotaciones, porque depende de cómo está el catálogo ahora.
    private static void ExigirQueSePuedeApostar(IReadOnlyList<SeleccionElegida> elegidas, IReadOnlyCollection<Guid> yaApostadas)
    {
        var repetida = elegidas.GroupBy(e => e.Seleccion.Id).FirstOrDefault(g => g.Count() > 1);
        if (repetida is not null)
            throw new SeleccionRepetidaException(repetida.Key);

        foreach (var elegida in elegidas)
        {
            if (!elegida.Evento.AdmiteApuestas || !elegida.Mercado.AdmiteApuestas)
                throw new MercadoNoAdmiteApuestasException(elegida.Mercado.Id);
            // El jugador apuesta a la cuota que vio: si ya es otra, tiene que volver a verla.
            if (elegida.CuotaVista != elegida.Seleccion.Cuota)
                throw new CuotaCambiadaException(elegida.Seleccion.Id, elegida.CuotaVista, elegida.Seleccion.Cuota);
        }

        // Nunca todas: cubrir todas las selecciones de un mercado no es apostar. Un mercado
        // de una sola selección no tiene «todas las demás».
        foreach (var mercado in elegidas.Select(e => e.Mercado).DistinctBy(m => m.Id))
        {
            var cubiertas = mercado.Selecciones.Count(s => yaApostadas.Contains(s.Id) || elegidas.Any(e => e.Seleccion.Id == s.Id));
            if (mercado.Selecciones.Count > 1 && cubiertas == mercado.Selecciones.Count)
                throw new TodasLasSeleccionesException(mercado.Id);
        }
    }

    // El dinero, al céntimo.
    private static decimal AlCentimo(decimal euros) => Math.Round(euros, 2, MidpointRounding.AwayFromZero);
}
