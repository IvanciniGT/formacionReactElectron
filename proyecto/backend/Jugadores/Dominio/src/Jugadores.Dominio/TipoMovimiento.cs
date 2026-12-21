namespace Jugadores.Dominio;

public enum TipoMovimiento
{
    Deposito,
    Retirada,
    // Lo que se le cobra al jugador al formalizar un boleto.
    Apuesta,
    // Lo que se le devuelve si el boleto no llega a formalizarse después de cobrado.
    DevolucionApuesta,
}
