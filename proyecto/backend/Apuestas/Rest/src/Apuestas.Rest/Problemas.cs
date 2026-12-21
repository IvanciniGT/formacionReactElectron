using Apuestas.Dominio.Excepciones;
using Apuestas.Rest.Modelos;
using Apuestas.Servicios;
using Comun.Validacion;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Http;

namespace Apuestas.Rest;

// Cómo se dice cada error. Los servicios y el dominio lanzan excepciones; aquí, y solo
// aquí, se decide qué status y qué código le toca a cada una.
internal sealed class ManejadorDeErrores : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext contexto, Exception error, CancellationToken cancelacion)
    {
        var problema = Problemas.De(error);
        if (problema is null) return false;
        await Problemas.Resultado(problema).ExecuteAsync(contexto);
        return true;
    }
}

internal static class Problemas
{
    public const string TipoDeContenido = CodigosDeProblema.TipoDeContenido;

    public static IResult Resultado(ProblemaDto problema) => Results.Json(problema, contentType: TipoDeContenido, statusCode: problema.Status);

    private static ProblemaDto EventoNoEncontrado(string eventoId) => Crear(CodigosDeProblema.EventoNoEncontrado, StatusCodes.Status404NotFound, "Evento no encontrado", $"No hay ningún evento visible con id {eventoId}.") with { EventoId = eventoId };

    // null: no es un error de este API, y sigue su camino (acabará en un 500).
    public static ProblemaDto? De(Exception error) => error switch
    {
        EventoNoEncontradoException e => EventoNoEncontrado(e.EventoId.ToString()),
        IdDeEventoNoValidoException e => EventoNoEncontrado(e.Texto),
        ParametroNoValidoException e =>
            Crear(CodigosDeProblema.ParametroNoValido, StatusCodes.Status400BadRequest, "Petición incorrecta", e.Message) with { Parametro = e.Parametro },
        // Lo que sigue es de formalizar un boleto. 409: el boleto era correcto, pero el
        // catálogo o la cuenta ya no están como cuando el jugador lo hizo; puede volver a
        // intentarlo viendo lo de ahora. 422: el boleto no se puede formalizar nunca tal como viene.
        CuotaCambiadaException e =>
            Crear(CodigosDeProblema.CuotaCambiada, StatusCodes.Status409Conflict, "La cuota ha cambiado", e.Message) with { SeleccionId = e.SeleccionId, CuotaVigente = e.CuotaVigente },
        MercadoNoAdmiteApuestasException e =>
            Crear(CodigosDeProblema.MercadoNoAdmiteApuestas, StatusCodes.Status409Conflict, "El mercado no admite apuestas", e.Message) with { MercadoId = e.MercadoId },
        CobroRechazadoException { Motivo: MotivoRechazoDeCobro.SaldoInsuficiente } e =>
            Crear(CodigosDeProblema.SaldoInsuficiente, StatusCodes.Status409Conflict, "Saldo insuficiente", e.Message),
        CobroRechazadoException e =>
            Crear(CodigosDeProblema.JugadorNoPuedeApostar, StatusCodes.Status403Forbidden, "El jugador no puede apostar", e.Message),
        SeleccionNoEncontradaException e =>
            Crear(CodigosDeProblema.SeleccionNoEncontrada, StatusCodes.Status422UnprocessableEntity, "Selección no encontrada", e.Message) with { SeleccionId = e.SeleccionId },
        SeleccionRepetidaException e =>
            Crear(CodigosDeProblema.SeleccionRepetida, StatusCodes.Status422UnprocessableEntity, "Selección repetida", e.Message) with { SeleccionId = e.SeleccionId },
        TodasLasSeleccionesException e =>
            Crear(CodigosDeProblema.TodasLasSelecciones, StatusCodes.Status422UnprocessableEntity, "No se puede apostar a todas", e.Message) with { MercadoId = e.MercadoId },
        ObjetoInvalidoException e =>
            Crear(CodigosDeProblema.BoletoNoValido, StatusCodes.Status422UnprocessableEntity, "El boleto no es válido", e.Message)
                with { Errores = [.. e.Errores.Select(x => new ErrorDeCampoDto(x.Campo, x.Mensaje))] },
        // El cuerpo no se ha podido leer: no es JSON, o no tiene la forma de lo que se pide.
        // Sin esto acababa en un 500, que es decirle al cliente que el fallo es nuestro.
        BadHttpRequestException =>
            Crear(CodigosDeProblema.PeticionNoValida, StatusCodes.Status400BadRequest, "Petición incorrecta", "El cuerpo de la petición no se ha podido leer."),
        _ => null,
    };

    public static ProblemaDto Crear(string codigo, int status, string titulo, string detalle) =>
        new($"urn:apuestas-deportivas:problema:{codigo}", titulo, status, codigo, detalle);
}

// Lo que llega en la ruta donde va el id del evento no es un id.
internal sealed class IdDeEventoNoValidoException(string texto) : Exception($"«{texto}» no es un id de evento.")
{
    public string Texto { get; } = texto;
}
