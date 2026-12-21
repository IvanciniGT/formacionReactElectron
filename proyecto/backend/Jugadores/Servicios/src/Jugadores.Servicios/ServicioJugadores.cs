using Comun.Validacion;
using Jugadores.Dominio;
using Jugadores.Repositorios;

namespace Jugadores.Servicios;

internal sealed class ServicioJugadores(IRepositorioJugadores jugadores, IValidador validador, TimeProvider reloj) : IServicioJugadores
{
    public async Task<Jugador> Obtener(Guid jugadorId, CancellationToken cancelacion = default) =>
        await jugadores.Obtener(jugadorId, cancelacion) ?? throw new JugadorNoEncontradoException(jugadorId);

    public Task<Jugador?> BuscarPorEmail(string email, CancellationToken cancelacion = default) =>
        jugadores.BuscarPorEmail(email, cancelacion);

    public async Task<Jugador> Registrar(DatosDeRegistro datos, CancellationToken cancelacion = default)
    {
        var jugador = Jugador.Registrar(datos.Nombre, datos.Apellidos, datos.Email, datos.DocumentoIdentidad, datos.FechaNacimiento, validador);
        await jugadores.Guardar(jugador, cancelacion);
        return jugador;
    }

    public async Task<Guid> SubirDocumento(Guid jugadorId, TipoDocumento tipo, string referencia, CancellationToken cancelacion = default)
    {
        var jugador = await Obtener(jugadorId, cancelacion);
        var documento = jugador.SubirDocumento(tipo, referencia, reloj, validador);
        await jugadores.Guardar(jugador, cancelacion);
        return documento.Id;
    }

    public Task ValidarDocumento(Guid jugadorId, Guid documentoId, CancellationToken cancelacion = default) =>
        Cambiar(jugadorId, jugador => jugador.ValidarDocumento(documentoId), cancelacion);

    public Task Depositar(Guid jugadorId, decimal importe, CancellationToken cancelacion = default) =>
        Cambiar(jugadorId, jugador => jugador.Depositar(importe, reloj, validador), cancelacion);

    public Task CobrarApuesta(Guid jugadorId, decimal importe, CancellationToken cancelacion = default) =>
        Cambiar(jugadorId, jugador => jugador.Apostar(importe, reloj, validador), cancelacion);

    public Task DevolverApuesta(Guid jugadorId, decimal importe, CancellationToken cancelacion = default) =>
        Cambiar(jugadorId, jugador => jugador.DevolverApuesta(importe, reloj, validador), cancelacion);

    // Traer el agregado, pedirle el cambio (él sabe si se puede) y guardarlo.
    private async Task Cambiar(Guid jugadorId, Action<Jugador> cambio, CancellationToken cancelacion)
    {
        var jugador = await Obtener(jugadorId, cancelacion);
        cambio(jugador);
        await jugadores.Guardar(jugador, cancelacion);
    }
}
