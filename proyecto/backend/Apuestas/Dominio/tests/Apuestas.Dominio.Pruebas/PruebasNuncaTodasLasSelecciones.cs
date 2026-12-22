using Apuestas.Dominio.Excepciones;
using static Apuestas.Dominio.Pruebas.Entorno;

namespace Apuestas.Dominio.Pruebas;

// Cubrir todas las selecciones de un mercado no es apostar. Cuenta lo que trae el boleto y
// lo que el jugador ya había apostado antes.
public class PruebasNuncaTodasLasSelecciones
{
    private readonly Seleccion madrid = UnaSeleccion("Gana el Madrid", 2.10m);
    private readonly Seleccion empate = UnaSeleccion("Empate", 3.40m);
    private readonly Seleccion barsa = UnaSeleccion("Gana el Barça", 3.75m);
    private readonly Seleccion si = UnaSeleccion("Sí", 1.50m);
    private readonly Seleccion no = UnaSeleccion("No", 2.40m);
    private readonly Mercado ganador;
    private readonly Mercado ambosMarcan;
    private readonly Evento evento;

    public PruebasNuncaTodasLasSelecciones()
    {
        ganador = UnMercado(madrid, empate, barsa);
        ambosMarcan = UnMercado(si, no);
        evento = UnEvento(ganador, ambosMarcan);
    }

    private SeleccionElegida DelGanador(Seleccion seleccion) => Elegir(evento, ganador, seleccion);

    private SeleccionElegida DeAmbosMarcan(Seleccion seleccion) => Elegir(evento, ambosMarcan, seleccion);

    private Boleto Formalizar(Guid[] yaApostadas, params SeleccionElegida[] elegidas) =>
        Boleto.Formalizar(JugadorId, 10m, elegidas, yaApostadas, Reloj, Validador, Canal);

    [Fact]
    public void No_se_puede_apostar_a_las_dos_de_un_mercado_de_dos()
    {
        var error = Assert.Throws<TodasLasSeleccionesException>(() => Formalizar([], DeAmbosMarcan(si), DeAmbosMarcan(no)));

        Assert.Equal(ambosMarcan.Id, error.MercadoId);
    }

    [Fact]
    public void Se_puede_apostar_a_dos_de_las_tres_de_un_mercado()
    {
        var boleto = Formalizar([], DelGanador(madrid), DelGanador(empate));

        Assert.Equal(2, boleto.Lineas.Count);
    }

    [Fact]
    public void No_se_puede_apostar_a_las_tres_de_un_mercado_de_tres()
    {
        var error = Assert.Throws<TodasLasSeleccionesException>(() => Formalizar([], DelGanador(madrid), DelGanador(empate), DelGanador(barsa)));

        Assert.Equal(ganador.Id, error.MercadoId);
    }

    [Fact]
    public void La_que_ya_tenia_apostada_cuenta_si_ahora_apuesta_a_la_otra()
    {
        var error = Assert.Throws<TodasLasSeleccionesException>(() => Formalizar([si.Id], DeAmbosMarcan(no)));

        Assert.Equal(ambosMarcan.Id, error.MercadoId);
    }

    [Fact]
    public void Con_una_apostada_de_tres_aun_puede_apostar_a_otra()
    {
        var boleto = Formalizar([madrid.Id], DelGanador(empate));

        Assert.Equal(empate.Id, Assert.Single(boleto.Lineas).SeleccionId);
    }

    [Fact]
    public void Con_dos_apostadas_de_tres_no_puede_apostar_a_la_que_falta()
    {
        var error = Assert.Throws<TodasLasSeleccionesException>(() => Formalizar([madrid.Id, empate.Id], DelGanador(barsa)));

        Assert.Equal(ganador.Id, error.MercadoId);
    }

    [Fact]
    public void Con_una_apostada_de_tres_no_puede_apostar_a_las_otras_dos()
    {
        var error = Assert.Throws<TodasLasSeleccionesException>(() => Formalizar([barsa.Id], DelGanador(madrid), DelGanador(empate)));

        Assert.Equal(ganador.Id, error.MercadoId);
    }

    // Volver a apostar a lo mismo no cubre nada nuevo.
    [Fact]
    public void Puede_repetir_apuesta_a_una_seleccion_a_la_que_ya_aposto()
    {
        var boleto = Formalizar([si.Id], DeAmbosMarcan(si));

        Assert.Equal(si.Id, Assert.Single(boleto.Lineas).SeleccionId);
    }

    [Fact]
    public void Lo_apostado_en_otros_mercados_no_cuenta()
    {
        var boleto = Formalizar([madrid.Id, empate.Id, barsa.Id, Guid.NewGuid()], DeAmbosMarcan(si));

        Assert.Equal(si.Id, Assert.Single(boleto.Lineas).SeleccionId);
    }

    [Fact]
    public void En_una_combinada_basta_un_mercado_cubierto_entero_y_se_dice_cual()
    {
        var error = Assert.Throws<TodasLasSeleccionesException>(() => Formalizar([no.Id], DelGanador(madrid), DeAmbosMarcan(si)));

        Assert.Equal(ambosMarcan.Id, error.MercadoId);
    }

    // No tiene «todas las demás»: si contara, no se podría apostar nunca en él.
    [Fact]
    public void En_un_mercado_de_una_sola_seleccion_se_puede_apostar()
    {
        var campeon = UnaSeleccion("El Madrid gana la liga", 1.60m);
        var mercado = UnMercado(campeon);
        var liga = UnEvento(mercado);

        var boleto = Formalizar([], Elegir(liga, mercado, campeon));

        Assert.Equal(campeon.Id, Assert.Single(boleto.Lineas).SeleccionId);
    }

    [Fact]
    public void En_un_mercado_de_una_sola_seleccion_se_puede_volver_a_apostar()
    {
        var campeon = UnaSeleccion("El Madrid gana la liga", 1.60m);
        var mercado = UnMercado(campeon);
        var liga = UnEvento(mercado);

        var boleto = Formalizar([campeon.Id], Elegir(liga, mercado, campeon));

        Assert.Equal(campeon.Id, Assert.Single(boleto.Lineas).SeleccionId);
    }
}
