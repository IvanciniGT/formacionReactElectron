using Apuestas.Dominio.Excepciones;
using static Apuestas.Dominio.Pruebas.Entorno;

namespace Apuestas.Dominio.Pruebas;

public class PruebasSuspenderYReabrirMercado
{
    private static (Evento Evento, Mercado Mercado, Mercado Otro) Con(EstadoMercado estado)
    {
        var mercado = UnMercado(estado, UnaSeleccion("Gana el Madrid", 1.85m), UnaSeleccion("Empate", 3.40m));
        var otro = UnMercado(estado, UnaSeleccion("Sí", 1.50m), UnaSeleccion("No", 2.40m));
        return (UnEvento(otro, mercado), mercado, otro);
    }

    [Fact]
    public void Suspender_un_mercado_abierto_lo_deja_suspendido_y_sin_admitir_apuestas()
    {
        var (evento, mercado, _) = Con(EstadoMercado.Abierto);
        Assert.True(mercado.AdmiteApuestas);

        var devuelto = evento.SuspenderMercado(mercado.Id);

        Assert.Same(mercado, devuelto);
        Assert.Equal(EstadoMercado.Suspendido, mercado.Estado);
        Assert.False(mercado.AdmiteApuestas);
    }

    [Fact]
    public void Suspender_un_mercado_no_toca_los_demas_del_evento()
    {
        var (evento, mercado, otro) = Con(EstadoMercado.Abierto);

        evento.SuspenderMercado(mercado.Id);

        Assert.Equal(EstadoMercado.Abierto, otro.Estado);
        Assert.True(otro.AdmiteApuestas);
    }

    [Theory]
    [InlineData(EstadoMercado.Suspendido, "No se puede suspender un mercado en estado Suspendido.")]
    [InlineData(EstadoMercado.Cerrado, "No se puede suspender un mercado en estado Cerrado.")]
    [InlineData(EstadoMercado.Anulado, "No se puede suspender un mercado en estado Anulado.")]
    public void Solo_se_suspende_un_mercado_abierto(EstadoMercado estado, string mensaje)
    {
        var (evento, mercado, _) = Con(estado);

        var error = Assert.Throws<TransicionNoPermitidaException>(() => evento.SuspenderMercado(mercado.Id));

        Assert.Equal(mensaje, error.Message);
        Assert.Equal(estado, mercado.Estado);
    }

    [Fact]
    public void Reabrir_un_mercado_suspendido_lo_deja_abierto_y_admitiendo_apuestas()
    {
        var (evento, mercado, _) = Con(EstadoMercado.Suspendido);
        Assert.False(mercado.AdmiteApuestas);

        var devuelto = evento.ReabrirMercado(mercado.Id);

        Assert.Same(mercado, devuelto);
        Assert.Equal(EstadoMercado.Abierto, mercado.Estado);
        Assert.True(mercado.AdmiteApuestas);
    }

    [Fact]
    public void Reabrir_un_mercado_no_toca_los_demas_del_evento()
    {
        var (evento, mercado, otro) = Con(EstadoMercado.Suspendido);

        evento.ReabrirMercado(mercado.Id);

        Assert.Equal(EstadoMercado.Suspendido, otro.Estado);
    }

    // Cerrado y anulado son definitivos.
    [Theory]
    [InlineData(EstadoMercado.Abierto, "No se puede reabrir un mercado en estado Abierto.")]
    [InlineData(EstadoMercado.Cerrado, "No se puede reabrir un mercado en estado Cerrado.")]
    [InlineData(EstadoMercado.Anulado, "No se puede reabrir un mercado en estado Anulado.")]
    public void Solo_se_reabre_un_mercado_suspendido(EstadoMercado estado, string mensaje)
    {
        var (evento, mercado, _) = Con(estado);

        var error = Assert.Throws<TransicionNoPermitidaException>(() => evento.ReabrirMercado(mercado.Id));

        Assert.Equal(mensaje, error.Message);
        Assert.Equal(estado, mercado.Estado);
    }

    [Fact]
    public void Se_puede_suspender_y_reabrir_las_veces_que_haga_falta()
    {
        var (evento, mercado, _) = Con(EstadoMercado.Abierto);

        evento.SuspenderMercado(mercado.Id);
        evento.ReabrirMercado(mercado.Id);
        evento.SuspenderMercado(mercado.Id);

        Assert.Equal(EstadoMercado.Suspendido, mercado.Estado);
    }

    [Fact]
    public void Un_mercado_que_no_es_del_evento_no_se_encuentra()
    {
        var (evento, mercado, _) = Con(EstadoMercado.Abierto);
        var ajeno = new Guid("00000000-0000-0000-0000-0000000000bb");

        Assert.Equal(ajeno, Assert.Throws<MercadoNoEncontradoException>(() => evento.SuspenderMercado(ajeno)).MercadoId);
        Assert.Equal(ajeno, Assert.Throws<MercadoNoEncontradoException>(() => evento.ReabrirMercado(ajeno)).MercadoId);
        // El id de una selección no es el de un mercado.
        Assert.Throws<MercadoNoEncontradoException>(() => evento.SuspenderMercado(mercado.Selecciones[0].Id));
    }

    [Theory]
    [InlineData(EstadoMercado.Abierto, true)]
    [InlineData(EstadoMercado.Suspendido, false)]
    [InlineData(EstadoMercado.Cerrado, false)]
    [InlineData(EstadoMercado.Anulado, false)]
    public void Solo_un_mercado_abierto_admite_apuestas(EstadoMercado estado, bool admite) =>
        Assert.Equal(admite, UnMercado(estado, UnaSeleccion("Sí", 1.50m)).AdmiteApuestas);
}
