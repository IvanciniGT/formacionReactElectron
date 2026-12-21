using static Apuestas.Dominio.Pruebas.Entorno;

namespace Apuestas.Dominio.Pruebas;

public class PruebasLineasDelBoleto
{
    [Fact]
    public void Cada_linea_dice_a_que_se_aposto_con_el_mercado_delante()
    {
        var madrid = Seleccion.Reconstruir(new Guid("00000000-0000-0000-0000-00000000000a"), "Gana el Madrid", 1.85m, 1.70m, Tendencia.Sube, null);
        var mercado = Mercado.Reconstruir(
            new Guid("00000000-0000-0000-0000-00000000000b"), "1X2", "principales", "Quién gana", EstadoMercado.Abierto, true,
            [madrid, UnaSeleccion("Empate", 3.40m)]);
        var evento = Evento.Reconstruir(
            new Guid("00000000-0000-0000-0000-00000000000c"), "Madrid x Barça", Ahora.AddDays(2), null, Futbol(), EstadoEvento.Programado, [mercado]);

        var linea = Assert.Single(Formalizar(10m, Elegir(evento, mercado, madrid)).Lineas);

        Assert.Equal(new Guid("00000000-0000-0000-0000-00000000000a"), linea.SeleccionId);
        Assert.Equal(new Guid("00000000-0000-0000-0000-00000000000b"), linea.MercadoId);
        Assert.Equal(new Guid("00000000-0000-0000-0000-00000000000c"), linea.EventoId);
        Assert.Equal("Quién gana · Gana el Madrid", linea.Descripcion);
        Assert.Equal("Madrid x Barça", linea.Evento);
        // La vigente, no la inicial (1,70).
        Assert.Equal(1.85m, linea.CuotaAceptada);
    }

    [Fact]
    public void Las_lineas_van_en_el_orden_en_que_se_eligieron()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 2.10m);
        var ganador = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
        var si = UnaSeleccion("Sí", 1.50m);
        var ambosMarcan = UnMercado(si, UnaSeleccion("No", 2.40m));
        var evento = UnEvento(ganador, ambosMarcan);

        var boleto = Formalizar(10m, Elegir(evento, ambosMarcan, si), Elegir(evento, ganador, madrid));

        Assert.Equal([si.Id, madrid.Id], boleto.Lineas.Select(l => l.SeleccionId));
        Assert.Equal([1.50m, 2.10m], boleto.Lineas.Select(l => l.CuotaAceptada));
    }

    // La línea es una foto: lo apostado, apostado está.
    [Fact]
    public void La_cuota_aceptada_no_cambia_aunque_luego_cambie_la_de_la_seleccion()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var mercado = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
        var evento = UnEvento(mercado);
        var boleto = Formalizar(10m, Elegir(evento, mercado, madrid));

        evento.CambiarCuota(madrid.Id, 2.50m, Validador);

        Assert.Equal(1.85m, Assert.Single(boleto.Lineas).CuotaAceptada);
        Assert.Equal(1.85m, boleto.CuotaTotal);
        Assert.Equal(18.50m, boleto.GananciaPosible);
    }

    [Fact]
    public void Las_lineas_de_un_boleto_no_se_pueden_tocar_desde_fuera()
    {
        var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
        var mercado = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
        var boleto = Formalizar(10m, Elegir(UnEvento(mercado), mercado, madrid));

        var lineas = Assert.IsAssignableFrom<ICollection<LineaBoleto>>(boleto.Lineas);

        Assert.Throws<NotSupportedException>(lineas.Clear);
        Assert.Single(boleto.Lineas);
    }

    [Fact]
    public void Una_linea_reconstruida_conserva_lo_guardado()
    {
        var linea = LineaBoleto.Reconstruir(
            new Guid("00000000-0000-0000-0000-00000000000a"), new Guid("00000000-0000-0000-0000-00000000000b"),
            new Guid("00000000-0000-0000-0000-00000000000c"), "Quién gana · Empate", "Madrid x Barça", 3.40m);

        Assert.Equal(new Guid("00000000-0000-0000-0000-00000000000a"), linea.SeleccionId);
        Assert.Equal(new Guid("00000000-0000-0000-0000-00000000000b"), linea.MercadoId);
        Assert.Equal(new Guid("00000000-0000-0000-0000-00000000000c"), linea.EventoId);
        Assert.Equal("Quién gana · Empate", linea.Descripcion);
        Assert.Equal("Madrid x Barça", linea.Evento);
        Assert.Equal(3.40m, linea.CuotaAceptada);
        Assert.Empty(CamposConError(linea));
    }

    private static LineaBoleto Linea(
        Guid? seleccionId = null, Guid? mercadoId = null, Guid? eventoId = null,
        string descripcion = "Quién gana · Empate", string evento = "Madrid x Barça", decimal cuota = 3.40m) =>
        LineaBoleto.Reconstruir(seleccionId ?? Guid.NewGuid(), mercadoId ?? Guid.NewGuid(), eventoId ?? Guid.NewGuid(), descripcion, evento, cuota);

    [Fact]
    public void Una_linea_necesita_sus_tres_identificadores()
    {
        Assert.Equal(["SeleccionId"], CamposConError(Linea(seleccionId: Guid.Empty)));
        Assert.Equal(["MercadoId"], CamposConError(Linea(mercadoId: Guid.Empty)));
        Assert.Equal(["EventoId"], CamposConError(Linea(eventoId: Guid.Empty)));
    }

    [Fact]
    public void La_descripcion_de_una_linea_tiene_entre_3_y_500_caracteres()
    {
        Assert.Equal(["Descripcion"], CamposConError(Linea(descripcion: "AB")));
        Assert.Empty(CamposConError(Linea(descripcion: "ABC")));
        Assert.Empty(CamposConError(Linea(descripcion: new string('a', 500))));
        Assert.Equal(["Descripcion"], CamposConError(Linea(descripcion: new string('a', 501))));
    }

    [Fact]
    public void El_nombre_del_evento_de_una_linea_tiene_entre_3_y_100_caracteres()
    {
        Assert.Equal(["Evento"], CamposConError(Linea(evento: "AB")));
        Assert.Empty(CamposConError(Linea(evento: "ABC")));
        Assert.Empty(CamposConError(Linea(evento: new string('a', 100))));
        Assert.Equal(["Evento"], CamposConError(Linea(evento: new string('a', 101))));
    }

    [Fact]
    public void La_cuota_aceptada_es_mayor_que_1_y_con_dos_decimales()
    {
        Assert.Equal(["CuotaAceptada"], CamposConError(Linea(cuota: 1.00m)));
        Assert.Empty(CamposConError(Linea(cuota: 1.01m)));
        Assert.Equal(["CuotaAceptada"], CamposConError(Linea(cuota: 1.855m)));
    }
}
