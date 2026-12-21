using Apuestas.Rest.Modelos;

namespace Apuestas.Rest;

// Las operaciones del catálogo, tal como se ven desde fuera: qué entra y qué sale. Sin
// código: quien las atiende (un controlador) las implementa, y no puede cambiar una firma
// sin que se note aquí.
//
// Los parámetros de consulta son texto a propósito: los lee y los comprueba quien atiende,
// para poder decir cuál no vale y por qué con el código del contrato.
public interface IApiCatalogo
{
    Task<IReadOnlyList<TipoEventoDto>> ListarTipos(CancellationToken cancelacion);

    /// <remarks>400 ParametroNoValido.</remarks>
    Task<PaginaEventosDto> ListarEventos(
        string? tipo, string? estado, string? desde, string? hasta, string? pagina, string? tamano, CancellationToken cancelacion);

    /// <remarks>404 EventoNoEncontrado.</remarks>
    Task<EventoDetalleDto> ObtenerEvento(string eventoId, CancellationToken cancelacion);

    /// <remarks>400 ParametroNoValido, 404 EventoNoEncontrado.</remarks>
    Task<MercadosDeGrupoDto> ListarMercados(string eventoId, string? grupo, CancellationToken cancelacion);

    /// <remarks>400 ParametroNoValido, 404 EventoNoEncontrado.</remarks>
    Task<CambiosDeCuotasDto> ObtenerCambiosDeCuotas(string eventoId, string? mercados, string? desde, CancellationToken cancelacion);
}
