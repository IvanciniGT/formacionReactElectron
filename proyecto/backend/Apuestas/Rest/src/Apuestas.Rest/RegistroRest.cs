using System.Text.Json;
using System.Text.Json.Serialization;
using Apuestas.Rest;
using Apuestas.Rest.Controladores;
using Apuestas.Rest.TiempoReal;
using Apuestas.Servicios;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection.Extensions;

// En el namespace de las extensiones del contenedor: quien configura el host lo tiene a mano.
namespace Microsoft.Extensions.DependencyInjection;

public static class RegistroRestDeApuestas
{
    // Lo que el API necesita en el contenedor. Las rutas de los controladores las pone el
    // host con MapControllers (una vez para todos); el hub, con MapearHubDeApuestas.
    public static IServiceCollection AgregarRestDeApuestas(this IServiceCollection servicios)
    {
        // Los enumerados, como texto y con la primera en minúscula (enJuego), en los
        // controladores, en el contrato que se genera y en el hub.
        var enumerados = new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: false);
        void Json(JsonSerializerOptions opciones)
        {
            opciones.Converters.Add(enumerados);
            // Por defecto ASP.NET acepta "1.85" donde va 1.85, y el contrato generado lo cuenta: cada
            // número sale como «número o texto». Una cuota es un número, y el contrato lo dice así.
            opciones.NumberHandling = JsonNumberHandling.Strict;
        }

        servicios
            .AddControllers(opciones =>
            {
                // Que un texto no pueda ser null en C# no lo hace obligatorio en la petición:
                // lo que falta lo dicen las reglas del dominio, con su código.
                opciones.SuppressImplicitRequiredAttributeForNonNullableReferenceTypes = true;
            })
            // Los controladores están en esta librería, no en el ensamblado del host.
            .AddApplicationPart(typeof(ControladorCatalogo).Assembly)
            .AddJsonOptions(opciones => Json(opciones.JsonSerializerOptions))
            .ConfigureApiBehaviorOptions(opciones =>
            {
                // Un cuerpo que no se puede leer: por defecto se contestaría con el formato
                // de ASP.NET, sin el código del contrato. Se dice como todo lo demás.
                opciones.InvalidModelStateResponseFactory = _ =>
                {
                    var problema = Problemas.Crear(
                        CodigosDeProblema.PeticionNoValida, StatusCodes.Status400BadRequest, "Petición incorrecta", "El cuerpo de la petición no se ha podido leer.");
                    return new ObjectResult(problema) { StatusCode = problema.Status, ContentTypes = { CodigosDeProblema.TipoDeContenido } };
                };
                // Y que no añada por su cuenta respuestas de error al contrato.
                opciones.SuppressMapClientErrors = true;
            });
        // El contrato (OpenAPI) se genera con estas otras opciones: tienen que decir lo mismo.
        servicios.ConfigureHttpJsonOptions(opciones => Json(opciones.SerializerOptions));
        servicios.AddSignalR().AddJsonProtocol(opciones => opciones.PayloadSerializerOptions.Converters.Add(enumerados));

        servicios.AddExceptionHandler<ManejadorDeErrores>();
        servicios.TryAddSingleton<RegistroDeSuscripciones>();
        servicios.TryAddSingleton<INotificadorDeCambios, NotificadorPorHub>();
        return servicios;
    }

    public static IEndpointRouteBuilder MapearHubDeApuestas(this IEndpointRouteBuilder rutas)
    {
        rutas.MapHub<HubCatalogo>(RutasDeApuestas.HubDelCatalogo);
        return rutas;
    }
}
