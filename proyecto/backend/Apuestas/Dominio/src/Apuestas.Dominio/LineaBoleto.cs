using Apuestas.Invariantes.Anotaciones;
using Comun.Invariantes.Anotaciones;

namespace Apuestas.Dominio;

// Una selección apostada. Es una foto de cuando se formalizó: guarda la cuota aceptada y
// cómo se llamaban las cosas, y ya no cambia aunque cambie el catálogo.
public sealed class LineaBoleto
{
    [Identificador] public Guid SeleccionId { get; }
    [Identificador] public Guid MercadoId { get; }
    [Identificador] public Guid EventoId { get; }
    // «Quién gana · Gana el Madrid»: el mercado delante, que «Sí» a secas no dice nada.
    [Descripcion] public string Descripcion { get; }
    [NombreEvento] public string Evento { get; }
    [Cuota] public decimal CuotaAceptada { get; }

    private LineaBoleto(Guid seleccionId, Guid mercadoId, Guid eventoId, string descripcion, string evento, decimal cuotaAceptada)
    {
        SeleccionId = seleccionId;
        MercadoId = mercadoId;
        EventoId = eventoId;
        Descripcion = descripcion;
        Evento = evento;
        CuotaAceptada = cuotaAceptada;
    }

    internal static LineaBoleto De(SeleccionElegida elegida) => new(
        elegida.Seleccion.Id,
        elegida.Mercado.Id,
        elegida.Evento.Id,
        $"{elegida.Mercado.Descripcion} · {elegida.Seleccion.Descripcion}",
        elegida.Evento.Nombre,
        elegida.Seleccion.Cuota);

    public static LineaBoleto Reconstruir(Guid seleccionId, Guid mercadoId, Guid eventoId, string descripcion, string evento, decimal cuotaAceptada) =>
        new(seleccionId, mercadoId, eventoId, descripcion, evento, cuotaAceptada);
}
