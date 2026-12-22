using Microsoft.EntityFrameworkCore;

namespace Apuestas.Repositorios.Postgres.Modelo;

// Todo lo de apuestas va en su esquema, «apuestas»: en la misma base de datos puede haber
// otros (el de jugadores), cada uno con sus tablas y sus migraciones.
internal sealed class ContextoApuestas(DbContextOptions<ContextoApuestas> opciones) : DbContext(opciones)
{
    public const string Esquema = "apuestas";

    public DbSet<TipoEventoBd> Tipos => Set<TipoEventoBd>();
    public DbSet<GrupoBd> Grupos => Set<GrupoBd>();
    public DbSet<EventoBd> Eventos => Set<EventoBd>();
    public DbSet<MercadoBd> Mercados => Set<MercadoBd>();
    public DbSet<SeleccionBd> Selecciones => Set<SeleccionBd>();
    public DbSet<CambioBd> Cambios => Set<CambioBd>();
    public DbSet<BoletoBd> Boletos => Set<BoletoBd>();
    public DbSet<LineaBoletoBd> LineasDeBoleto => Set<LineaBoletoBd>();

    // Los nombres de tablas y columnas, en minúsculas con guiones bajos, que es lo natural
    // en PostgreSQL (con mayúsculas habría que entrecomillarlos en cada consulta). Los
    // enumerados, como texto: se leen en la tabla y no dependen del orden en el código.
    protected override void OnModelCreating(ModelBuilder modelo)
    {
        modelo.HasDefaultSchema(Esquema);

        modelo.Entity<TipoEventoBd>(e =>
        {
            e.ToTable("tipos_evento");
            e.HasIndex(t => t.Clave).IsUnique();
            e.Property(t => t.Nombre).HasMaxLength(50);
        });

        modelo.Entity<GrupoBd>(e =>
        {
            e.ToTable("grupos_mercados");
            e.HasIndex(g => g.Clave).IsUnique();
            e.Property(g => g.Clave).HasMaxLength(50);
            e.Property(g => g.Nombre).HasMaxLength(50);
        });

        modelo.Entity<EventoBd>(e =>
        {
            e.ToTable("eventos");
            e.HasIndex(x => x.Clave).IsUnique();
            // Las listas se piden por fecha.
            e.HasIndex(x => x.FechaHora);
            e.Property(x => x.Nombre).HasMaxLength(100);
            e.Property(x => x.Estado).HasConversion<string>().HasMaxLength(20);
            e.HasOne(x => x.Tipo).WithMany().HasForeignKey(x => x.TipoId).OnDelete(DeleteBehavior.Restrict);
        });

        modelo.Entity<MercadoBd>(e =>
        {
            e.ToTable("mercados");
            e.HasIndex(m => m.Clave).IsUnique();
            e.Property(m => m.Tipo).HasMaxLength(50);
            e.Property(m => m.Grupo).HasMaxLength(50);
            e.Property(m => m.Descripcion).HasMaxLength(500);
            e.Property(m => m.Estado).HasConversion<string>().HasMaxLength(20);
            e.HasOne(m => m.Evento).WithMany(x => x.Mercados).HasForeignKey(m => m.EventoId).OnDelete(DeleteBehavior.Cascade);
        });

        modelo.Entity<SeleccionBd>(e =>
        {
            e.ToTable("selecciones");
            e.HasIndex(s => s.Clave).IsUnique();
            e.Property(s => s.Descripcion).HasMaxLength(500);
            e.Property(s => s.Cuota).HasPrecision(12, 2);
            e.Property(s => s.CuotaInicial).HasPrecision(12, 2);
            e.Property(s => s.Tendencia).HasConversion<string>().HasMaxLength(10);
            e.Property(s => s.Resultado).HasConversion<string>().HasMaxLength(10);
            e.HasOne(s => s.Mercado).WithMany(m => m.Selecciones).HasForeignKey(s => s.MercadoId).OnDelete(DeleteBehavior.Cascade);
        });

        modelo.Entity<CambioBd>(e =>
        {
            e.ToTable("cambios");
            e.HasKey(c => c.Marca);
            // Siempre se pregunta por los de un evento a partir de una marca.
            e.HasIndex(c => new { c.EventoClave, c.Marca });
            e.Property(c => c.Tipo).HasConversion<string>().HasMaxLength(10);
        });

        modelo.Entity<BoletoBd>(e =>
        {
            e.ToTable("boletos");
            e.HasIndex(b => b.Clave).IsUnique();
            e.HasIndex(b => new { b.JugadorId, b.FormalizadoEn });
            e.Property(b => b.Tipo).HasConversion<string>().HasMaxLength(10);
            e.Property(b => b.Importe).HasPrecision(12, 2);
            e.Property(b => b.CuotaTotal).HasPrecision(18, 2);
            e.Property(b => b.TotalApostado).HasPrecision(12, 2);
            e.Property(b => b.GananciaPosible).HasPrecision(18, 2);
            e.Property(b => b.CanalDeVenta).HasConversion<string>().HasMaxLength(20);
        });

        modelo.Entity<LineaBoletoBd>(e =>
        {
            e.ToTable("lineas_boleto");
            e.HasIndex(l => l.MercadoId);
            e.Property(l => l.Descripcion).HasMaxLength(1100);
            e.Property(l => l.Evento).HasMaxLength(100);
            e.Property(l => l.CuotaAceptada).HasPrecision(12, 2);
            e.HasOne<BoletoBd>().WithMany(b => b.Lineas).HasForeignKey(l => l.BoletoId).OnDelete(DeleteBehavior.Cascade);
        });

        // Lo que queda con el nombre de la propiedad, a minúsculas con guiones bajos.
        foreach (var entidad in modelo.Model.GetEntityTypes())
        {
            foreach (var propiedad in entidad.GetProperties())
                propiedad.SetColumnName(Nombres.ConGuiones(propiedad.Name));
        }
    }
}
