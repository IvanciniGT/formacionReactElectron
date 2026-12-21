using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace Jugadores.RepositoriosPostgres.Pruebas.Integracion;

// Un PostgreSQL de verdad, y en él una base de datos nueva para esta tanda de pruebas, que
// se borra al acabar: ni pisa los datos de nadie ni depende de lo que dejara otra tanda.
// El servidor se indica con CADENA_BBDD_PRUEBAS (sin Database); por defecto, el del compose.
public sealed class BaseDeDatosDePruebas : IAsyncLifetime
{
    private static readonly string Servidor =
        Environment.GetEnvironmentVariable("CADENA_BBDD_PRUEBAS") ?? "Host=localhost;Port=5432;Username=apuestas;Password=apuestas";

    private readonly string nombre = $"integracion_{Guid.NewGuid():N}";
    private ServiceProvider? contenedor;

    // Un ámbito por operación, como una petición: lo que se lee después de guardar se lee
    // de la base de datos, no de lo que EF tuviera en memoria.
    public async Task<T> Con<TServicio, T>(Func<TServicio, Task<T>> operacion) where TServicio : notnull
    {
        await using var ambito = contenedor!.CreateAsyncScope();
        return await operacion(ambito.ServiceProvider.GetRequiredService<TServicio>());
    }

    public Task Con<TServicio>(Func<TServicio, Task> operacion) where TServicio : notnull =>
        Con<TServicio, bool>(async servicio => { await operacion(servicio); return true; });

    public async Task InitializeAsync()
    {
        contenedor = new ServiceCollection().AgregarRepositoriosPostgresDeJugadores($"{Servidor};Database={nombre}").BuildServiceProvider();
        // Las migraciones de verdad, las mismas que se aplican al arrancar: también se prueban.
        await contenedor.MigrarBaseDeDatosDeJugadores();
    }

    public async Task DisposeAsync()
    {
        await contenedor!.DisposeAsync();
        NpgsqlConnection.ClearAllPools();
        await using var conexion = new NpgsqlConnection($"{Servidor};Database=postgres");
        await conexion.OpenAsync();
        await using var orden = new NpgsqlCommand($"DROP DATABASE IF EXISTS \"{nombre}\" WITH (FORCE)", conexion);
        await orden.ExecuteNonQueryAsync();
    }
}
