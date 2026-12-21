using System.ComponentModel.DataAnnotations;
using Apuestas.Dominio.Excepciones;
using Apuestas.Invariantes.Anotaciones;
using Comun.Invariantes.Anotaciones;
using Comun.Validacion;

namespace Apuestas.Dominio;

// Aquello sobre lo que se apuesta: un partido, una carrera… Es la raíz: sus mercados y las
// selecciones de estos solo cambian a través de él.
//
// Darlos de alta, cerrarlos o resolverlos es cosa del operador, y todavía no está: de
// momento un evento se reconstruye de lo que hay guardado, y lo único que cambia son las
// cuotas y que un mercado se suspenda o se reabra.
public sealed class Evento : IValidatableObject
{
    private readonly List<Mercado> mercados;

    [Identificador] public Guid Id { get; }
    [NombreEvento] public string Nombre { get; }
    [FechaHora] public DateTimeOffset FechaHora { get; }
    // Solo en un aplazado, si ya se sabe cuándo se jugará. FechaHora sigue siendo la original.
    public DateTimeOffset? NuevaFechaHora { get; }
    [Required] public TipoEvento Tipo { get; }
    [Estado<EstadoEvento>] public EstadoEvento Estado { get; }
    public IReadOnlyList<Mercado> Mercados => mercados.AsReadOnly();

    public Mercado? MercadoPrincipal => mercados.Find(m => m.Principal);

    // Finalizado, aplazado y cancelado se enseñan, pero ya no se apuesta.
    public bool AdmiteApuestas => Estado is EstadoEvento.Programado or EstadoEvento.EnJuego or EstadoEvento.Interrumpido;

    private Evento(Guid id, string nombre, DateTimeOffset fechaHora, DateTimeOffset? nuevaFechaHora, TipoEvento tipo, EstadoEvento estado, IEnumerable<Mercado> mercados)
    {
        Id = id;
        Nombre = nombre;
        FechaHora = fechaHora;
        NuevaFechaHora = nuevaFechaHora;
        Tipo = tipo;
        Estado = estado;
        this.mercados = [.. mercados];
    }

    public static Evento Reconstruir(
        Guid id, string nombre, DateTimeOffset fechaHora, DateTimeOffset? nuevaFechaHora, TipoEvento tipo, EstadoEvento estado, IEnumerable<Mercado> mercados) =>
        new(id, nombre, fechaHora, nuevaFechaHora, tipo, estado, mercados);

    public Mercado? Buscar(Guid mercadoId) => mercados.Find(m => m.Id == mercadoId);

    public Mercado? MercadoDe(Guid seleccionId) => mercados.Find(m => m.Buscar(seleccionId) is not null);

    // Devuelve el mercado de la selección, que es lo que hay que guardar y anunciar.
    public Mercado CambiarCuota(Guid seleccionId, decimal cuota, IValidador validador)
    {
        var mercado = MercadoDe(seleccionId) ?? throw new SeleccionNoEncontradaException(seleccionId);
        mercado.CambiarCuota(seleccionId, cuota, validador);
        return mercado;
    }

    public Mercado SuspenderMercado(Guid mercadoId)
    {
        var mercado = Buscar(mercadoId) ?? throw new MercadoNoEncontradoException(mercadoId);
        mercado.Suspender();
        return mercado;
    }

    public Mercado ReabrirMercado(Guid mercadoId)
    {
        var mercado = Buscar(mercadoId) ?? throw new MercadoNoEncontradoException(mercadoId);
        mercado.Reabrir();
        return mercado;
    }

    public IEnumerable<ValidationResult> Validate(ValidationContext contexto)
    {
        if (NuevaFechaHora is not null && Estado != EstadoEvento.Aplazado)
            yield return new ValidationResult(MensajesDominio.NuevaFechaSoloAplazado, [nameof(NuevaFechaHora)]);
        if (mercados.Count(m => m.Principal) > 1)
            yield return new ValidationResult(MensajesDominio.UnSoloMercadoPrincipal, [nameof(Mercados)]);
    }
}
