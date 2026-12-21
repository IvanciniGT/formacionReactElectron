using Apuestas.Dominio.Excepciones;
using Apuestas.Dominio;

namespace Apuestas.Servicios;

// Las apuestas de un jugador.
public interface IServicioBoletos
{
    // Comprueba contra el catálogo de ahora que todo se puede apostar y a la cuota que el
    // jugador vio, le cobra y guarda el boleto. Si no llega a guardarlo, le devuelve lo cobrado.
    /// <exception cref="SeleccionNoEncontradaException">Si alguna selección no existe.</exception>
    /// <exception cref="CobroRechazadoException">Si al jugador no se le puede cobrar.</exception>
    /// <exception cref="InvalidOperationException">Las del dominio: cuota cambiada, mercado que no admite apuestas, todas las selecciones de un mercado, selección repetida.</exception>
    Task<Boleto> Formalizar(Guid jugadorId, NuevoBoleto datos, CancellationToken cancelacion = default);

    // Los suyos, el último el primero.
    Task<IReadOnlyList<Boleto>> ListarDeJugador(Guid jugadorId, CancellationToken cancelacion = default);
}
