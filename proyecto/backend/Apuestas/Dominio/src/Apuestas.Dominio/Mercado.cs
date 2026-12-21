using Apuestas.Dominio.Excepciones;
using Apuestas.Invariantes.Anotaciones;
using Comun.Invariantes.Anotaciones;
using Comun.Validacion;

namespace Apuestas.Dominio;

// Una pregunta sobre un evento («Quién gana»), con sus respuestas posibles: las selecciones.
// Solo cambia a través de su evento.
public sealed class Mercado
{
    private readonly List<Seleccion> selecciones;

    [Identificador] public Guid Id { get; }
    [TipoMercado] public string Tipo { get; }
    [ClaveGrupo] public string Grupo { get; }
    [Descripcion] public string Descripcion { get; }
    [Estado<EstadoMercado>] public EstadoMercado Estado { get; private set; }
    // El que se enseña en un listado de eventos (en un partido, el 1X2). Uno por evento, como mucho.
    public bool Principal { get; }
    public IReadOnlyList<Seleccion> Selecciones => selecciones.AsReadOnly();

    public bool AdmiteApuestas => Estado == EstadoMercado.Abierto;

    private Mercado(Guid id, string tipo, string grupo, string descripcion, EstadoMercado estado, bool principal, IEnumerable<Seleccion> selecciones)
    {
        Id = id;
        Tipo = tipo;
        Grupo = grupo;
        Descripcion = descripcion;
        Estado = estado;
        Principal = principal;
        this.selecciones = [.. selecciones];
    }

    public static Mercado Reconstruir(
        Guid id, string tipo, string grupo, string descripcion, EstadoMercado estado, bool principal, IEnumerable<Seleccion> selecciones) =>
        new(id, tipo, grupo, descripcion, estado, principal, selecciones);

    public Seleccion? Buscar(Guid seleccionId) => selecciones.Find(s => s.Id == seleccionId);

    // Las cuotas se mueven mientras el mercado está vivo: abierto o suspendido.
    internal Seleccion CambiarCuota(Guid seleccionId, decimal cuota, IValidador validador)
    {
        ExigirEstado("cambiar una cuota de", EstadoMercado.Abierto, EstadoMercado.Suspendido);
        var seleccion = Buscar(seleccionId) ?? throw new SeleccionNoEncontradaException(seleccionId);
        seleccion.CambiarCuota(cuota, validador);
        return seleccion;
    }

    internal void Suspender()
    {
        ExigirEstado("suspender", EstadoMercado.Abierto);
        Estado = EstadoMercado.Suspendido;
    }

    internal void Reabrir()
    {
        ExigirEstado("reabrir", EstadoMercado.Suspendido);
        Estado = EstadoMercado.Abierto;
    }

    private void ExigirEstado(string operacion, params EstadoMercado[] permitidos)
    {
        if (!permitidos.Contains(Estado))
            throw new TransicionNoPermitidaException(string.Format(MensajesDominio.MercadoEnEstado, operacion, Estado));
    }
}
