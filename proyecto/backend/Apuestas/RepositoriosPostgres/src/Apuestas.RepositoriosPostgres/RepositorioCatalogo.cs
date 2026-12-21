using Apuestas.Dominio;
using Apuestas.Repositorios.Postgres.Modelo;
using Microsoft.EntityFrameworkCore;

namespace Apuestas.Repositorios.Postgres;

internal sealed class RepositorioCatalogo(ContextoApuestas contexto) : IRepositorioCatalogo
{
    public async Task<IReadOnlyList<TipoEvento>> TiposConEventos(CancellationToken cancelacion = default) =>
        [.. (await contexto.Tipos.AsNoTracking()
            .Where(t => contexto.Eventos.Any(e => e.TipoId == t.Id))
            .OrderBy(t => t.Id)
            .ToListAsync(cancelacion)).Select(t => t.ADominio())];

    public async Task<IReadOnlyList<GrupoMercados>> Grupos(CancellationToken cancelacion = default) =>
        [.. (await contexto.Grupos.AsNoTracking().OrderBy(g => g.Id).ToListAsync(cancelacion)).Select(g => g.ADominio())];

    public async Task<PaginaDeEventos> BuscarEventos(CriterioEventos criterio, CancellationToken cancelacion = default)
    {
        var consulta = contexto.Eventos.AsNoTracking()
            .Where(e => e.FechaHora >= criterio.Desde && e.FechaHora < criterio.Hasta);
        if (criterio.TipoId is { } tipo)
            consulta = consulta.Where(e => e.Tipo.Clave == tipo);
        if (criterio.Estado is { } estado)
            consulta = consulta.Where(e => e.Estado == estado);

        var total = await consulta.CountAsync(cancelacion);
        // Por id además de por fecha: dos partidos a la misma hora salen siempre en el mismo orden.
        var filas = await consulta
            .OrderBy(e => e.FechaHora).ThenBy(e => e.Id)
            .Skip(criterio.Saltar).Take(criterio.Tomar)
            .Include(e => e.Tipo)
            .Include(e => e.Mercados.Where(m => m.Principal)).ThenInclude(m => m.Selecciones)
            .AsSplitQuery()
            .ToListAsync(cancelacion);
        return new PaginaDeEventos([.. filas.Select(e => e.ADominio())], total);
    }

    public async Task<Evento?> ObtenerEvento(Guid eventoId, CancellationToken cancelacion = default) =>
        (await Enteros().FirstOrDefaultAsync(e => e.Clave == eventoId, cancelacion))?.ADominio();

    public async Task<IReadOnlyList<Evento>> EventosDeSelecciones(IReadOnlyCollection<Guid> seleccionIds, CancellationToken cancelacion = default) =>
        [.. (await Enteros()
            .Where(e => e.Mercados.Any(m => m.Selecciones.Any(s => seleccionIds.Contains(s.Clave))))
            .ToListAsync(cancelacion)).Select(e => e.ADominio())];

    public async Task<Evento?> EventoDeMercado(Guid mercadoId, CancellationToken cancelacion = default) =>
        (await Enteros().FirstOrDefaultAsync(e => e.Mercados.Any(m => m.Clave == mercadoId), cancelacion))?.ADominio();

    public Task<bool> ExisteEvento(Guid eventoId, CancellationToken cancelacion = default) =>
        contexto.Eventos.AnyAsync(e => e.Clave == eventoId, cancelacion);

    public Task<bool> HayEventos(CancellationToken cancelacion = default) => contexto.Eventos.AnyAsync(cancelacion);

    public async Task GuardarGrupos(IEnumerable<GrupoMercados> grupos, CancellationToken cancelacion = default)
    {
        contexto.Grupos.AddRange(grupos.Select(g => new GrupoBd { Clave = g.Clave, Nombre = g.Nombre }));
        await contexto.SaveChangesAsync(cancelacion);
    }

    public async Task GuardarTipos(IEnumerable<TipoEvento> tipos, CancellationToken cancelacion = default)
    {
        contexto.Tipos.AddRange(tipos.Select(t => new TipoEventoBd { Clave = t.Id, Nombre = t.Nombre }));
        await contexto.SaveChangesAsync(cancelacion);
    }

    public async Task GuardarEvento(Evento evento, CancellationToken cancelacion = default)
    {
        var tipo = await contexto.Tipos.FirstAsync(t => t.Clave == evento.Tipo.Id, cancelacion);
        contexto.Eventos.Add(new EventoBd
        {
            Clave = evento.Id,
            Nombre = evento.Nombre,
            FechaHora = evento.FechaHora,
            NuevaFechaHora = evento.NuevaFechaHora,
            TipoId = tipo.Id,
            Estado = evento.Estado,
            Mercados = [.. evento.Mercados.Select((mercado, orden) => mercado.AFila(orden))],
        });
        await contexto.SaveChangesAsync(cancelacion);
    }

    public Task<long> GuardarCambioDeCuota(Guid eventoId, Mercado mercado, Seleccion seleccion, CancellationToken cancelacion = default) =>
        GuardarYApuntar(
            new CambioBd { EventoClave = eventoId, MercadoClave = mercado.Id, SeleccionClave = seleccion.Id, Tipo = TipoCambio.Cuota },
            () => contexto.Selecciones.Where(s => s.Clave == seleccion.Id).ExecuteUpdateAsync(
                s => s.SetProperty(x => x.Cuota, seleccion.Cuota).SetProperty(x => x.Tendencia, seleccion.Tendencia), cancelacion),
            cancelacion);

    public Task<long> GuardarCambioDeMercado(Guid eventoId, Mercado mercado, CancellationToken cancelacion = default) =>
        GuardarYApuntar(
            new CambioBd { EventoClave = eventoId, MercadoClave = mercado.Id, Tipo = TipoCambio.Mercado },
            () => contexto.Mercados.Where(m => m.Clave == mercado.Id).ExecuteUpdateAsync(
                m => m.SetProperty(x => x.Estado, mercado.Estado), cancelacion),
            cancelacion);

    public async Task<long> MarcaActual(CancellationToken cancelacion = default) =>
        await contexto.Cambios.MaxAsync(c => (long?)c.Marca, cancelacion) ?? 0;

    public async Task<IReadOnlyList<Cambio>> CambiosDesde(Guid eventoId, long marca, CancellationToken cancelacion = default) =>
        await contexto.Cambios.AsNoTracking()
            .Where(c => c.EventoClave == eventoId && c.Marca > marca)
            .OrderBy(c => c.Marca)
            .Select(c => new Cambio(c.Marca, c.EventoClave, c.MercadoClave, c.SeleccionClave, c.Tipo))
            .ToListAsync(cancelacion);

    // El evento con todo lo suyo. En varias consultas (una por nivel) y no en una sola con
    // todos los cruces: con cientos de mercados, la de una sola repetiría el evento en cada fila.
    private IQueryable<EventoBd> Enteros() => contexto.Eventos.AsNoTracking()
        .Include(e => e.Tipo)
        .Include(e => e.Mercados).ThenInclude(m => m.Selecciones)
        .AsSplitQuery();

    // El cambio y su apunte, los dos o ninguno: una marca que anuncia un cambio que no está
    // guardado, o un cambio sin marca, dejaría a quien mira el evento con datos viejos para siempre.
    private async Task<long> GuardarYApuntar(CambioBd apunte, Func<Task<int>> guardar, CancellationToken cancelacion)
    {
        await using var transaccion = await contexto.Database.BeginTransactionAsync(cancelacion);
        await guardar();
        contexto.Cambios.Add(apunte);
        await contexto.SaveChangesAsync(cancelacion);
        await transaccion.CommitAsync(cancelacion);
        return apunte.Marca;
    }
}
