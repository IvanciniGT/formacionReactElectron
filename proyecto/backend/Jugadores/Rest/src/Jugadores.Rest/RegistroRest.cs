using System.Text.Json;
using System.Text.Json.Serialization;
using Jugadores.Rest;
using Jugadores.Rest.Controladores;

// En el namespace de las extensiones del contenedor: quien configura el host lo tiene a mano.
namespace Microsoft.Extensions.DependencyInjection;

public static class RegistroRestDeJugadores
{
    // Las rutas de los controladores las pone el host con MapControllers.
    public static IServiceCollection AgregarRestDeJugadores(this IServiceCollection servicios)
    {
        // El estado del jugador, como texto con la primera en minúscula: en la respuesta y
        // en el contrato que se genera.
        var enumerados = new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false);
        servicios
            .AddControllers()
            // Los controladores están en esta librería, no en el ensamblado del host.
            .AddApplicationPart(typeof(ControladorJugador).Assembly)
            .AddJsonOptions(opciones => opciones.JsonSerializerOptions.Converters.Add(enumerados));
        servicios.ConfigureHttpJsonOptions(opciones => opciones.SerializerOptions.Converters.Add(enumerados));

        servicios.AddExceptionHandler<ManejadorDeErrores>();
        return servicios;
    }
}
