using Jugadores.Repositorios.Postgres.Modelo;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.DependencyInjection;

namespace Jugadores.Repositorios.Postgres;

// Solo la usa «dotnet ef» para generar las migraciones: no se conecta a nada.
internal sealed class FabricaEnDiseno : IDesignTimeDbContextFactory<ContextoJugadores>
{
    public ContextoJugadores CreateDbContext(string[] args)
    {
        var opciones = new DbContextOptionsBuilder<ContextoJugadores>();
        RegistroRepositoriosDeJugadores.Opciones(opciones, "Host=diseno");
        return new ContextoJugadores(opciones.Options);
    }
}
