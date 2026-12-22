using static Apuestas.Dominio.Pruebas.Entorno;

namespace Apuestas.Dominio.Pruebas;

public class PruebasBoletoReconstruido
{
    private static readonly Guid Id = new("00000000-0000-0000-0000-0000000000b1");
    private static readonly DateTimeOffset Fecha = new(2039, 12, 31, 23, 59, 0, TimeSpan.Zero);

    private static LineaBoleto UnaLinea(string descripcion = "Quién gana · Empate", decimal cuota = 3.40m) =>
        LineaBoleto.Reconstruir(Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), descripcion, "Madrid x Barça", cuota);

    private static Boleto UnBoleto(
        Guid? id = null, Guid? jugadorId = null, TipoApuesta tipo = TipoApuesta.Combinada, decimal importe = 10m, decimal? cuotaTotal = 3.40m,
        decimal totalApostado = 10m, decimal gananciaPosible = 34m, DateTimeOffset? formalizadoEn = null, IEnumerable<LineaBoleto>? lineas = null) =>
        Boleto.Reconstruir(
            id ?? Id, jugadorId ?? JugadorId, tipo, importe, cuotaTotal, totalApostado, gananciaPosible, formalizadoEn ?? Fecha, lineas ?? [UnaLinea()], Canal);

    [Fact]
    public void Conserva_lo_guardado_sin_recalcular_nada()
    {
        var lineas = new[] { UnaLinea("Quién gana · Gana el Madrid", 2.10m), UnaLinea("Quién gana · Empate", 3.40m) };

        // A propósito, cifras que Formalizar no daría para estas líneas: lo guardado manda.
        var boleto = Boleto.Reconstruir(Id, JugadorId, TipoApuesta.Simples, 7.25m, null, 14.50m, 24.65m, Fecha, lineas, Canal);

        Assert.Equal(new Guid("00000000-0000-0000-0000-0000000000b1"), boleto.Id);
        Assert.Equal(new Guid("aaaaaaaa-0000-0000-0000-000000000001"), boleto.JugadorId);
        Assert.Equal(TipoApuesta.Simples, boleto.Tipo);
        Assert.Equal(7.25m, boleto.Importe);
        Assert.Null(boleto.CuotaTotal);
        Assert.Equal(14.50m, boleto.TotalApostado);
        Assert.Equal(24.65m, boleto.GananciaPosible);
        Assert.Equal(new DateTimeOffset(2039, 12, 31, 23, 59, 0, TimeSpan.Zero), boleto.FormalizadoEn);
        Assert.Equal(lineas, boleto.Lineas);
        Assert.Equal(Apuestas.Invariantes.Enumerados.CanalDeVenta.Web, boleto.CanalDeVenta);
    }

    [Fact]
    public void Conserva_la_cuota_total_de_una_combinada()
    {
        var boleto = UnBoleto(tipo: TipoApuesta.Combinada, cuotaTotal: 7.14m);

        Assert.Equal(TipoApuesta.Combinada, boleto.Tipo);
        Assert.Equal(7.14m, boleto.CuotaTotal);
    }

    // Formalizado, no cambia: tampoco si quien lo reconstruyó sigue tocando su lista.
    [Fact]
    public void Se_queda_con_su_propia_copia_de_las_lineas()
    {
        var lineas = new List<LineaBoleto> { UnaLinea() };
        var boleto = UnBoleto(lineas: lineas);

        lineas.Add(UnaLinea());

        Assert.Single(boleto.Lineas);
    }

    // No valida: quien lo trae de fuera del sistema lo valida con IValidador.
    [Fact]
    public void Reconstruir_no_valida()
    {
        var boleto = Boleto.Reconstruir(Guid.Empty, Guid.Empty, (TipoApuesta)99, -1m, null, 0m, 0m, default, [], Canal);

        Assert.Equal(-1m, boleto.Importe);
        Assert.Empty(boleto.Lineas);
    }

    [Fact]
    public void Un_boleto_bien_guardado_es_valido() => Assert.Empty(CamposConError(UnBoleto()));

    [Fact]
    public void Necesita_su_identificador_y_el_del_jugador()
    {
        Assert.Equal(["Id"], CamposConError(UnBoleto(id: Guid.Empty)));
        Assert.Equal(["JugadorId"], CamposConError(UnBoleto(jugadorId: Guid.Empty)));
    }

    [Fact]
    public void El_tipo_tiene_que_ser_combinada_o_simples()
    {
        Assert.Empty(CamposConError(UnBoleto(tipo: TipoApuesta.Simples, cuotaTotal: null)));
        Assert.Equal(["Tipo"], CamposConError(UnBoleto(tipo: (TipoApuesta)2)));
        Assert.Equal(["Tipo"], CamposConError(UnBoleto(tipo: (TipoApuesta)(-1))));
    }

    [Theory]
    [InlineData("0")]
    [InlineData("-0.01")]
    [InlineData("10.555")]
    public void Importe_total_y_ganancia_son_dinero_positivo_y_al_centimo(string cantidad)
    {
        Assert.Equal(["Importe"], CamposConError(UnBoleto(importe: Decimal(cantidad))));
        Assert.Equal(["TotalApostado"], CamposConError(UnBoleto(totalApostado: Decimal(cantidad))));
        Assert.Equal(["GananciaPosible"], CamposConError(UnBoleto(gananciaPosible: Decimal(cantidad))));
    }

    [Fact]
    public void Un_centimo_ya_es_dinero_valido() =>
        Assert.Empty(CamposConError(UnBoleto(importe: 0.01m, totalApostado: 0.01m, gananciaPosible: 0.01m)));

    [Fact]
    public void Necesita_la_fecha_en_que_se_formalizo() =>
        Assert.Equal(["FormalizadoEn"], CamposConError(Boleto.Reconstruir(Id, JugadorId, TipoApuesta.Combinada, 10m, 3.40m, 10m, 34m, default, [UnaLinea()], Canal)));

    [Fact]
    public void Tiene_al_menos_una_linea()
    {
        var error = Assert.Single(Validador.Validar(UnBoleto(lineas: [])));

        Assert.Equal("Lineas", error.Campo);
        Assert.Equal("Un boleto tiene al menos una selección.", error.Mensaje);
    }
}
