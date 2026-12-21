using Apuestas.Servicios;
using Microsoft.Extensions.DependencyInjection.Extensions;

// En el namespace de las extensiones del contenedor: quien configura el host lo tiene a mano.
namespace Microsoft.Extensions.DependencyInjection;

public static class RegistroServiciosDeApuestas
{
    // Necesitan, registrados por quien monta la aplicación: los repositorios, IValidador
    // (AgregarValidacion), TimeProvider, INotificadorDeCambios e ICobradorDeApuestas.
    public static IServiceCollection AgregarServiciosDeApuestas(this IServiceCollection servicios)
    {
        servicios.TryAddScoped<IServicioCatalogo, ServicioCatalogo>();
        servicios.TryAddScoped<IServicioOperacion, ServicioOperacion>();
        servicios.TryAddScoped<IServicioBoletos, ServicioBoletos>();
        return servicios;
    }
}
