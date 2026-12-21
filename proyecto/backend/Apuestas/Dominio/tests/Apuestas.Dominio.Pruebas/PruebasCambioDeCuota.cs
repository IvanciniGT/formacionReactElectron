using Apuestas.Dominio.Excepciones;
using Comun.Validacion;
using static Apuestas.Dominio.Pruebas.Entorno;

namespace Apuestas.Dominio.Pruebas;

public class PruebasCambioDeCuota
{
    private readonly Seleccion madrid = UnaSeleccion("Gana el Madrid", 1.85m);
    private readonly Seleccion empate = UnaSeleccion("Empate", 3.40m);
    private readonly Seleccion si = UnaSeleccion("Sí", 1.50m);
    private readonly Mercado ganador;
    private readonly Mercado ambosMarcan;
    private readonly Evento evento;

    public PruebasCambioDeCuota()
    {
        ganador = UnMercado(madrid, empate);
        ambosMarcan = UnMercado(si, UnaSeleccion("No", 2.40m));
        evento = UnEvento(ganador, ambosMarcan);
    }

    [Fact]
    public void Si_la_cuota_sube_la_tendencia_es_sube()
    {
        evento.CambiarCuota(madrid.Id, 1.86m, Validador);

        Assert.Equal(1.86m, madrid.Cuota);
        Assert.Equal(Tendencia.Sube, madrid.Tendencia);
    }

    [Fact]
    public void Si_la_cuota_baja_la_tendencia_es_baja()
    {
        evento.CambiarCuota(madrid.Id, 1.84m, Validador);

        Assert.Equal(1.84m, madrid.Cuota);
        Assert.Equal(Tendencia.Baja, madrid.Tendencia);
    }

    [Fact]
    public void Si_llega_la_misma_cuota_la_tendencia_es_igual()
    {
        evento.CambiarCuota(madrid.Id, 2.00m, Validador);

        evento.CambiarCuota(madrid.Id, 2.00m, Validador);

        Assert.Equal(2.00m, madrid.Cuota);
        Assert.Equal(Tendencia.Igual, madrid.Tendencia);
    }

    // 1,85 → 2,50 → 2,00: sigue por encima de la inicial, pero el último movimiento fue a la baja.
    [Fact]
    public void La_tendencia_es_respecto_a_la_cuota_anterior_no_a_la_inicial()
    {
        evento.CambiarCuota(madrid.Id, 2.50m, Validador);

        evento.CambiarCuota(madrid.Id, 2.00m, Validador);

        Assert.Equal(Tendencia.Baja, madrid.Tendencia);
    }

    [Fact]
    public void La_cuota_inicial_no_se_mueve()
    {
        evento.CambiarCuota(madrid.Id, 2.50m, Validador);
        evento.CambiarCuota(madrid.Id, 1.20m, Validador);

        Assert.Equal(1.85m, madrid.CuotaInicial);
        Assert.Equal(1.20m, madrid.Cuota);
    }

    [Fact]
    public void Devuelve_el_mercado_de_la_seleccion_que_es_lo_que_hay_que_guardar()
    {
        Assert.Same(ambosMarcan, evento.CambiarCuota(si.Id, 1.60m, Validador));
        Assert.Same(ganador, evento.CambiarCuota(empate.Id, 3.50m, Validador));
    }

    [Fact]
    public void Solo_cambia_la_seleccion_indicada()
    {
        evento.CambiarCuota(madrid.Id, 2.00m, Validador);

        Assert.Equal(3.40m, empate.Cuota);
        Assert.Equal(Tendencia.Igual, empate.Tendencia);
        Assert.Equal(1.50m, si.Cuota);
        Assert.Equal(Tendencia.Igual, si.Tendencia);
    }

    [Fact]
    public void Una_seleccion_que_no_es_del_evento_no_se_encuentra()
    {
        var ajena = new Guid("00000000-0000-0000-0000-0000000000aa");

        var error = Assert.Throws<SeleccionNoEncontradaException>(() => evento.CambiarCuota(ajena, 2.00m, Validador));

        Assert.Equal(ajena, error.SeleccionId);
    }

    // Suspendido es pasajero: las cuotas se siguen moviendo para cuando reabra.
    [Fact]
    public void En_un_mercado_suspendido_las_cuotas_se_siguen_moviendo()
    {
        evento.SuspenderMercado(ganador.Id);

        evento.CambiarCuota(madrid.Id, 2.20m, Validador);

        Assert.Equal(2.20m, madrid.Cuota);
        Assert.Equal(Tendencia.Sube, madrid.Tendencia);
    }

    [Theory]
    [InlineData(EstadoMercado.Cerrado, "No se puede cambiar una cuota de un mercado en estado Cerrado.")]
    [InlineData(EstadoMercado.Anulado, "No se puede cambiar una cuota de un mercado en estado Anulado.")]
    public void En_un_mercado_cerrado_o_anulado_las_cuotas_ya_no_cambian(EstadoMercado estado, string mensaje)
    {
        var seleccion = UnaSeleccion("Gana el Madrid", 1.85m);
        var acabado = UnEvento(UnMercado(estado, seleccion, UnaSeleccion("Empate", 3.40m)));

        var error = Assert.Throws<TransicionNoPermitidaException>(() => acabado.CambiarCuota(seleccion.Id, 2.00m, Validador));

        Assert.Equal(mensaje, error.Message);
        Assert.Equal(1.85m, seleccion.Cuota);
        Assert.Equal(Tendencia.Igual, seleccion.Tendencia);
    }

    // Una cuota de 1,00 o menos no paga nada.
    [Theory]
    [InlineData("1")]
    [InlineData("0.99")]
    [InlineData("0")]
    [InlineData("-2")]
    [InlineData("1.855")]
    public void Una_cuota_no_valida_se_rechaza_y_la_seleccion_queda_como_estaba(string cuota)
    {
        // Con tendencia previa, para ver que también se restaura y no se queda en la del intento.
        evento.CambiarCuota(madrid.Id, 1.50m, Validador);

        var error = Assert.Throws<ObjetoInvalidoException>(() => evento.CambiarCuota(madrid.Id, Decimal(cuota), Validador));

        Assert.Equal("Cuota", Assert.Single(error.Errores).Campo);
        Assert.Equal(1.50m, madrid.Cuota);
        Assert.Equal(Tendencia.Baja, madrid.Tendencia);
    }

    [Fact]
    public void La_cuota_mas_baja_que_se_admite_es_1_01()
    {
        evento.CambiarCuota(madrid.Id, 1.01m, Validador);

        Assert.Equal(1.01m, madrid.Cuota);
        Assert.Equal(Tendencia.Baja, madrid.Tendencia);
    }
}
