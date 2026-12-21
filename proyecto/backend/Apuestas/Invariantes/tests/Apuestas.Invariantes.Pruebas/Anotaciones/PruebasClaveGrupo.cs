using Apuestas.Invariantes.Anotaciones;
using static Apuestas.Invariantes.Pruebas.Comprobar;

namespace Apuestas.Invariantes.Pruebas.Anotaciones;

// La clave va en una URL (?grupo=goles): de ahí que sea tan estricta.
public class PruebasClaveGrupo
{
    private readonly ClaveGrupoAttribute anotacion = new();

    [Theory]
    [InlineData("g")]
    [InlineData("goles")]
    [InlineData("mas-menos")]
    [InlineData("parte2")]
    [InlineData("primera-parte-2")]
    public void Acepta_minusculas_digitos_y_guiones_empezando_por_letra(string clave) => EsValido(anotacion, clave);

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    public void Es_obligatoria(string? clave) => EsInvalido(anotacion, clave);

    [Theory]
    [InlineData("2parte")]
    [InlineData("-goles")]
    public void Tiene_que_empezar_por_letra(string clave) => EsInvalido(anotacion, clave);

    [Theory]
    [InlineData("Goles")]
    [InlineData("golesTotales")]
    [InlineData("GOLES")]
    public void Rechaza_mayusculas(string clave) => EsInvalido(anotacion, clave);

    [Theory]
    [InlineData("goles totales")]
    [InlineData("goles_totales")]
    [InlineData("goles.totales")]
    [InlineData("goles/totales")]
    [InlineData("córners")]
    [InlineData("año")]
    [InlineData(" goles")]
    [InlineData("goles ")]
    [InlineData("goles\n")] // «$» a secas daría por bueno el salto de línea final
    public void Rechaza_lo_que_no_es_minuscula_sin_tilde_digito_o_guion(string clave) => EsInvalido(anotacion, clave);

    [Fact]
    public void Admite_hasta_50_caracteres()
    {
        EsValido(anotacion, new string('a', 50));
        EsInvalido(anotacion, new string('a', 51));
    }
}
