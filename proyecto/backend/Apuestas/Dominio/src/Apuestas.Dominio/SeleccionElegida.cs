namespace Apuestas.Dominio;

// Lo que el jugador trae al formalizar un boleto: una selección, con su mercado y su
// evento tal como están ahora, y la cuota que él vio al elegirla.
public sealed record SeleccionElegida(Evento Evento, Mercado Mercado, Seleccion Seleccion, decimal CuotaVista);
