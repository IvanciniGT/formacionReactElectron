using Apuestas.Dominio.Excepciones;
using Apuestas.Dominio;
using Apuestas.Repositorios;
using Comun.Validacion;

namespace Apuestas.Servicios;

internal sealed class ServicioBoletos(
    IRepositorioCatalogo catalogo, IRepositorioBoletos boletos, ICobradorDeApuestas cobrador, IValidador validador, TimeProvider reloj)
    : IServicioBoletos
{
    public async Task<Boleto> Formalizar(Guid jugadorId, NuevoBoleto datos, CancellationToken cancelacion = default)
    {
        // El catálogo de ahora, no el que vio el jugador: lo que vio viene en cada línea.
        var eventos = await catalogo.EventosDeSelecciones([.. datos.Lineas.Select(l => l.SeleccionId)], cancelacion);
        var elegidas = datos.Lineas.Select(linea => Elegida(eventos, linea)).ToList();
        var yaApostadas = await boletos.SeleccionesApostadas(jugadorId, [.. elegidas.Select(e => e.Mercado.Id).Distinct()], cancelacion);

        // Aquí están las reglas: si algo no se puede, lanza y no se ha tocado nada.
        var boleto = Boleto.Formalizar(jugadorId, datos.Importe, elegidas, yaApostadas, reloj, validador, datos.canalDeVenta);

        // La cuenta del jugador es de otro servicio: no entra en la transacción del boleto.
        // Se cobra primero, y si el boleto no llega a guardarse, se devuelve.
        await cobrador.Cobrar(jugadorId, boleto.TotalApostado, cancelacion);
        try
        {
            await boletos.Guardar(boleto, cancelacion);
        }
        catch
        {
            // Sin el token de cancelación: aunque quien llamaba se haya ido, el dinero vuelve.
            await cobrador.Devolver(jugadorId, boleto.TotalApostado, CancellationToken.None);
            throw;
        }
        return boleto;
    }

    public Task<IReadOnlyList<Boleto>> ListarDeJugador(Guid jugadorId, CancellationToken cancelacion = default) =>
        boletos.DeJugador(jugadorId, cancelacion);

    private static SeleccionElegida Elegida(IReadOnlyList<Evento> eventos, LineaNueva linea)
    {
        foreach (var evento in eventos)
        {
            if (evento.MercadoDe(linea.SeleccionId) is { } mercado)
                return new SeleccionElegida(evento, mercado, mercado.Buscar(linea.SeleccionId)!, linea.Cuota);
        }
        throw new SeleccionNoEncontradaException(linea.SeleccionId);
    }
}
