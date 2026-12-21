using Apuestas.Simulador;
using Microsoft.Extensions.Configuration;

// En el namespace de las extensiones del contenedor: quien configura el host lo tiene a mano.
namespace Microsoft.Extensions.DependencyInjection;

public static class RegistroSimulador
{
    // Después de los datos de prueba, si los hay: el simulador necesita un catálogo que mover.
    public static IServiceCollection AgregarSimulador(this IServiceCollection servicios, IConfiguration configuracion)
    {
        servicios.Configure<OpcionesDelSimulador>(configuracion.GetSection(OpcionesDelSimulador.Seccion));
        // Simulador:Activo=false lo deja quieto sin reconstruir nada. Lo usan las pruebas de
        // sistema: con las cuotas moviéndose solas no hay resultado que se pueda esperar.
        if (configuracion.GetValue($"{OpcionesDelSimulador.Seccion}:Activo", true))
            servicios.AddHostedService<SimuladorDeActividad>();
        return servicios;
    }
}
