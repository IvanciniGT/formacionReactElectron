using Apuestas.Dominio;
using Apuestas.Repositorios;

namespace Apuestas.Repositorios.Postgres.Modelo;

// Las filas, como están guardadas. No son el dominio: son suyas de este componente, y los
// mapeadores pasan de unas a otro. Así el dominio no sabe que existe Entity Framework, y
// la base de datos puede guardar lo que no es del dominio: el id numérico de cada tabla
// (el del dominio es la clave, un Guid) y el orden en que se enseñan las cosas.

internal sealed class TipoEventoBd
{
    public long Id { get; set; }
    public Guid Clave { get; set; }
    public required string Nombre { get; set; }
}

internal sealed class GrupoBd
{
    public long Id { get; set; }
    public required string Clave { get; set; }
    public required string Nombre { get; set; }
}

internal sealed class EventoBd
{
    public long Id { get; set; }
    public Guid Clave { get; set; }
    public required string Nombre { get; set; }
    public DateTimeOffset FechaHora { get; set; }
    public DateTimeOffset? NuevaFechaHora { get; set; }
    public long TipoId { get; set; }
    public TipoEventoBd Tipo { get; set; } = null!;
    public EstadoEvento Estado { get; set; }
    public List<MercadoBd> Mercados { get; set; } = [];
}

internal sealed class MercadoBd
{
    public long Id { get; set; }
    public Guid Clave { get; set; }
    public long EventoId { get; set; }
    public EventoBd Evento { get; set; } = null!;
    public required string Tipo { get; set; }
    public required string Grupo { get; set; }
    public required string Descripcion { get; set; }
    public EstadoMercado Estado { get; set; }
    public bool Principal { get; set; }
    public int Orden { get; set; }
    public List<SeleccionBd> Selecciones { get; set; } = [];
}

internal sealed class SeleccionBd
{
    public long Id { get; set; }
    public Guid Clave { get; set; }
    public long MercadoId { get; set; }
    public MercadoBd Mercado { get; set; } = null!;
    public required string Descripcion { get; set; }
    public decimal Cuota { get; set; }
    public decimal CuotaInicial { get; set; }
    public Tendencia Tendencia { get; set; }
    public ResultadoSeleccion? Resultado { get; set; }
    public int Orden { get; set; }
}

// El registro de cambios. Su id es la marca: lo da la base de datos, y solo crece.
internal sealed class CambioBd
{
    public long Marca { get; set; }
    public Guid EventoClave { get; set; }
    public Guid MercadoClave { get; set; }
    public Guid? SeleccionClave { get; set; }
    public TipoCambio Tipo { get; set; }
}

internal sealed class BoletoBd
{
    public long Id { get; set; }
    public Guid Clave { get; set; }
    public Guid JugadorId { get; set; }
    public TipoApuesta Tipo { get; set; }
    public decimal Importe { get; set; }
    public decimal? CuotaTotal { get; set; }
    public decimal TotalApostado { get; set; }
    public decimal GananciaPosible { get; set; }
    public DateTimeOffset FormalizadoEn { get; set; }
    public List<LineaBoletoBd> Lineas { get; set; } = [];
    public Invariantes.Enumerados.CanalDeVenta CanalDeVenta { get; set; }
}

internal sealed class LineaBoletoBd
{
    public long Id { get; set; }
    public long BoletoId { get; set; }
    public Guid SeleccionId { get; set; }
    public Guid MercadoId { get; set; }
    public Guid EventoId { get; set; }
    public required string Descripcion { get; set; }
    public required string Evento { get; set; }
    public decimal CuotaAceptada { get; set; }
    public int Orden { get; set; }
}
