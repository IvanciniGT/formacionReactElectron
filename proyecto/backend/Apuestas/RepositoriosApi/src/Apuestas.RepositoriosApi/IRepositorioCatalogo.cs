using Apuestas.Dominio;

namespace Apuestas.Repositorios;

// El catálogo guardado: eventos con sus mercados y selecciones, y el registro de lo que
// va cambiando. Quien lo implementa decide dónde (PostgreSQL, memoria…); aquí solo se dice
// qué hace falta.
public interface IRepositorioCatalogo
{
    // Solo los tipos que tienen algún evento: son para filtrar la lista.
    Task<IReadOnlyList<TipoEvento>> TiposConEventos(CancellationToken cancelacion = default);

    Task<IReadOnlyList<GrupoMercados>> Grupos(CancellationToken cancelacion = default);

    // Ordenados por comienzo, y cada uno solo con su mercado principal: un partido puede
    // tener cientos de mercados, y una lista no los necesita.
    Task<PaginaDeEventos> BuscarEventos(CriterioEventos criterio, CancellationToken cancelacion = default);

    // Con todos sus mercados. null si no existe.
    Task<Evento?> ObtenerEvento(Guid eventoId, CancellationToken cancelacion = default);

    // Los eventos de esas selecciones o de esos mercados, enteros. Las que no existan,
    // simplemente no traen evento.
    Task<IReadOnlyList<Evento>> EventosDeSelecciones(IReadOnlyCollection<Guid> seleccionIds, CancellationToken cancelacion = default);
    Task<Evento?> EventoDeMercado(Guid mercadoId, CancellationToken cancelacion = default);

    Task<bool> ExisteEvento(Guid eventoId, CancellationToken cancelacion = default);
    Task<bool> HayEventos(CancellationToken cancelacion = default);

    // Dar de alta. De momento solo lo usa quien carga datos: el operador no está todavía.
    Task GuardarGrupos(IEnumerable<GrupoMercados> grupos, CancellationToken cancelacion = default);
    Task GuardarTipos(IEnumerable<TipoEvento> tipos, CancellationToken cancelacion = default);
    Task GuardarEvento(Evento evento, CancellationToken cancelacion = default);

    // Guardar un cambio y apuntarlo en el registro, las dos cosas o ninguna. Devuelven la
    // marca que le toca al cambio: el contador de todo el catálogo, que solo avanza.
    Task<long> GuardarCambioDeCuota(Guid eventoId, Mercado mercado, Seleccion seleccion, CancellationToken cancelacion = default);
    Task<long> GuardarCambioDeMercado(Guid eventoId, Mercado mercado, CancellationToken cancelacion = default);

    // La marca del último cambio; 0 si no ha cambiado nada nunca.
    Task<long> MarcaActual(CancellationToken cancelacion = default);

    // Lo que ha cambiado en un evento después de una marca.
    Task<IReadOnlyList<Cambio>> CambiosDesde(Guid eventoId, long marca, CancellationToken cancelacion = default);
}
