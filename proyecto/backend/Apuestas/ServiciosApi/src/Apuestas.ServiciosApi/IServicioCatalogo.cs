using Apuestas.Dominio;

namespace Apuestas.Servicios;

// Lo que un jugador puede ver del catálogo. Solo lectura. Es lo que expone el contrato del
// catálogo: cada método, una de sus operaciones.
public interface IServicioCatalogo
{
    Task<IReadOnlyList<TipoEvento>> ListarTipos(CancellationToken cancelacion = default);

    /// <exception cref="ParametroNoValidoException">Si la página o el tamaño no valen.</exception>
    Task<PaginaEventos> ListarEventos(FiltroEventos filtro, CancellationToken cancelacion = default);

    /// <exception cref="EventoNoEncontradoException">Si no existe.</exception>
    Task<DetalleEvento> ObtenerEvento(Guid eventoId, CancellationToken cancelacion = default);

    /// <exception cref="EventoNoEncontradoException">Si el evento no existe.</exception>
    Task<MercadosDeGrupo> ListarMercados(Guid eventoId, string grupo, CancellationToken cancelacion = default);

    // Sin «desde», el estado actual de todo lo pedido; con «desde», solo lo que ha cambiado
    // después de esa marca. Sin «mercados», todos los del evento.
    /// <exception cref="EventoNoEncontradoException">Si el evento no existe.</exception>
    /// <exception cref="ParametroNoValidoException">Si «desde» no es una marca.</exception>
    Task<CambiosDeCuotas> ObtenerCambios(Guid eventoId, IReadOnlyCollection<Guid>? mercados, string? desde, CancellationToken cancelacion = default);
}
