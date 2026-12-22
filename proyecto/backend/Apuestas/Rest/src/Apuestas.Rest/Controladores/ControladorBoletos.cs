using Apuestas.Rest.Modelos;
using Apuestas.Servicios;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace Apuestas.Rest.Controladores;

// Atiende las operaciones de los boletos (IApiBoletos). El jugador es el de la petición:
// lo pone la autenticación, y sin él no se entra.
[ApiController]
[Authorize]
[Tags("Boletos")]
public sealed class ControladorBoletos(IServicioBoletos servicio) : ControllerBase, IApiBoletos
{
    [HttpGet(RutasDeApuestas.Boletos, Name = OperacionesDeApuestas.ListarBoletos)]
    [ProducesResponseType<IReadOnlyList<BoletoDto>>(StatusCodes.Status200OK, "application/json")]
    [EndpointSummary("Los boletos del jugador, el último el primero.")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized, CodigosDeProblema.TipoDeContenido)]
    public async Task<IReadOnlyList<BoletoDto>> ListarBoletos(CancellationToken cancelacion) =>
        [.. (await servicio.ListarDeJugador(User.Id(), cancelacion)).Select(b => b.ADto())];

    [HttpPost(RutasDeApuestas.Boletos, Name = OperacionesDeApuestas.FormalizarBoleto)]
    [EndpointSummary("Formaliza un boleto: comprueba que todo se puede apostar a la cuota que el jugador vio, le cobra y lo guarda.")]
    [EndpointDescription("409: algo ha cambiado desde que el jugador hizo el boleto (CuotaCambiada, MercadoNoAdmiteApuestas, SaldoInsuficiente). 422: el boleto no se puede formalizar tal como viene (BoletoNoValido, SeleccionNoEncontrada, SeleccionRepetida, TodasLasSelecciones).")]
    [Consumes("application/json")]
    [ProducesResponseType<BoletoDto>(StatusCodes.Status201Created, "application/json")]
    [ProducesResponseType<ProblemaDto>(StatusCodes.Status400BadRequest, CodigosDeProblema.TipoDeContenido)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized, CodigosDeProblema.TipoDeContenido)]
    [ProducesResponseType<ProblemaDto>(StatusCodes.Status403Forbidden, CodigosDeProblema.TipoDeContenido)]
    [ProducesResponseType<ProblemaDto>(StatusCodes.Status409Conflict, CodigosDeProblema.TipoDeContenido)]
    [ProducesResponseType<ProblemaDto>(StatusCodes.Status422UnprocessableEntity, CodigosDeProblema.TipoDeContenido)]
    public async Task<BoletoDto> FormalizarBoleto(NuevoBoletoDto nuevo, CancellationToken cancelacion)
    {
        // MAPEADOR
        Invariantes.Enumerados.CanalDeVenta canalDeVentaInterno = nuevo.canalDeVenta switch
        {

            CanalDeVenta.Mobile => Invariantes.Enumerados.CanalDeVenta.Mobile,
            CanalDeVenta.Web => Invariantes.Enumerados.CanalDeVenta.Web,
            _ => Invariantes.Enumerados.CanalDeVenta.NO_INFORMADO,
        };
        var datos = new NuevoBoleto(nuevo.Importe, [.. (nuevo.Lineas ?? []).Select(l => new LineaNueva(l.SeleccionId, l.Cuota))], canalDeVentaInterno);
        // FIN MAPEADOR
        // Todo: Sacar de aqui a un fichero propio


        var boleto = await servicio.Formalizar(User.Id(), datos, cancelacion);
        // Creado, y dónde está: la firma del API devuelve el boleto, y el status se pone aquí.
        Response.StatusCode = StatusCodes.Status201Created;
        Response.Headers.Location = $"{RutasDeApuestas.Boletos}/{boleto.Id}";
        return boleto.ADto();
    }
}
