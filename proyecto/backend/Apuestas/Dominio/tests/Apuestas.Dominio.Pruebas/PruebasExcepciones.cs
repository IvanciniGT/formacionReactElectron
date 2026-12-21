using System.Globalization;
using Apuestas.Dominio.Excepciones;

namespace Apuestas.Dominio.Pruebas;

// Los mensajes son lo que acaba leyendo quien llama: van escritos a mano, con el id dentro.
public class PruebasExcepciones
{
    private static readonly Guid Id = new("12345678-90ab-cdef-1234-567890abcdef");

    [Fact]
    public void Seleccion_no_encontrada_dice_cual()
    {
        var error = new SeleccionNoEncontradaException(Id);

        Assert.Equal(Id, error.SeleccionId);
        Assert.Equal("No hay ninguna selección con id 12345678-90ab-cdef-1234-567890abcdef.", error.Message);
    }

    [Fact]
    public void Mercado_no_encontrado_dice_cual()
    {
        var error = new MercadoNoEncontradoException(Id);

        Assert.Equal(Id, error.MercadoId);
        Assert.Equal("No hay ningún mercado con id 12345678-90ab-cdef-1234-567890abcdef.", error.Message);
    }

    [Fact]
    public void Seleccion_repetida_dice_cual()
    {
        var error = new SeleccionRepetidaException(Id);

        Assert.Equal(Id, error.SeleccionId);
        Assert.Equal("La selección 12345678-90ab-cdef-1234-567890abcdef está dos veces en el boleto.", error.Message);
    }

    [Fact]
    public void Mercado_que_no_admite_apuestas_dice_cual()
    {
        var error = new MercadoNoAdmiteApuestasException(Id);

        Assert.Equal(Id, error.MercadoId);
        Assert.Equal("El mercado 12345678-90ab-cdef-1234-567890abcdef no admite apuestas ahora.", error.Message);
    }

    [Fact]
    public void Todas_las_selecciones_dice_de_que_mercado()
    {
        var error = new TodasLasSeleccionesException(Id);

        Assert.Equal(Id, error.MercadoId);
        Assert.Equal("No se puede apostar a todas las selecciones del mercado 12345678-90ab-cdef-1234-567890abcdef.", error.Message);
    }

    [Fact]
    public void Cuota_cambiada_da_la_que_vio_el_jugador_y_la_vigente()
    {
        // El mensaje escribe las cuotas con la cultura del hilo: se fija para que el
        // separador decimal no dependa de la máquina que ejecute la prueba.
        var cultura = CultureInfo.CurrentCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;
        try
        {
            var error = new CuotaCambiadaException(Id, 1.85m, 2.10m);

            Assert.Equal(Id, error.SeleccionId);
            Assert.Equal(1.85m, error.CuotaVista);
            Assert.Equal(2.10m, error.CuotaVigente);
            Assert.Equal("La cuota de la selección 12345678-90ab-cdef-1234-567890abcdef ya no es 1.85: ahora es 2.10.", error.Message);
        }
        finally
        {
            CultureInfo.CurrentCulture = cultura;
        }
    }

    [Fact]
    public void Transicion_no_permitida_lleva_el_mensaje_que_se_le_da() =>
        Assert.Equal("No se puede reabrir un mercado en estado Cerrado.", new TransicionNoPermitidaException("No se puede reabrir un mercado en estado Cerrado.").Message);

    // Quien las recoge (el servidor) las trata como una operación que no procede, no como un fallo.
    [Fact]
    public void Todas_son_operaciones_no_validas()
    {
        Exception[] errores =
        [
            new SeleccionNoEncontradaException(Id), new MercadoNoEncontradoException(Id), new SeleccionRepetidaException(Id),
            new MercadoNoAdmiteApuestasException(Id), new TodasLasSeleccionesException(Id), new CuotaCambiadaException(Id, 1.85m, 2.10m),
            new TransicionNoPermitidaException("x"),
        ];

        Assert.All(errores, error => Assert.IsAssignableFrom<InvalidOperationException>(error));
    }
}
