using Jugadores.Dominio;

namespace Jugadores.Repositorios;

// El agregado entero cada vez: el jugador con sus documentos y su cuenta.
public interface IRepositorioJugadores
{
    // null si no existe.
    Task<Jugador?> Obtener(Guid jugadorId, CancellationToken cancelacion = default);

    // null si nadie se ha registrado con ese correo.
    Task<Jugador?> BuscarPorEmail(string email, CancellationToken cancelacion = default);

    // Lo crea si no estaba, y si estaba lo deja como está ahora. Los movimientos de la
    // cuenta no se cambian nunca: solo se añaden los nuevos.
    Task Guardar(Jugador jugador, CancellationToken cancelacion = default);
}
