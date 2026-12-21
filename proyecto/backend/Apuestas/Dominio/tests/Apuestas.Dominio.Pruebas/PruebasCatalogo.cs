using static Apuestas.Dominio.Pruebas.Entorno;

namespace Apuestas.Dominio.Pruebas;

// Mercado, selección, tipo de evento y grupo de mercados: lo que se reconstruye de lo
// guardado, y la invariante que lleva cada campo.
public class PruebasCatalogo
{
    private static readonly Guid Id = new("00000000-0000-0000-0000-0000000000c1");

    private static Mercado UnMercadoCon(
        Guid? id = null, string tipo = "1X2", string grupo = "principales", string descripcion = "Quién gana",
        EstadoMercado estado = EstadoMercado.Abierto) =>
        Mercado.Reconstruir(id ?? Id, tipo, grupo, descripcion, estado, false, [UnaSeleccion("Empate", 3.40m)]);

    private static Seleccion UnaSeleccionCon(
        Guid? id = null, string descripcion = "Empate", decimal cuota = 3.40m, decimal cuotaInicial = 3.20m, Tendencia tendencia = Tendencia.Sube) =>
        Seleccion.Reconstruir(id ?? Id, descripcion, cuota, cuotaInicial, tendencia, null);

    [Fact]
    public void Un_mercado_reconstruido_conserva_lo_guardado()
    {
        var mas = UnaSeleccion("Más de 2,5", 1.90m);
        var menos = UnaSeleccion("Menos de 2,5", 1.95m);

        var mercado = Mercado.Reconstruir(Id, "MAS_MENOS", "goles", "Total de goles", EstadoMercado.Suspendido, true, [mas, menos]);

        Assert.Equal(new Guid("00000000-0000-0000-0000-0000000000c1"), mercado.Id);
        Assert.Equal("MAS_MENOS", mercado.Tipo);
        Assert.Equal("goles", mercado.Grupo);
        Assert.Equal("Total de goles", mercado.Descripcion);
        Assert.Equal(EstadoMercado.Suspendido, mercado.Estado);
        Assert.True(mercado.Principal);
        Assert.Equal([mas, menos], mercado.Selecciones);
        Assert.Empty(CamposConError(mercado));
    }

    [Fact]
    public void Un_mercado_no_es_principal_si_no_se_dice() => Assert.False(UnMercadoCon().Principal);

    [Fact]
    public void Un_mercado_busca_sus_selecciones_por_id()
    {
        var mas = UnaSeleccion("Más de 2,5", 1.90m);
        var menos = UnaSeleccion("Menos de 2,5", 1.95m);
        var mercado = UnMercado(mas, menos);

        Assert.Same(menos, mercado.Buscar(menos.Id));
        Assert.Same(mas, mercado.Buscar(mas.Id));
        Assert.Null(mercado.Buscar(Guid.NewGuid()));
    }

    // Las selecciones solo cambian a través de su mercado.
    [Fact]
    public void Las_selecciones_de_un_mercado_no_se_pueden_tocar_desde_fuera()
    {
        var selecciones = new List<Seleccion> { UnaSeleccion("Sí", 1.50m) };
        var mercado = Mercado.Reconstruir(Id, "AMBOS_MARCAN", "goles", "Marcan los dos", EstadoMercado.Abierto, false, selecciones);

        selecciones.Add(UnaSeleccion("No", 2.40m));

        Assert.Single(mercado.Selecciones);
        Assert.Throws<NotSupportedException>(Assert.IsAssignableFrom<ICollection<Seleccion>>(mercado.Selecciones).Clear);
        Assert.Single(mercado.Selecciones);
    }

    [Fact]
    public void Un_mercado_necesita_identificador() => Assert.Equal(["Id"], CamposConError(UnMercadoCon(id: Guid.Empty)));

    [Fact]
    public void El_tipo_de_un_mercado_tiene_entre_1_y_50_caracteres()
    {
        Assert.Equal(["Tipo"], CamposConError(UnMercadoCon(tipo: "")));
        Assert.Empty(CamposConError(UnMercadoCon(tipo: "A")));
        Assert.Empty(CamposConError(UnMercadoCon(tipo: new string('A', 50))));
        Assert.Equal(["Tipo"], CamposConError(UnMercadoCon(tipo: new string('A', 51))));
    }

    [Fact]
    public void El_grupo_de_un_mercado_es_una_clave_de_grupo()
    {
        Assert.Equal(["Grupo"], CamposConError(UnMercadoCon(grupo: "")));
        Assert.Equal(["Grupo"], CamposConError(UnMercadoCon(grupo: "Goles")));
        Assert.Equal(["Grupo"], CamposConError(UnMercadoCon(grupo: "2parte")));
        Assert.Empty(CamposConError(UnMercadoCon(grupo: "primera-parte-2")));
        Assert.Empty(CamposConError(UnMercadoCon(grupo: new string('a', 50))));
        Assert.Equal(["Grupo"], CamposConError(UnMercadoCon(grupo: new string('a', 51))));
    }

    [Fact]
    public void La_descripcion_de_un_mercado_tiene_entre_3_y_500_caracteres()
    {
        Assert.Equal(["Descripcion"], CamposConError(UnMercadoCon(descripcion: "AB")));
        Assert.Empty(CamposConError(UnMercadoCon(descripcion: "ABC")));
        Assert.Empty(CamposConError(UnMercadoCon(descripcion: new string('a', 500))));
        Assert.Equal(["Descripcion"], CamposConError(UnMercadoCon(descripcion: new string('a', 501))));
    }

    [Fact]
    public void El_estado_de_un_mercado_tiene_que_ser_uno_de_los_del_catalogo()
    {
        Assert.Empty(CamposConError(UnMercadoCon(estado: EstadoMercado.Anulado)));
        Assert.Equal(["Estado"], CamposConError(UnMercadoCon(estado: (EstadoMercado)4)));
        Assert.Equal(["Estado"], CamposConError(UnMercadoCon(estado: (EstadoMercado)(-1))));
    }

    [Fact]
    public void Una_seleccion_reconstruida_conserva_lo_guardado()
    {
        var seleccion = Seleccion.Reconstruir(Id, "Gana el Madrid", 1.85m, 1.70m, Tendencia.Baja, ResultadoSeleccion.Ganadora);

        Assert.Equal(new Guid("00000000-0000-0000-0000-0000000000c1"), seleccion.Id);
        Assert.Equal("Gana el Madrid", seleccion.Descripcion);
        Assert.Equal(1.85m, seleccion.Cuota);
        Assert.Equal(1.70m, seleccion.CuotaInicial);
        Assert.Equal(Tendencia.Baja, seleccion.Tendencia);
        Assert.Equal(ResultadoSeleccion.Ganadora, seleccion.Resultado);
        Assert.Empty(CamposConError(seleccion));
    }

    // null hasta que el mercado se cierra y se sabe.
    [Fact]
    public void Una_seleccion_sin_resolver_no_tiene_resultado()
    {
        var seleccion = UnaSeleccionCon();

        Assert.Null(seleccion.Resultado);
        Assert.Empty(CamposConError(seleccion));
    }

    [Fact]
    public void Una_seleccion_necesita_identificador() => Assert.Equal(["Id"], CamposConError(UnaSeleccionCon(id: Guid.Empty)));

    // «1», «X»: una sola letra ya dice lo que hay que decir.
    [Fact]
    public void La_descripcion_de_una_seleccion_tiene_entre_1_y_100_caracteres()
    {
        Assert.Equal(["Descripcion"], CamposConError(UnaSeleccionCon(descripcion: "")));
        Assert.Empty(CamposConError(UnaSeleccionCon(descripcion: "X")));
        Assert.Empty(CamposConError(UnaSeleccionCon(descripcion: new string('a', 100))));
        Assert.Equal(["Descripcion"], CamposConError(UnaSeleccionCon(descripcion: new string('a', 101))));
    }

    [Fact]
    public void La_cuota_y_la_cuota_inicial_son_mayores_que_1_y_con_dos_decimales()
    {
        Assert.Equal(["Cuota"], CamposConError(UnaSeleccionCon(cuota: 1.00m)));
        Assert.Empty(CamposConError(UnaSeleccionCon(cuota: 1.01m)));
        Assert.Equal(["Cuota"], CamposConError(UnaSeleccionCon(cuota: 1.855m)));
        Assert.Equal(["CuotaInicial"], CamposConError(UnaSeleccionCon(cuotaInicial: 1.00m)));
        Assert.Empty(CamposConError(UnaSeleccionCon(cuotaInicial: 1.01m)));
        Assert.Equal(["CuotaInicial"], CamposConError(UnaSeleccionCon(cuotaInicial: 1.855m)));
    }

    [Fact]
    public void La_tendencia_tiene_que_ser_igual_sube_o_baja()
    {
        Assert.Empty(CamposConError(UnaSeleccionCon(tendencia: Tendencia.Baja)));
        Assert.Equal(["Tendencia"], CamposConError(UnaSeleccionCon(tendencia: (Tendencia)3)));
        Assert.Equal(["Tendencia"], CamposConError(UnaSeleccionCon(tendencia: (Tendencia)(-1))));
    }

    [Fact]
    public void Un_tipo_de_evento_reconstruido_conserva_lo_guardado()
    {
        var tipo = TipoEvento.Reconstruir(Id, "Partido de baloncesto");

        Assert.Equal(new Guid("00000000-0000-0000-0000-0000000000c1"), tipo.Id);
        Assert.Equal("Partido de baloncesto", tipo.Nombre);
        Assert.Empty(CamposConError(tipo));
    }

    [Fact]
    public void Un_tipo_de_evento_necesita_identificador() =>
        Assert.Equal(["Id"], CamposConError(TipoEvento.Reconstruir(Guid.Empty, "Partido de fútbol")));

    [Fact]
    public void El_nombre_de_un_tipo_de_evento_tiene_entre_2_y_50_caracteres()
    {
        Assert.Equal(["Nombre"], CamposConError(TipoEvento.Reconstruir(Id, "")));
        Assert.Equal(["Nombre"], CamposConError(TipoEvento.Reconstruir(Id, "F")));
        Assert.Empty(CamposConError(TipoEvento.Reconstruir(Id, "F1")));
        Assert.Empty(CamposConError(TipoEvento.Reconstruir(Id, new string('a', 50))));
        Assert.Equal(["Nombre"], CamposConError(TipoEvento.Reconstruir(Id, new string('a', 51))));
    }

    [Fact]
    public void Un_grupo_de_mercados_reconstruido_conserva_lo_guardado()
    {
        var grupo = GrupoMercados.Reconstruir("primera-parte", "1.ª parte");

        Assert.Equal("primera-parte", grupo.Clave);
        Assert.Equal("1.ª parte", grupo.Nombre);
        Assert.Empty(CamposConError(grupo));
    }

    // Va en una URL (?grupo=goles).
    [Fact]
    public void La_clave_de_un_grupo_solo_lleva_minusculas_digitos_y_guiones_hasta_50()
    {
        Assert.Equal(["Clave"], CamposConError(GrupoMercados.Reconstruir("", "Goles")));
        Assert.Equal(["Clave"], CamposConError(GrupoMercados.Reconstruir("Goles", "Goles")));
        Assert.Equal(["Clave"], CamposConError(GrupoMercados.Reconstruir("goles totales", "Goles")));
        Assert.Empty(CamposConError(GrupoMercados.Reconstruir(new string('a', 50), "Goles")));
        Assert.Equal(["Clave"], CamposConError(GrupoMercados.Reconstruir(new string('a', 51), "Goles")));
    }

    [Fact]
    public void El_nombre_de_un_grupo_tiene_entre_1_y_50_caracteres()
    {
        Assert.Equal(["Nombre"], CamposConError(GrupoMercados.Reconstruir("goles", "")));
        Assert.Empty(CamposConError(GrupoMercados.Reconstruir("goles", "G")));
        Assert.Empty(CamposConError(GrupoMercados.Reconstruir("goles", new string('a', 50))));
        Assert.Equal(["Nombre"], CamposConError(GrupoMercados.Reconstruir("goles", new string('a', 51))));
    }
}
