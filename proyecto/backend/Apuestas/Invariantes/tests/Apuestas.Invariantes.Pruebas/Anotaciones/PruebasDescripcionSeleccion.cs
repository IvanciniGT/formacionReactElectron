using Apuestas.Invariantes.Anotaciones;
using static Apuestas.Invariantes.Pruebas.Comprobar;

namespace Apuestas.Invariantes.Pruebas.Anotaciones;

public class PruebasDescripcionSeleccion
{
    private readonly DescripcionSeleccionAttribute anotacion = new();

    // Lo que se lee en el botón. La descripción general pide tres letras; aquí basta una.
    [Theory]
    [InlineData("1")]
    [InlineData("X")]
    [InlineData("Sí")]
    [InlineData("Más de 2,5")]
    [InlineData("Gana el Madrid")]
    public void Acepta_lo_que_cabe_en_un_boton(string descripcion) => EsValido(anotacion, descripcion);

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    public void Es_obligatoria(string? descripcion) => EsInvalido(anotacion, descripcion);

    // Por debajo de un carácter solo queda la cadena vacía, que ya cae por obligatoria.
    [Fact]
    public void Admite_entre_1_y_100_caracteres()
    {
        EsInvalido(anotacion, "");
        EsValido(anotacion, "X");
        EsValido(anotacion, new string('a', 100));
        EsInvalido(anotacion, new string('a', 101));
    }
}
