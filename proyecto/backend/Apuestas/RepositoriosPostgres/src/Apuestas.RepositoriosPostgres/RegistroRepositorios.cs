using Apuestas.Repositorios;
using Apuestas.Repositorios.Postgres;
using Apuestas.Repositorios.Postgres.Modelo;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection.Extensions;

// En el namespace de las extensiones del contenedor: quien configura el host lo tiene a mano.
namespace Microsoft.Extensions.DependencyInjection;

public static class RegistroRepositoriosDeApuestas
{
    public static IServiceCollection AgregarRepositoriosPostgresDeApuestas(this IServiceCollection servicios, string cadenaDeConexion)
    {
        servicios.AddDbContext<ContextoApuestas>(opciones => Opciones(opciones, cadenaDeConexion));
        servicios.TryAddScoped<IRepositorioCatalogo, RepositorioCatalogo>();
        servicios.TryAddScoped<IRepositorioBoletos, RepositorioBoletos>();
        return servicios;
    }

    // Crea el esquema y las tablas, o las pone al día. Lo llama quien arranca la aplicación,
    // si quiere: en producción las migraciones se suelen aplicar aparte, antes de desplegar.
    public static async Task MigrarBaseDeDatosDeApuestas(this IServiceProvider servicios, CancellationToken cancelacion = default)
    {
        await using var ambito = servicios.CreateAsyncScope();
        await ambito.ServiceProvider.GetRequiredService<ContextoApuestas>().Database.MigrateAsync(cancelacion);
    }

    // La tabla donde EF apunta qué migraciones ha aplicado, también en el esquema de apuestas.
    // Deja las tablas vacías y los contadores a cero, sin tocar el esquema ni lo que EF apunta
    // de las migraciones. Es para una base de datos de prueba, que tiene que empezar siempre
    // igual: quien arranca la aplicación solo lo llama si lleva los datos de prueba.
    public static async Task VaciarBaseDeDatosDeApuestas(this IServiceProvider servicios, CancellationToken cancelacion = default)
    {
        await using var ambito = servicios.CreateAsyncScope();
        var contexto = ambito.ServiceProvider.GetRequiredService<ContextoApuestas>();
        // Los nombres salen del modelo, no de fuera: no hay nada que escapar.
        var tablas = contexto.Model.GetEntityTypes()
            .Select(tipo => $"\"{tipo.GetSchema()}\".\"{tipo.GetTableName()}\"")
            .Distinct();
        var orden = "TRUNCATE TABLE " + string.Join(", ", tablas) + " RESTART IDENTITY CASCADE";
        await contexto.Database.ExecuteSqlRawAsync(orden, cancelacion);
    }

    internal static DbContextOptionsBuilder Opciones(DbContextOptionsBuilder opciones, string cadenaDeConexion) =>
        opciones.UseNpgsql(cadenaDeConexion, npgsql => npgsql.MigrationsHistoryTable("migraciones", ContextoApuestas.Esquema));
}
