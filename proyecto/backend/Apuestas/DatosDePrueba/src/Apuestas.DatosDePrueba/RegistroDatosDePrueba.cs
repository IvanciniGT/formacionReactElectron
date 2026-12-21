using Apuestas.DatosDePrueba;
using Microsoft.Extensions.Configuration;

// En el namespace de las extensiones del contenedor: quien configura el host lo tiene a mano.
namespace Microsoft.Extensions.DependencyInjection;

public static class RegistroDatosDePrueba
{
    // Hay que llamarlo antes de registrar el reloj del sistema: el primero que se registra gana.
    //   DatosDePrueba:RelojDeLosDatos   false para usar la hora de verdad (por defecto, true)
    public static IServiceCollection AgregarDatosDePrueba(this IServiceCollection servicios, IConfiguration configuracion)
    {
        if (configuracion.GetValue("DatosDePrueba:RelojDeLosDatos", true))
            servicios.AddSingleton<TimeProvider, RelojDeLosDatos>();
        servicios.AddHostedService<CargadorDeDatosDePrueba>();
        return servicios;
    }
}
