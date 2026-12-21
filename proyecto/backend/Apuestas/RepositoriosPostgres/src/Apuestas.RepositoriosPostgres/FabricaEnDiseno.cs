using Apuestas.Repositorios.Postgres.Modelo;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.DependencyInjection;

namespace Apuestas.Repositorios.Postgres;

// Solo la usa «dotnet ef» para generar las migraciones: necesita un contexto, pero no se
// conecta a nada, así que la cadena de conexión da igual.
internal sealed class FabricaEnDiseno : IDesignTimeDbContextFactory<ContextoApuestas>
{
    public ContextoApuestas CreateDbContext(string[] args)
    {
        var opciones = new DbContextOptionsBuilder<ContextoApuestas>();
        RegistroRepositoriosDeApuestas.Opciones(opciones, "Host=diseno");
        return new ContextoApuestas(opciones.Options);
    }
}
