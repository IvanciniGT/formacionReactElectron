using System.Reflection;
using Apuestas.Rest;
using Apuestas.Servicios;
using Apuestas.Servidor;
using Jugadores.Rest;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.DependencyInjection.Extensions;

// El servidor no tiene lógica: aquí solo se decide qué piezas se juntan y con qué configuración.
//
//   ConnectionStrings:Apuestas        la base de datos PostgreSQL
//   BaseDeDatos:MigrarAlArrancar      crear o poner al día las tablas al arrancar
//   Autenticacion:JugadorDePrueba     el id del jugador que hace todas las peticiones
//   Cors:Origenes                     desde qué direcciones puede llamar un navegador

var constructor = WebApplication.CreateBuilder(args);
var configuracion = constructor.Configuration;
var servicios = constructor.Services;

// Al compilar se genera el contrato (OpenAPI) arrancando esta misma aplicación sin servidor
// ni base de datos: entonces no hay que migrar nada ni poner nada en marcha.
var generandoContrato = Assembly.GetEntryAssembly()?.GetName().Name == "GetDocument.Insider";

// Para generar el contrato no se conecta a nada: basta una cadena con forma de cadena. Si se
// exigiera la de verdad, compilar dependería de en qué entorno se compila.
var cadenaDeConexion = configuracion.GetConnectionString("Apuestas")
    ?? (generandoContrato
        ? "Host=sin-base-de-datos"
        : throw new InvalidOperationException("Falta la cadena de conexión «Apuestas»."));

// Lo que se añade al construir, o no (ver el .csproj). Antes que el reloj del sistema: los
// datos de prueba traen el suyo, y el primero que se registra es el que vale.
#if DATOS_DE_PRUEBA
if (!generandoContrato) servicios.AgregarDatosDePrueba(configuracion);
#endif
#if SIMULADOR
if (!generandoContrato) servicios.AgregarSimulador(configuracion);
#endif

servicios.TryAddSingleton(TimeProvider.System);
servicios.AgregarValidacion();

// Jugadores
servicios.AgregarRepositoriosPostgresDeJugadores(cadenaDeConexion);
servicios.AgregarServiciosDeJugadores();
servicios.AgregarRestDeJugadores();

// Apuestas. Cobrar es cosa de jugadores: aquí se conecta un servicio con el otro.
servicios.AgregarRepositoriosPostgresDeApuestas(cadenaDeConexion);
servicios.AgregarServiciosDeApuestas();
servicios.AgregarRestDeApuestas();
servicios.AddScoped<ICobradorDeApuestas, CobradorPorServicioDeJugadores>();

// Autenticación de prueba: todavía no hay inicio de sesión, y todas las peticiones son del
// mismo jugador. Lo que cambie el día que lo haya está aquí y en ningún otro sitio: los
// puntos de entrada solo saben que la petición trae un jugador.
servicios.AddAuthentication(JugadorDePrueba.Esquema)
    .AddScheme<AuthenticationSchemeOptions, JugadorDePrueba>(JugadorDePrueba.Esquema, null);
servicios.AddAuthorization();

// El frontal se sirve desde otra dirección: sin esto el navegador no le deja llamar. Con
// credenciales, que es como llama el cliente de SignalR.
var origenes = configuracion.GetSection("Cors:Origenes").Get<string[]>() ?? [];
servicios.AddCors(cors => cors.AddDefaultPolicy(politica => politica.WithOrigins(origenes).AllowAnyHeader().AllowAnyMethod().AllowCredentials()));

servicios.AddProblemDetails();
// La versión del contrato es la de Apuestas.RestApi, que es de donde sale el API. La averigua
// la compilación (ver el .csproj) y llega aquí apuntada en el ensamblado: sin esto, el
// contrato diría siempre 1.0.0, cambiara lo que cambiara.
var versionDelContrato = Assembly.GetExecutingAssembly().GetCustomAttributes<AssemblyMetadataAttribute>()
    .FirstOrDefault(atributo => atributo.Key == "VersionDelContrato")?.Value ?? "0.0.0";
servicios.AddOpenApi(opciones => opciones.AddDocumentTransformer((documento, _, _) =>
{
    documento.Info.Version = versionDelContrato;
    return Task.CompletedTask;
}));

var aplicacion = constructor.Build();

if (!generandoContrato && configuracion.GetValue("BaseDeDatos:MigrarAlArrancar", false))
{
    await aplicacion.Services.MigrarBaseDeDatosDeJugadores();
    await aplicacion.Services.MigrarBaseDeDatosDeApuestas();
}

#if DATOS_DE_PRUEBA
// Con los datos de prueba, la base de datos empieza siempre vacía y la rellena el cargador:
// así cada arranque parte de lo mismo, sin los boletos ni las cuotas movidas del anterior.
// Solo existe en un servidor compilado con -p:ConDatosDePrueba=true; uno sin ellos no borra nada.
if (!generandoContrato && configuracion.GetValue("DatosDePrueba:Reiniciar", true))
{
    await aplicacion.Services.VaciarBaseDeDatosDeJugadores();
    await aplicacion.Services.VaciarBaseDeDatosDeApuestas();
}
#endif

aplicacion.UseExceptionHandler();
aplicacion.UseCors();
aplicacion.UseAuthentication();
aplicacion.UseAuthorization();

// Los controladores de todos los componentes REST, de una vez; y el hub de tiempo real.
aplicacion.MapControllers();
aplicacion.MapearHubDeApuestas();
// El contrato, también servido: /openapi/v1.json
aplicacion.MapOpenApi();
aplicacion.MapGet("/salud", () => Results.Ok(new { estado = "ok" })).ExcludeFromDescription();

await aplicacion.RunAsync();
