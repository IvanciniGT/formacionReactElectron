using static Apuestas.Dominio.Pruebas.Entorno;

namespace Apuestas.Dominio.Pruebas;

// Con dos selecciones del mismo mercado no se pueden acertar todas: no hay combinada posible.
public class PruebasBoletoSimples
{
    [Fact]
    public void Dos_selecciones_del_mismo_mercado_son_apuestas_simples()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 2.10m);
        var empate = UnaSeleccion("Empate", 3.40m);
        var mercado = UnMercado(madrid, empate, UnaSeleccion("Gana el Barça", 3.75m));
        var evento = UnEvento(mercado);

        var boleto = Formalizar(10m, Elegir(evento, mercado, madrid), Elegir(evento, mercado, empate));

        Assert.Equal(TipoApuesta.Simples, boleto.Tipo);
        Assert.Equal(10m, boleto.Importe);
        Assert.Null(boleto.CuotaTotal);
        Assert.Equal(2, boleto.Lineas.Count);
    }

    [Fact]
    public void En_simples_se_apuesta_el_importe_una_vez_por_linea()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 2.10m);
        var empate = UnaSeleccion("Empate", 3.40m);
        var mercado = UnMercado(madrid, empate, UnaSeleccion("Gana el Barça", 3.75m));
        var evento = UnEvento(mercado);

        var boleto = Formalizar(10.50m, Elegir(evento, mercado, madrid), Elegir(evento, mercado, empate));

        Assert.Equal(21.00m, boleto.TotalApostado);
    }

    // De dos líneas del mismo mercado solo puede ganar una: lo máximo es la de mejor cuota,
    // 3,40 × 10, y no la suma de las dos (55,00).
    [Fact]
    public void De_un_mismo_mercado_solo_cuenta_la_mejor_cuota_para_la_ganancia()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 2.10m);
        var empate = UnaSeleccion("Empate", 3.40m);
        var mercado = UnMercado(madrid, empate, UnaSeleccion("Gana el Barça", 3.75m));
        var evento = UnEvento(mercado);

        var boleto = Formalizar(10m, Elegir(evento, mercado, madrid), Elegir(evento, mercado, empate));

        Assert.Equal(34.00m, boleto.GananciaPosible);
    }

    [Fact]
    public void La_mejor_cuota_cuenta_venga_en_el_orden_que_venga()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 2.10m);
        var empate = UnaSeleccion("Empate", 3.40m);
        var mercado = UnMercado(madrid, empate, UnaSeleccion("Gana el Barça", 3.75m));
        var evento = UnEvento(mercado);

        var boleto = Formalizar(10m, Elegir(evento, mercado, empate), Elegir(evento, mercado, madrid));

        Assert.Equal(34.00m, boleto.GananciaPosible);
    }

    // Basta un mercado repetido para que todo el boleto vaya como simples, también la línea
    // del otro mercado. La ganancia suma lo mejor de cada mercado: (3,40 + 1,50) × 10.
    [Fact]
    public void Un_mercado_repetido_convierte_todo_el_boleto_en_simples()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 2.10m);
        var empate = UnaSeleccion("Empate", 3.40m);
        var ganador = UnMercado(madrid, empate, UnaSeleccion("Gana el Barça", 3.75m));
        var si = UnaSeleccion("Sí", 1.50m);
        var ambosMarcan = UnMercado(si, UnaSeleccion("No", 2.40m));
        var evento = UnEvento(ganador, ambosMarcan);

        var boleto = Formalizar(10m, Elegir(evento, ganador, madrid), Elegir(evento, ambosMarcan, si), Elegir(evento, ganador, empate));

        Assert.Equal(TipoApuesta.Simples, boleto.Tipo);
        Assert.Null(boleto.CuotaTotal);
        Assert.Equal(30m, boleto.TotalApostado);
        Assert.Equal(49.00m, boleto.GananciaPosible);
        Assert.Equal(3, boleto.Lineas.Count);
    }

    // Al par, 0,525 daría 0,52.
    [Theory]
    [InlineData("0.10", "0.53")] // (3,40 + 1,85) × 0,10 = 0,525
    [InlineData("0.11", "0.58")] // 0,5775
    [InlineData("0.33", "1.73")] // 1,7325
    public void La_ganancia_de_las_simples_se_redondea_al_centimo(string importe, string ganancia)
    {
        var madrid = UnaSeleccion("Gana el Madrid", 2.10m);
        var empate = UnaSeleccion("Empate", 3.40m);
        var ganador = UnMercado(madrid, empate, UnaSeleccion("Gana el Barça", 3.75m));
        var si = UnaSeleccion("Sí", 1.85m);
        var ambosMarcan = UnMercado(si, UnaSeleccion("No", 2.40m));
        var evento = UnEvento(ganador, ambosMarcan);

        var boleto = Formalizar(Decimal(importe), Elegir(evento, ganador, madrid), Elegir(evento, ganador, empate), Elegir(evento, ambosMarcan, si));

        Assert.Equal(Decimal(ganancia), boleto.GananciaPosible);
    }
}
