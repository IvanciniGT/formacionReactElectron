namespace Jugadores.Rest;

// Las operaciones sobre el jugador, tal como se ven desde fuera. De momento, una: que el
// jugador que hace la petición vea quién es y cuánto tiene.
public interface IApiJugadores
{
    /// <remarks>404 JugadorNoEncontrado: la autenticación dice un jugador que no existe.</remarks>
    Task<JugadorDto> ObtenerJugador(CancellationToken cancelacion);
}
