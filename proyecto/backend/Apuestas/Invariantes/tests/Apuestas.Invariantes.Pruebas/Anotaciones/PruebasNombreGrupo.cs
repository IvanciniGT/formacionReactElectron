using Apuestas.Invariantes.Anotaciones;
using static Apuestas.Invariantes.Pruebas.Comprobar;

namespace Apuestas.Invariantes.Pruebas.Anotaciones;

public class PruebasNombreGrupo
{
    private readonly NombreGrupoAttribute anotacion = new();

    // Es lo que se lee en la pestaña: sin restricción de caracteres.
    [Theory]
    [InlineData("Principales")]
    [InlineData("Goles")]
    [InlineData("1.ª parte")]
    public void Acepta_cualquier_caracter(string nombre) => EsValido(anotacion, nombre);

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    public void Es_obligatorio(string? nombre) => EsInvalido(anotacion, nombre);

    // Por debajo de un carácter solo queda la cadena vacía, que ya cae por obligatorio.
    [Fact]
    public void Admite_entre_1_y_50_caracteres()
    {
        EsInvalido(anotacion, "");
        EsValido(anotacion, "G");
        EsValido(anotacion, new string('a', 50));
        EsInvalido(anotacion, new string('a', 51));
    }
}
