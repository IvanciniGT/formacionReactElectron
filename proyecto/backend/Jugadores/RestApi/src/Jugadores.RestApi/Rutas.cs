namespace Jugadores.Rest;

// Las rutas y los nombres de operación son parte del contrato: por eso están en el API.
public static class RutasDeJugadores
{
    public const string Jugador = "/v1/jugador";
}

public static class OperacionesDeJugadores
{
    public const string ObtenerJugador = "obtenerJugador";
}

public static class CodigosDeProblemaDeJugadores
{
    public const string TipoDeContenido = "application/problem+json";
    public const string JugadorNoEncontrado = "JugadorNoEncontrado";
}
