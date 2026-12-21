using Apuestas.Dominio;
using Apuestas.Repositorios.Postgres.Modelo;
using Microsoft.EntityFrameworkCore;

namespace Apuestas.Repositorios.Postgres;

internal sealed class RepositorioBoletos(ContextoApuestas contexto) : IRepositorioBoletos
{
    public async Task Guardar(Boleto boleto, CancellationToken cancelacion = default)
    {
        contexto.Boletos.Add(boleto.AFila());
        await contexto.SaveChangesAsync(cancelacion);
    }

    public async Task<IReadOnlyList<Boleto>> DeJugador(Guid jugadorId, CancellationToken cancelacion = default) =>
        [.. (await contexto.Boletos.AsNoTracking()
            .Where(b => b.JugadorId == jugadorId)
            .OrderByDescending(b => b.FormalizadoEn).ThenByDescending(b => b.Id)
            .Include(b => b.Lineas)
            .ToListAsync(cancelacion)).Select(b => b.ADominio())];

    public async Task<IReadOnlyCollection<Guid>> SeleccionesApostadas(
        Guid jugadorId, IReadOnlyCollection<Guid> mercadoIds, CancellationToken cancelacion = default) =>
        await contexto.Boletos.AsNoTracking()
            .Where(b => b.JugadorId == jugadorId)
            .SelectMany(b => b.Lineas)
            .Where(l => mercadoIds.Contains(l.MercadoId))
            .Select(l => l.SeleccionId)
            .Distinct()
            .ToListAsync(cancelacion);
}
