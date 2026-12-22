using Apuestas.Dominio;

namespace Apuestas.Rest.Modelos;


// Lo que manda el jugador para formalizar: cuánto, y a qué, con la cuota que vio en cada
// selección. El servidor la compara con la vigente: si ya es otra, no formaliza.
public sealed record NuevoBoletoDto(decimal Importe, IReadOnlyList<NuevaLineaDto> Lineas, CanalDeVenta? canalDeVenta = null);

public sealed record NuevaLineaDto(Guid SeleccionId, decimal Cuota);

// cuota: la aceptada, la que valía al formalizar.
public sealed record LineaBoletoDto(Guid SeleccionId, Guid MercadoId, Guid EventoId, string Descripcion, string Evento, decimal Cuota);

public enum CanalDeVenta
{
    Mobile,
    Web
}

// cuotaTotal: solo en una combinada; en simples, null.
public sealed record BoletoDto(
    Guid Id, TipoApuesta Tipo, decimal Importe, decimal? CuotaTotal, decimal TotalApostado, decimal GananciaPosible, DateTime FormalizadoEn,
    IReadOnlyList<LineaBoletoDto> Lineas, CanalDeVenta? canalDeVenta = null);
    // Que estamos generando? MAJOR versión!
    // CanalDeVenta? canalDeVenta=Mobile); // Aquí generamos minor!
    // Canales que vamos a tener: Web, Mobile
    // Puedo dejar null, Web o App. Qué dejo? o lo pongo fijo.. no nullable.

