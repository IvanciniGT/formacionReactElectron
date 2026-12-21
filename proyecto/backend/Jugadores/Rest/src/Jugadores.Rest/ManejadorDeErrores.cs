using Jugadores.Servicios;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Http;

namespace Jugadores.Rest;

// El único error propio: el jugador que dice la autenticación no existe.
internal sealed class ManejadorDeErrores : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext contexto, Exception error, CancellationToken cancelacion)
    {
        if (error is not JugadorNoEncontradoException) return false;
        var problema = new
        {
            type = $"urn:apuestas-deportivas:problema:{CodigosDeProblemaDeJugadores.JugadorNoEncontrado}",
            title = "Jugador no encontrado",
            status = StatusCodes.Status404NotFound,
            codigo = CodigosDeProblemaDeJugadores.JugadorNoEncontrado,
            detail = error.Message,
        };
        await Results.Json(problema, contentType: CodigosDeProblemaDeJugadores.TipoDeContenido, statusCode: problema.status).ExecuteAsync(contexto);
        return true;
    }
}
