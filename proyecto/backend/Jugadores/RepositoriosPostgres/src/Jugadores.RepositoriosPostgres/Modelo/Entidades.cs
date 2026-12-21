using Jugadores.Dominio;

namespace Jugadores.Repositorios.Postgres.Modelo;

// Las filas, como están guardadas. No son el dominio: los mapeadores pasan de unas a otro.

internal sealed class JugadorBd
{
    public long Id { get; set; }
    public Guid Clave { get; set; }
    public required string Nombre { get; set; }
    public required string Apellidos { get; set; }
    public required string Email { get; set; }
    public required string DocumentoIdentidad { get; set; }
    public DateOnly FechaNacimiento { get; set; }
    public EstadoJugador Estado { get; set; }
    public string? MotivoBloqueo { get; set; }
    // La cuenta no tiene tabla propia: es una por jugador, y su saldo va con él.
    public decimal Saldo { get; set; }
    public List<DocumentoBd> Documentos { get; set; } = [];
    public List<MovimientoBd> Movimientos { get; set; } = [];
}

internal sealed class DocumentoBd
{
    public long Id { get; set; }
    public Guid Clave { get; set; }
    public long JugadorId { get; set; }
    public TipoDocumento Tipo { get; set; }
    public required string Referencia { get; set; }
    public DateTimeOffset SubidoEn { get; set; }
    public EstadoDocumento Estado { get; set; }
    public string? MotivoRechazo { get; set; }
}

internal sealed class MovimientoBd
{
    public long Id { get; set; }
    public long JugadorId { get; set; }
    public TipoMovimiento Tipo { get; set; }
    public decimal Importe { get; set; }
    public DateTimeOffset Fecha { get; set; }
    // El lugar que ocupa en la cuenta: los movimientos no se cambian, solo se añaden.
    public int Orden { get; set; }
}
