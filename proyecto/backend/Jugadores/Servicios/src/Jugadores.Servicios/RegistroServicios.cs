using Jugadores.Servicios;
using Microsoft.Extensions.DependencyInjection.Extensions;

// En el namespace de las extensiones del contenedor: quien configura el host lo tiene a mano.
namespace Microsoft.Extensions.DependencyInjection;

public static class RegistroServiciosDeJugadores
{
    // Necesita, registrados por quien monta la aplicación: el repositorio, IValidador
    // (AgregarValidacion) y TimeProvider.
    public static IServiceCollection AgregarServiciosDeJugadores(this IServiceCollection servicios)
    {
        servicios.TryAddScoped<IServicioJugadores, ServicioJugadores>();
        return servicios;
    }
}
