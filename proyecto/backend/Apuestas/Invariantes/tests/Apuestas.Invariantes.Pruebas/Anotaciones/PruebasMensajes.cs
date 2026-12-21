using System.ComponentModel.DataAnnotations;
using Apuestas.Invariantes.Anotaciones;
using static Apuestas.Invariantes.Pruebas.Comprobar;

namespace Apuestas.Invariantes.Pruebas.Anotaciones;

// Los mensajes se rellenan con los valores de Constantes.Limites. Aquí van escritos a mano
// a propósito: si alguien cambia un límite por error, estas pruebas tienen que enterarse.
public class PruebasMensajes
{
    private static string Mensaje(ValidationAttribute anotacion, object? valor)
    {
        var resultado = Validar(anotacion, valor);
        Assert.NotNull(resultado);
        return resultado.ErrorMessage!;
    }

    [Fact]
    public void Longitud_indica_minimo_y_maximo() =>
        Assert.Equal("El campo Campo debe tener entre 3 y 100 caracteres.", Mensaje(new NombreEventoAttribute(), "AB"));

    // Cada anotación de longitud rellena el mensaje con sus propios límites.
    [Fact]
    public void Longitud_de_cada_campo_indica_sus_limites()
    {
        Assert.Equal("El campo Campo debe tener entre 2 y 50 caracteres.", Mensaje(new NombreTipoAttribute(), "F"));
        Assert.Equal("El campo Campo debe tener entre 3 y 500 caracteres.", Mensaje(new DescripcionAttribute(), "AB"));
        Assert.Equal("El campo Campo debe tener entre 1 y 100 caracteres.", Mensaje(new DescripcionSeleccionAttribute(), new string('a', 101)));
        Assert.Equal("El campo Campo debe tener entre 1 y 50 caracteres.", Mensaje(new TipoMercadoAttribute(), new string('a', 51)));
        Assert.Equal("El campo Campo debe tener entre 1 y 50 caracteres.", Mensaje(new NombreGrupoAttribute(), new string('a', 51)));
    }

    [Fact]
    public void Obligatorio_nombra_el_campo()
    {
        Assert.Equal("El campo Campo es obligatorio.", Mensaje(new TipoMercadoAttribute(), null));
        Assert.Equal("El campo Campo es obligatorio.", Mensaje(new NombreGrupoAttribute(), ""));
        Assert.Equal("El campo Campo es obligatorio.", Mensaje(new DescripcionSeleccionAttribute(), null));
        Assert.Equal("El campo Campo es obligatorio.", Mensaje(new ClaveGrupoAttribute(), ""));
    }

    [Fact]
    public void Clave_de_grupo_demasiado_larga_indica_el_maximo() =>
        Assert.Equal("El campo Campo no puede tener más de 50 caracteres.", Mensaje(new ClaveGrupoAttribute(), new string('a', 51)));

    [Fact]
    public void Clave_de_grupo_mal_formada_dice_que_caracteres_admite() =>
        Assert.Equal("El campo Campo solo admite minúsculas, dígitos y guiones, y empieza por una letra.", Mensaje(new ClaveGrupoAttribute(), "Goles"));

    // Las reglas van en orden y se informa la primera que falla: en una clave larga y además
    // mal formada, lo que hay que decir primero es que no cabe.
    [Fact]
    public void Clave_de_grupo_larga_y_mal_formada_informa_de_la_longitud() =>
        Assert.Equal("El campo Campo no puede tener más de 50 caracteres.", Mensaje(new ClaveGrupoAttribute(), new string('A', 51)));

    [Fact]
    public void Cuota_indica_el_minimo_excluido() =>
        Assert.Equal("El campo Campo debe ser mayor que 1.", Mensaje(new CuotaAttribute(), 1m));

    [Fact]
    public void Monto_indica_el_minimo_excluido() =>
        Assert.Equal("El campo Campo debe ser mayor que 0.", Mensaje(new MontoAttribute(), 0m));

    [Fact]
    public void Decimales_indica_el_maximo() =>
        Assert.Equal("El campo Campo admite como máximo 2 decimales.", Mensaje(new MontoAttribute(), 1.555m));
}
