using Apuestas.Dominio.Excepciones;
using System.Globalization;
using Apuestas.Dominio;
using Apuestas.Repositorios;
using Comun.Validacion;

namespace Apuestas.Servicios;

// Cada cambio: lo decide el dominio, se guarda con su apunte en el registro, y se anuncia.
// En ese orden: no se anuncia nada que no esté guardado.
internal sealed class ServicioOperacion(
    IRepositorioCatalogo catalogo, INotificadorDeCambios notificador, IValidador validador, TimeProvider reloj) : IServicioOperacion
{
    public async Task CambiarCuota(Guid seleccionId, decimal cuota, CancellationToken cancelacion = default)
    {
        var evento = (await catalogo.EventosDeSelecciones([seleccionId], cancelacion)).FirstOrDefault()
            ?? throw new SeleccionNoEncontradaException(seleccionId);
        var mercado = evento.CambiarCuota(seleccionId, cuota, validador);
        var seleccion = mercado.Buscar(seleccionId)!;

        var marca = await catalogo.GuardarCambioDeCuota(evento.Id, mercado, seleccion, cancelacion);
        await Anunciar(evento.Id, marca, [new CuotaDeSeleccion(mercado.Id, seleccion)], [], cancelacion);
    }

    public Task SuspenderMercado(Guid mercadoId, CancellationToken cancelacion = default) =>
        CambiarMercado(mercadoId, (evento, id) => evento.SuspenderMercado(id), cancelacion);

    public Task ReabrirMercado(Guid mercadoId, CancellationToken cancelacion = default) =>
        CambiarMercado(mercadoId, (evento, id) => evento.ReabrirMercado(id), cancelacion);

    private async Task CambiarMercado(Guid mercadoId, Func<Evento, Guid, Mercado> cambio, CancellationToken cancelacion)
    {
        var evento = await catalogo.EventoDeMercado(mercadoId, cancelacion) ?? throw new MercadoNoEncontradoException(mercadoId);
        var mercado = cambio(evento, mercadoId);

        var marca = await catalogo.GuardarCambioDeMercado(evento.Id, mercado, cancelacion);
        await Anunciar(evento.Id, marca, [], [mercado], cancelacion);
    }

    private Task Anunciar(Guid eventoId, long marca, IReadOnlyList<CuotaDeSeleccion> cuotas, IReadOnlyList<Mercado> mercados, CancellationToken cancelacion) =>
        notificador.Notificar(
            eventoId, new CambiosDeCuotas(marca.ToString(CultureInfo.InvariantCulture), reloj.GetUtcNow(), cuotas, mercados), cancelacion);
}
