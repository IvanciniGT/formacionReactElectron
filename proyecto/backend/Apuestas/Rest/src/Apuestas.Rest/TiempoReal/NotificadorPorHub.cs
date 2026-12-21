using Apuestas.Servicios;
using Microsoft.AspNetCore.SignalR;

namespace Apuestas.Rest.TiempoReal;

// El puerto de los servicios para avisar de un cambio, hecho con el hub: a cada conexión
// suscrita al evento le manda lo que le toca, que son los mercados que tiene en pantalla.
internal sealed class NotificadorPorHub(IHubContext<HubCatalogo> hub, RegistroDeSuscripciones suscripciones) : INotificadorDeCambios
{
    public async Task Notificar(Guid eventoId, CambiosDeCuotas cambios, CancellationToken cancelacion = default)
    {
        foreach (var (conexion, mercados) in suscripciones.De(eventoId))
        {
            var suyos = mercados is null
                ? cambios
                : cambios with
                {
                    Cuotas = [.. cambios.Cuotas.Where(c => mercados.Contains(c.MercadoId))],
                    Mercados = [.. cambios.Mercados.Where(m => mercados.Contains(m.Id))],
                };
            if (suyos.Cuotas.Count == 0 && suyos.Mercados.Count == 0) continue;
            await hub.Clients.Client(conexion).SendAsync(HubCatalogo.MensajeCambios, suyos.AMensaje(eventoId), cancelacion);
        }
    }
}
