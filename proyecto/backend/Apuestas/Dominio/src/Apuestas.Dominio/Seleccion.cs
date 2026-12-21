using Apuestas.Invariantes.Anotaciones;
using Comun.Invariantes.Anotaciones;
using Comun.Validacion;

namespace Apuestas.Dominio;

// Una de las respuestas posibles de un mercado («Gana el Madrid»), con lo que paga.
// Solo cambia a través de su mercado.
public sealed class Seleccion
{
    [Identificador] public Guid Id { get; }
    [DescripcionSeleccion] public string Descripcion { get; }
    [Cuota] public decimal Cuota { get; private set; }
    // La que tenía al abrirse el mercado: para decir cuánto se ha movido.
    [Cuota] public decimal CuotaInicial { get; }
    [Estado<Tendencia>] public Tendencia Tendencia { get; private set; }
    // null hasta que el mercado se cierra (o se anula) y se sabe.
    public ResultadoSeleccion? Resultado { get; }

    private Seleccion(Guid id, string descripcion, decimal cuota, decimal cuotaInicial, Tendencia tendencia, ResultadoSeleccion? resultado)
    {
        Id = id;
        Descripcion = descripcion;
        Cuota = cuota;
        CuotaInicial = cuotaInicial;
        Tendencia = tendencia;
        Resultado = resultado;
    }

    public static Seleccion Reconstruir(
        Guid id, string descripcion, decimal cuota, decimal cuotaInicial, Tendencia tendencia, ResultadoSeleccion? resultado) =>
        new(id, descripcion, cuota, cuotaInicial, tendencia, resultado);

    // La tendencia es respecto a la cuota que había: si llega la misma, «igual».
    internal void CambiarCuota(decimal cuota, IValidador validador)
    {
        var (cuotaAnterior, tendenciaAnterior) = (Cuota, Tendencia);
        Tendencia = cuota > Cuota ? Tendencia.Sube : cuota < Cuota ? Tendencia.Baja : Tendencia.Igual;
        Cuota = cuota;
        try
        {
            validador.ExigirValido(this);
        }
        catch
        {
            (Cuota, Tendencia) = (cuotaAnterior, tendenciaAnterior);
            throw;
        }
    }
}
