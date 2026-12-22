using static Apuestas.Dominio.Pruebas.Entorno;

namespace Apuestas.Dominio.Pruebas;

public class PruebasBoletoCombinada
{
    [Fact]
    public void Una_sola_seleccion_es_una_combinada_de_una_linea()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var mercado = UnMercado(madrid, UnaSeleccion("Empate", 3.40m), UnaSeleccion("Gana el Barça", 3.75m));
        var evento = UnEvento(mercado);

        var boleto = Formalizar(10m, Elegir(evento, mercado, madrid));

        Assert.Equal(TipoApuesta.Combinada, boleto.Tipo);
        Assert.Equal(10m, boleto.Importe);
        Assert.Equal(1.85m, boleto.CuotaTotal);
        Assert.Equal(10m, boleto.TotalApostado);
        Assert.Equal(18.50m, boleto.GananciaPosible);
        Assert.Single(boleto.Lineas);
    }

    [Fact]
    public void El_boleto_es_del_jugador_y_lleva_la_hora_del_reloj()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var mercado = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
        var evento = UnEvento(mercado);

        var boleto = Formalizar(10m, Elegir(evento, mercado, madrid));

        Assert.Equal(new Guid("aaaaaaaa-0000-0000-0000-000000000001"), boleto.JugadorId);
        Assert.Equal(new DateTimeOffset(2040, 3, 15, 12, 0, 0, TimeSpan.Zero), boleto.FormalizadoEn);
        Assert.NotEqual(Guid.Empty, boleto.Id);
    }

    // Las dos ramas de Formalizar construyen el boleto por separado: el canal tiene que llegar por ambas.
    [Fact]
    public void El_boleto_guarda_el_canal_por_el_que_se_vendio()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var empate = UnaSeleccion("Empate", 3.40m);
        var mercado = UnMercado(madrid, empate, UnaSeleccion("Gana el Barça", 4.20m));
        var si = UnaSeleccion("Sí", 1.70m);
        var ambosMarcan = UnMercado(si, UnaSeleccion("No", 2.05m));
        var evento = UnEvento(mercado, ambosMarcan);

        var simple = Formalizar(10m, Elegir(evento, mercado, madrid), Elegir(evento, mercado, empate));
        var combinada = Formalizar(10m, Elegir(evento, mercado, madrid), Elegir(evento, ambosMarcan, si));

        Assert.Equal(TipoApuesta.Simples, simple.Tipo);
        Assert.Equal(TipoApuesta.Combinada, combinada.Tipo);
        Assert.Equal(Apuestas.Invariantes.Enumerados.CanalDeVenta.Web, simple.CanalDeVenta);
        Assert.Equal(Apuestas.Invariantes.Enumerados.CanalDeVenta.Web, combinada.CanalDeVenta);
    }

    [Fact]
    public void Cada_boleto_tiene_su_propio_id()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var mercado = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
        var evento = UnEvento(mercado);

        var uno = Formalizar(10m, Elegir(evento, mercado, madrid));
        var otro = Formalizar(10m, Elegir(evento, mercado, madrid));

        Assert.NotEqual(uno.Id, otro.Id);
    }

    [Fact]
    public void Selecciones_de_mercados_distintos_del_mismo_evento_multiplican_sus_cuotas()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 2.00m);
        var ganador = UnMercado(madrid, UnaSeleccion("Empate", 3.40m), UnaSeleccion("Gana el Barça", 3.75m));
        var si = UnaSeleccion("Sí", 1.50m);
        var ambosMarcan = UnMercado(si, UnaSeleccion("No", 2.40m));
        var evento = UnEvento(ganador, ambosMarcan);

        var boleto = Formalizar(20m, Elegir(evento, ganador, madrid), Elegir(evento, ambosMarcan, si));

        Assert.Equal(TipoApuesta.Combinada, boleto.Tipo);
        Assert.Equal(3.00m, boleto.CuotaTotal);
        // Una sola apuesta: se juega el importe una vez, no una por línea.
        Assert.Equal(20m, boleto.TotalApostado);
        Assert.Equal(60.00m, boleto.GananciaPosible);
        Assert.Equal(2, boleto.Lineas.Count);
    }

    [Fact]
    public void Selecciones_de_eventos_distintos_tambien_se_combinan()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var mercadoClasico = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
        var clasico = UnEvento(mercadoClasico);
        var betis = UnaSeleccion("Gana el Betis", 2.50m);
        var mercadoDerbi = UnMercado(betis, UnaSeleccion("Empate", 3.10m));
        var derbi = UnEvento(mercadoDerbi);
        var alcaraz = UnaSeleccion("Gana Alcaraz", 1.40m);
        var mercadoFinal = UnMercado(alcaraz, UnaSeleccion("Gana Sinner", 2.90m));
        var final = UnEvento(EstadoEvento.EnJuego, mercadoFinal);

        var boleto = Formalizar(
            10m, Elegir(clasico, mercadoClasico, madrid), Elegir(derbi, mercadoDerbi, betis), Elegir(final, mercadoFinal, alcaraz));

        Assert.Equal(TipoApuesta.Combinada, boleto.Tipo);
        // 1,85 × 2,50 × 1,40 = 6,475
        Assert.Equal(6.48m, boleto.CuotaTotal);
        Assert.Equal(10m, boleto.TotalApostado);
        Assert.Equal(64.75m, boleto.GananciaPosible);
    }

    // El medio céntimo sube siempre. El redondeo por defecto de .NET (al par) daría 3,88 en
    // el primer caso: por eso está.
    [Theory]
    [InlineData("1.85", "2.10", "3.89")] // 3,885
    [InlineData("1.85", "2.05", "3.79")] // 3,7925
    [InlineData("1.85", "2.14", "3.96")] // 3,959
    [InlineData("1.15", "1.15", "1.32")] // 1,3225
    [InlineData("1.01", "1.01", "1.02")] // 1,0201
    public void La_cuota_total_se_redondea_al_centimo(string cuotaUna, string cuotaOtra, string total)
    {
        var una = UnaSeleccion("Gana el Madrid", Decimal(cuotaUna));
        var mercadoUno = UnMercado(una, UnaSeleccion("Empate", 3.40m));
        var otra = UnaSeleccion("Sí", Decimal(cuotaOtra));
        var mercadoDos = UnMercado(otra, UnaSeleccion("No", 2.40m));
        var evento = UnEvento(mercadoUno, mercadoDos);

        var boleto = Formalizar(1m, Elegir(evento, mercadoUno, una), Elegir(evento, mercadoDos, otra));

        Assert.Equal(Decimal(total), boleto.CuotaTotal);
    }

    // Al par, 0,185 daría 0,18.
    [Theory]
    [InlineData("1.85", "0.10", "0.19")] // 0,185
    [InlineData("1.84", "0.10", "0.18")] // 0,184
    [InlineData("1.86", "0.10", "0.19")] // 0,186
    [InlineData("1.85", "0.01", "0.02")] // 0,0185
    [InlineData("1.85", "33.33", "61.66")] // 61,6605
    public void La_ganancia_posible_se_redondea_al_centimo(string cuota, string importe, string ganancia)
    {
        var madrid = UnaSeleccion("Gana el Madrid", Decimal(cuota));
        var mercado = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
        var evento = UnEvento(mercado);

        var boleto = Formalizar(Decimal(importe), Elegir(evento, mercado, madrid));

        Assert.Equal(Decimal(ganancia), boleto.GananciaPosible);
    }

    // 1,15 × 1,15 = 1,3225: se enseña 1,32, pero se paga sobre 1,3225. Con 100 € son 132,25
    // y no 132,00: redondear la cuota antes de multiplicar le quitaría dinero al jugador.
    [Fact]
    public void La_ganancia_se_calcula_con_el_producto_exacto_de_las_cuotas_no_con_el_redondeado()
    {
        var una = UnaSeleccion("Gana el Madrid", 1.15m);
        var mercadoUno = UnMercado(una, UnaSeleccion("Empate", 3.40m));
        var otra = UnaSeleccion("Sí", 1.15m);
        var mercadoDos = UnMercado(otra, UnaSeleccion("No", 2.40m));
        var evento = UnEvento(mercadoUno, mercadoDos);

        var boleto = Formalizar(100m, Elegir(evento, mercadoUno, una), Elegir(evento, mercadoDos, otra));

        Assert.Equal(1.32m, boleto.CuotaTotal);
        Assert.Equal(132.25m, boleto.GananciaPosible);
    }
}
