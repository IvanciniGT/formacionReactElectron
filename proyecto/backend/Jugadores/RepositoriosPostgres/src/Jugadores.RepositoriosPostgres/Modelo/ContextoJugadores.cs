using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;

namespace Jugadores.Repositorios.Postgres.Modelo;

// Todo lo de jugadores va en su esquema, «jugadores», con sus tablas y sus migraciones.
internal sealed partial class ContextoJugadores(DbContextOptions<ContextoJugadores> opciones) : DbContext(opciones)
{
    public const string Esquema = "jugadores";

    public DbSet<JugadorBd> Jugadores => Set<JugadorBd>();

    protected override void OnModelCreating(ModelBuilder modelo)
    {
        modelo.HasDefaultSchema(Esquema);

        modelo.Entity<JugadorBd>(e =>
        {
            e.ToTable("jugadores");
            e.HasIndex(j => j.Clave).IsUnique();
            e.Property(j => j.Nombre).HasMaxLength(50);
            e.Property(j => j.Apellidos).HasMaxLength(100);
            e.Property(j => j.Email).HasMaxLength(254);
            e.Property(j => j.DocumentoIdentidad).HasMaxLength(20);
            e.Property(j => j.Estado).HasConversion<string>().HasMaxLength(30);
            e.Property(j => j.MotivoBloqueo).HasMaxLength(500);
            e.Property(j => j.Saldo).HasPrecision(14, 2);
            // Dos cobros a la vez al mismo jugador: el segundo en guardar falla en vez de
            // pisar el saldo del primero. xmin es una columna que PostgreSQL ya lleva en cada
            // fila y cambia cada vez que la fila cambia.
            e.Property<uint>("Version").IsRowVersion();
            e.HasMany(j => j.Documentos).WithOne().HasForeignKey(d => d.JugadorId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(j => j.Movimientos).WithOne().HasForeignKey(m => m.JugadorId).OnDelete(DeleteBehavior.Cascade);
        });

        modelo.Entity<DocumentoBd>(e =>
        {
            e.ToTable("documentos");
            e.HasIndex(d => d.Clave).IsUnique();
            e.Property(d => d.Tipo).HasConversion<string>().HasMaxLength(20);
            e.Property(d => d.Referencia).HasMaxLength(500);
            e.Property(d => d.Estado).HasConversion<string>().HasMaxLength(20);
            e.Property(d => d.MotivoRechazo).HasMaxLength(500);
        });

        modelo.Entity<MovimientoBd>(e =>
        {
            e.ToTable("movimientos");
            e.HasIndex(m => new { m.JugadorId, m.Orden }).IsUnique();
            e.Property(m => m.Tipo).HasConversion<string>().HasMaxLength(30);
            e.Property(m => m.Importe).HasPrecision(14, 2);
        });

        // Los nombres de las columnas, en minúsculas con guiones bajos (FechaNacimiento ->
        // fecha_nacimiento), que es lo natural en PostgreSQL. La versión no: es xmin.
        foreach (var entidad in modelo.Model.GetEntityTypes())
        {
            foreach (var propiedad in entidad.GetProperties().Where(p => p.Name != "Version"))
                propiedad.SetColumnName(Mayuscula().Replace(propiedad.Name, "_$1").ToLowerInvariant());
        }
    }

    [GeneratedRegex("(?<!^)([A-Z])")]
    private static partial Regex Mayuscula();
}
