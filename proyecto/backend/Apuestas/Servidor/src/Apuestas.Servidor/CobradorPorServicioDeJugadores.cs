using Apuestas.Servicios;
using Jugadores.Dominio.Excepciones;
using Jugadores.Servicios;

namespace Apuestas.Servidor;

// El puerto por el que apuestas cobra, conectado al servicio de jugadores. Hoy los dos van
// en el mismo proceso y es una llamada; el día que jugadores sea otro servicio, esta clase
// será la que le llame por la red, y apuestas no se entera.
//
// También traduce: apuestas no conoce las excepciones de jugadores, solo sus motivos.
internal sealed class CobradorPorServicioDeJugadores(IServicioJugadores jugadores) : ICobradorDeApuestas
{
    public async Task Cobrar(Guid jugadorId, decimal importe, CancellationToken cancelacion = default)
    {
        try
        {
            await jugadores.CobrarApuesta(jugadorId, importe, cancelacion);
        }
        catch (SaldoInsuficienteException error)
        {
            throw new CobroRechazadoException(MotivoRechazoDeCobro.SaldoInsuficiente, error.Message);
        }
        catch (TransicionNoPermitidaException error)
        {
            throw new CobroRechazadoException(MotivoRechazoDeCobro.JugadorNoPuedeApostar, error.Message);
        }
        catch (JugadorNoEncontradoException error)
        {
            throw new CobroRechazadoException(MotivoRechazoDeCobro.JugadorNoEncontrado, error.Message);
        }
    }

    public Task Devolver(Guid jugadorId, decimal importe, CancellationToken cancelacion = default) =>
        jugadores.DevolverApuesta(jugadorId, importe, cancelacion);
}
