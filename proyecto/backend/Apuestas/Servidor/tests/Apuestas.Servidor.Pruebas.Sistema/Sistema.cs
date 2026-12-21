using System.Text.Json.Nodes;
using Reqnroll;

namespace Apuestas.Servidor.Pruebas.Sistema;

// El sistema que se prueba: uno ya arrancado, en URL_BACKEND. Estas pruebas no levantan
// nada ni conocen el código del servidor: le hablan por HTTP, como el frontal.
[Binding]
public static class Sistema
{
    public static readonly HttpClient Cliente = new()
    {
        BaseAddress = new Uri(Environment.GetEnvironmentVariable("URL_BACKEND") ?? "http://localhost:5080"),
        Timeout = TimeSpan.FromSeconds(15),
    };

    // Los escenarios dan por hecho los datos de prueba recién cargados (500 € de saldo, las
    // cuotas iniciales, ninguna apuesta). Contra un sistema ya usado fallarían por motivos
    // que no tienen que ver con lo que prueban: mejor decirlo aquí, una vez y claro.
    [BeforeTestRun]
    public static async Task ExigirSistemaRecienArrancado()
    {
        JsonNode? boletos;
        try
        {
            boletos = JsonNode.Parse(await Cliente.GetStringAsync("/v1/boletos"));
        }
        catch (Exception error)
        {
            throw new InvalidOperationException(
                $"No hay sistema que probar en {Cliente.BaseAddress}. Arráncalo (backend/fases/probar-sistema.sh lo hace todo) o indica otro con URL_BACKEND.", error);
        }

        if (boletos!.AsArray().Count > 0)
            throw new InvalidOperationException(
                "El sistema ya tiene boletos del jugador de prueba: estas pruebas necesitan los datos recién cargados. Reinicia el servidor (con los datos de prueba, cada arranque empieza de cero) y con el simulador parado.");
    }
}
