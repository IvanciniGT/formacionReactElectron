using Jugadores.Dominio;

namespace Jugadores.Rest;

// Lo que viaja: quién es el jugador y cuánto tiene. El estado, como texto con la primera
// en minúscula (activo, pendienteVerificacion, bloqueado).
public sealed record JugadorDto(Guid Id, string Nombre, string Apellidos, EstadoJugador Estado, decimal Saldo);
