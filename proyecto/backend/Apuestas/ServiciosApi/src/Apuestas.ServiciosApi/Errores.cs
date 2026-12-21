namespace Apuestas.Servicios;

// Los errores propios de los servicios. Que una selección o un mercado no exista, o que
// algo no se pueda apostar, son errores del dominio (Apuestas.Dominio.Excepciones), y los
// servicios los dejan pasar tal cual.

public sealed class EventoNoEncontradoException(Guid eventoId) : Exception($"No hay ningún evento visible con id {eventoId}.")
{
    public Guid EventoId { get; } = eventoId;
}

// Lo que pide quien llama no vale: dice qué parámetro y por qué.
public sealed class ParametroNoValidoException(string parametro, string detalle) : Exception(detalle)
{
    public string Parametro { get; } = parametro;
}

public enum MotivoRechazoDeCobro { SaldoInsuficiente, JugadorNoPuedeApostar, JugadorNoEncontrado }

public sealed class CobroRechazadoException(MotivoRechazoDeCobro motivo, string detalle) : Exception(detalle)
{
    public MotivoRechazoDeCobro Motivo { get; } = motivo;
}
