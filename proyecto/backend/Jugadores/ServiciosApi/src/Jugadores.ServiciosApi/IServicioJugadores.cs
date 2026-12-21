using Jugadores.Dominio;

namespace Jugadores.Servicios;

// Los casos de uso sobre un jugador. Cada uno trae el agregado, le pide el cambio (que es
// quien sabe si se puede) y lo guarda.
public interface IServicioJugadores
{
    /// <exception cref="JugadorNoEncontradoException">Si no existe.</exception>
    Task<Jugador> Obtener(Guid jugadorId, CancellationToken cancelacion = default);

    // null si nadie se ha registrado con ese correo.
    Task<Jugador?> BuscarPorEmail(string email, CancellationToken cancelacion = default);

    Task<Jugador> Registrar(DatosDeRegistro datos, CancellationToken cancelacion = default);

    // Devuelve el id del documento, para validarlo o rechazarlo después.
    Task<Guid> SubirDocumento(Guid jugadorId, TipoDocumento tipo, string referencia, CancellationToken cancelacion = default);

    Task ValidarDocumento(Guid jugadorId, Guid documentoId, CancellationToken cancelacion = default);

    Task Depositar(Guid jugadorId, decimal importe, CancellationToken cancelacion = default);

    // Lo que cuesta un boleto, y su devolución si el boleto no llega a formalizarse.
    Task CobrarApuesta(Guid jugadorId, decimal importe, CancellationToken cancelacion = default);
    Task DevolverApuesta(Guid jugadorId, decimal importe, CancellationToken cancelacion = default);
}

public sealed record DatosDeRegistro(string Nombre, string Apellidos, string Email, string DocumentoIdentidad, DateOnly FechaNacimiento);

public sealed class JugadorNoEncontradoException(Guid jugadorId) : Exception($"No hay ningún jugador con id {jugadorId}.")
{
    public Guid JugadorId { get; } = jugadorId;
}
