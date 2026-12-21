using Apuestas.Rest.Modelos;
using Apuestas.Servicios;
using Microsoft.AspNetCore.SignalR;

namespace Apuestas.Rest.TiempoReal;

// El tiempo real del catálogo, por SignalR. El frontal se suscribe a los eventos que tiene
// en pantalla y recibe sus cambios según ocurren.
//
// Los errores viajan como HubException con el código del contrato al principio del texto:
// es lo único que SignalR deja llegar al otro lado.
internal sealed class HubCatalogo(IServicioCatalogo catalogo, RegistroDeSuscripciones suscripciones) : Hub
{
    public const string MensajeCambios = MensajesDelHubDelCatalogo.Cambios;

    public async Task Suscribir(SuscripcionDto suscripcion)
    {
        if (string.IsNullOrEmpty(suscripcion.Desde))
            throw new HubException("ParametroNoValido: falta la marca desde la que suscribirse.");

        var mercados = suscripcion.Mercados?.ToHashSet();
        CambiosDeCuotas pendientes;
        try
        {
            // Lo que ha cambiado desde que el frontal pintó el evento hasta ahora. De paso
            // comprueba que el evento existe y que la marca vale.
            pendientes = await catalogo.ObtenerCambios(suscripcion.EventoId, mercados, suscripcion.Desde, Context.ConnectionAborted);
        }
        catch (EventoNoEncontradoException error)
        {
            throw new HubException($"EventoNoEncontrado: {error.Message}");
        }
        catch (ParametroNoValidoException error)
        {
            throw new HubException($"ParametroNoValido: {error.Message}");
        }

        if (!suscripciones.Suscribir(Context.ConnectionId, suscripcion.EventoId, mercados))
            throw new HubException($"DemasiadasSuscripciones: una conexión admite {RegistroDeSuscripciones.MaximoPorConexion} eventos.");

        // Un cambio que ocurra justo ahora puede llegar dos veces, por aquí y por el aviso:
        // no importa, porque lo que viaja es el valor actual, no «cuánto ha cambiado».
        if (pendientes.Cuotas.Count > 0 || pendientes.Mercados.Count > 0)
            await Clients.Caller.SendAsync(MensajeCambios, pendientes.AMensaje(suscripcion.EventoId), Context.ConnectionAborted);
    }

    // Cancelar sin estar suscrito no es un error.
    public Task Cancelar(CancelacionDto cancelacion)
    {
        suscripciones.Cancelar(Context.ConnectionId, cancelacion.EventoId);
        return Task.CompletedTask;
    }

    public override Task OnDisconnectedAsync(Exception? error)
    {
        suscripciones.Olvidar(Context.ConnectionId);
        return base.OnDisconnectedAsync(error);
    }
}

internal static class MensajesDelHub
{
    public static CambiosDto AMensaje(this CambiosDeCuotas cambios, Guid eventoId) =>
        new(eventoId, cambios.Marca, cambios.Instante.UtcDateTime, [.. cambios.Cuotas.Select(c => c.ADto())], [.. cambios.Mercados.Select(m => m.ACambio())]);
}
