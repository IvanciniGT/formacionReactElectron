using Apuestas.Dominio;

namespace Apuestas.Repositorios;

public interface IRepositorioBoletos
{
    Task Guardar(Boleto boleto, CancellationToken cancelacion = default);

    // Los de un jugador, el último el primero.
    Task<IReadOnlyList<Boleto>> DeJugador(Guid jugadorId, CancellationToken cancelacion = default);

    // A qué selecciones de esos mercados ha apostado ya el jugador: para la regla de «nunca
    // todas», que cuenta también lo apostado en boletos anteriores.
    Task<IReadOnlyCollection<Guid>> SeleccionesApostadas(Guid jugadorId, IReadOnlyCollection<Guid> mercadoIds, CancellationToken cancelacion = default);
}
