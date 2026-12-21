using Apuestas.Rest.Modelos;

namespace Apuestas.Rest;

// Las operaciones de los boletos. De quién son no se dice: del jugador que hace la
// petición, que es cosa de la autenticación y no del API.
public interface IApiBoletos
{
    Task<IReadOnlyList<BoletoDto>> ListarBoletos(CancellationToken cancelacion);

    /// <remarks>
    /// 201 con el boleto. 400 PeticionNoValida. 403 JugadorNoPuedeApostar. 409 CuotaCambiada,
    /// MercadoNoAdmiteApuestas, SaldoInsuficiente. 422 BoletoNoValido, SeleccionNoEncontrada,
    /// SeleccionRepetida, TodasLasSelecciones.
    /// </remarks>
    Task<BoletoDto> FormalizarBoleto(NuevoBoletoDto nuevo, CancellationToken cancelacion);
}
