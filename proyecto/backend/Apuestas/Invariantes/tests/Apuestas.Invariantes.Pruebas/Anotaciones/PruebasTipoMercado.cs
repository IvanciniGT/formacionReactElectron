using Apuestas.Invariantes.Anotaciones;
using static Apuestas.Invariantes.Pruebas.Comprobar;

namespace Apuestas.Invariantes.Pruebas.Anotaciones;

public class PruebasTipoMercado
{
    private readonly TipoMercadoAttribute anotacion = new();

    // Lo decide el operador: no hay restricción de caracteres.
    [Theory]
    [InlineData("1X2")]
    [InlineData("MAS_MENOS")]
    [InlineData("Ambos marcan")]
    public void Acepta_cualquier_caracter(string tipo) => EsValido(anotacion, tipo);

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    public void Es_obligatorio(string? tipo) => EsInvalido(anotacion, tipo);

    // Por debajo de un carácter solo queda la cadena vacía, que ya cae por obligatorio.
    [Fact]
    public void Admite_entre_1_y_50_caracteres()
    {
        EsInvalido(anotacion, "");
        EsValido(anotacion, "A");
        EsValido(anotacion, new string('a', 50));
        EsInvalido(anotacion, new string('a', 51));
    }
}
