using System.Security.Claims;
using Jugadores.Servicios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Jugadores.Rest.Controladores;

// Atiende las operaciones del jugador (IApiJugadores). El jugador es el de la petición.
[ApiController]
[Authorize]
[Tags("Jugador")]
public sealed class ControladorJugador(IServicioJugadores servicio) : ControllerBase, IApiJugadores
{
    [HttpGet(RutasDeJugadores.Jugador, Name = OperacionesDeJugadores.ObtenerJugador)]
    [ProducesResponseType<JugadorDto>(StatusCodes.Status200OK, "application/json")]
    [EndpointSummary("El jugador que hace la petición: quién es y cuánto saldo tiene.")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized, CodigosDeProblemaDeJugadores.TipoDeContenido)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, CodigosDeProblemaDeJugadores.TipoDeContenido)]
    public async Task<JugadorDto> ObtenerJugador(CancellationToken cancelacion)
    {
        var id = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? throw new InvalidOperationException("La petición no trae jugador."));
        var jugador = await servicio.Obtener(id, cancelacion);
        return new JugadorDto(jugador.Id, jugador.Nombre, jugador.Apellidos, jugador.Estado, jugador.Cuenta.Saldo);
    }
}
