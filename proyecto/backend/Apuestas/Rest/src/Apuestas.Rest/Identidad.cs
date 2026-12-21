using System.Security.Claims;

namespace Apuestas.Rest;

internal static class Identidad
{
    // Quién es el jugador: el id con el que la autenticación lo ha identificado.
    public static Guid Id(this ClaimsPrincipal jugador) =>
        Guid.Parse(jugador.FindFirstValue(ClaimTypes.NameIdentifier) ?? throw new InvalidOperationException("La petición no trae jugador."));
}
