using Apuestas.Dominio.Excepciones;
using Comun.Validacion;
using static Apuestas.Dominio.Pruebas.Entorno;

namespace Apuestas.Dominio.Pruebas;

// Lo que depende de cómo está el catálogo en el momento de apostar.
public class PruebasReglasDelBoleto
{
    [Fact]
    public void La_misma_seleccion_no_puede_ir_dos_veces()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var mercado = UnMercado(madrid, UnaSeleccion("Empate", 3.40m), UnaSeleccion("Gana el Barça", 3.75m));
        var evento = UnEvento(mercado);

        var error = Assert.Throws<SeleccionRepetidaException>(
            () => Formalizar(10m, Elegir(evento, mercado, madrid), Elegir(evento, mercado, madrid)));

        Assert.Equal(madrid.Id, error.SeleccionId);
    }

    [Fact]
    public void La_repetida_se_detecta_aunque_haya_otras_en_medio()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var ganador = UnMercado(madrid, UnaSeleccion("Empate", 3.40m), UnaSeleccion("Gana el Barça", 3.75m));
        var si = UnaSeleccion("Sí", 1.50m);
        var ambosMarcan = UnMercado(si, UnaSeleccion("No", 2.40m));
        var evento = UnEvento(ganador, ambosMarcan);

        var error = Assert.Throws<SeleccionRepetidaException>(
            () => Formalizar(10m, Elegir(evento, ambosMarcan, si), Elegir(evento, ganador, madrid), Elegir(evento, ambosMarcan, si)));

        Assert.Equal(si.Id, error.SeleccionId);
    }

    [Theory]
    [InlineData(EstadoMercado.Suspendido)]
    [InlineData(EstadoMercado.Cerrado)]
    [InlineData(EstadoMercado.Anulado)]
    public void Solo_se_apuesta_en_un_mercado_abierto(EstadoMercado estado)
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var mercado = UnMercado(estado, madrid, UnaSeleccion("Empate", 3.40m));
        var evento = UnEvento(mercado);

        var error = Assert.Throws<MercadoNoAdmiteApuestasException>(() => Formalizar(10m, Elegir(evento, mercado, madrid)));

        Assert.Equal(mercado.Id, error.MercadoId);
    }

    [Theory]
    [InlineData(EstadoEvento.Programado)]
    [InlineData(EstadoEvento.EnJuego)]
    [InlineData(EstadoEvento.Interrumpido)]
    public void Se_apuesta_en_un_evento_que_aun_se_puede_jugar(EstadoEvento estado)
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var mercado = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
        var evento = UnEvento(estado, mercado);

        var boleto = Formalizar(10m, Elegir(evento, mercado, madrid));

        Assert.Single(boleto.Lineas);
    }

    // Aunque su mercado siga abierto: el operador puede no haberlo cerrado todavía.
    [Theory]
    [InlineData(EstadoEvento.Finalizado)]
    [InlineData(EstadoEvento.Aplazado)]
    [InlineData(EstadoEvento.Cancelado)]
    public void No_se_apuesta_en_un_evento_finalizado_aplazado_o_cancelado(EstadoEvento estado)
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var mercado = UnMercado(EstadoMercado.Abierto, madrid, UnaSeleccion("Empate", 3.40m));
        var evento = UnEvento(estado, mercado);

        var error = Assert.Throws<MercadoNoAdmiteApuestasException>(() => Formalizar(10m, Elegir(evento, mercado, madrid)));

        Assert.Equal(mercado.Id, error.MercadoId);
    }

    [Fact]
    public void Una_sola_linea_en_un_mercado_cerrado_tumba_el_boleto_entero_y_dice_cual()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var abierto = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
        var si = UnaSeleccion("Sí", 1.50m);
        var suspendido = UnMercado(EstadoMercado.Suspendido, si, UnaSeleccion("No", 2.40m));
        var evento = UnEvento(abierto, suspendido);

        var error = Assert.Throws<MercadoNoAdmiteApuestasException>(
            () => Formalizar(10m, Elegir(evento, abierto, madrid), Elegir(evento, suspendido, si)));

        Assert.Equal(suspendido.Id, error.MercadoId);
    }

    [Fact]
    public void Un_mercado_suspendido_vuelve_a_admitir_apuestas_al_reabrirlo()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var mercado = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
        var evento = UnEvento(mercado);

        evento.SuspenderMercado(mercado.Id);
        Assert.Throws<MercadoNoAdmiteApuestasException>(() => Formalizar(10m, Elegir(evento, mercado, madrid)));

        evento.ReabrirMercado(mercado.Id);
        Assert.Single(Formalizar(10m, Elegir(evento, mercado, madrid)).Lineas);
    }

    // El jugador apuesta a la cuota que vio. Da igual que la nueva sea mejor o peor para él.
    [Theory]
    [InlineData("1.84")]
    [InlineData("1.86")]
    [InlineData("3.00")]
    public void Si_la_cuota_ya_no_es_la_que_vio_el_jugador_no_se_formaliza(string vigente)
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var mercado = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
        var evento = UnEvento(mercado);
        var elegida = Elegir(evento, mercado, madrid);
        evento.CambiarCuota(madrid.Id, Decimal(vigente), Validador);

        var error = Assert.Throws<CuotaCambiadaException>(() => Formalizar(10m, elegida));

        Assert.Equal(madrid.Id, error.SeleccionId);
        Assert.Equal(1.85m, error.CuotaVista);
        Assert.Equal(Decimal(vigente), error.CuotaVigente);
    }

    [Fact]
    public void Si_la_cuota_cambio_y_volvio_a_la_que_vio_se_formaliza()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var mercado = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
        var evento = UnEvento(mercado);
        evento.CambiarCuota(madrid.Id, 2.00m, Validador);
        evento.CambiarCuota(madrid.Id, 1.85m, Validador);

        var boleto = Formalizar(10m, new SeleccionElegida(evento, mercado, madrid, 1.85m));

        Assert.Equal(1.85m, Assert.Single(boleto.Lineas).CuotaAceptada);
    }

    [Fact]
    public void La_cuota_cambiada_de_cualquier_linea_tumba_el_boleto_y_dice_cual()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var ganador = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
        var si = UnaSeleccion("Sí", 1.50m);
        var ambosMarcan = UnMercado(si, UnaSeleccion("No", 2.40m));
        var evento = UnEvento(ganador, ambosMarcan);

        var error = Assert.Throws<CuotaCambiadaException>(
            () => Formalizar(10m, Elegir(evento, ganador, madrid), new SeleccionElegida(evento, ambosMarcan, si, 1.55m)));

        Assert.Equal(si.Id, error.SeleccionId);
        Assert.Equal(1.55m, error.CuotaVista);
        Assert.Equal(1.50m, error.CuotaVigente);
    }

    [Theory]
    [InlineData("0")]
    [InlineData("-5")]
    [InlineData("10.555")]
    public void Un_importe_no_valido_no_formaliza_nada(string importe)
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var mercado = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
        var evento = UnEvento(mercado);

        var error = Assert.Throws<ObjetoInvalidoException>(() => Formalizar(Decimal(importe), Elegir(evento, mercado, madrid)));

        Assert.Contains(error.Errores, e => e.Campo == "Importe");
    }

    [Fact]
    public void El_importe_minimo_es_un_centimo()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 2.50m);
        var mercado = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
        var evento = UnEvento(mercado);

        var boleto = Formalizar(0.01m, Elegir(evento, mercado, madrid));

        Assert.Equal(0.01m, boleto.TotalApostado);
        // 0,025
        Assert.Equal(0.03m, boleto.GananciaPosible);
    }

    [Fact]
    public void Un_boleto_sin_selecciones_no_se_formaliza()
    {
        var error = Assert.Throws<ObjetoInvalidoException>(() => Formalizar(10m));

        var unico = Assert.Single(error.Errores);
        Assert.Equal("Lineas", unico.Campo);
        Assert.Equal("Un boleto tiene al menos una selección.", unico.Mensaje);
    }

    [Fact]
    public void Un_boleto_tiene_que_ser_de_un_jugador()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var mercado = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
        var evento = UnEvento(mercado);

        var error = Assert.Throws<ObjetoInvalidoException>(
            () => Boleto.Formalizar(Guid.Empty, 10m, [Elegir(evento, mercado, madrid)], NadaApostado, Reloj, Validador, Canal));

        Assert.Equal("JugadorId", Assert.Single(error.Errores).Campo);
    }
}
