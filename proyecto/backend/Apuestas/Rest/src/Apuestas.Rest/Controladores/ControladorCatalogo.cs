using System.Text.RegularExpressions;
using Apuestas.Rest.Modelos;
using Apuestas.Servicios;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Apuestas.Rest.Controladores;

// Atiende las operaciones del catálogo (IApiCatalogo): lee lo que llega, llama al servicio
// y traduce lo que vuelve. Aquí no hay reglas: están en los servicios y en el dominio.
//
// Las rutas y los nombres de operación son del API (Apuestas.RestApi), no de aquí.
//
// La respuesta correcta de cada operación se declara a mano (ProducesResponseType 200): en
// cuanto se declaran las de error, ASP.NET deja de deducirla de lo que devuelve el método,
// y desaparecería del contrato.
[ApiController]
[Tags("Catálogo")]
public sealed partial class ControladorCatalogo(IServicioCatalogo servicio) : ControllerBase, IApiCatalogo
{
    private const int MercadosMaximos = 100;

    [HttpGet(RutasDeApuestas.Tipos, Name = OperacionesDeApuestas.ListarTipos)]
    [ProducesResponseType<IReadOnlyList<TipoEventoDto>>(StatusCodes.Status200OK, "application/json")]
    [EndpointSummary("Los tipos de evento, para filtrar la lista.")]
    public async Task<IReadOnlyList<TipoEventoDto>> ListarTipos(CancellationToken cancelacion) =>
        [.. (await servicio.ListarTipos(cancelacion)).Select(t => t.ADto())];

    [HttpGet(RutasDeApuestas.Eventos, Name = OperacionesDeApuestas.ListarEventos)]
    [ProducesResponseType<PaginaEventosDto>(StatusCodes.Status200OK, "application/json")]
    [EndpointSummary("Los eventos, con su mercado principal, ordenados por comienzo.")]
    [EndpointDescription("Sin desde ni hasta, los que empiezan entre 30 días antes y 30 días después del instante de la respuesta.")]
    [ProducesResponseType<ProblemaDto>(StatusCodes.Status400BadRequest, CodigosDeProblema.TipoDeContenido)]
    public async Task<PaginaEventosDto> ListarEventos(
        string? tipo, string? estado, string? desde, string? hasta, string? pagina, string? tamano, CancellationToken cancelacion)
    {
        var consulta = Request.Query;
        var filtro = new FiltroEventos(
            consulta.Id("tipo"), consulta.Estado("estado"), consulta.Fecha("desde"), consulta.Fecha("hasta"),
            consulta.Entero("pagina", 1, 1, int.MaxValue), consulta.Entero("tamano", 20, 1, 100));
        return (await servicio.ListarEventos(filtro, cancelacion)).ADto();
    }

    [HttpGet(RutasDeApuestas.Evento, Name = OperacionesDeApuestas.ObtenerEvento)]
    [ProducesResponseType<EventoDetalleDto>(StatusCodes.Status200OK, "application/json")]
    [EndpointSummary("Un evento, con su mercado principal y sus grupos de mercados.")]
    [ProducesResponseType<ProblemaDto>(StatusCodes.Status404NotFound, CodigosDeProblema.TipoDeContenido)]
    public async Task<EventoDetalleDto> ObtenerEvento(string eventoId, CancellationToken cancelacion) =>
        (await servicio.ObtenerEvento(IdDeEvento(eventoId), cancelacion)).ADto();

    [HttpGet(RutasDeApuestas.Mercados, Name = OperacionesDeApuestas.ListarMercados)]
    [ProducesResponseType<MercadosDeGrupoDto>(StatusCodes.Status200OK, "application/json")]
    [EndpointSummary("Los mercados de un grupo del evento, con sus selecciones y cuotas.")]
    [ProducesResponseType<ProblemaDto>(StatusCodes.Status400BadRequest, CodigosDeProblema.TipoDeContenido)]
    [ProducesResponseType<ProblemaDto>(StatusCodes.Status404NotFound, CodigosDeProblema.TipoDeContenido)]
    public async Task<MercadosDeGrupoDto> ListarMercados(string eventoId, string? grupo, CancellationToken cancelacion)
    {
        if (string.IsNullOrEmpty(grupo))
            throw new ParametroNoValidoException("grupo", "falta el parámetro grupo.");
        if (grupo.Length > 50 || !ClaveDeGrupo().IsMatch(grupo))
            throw new ParametroNoValidoException("grupo", $"la clave de grupo «{grupo}» no es válida.");
        return (await servicio.ListarMercados(IdDeEvento(eventoId), grupo, cancelacion)).ADto();
    }

    [HttpGet(RutasDeApuestas.Cuotas, Name = OperacionesDeApuestas.ObtenerCambiosDeCuotas)]
    [ProducesResponseType<CambiosDeCuotasDto>(StatusCodes.Status200OK, "application/json")]
    [Tags("Cuotas")]
    [EndpointSummary("Lo que ha cambiado en las cuotas y en los mercados desde una marca.")]
    [EndpointDescription("Sin desde, el estado actual de todo lo pedido. Lo normal es recibir los cambios por el hub; esto es para recuperar lo perdido al reconectar.")]
    [ProducesResponseType<ProblemaDto>(StatusCodes.Status400BadRequest, CodigosDeProblema.TipoDeContenido)]
    [ProducesResponseType<ProblemaDto>(StatusCodes.Status404NotFound, CodigosDeProblema.TipoDeContenido)]
    public async Task<CambiosDeCuotasDto> ObtenerCambiosDeCuotas(string eventoId, string? mercados, string? desde, CancellationToken cancelacion)
    {
        var pedidos = Request.Query.Ids("mercados", MercadosMaximos);
        return (await servicio.ObtenerCambios(IdDeEvento(eventoId), pedidos, desde, cancelacion)).ADto();
    }

    // Un id que ni siquiera es un id: tampoco hay ningún evento con él, y se dice igual.
    private static Guid IdDeEvento(string texto) =>
        Guid.TryParse(texto, out var id) ? id : throw new IdDeEventoNoValidoException(texto);

    [GeneratedRegex("^[a-z][a-z0-9-]*$")]
    private static partial Regex ClaveDeGrupo();
}
