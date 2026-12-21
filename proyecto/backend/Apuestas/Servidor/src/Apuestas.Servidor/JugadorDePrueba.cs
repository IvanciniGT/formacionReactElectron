using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;

namespace Apuestas.Servidor;

// La autenticación de mientras tanto: toda petición es del jugador que diga la
// configuración (Autenticacion:JugadorDePrueba). Sin configurarlo, nadie está autenticado,
// y lo que pide jugador responde 401.
internal sealed class JugadorDePrueba(
    IOptionsMonitor<AuthenticationSchemeOptions> opciones, ILoggerFactory registros, UrlEncoder codificador, IConfiguration configuracion)
    : AuthenticationHandler<AuthenticationSchemeOptions>(opciones, registros, codificador)
{
    public const string Esquema = "JugadorDePrueba";

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Guid.TryParse(configuracion["Autenticacion:JugadorDePrueba"], out var jugadorId))
            return Task.FromResult(AuthenticateResult.NoResult());

        var identidad = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, jugadorId.ToString())], Esquema);
        return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identidad), Esquema)));
    }
}
