using System.Globalization;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json.Nodes;
using Reqnroll;

namespace Apuestas.Servidor.Pruebas.Sistema.Pasos;

// Una instancia por escenario: lo que se anota aquí no pasa de un escenario a otro.
[Binding]
public sealed class PasosDelApi
{
    private static HttpClient Cliente => Sistema.Cliente;

    private HttpResponseMessage? respuesta;
    private JsonNode? cuerpo;
    private decimal saldoAntes;
    private int boletosAntes;
    private readonly JsonArray lineas = [];

    // Los importes se escriben en los escenarios con punto (10.00) y se leen aquí a mano:
    // así no dependen del idioma de la máquina que pasa las pruebas.
    private static decimal Euros(string texto) => decimal.Parse(texto, CultureInfo.InvariantCulture);

    private async Task Pedir(string ruta)
    {
        respuesta = await Cliente.GetAsync(ruta);
        await LeerCuerpo();
    }

    private async Task LeerCuerpo()
    {
        var texto = await respuesta!.Content.ReadAsStringAsync();
        cuerpo = texto.Length == 0 ? null : JsonNode.Parse(texto);
    }

    private static async Task<JsonArray> Eventos() =>
        JsonNode.Parse(await Cliente.GetStringAsync("/v1/eventos"))!["elementos"]!.AsArray();

    private static async Task<JsonNode> EventoLlamado(string nombre) =>
        (await Eventos()).SingleOrDefault(e => e!["nombre"]!.GetValue<string>() == nombre)
        ?? throw new InvalidOperationException($"No hay ningún evento llamado «{nombre}» en el listado.");

    private static async Task<decimal> Saldo() =>
        JsonNode.Parse(await Cliente.GetStringAsync("/v1/jugador"))!["saldo"]!.GetValue<decimal>();

    private static async Task<JsonArray> Boletos() =>
        JsonNode.Parse(await Cliente.GetStringAsync("/v1/boletos"))!.AsArray();

    // Lo mismo sirve para la lista de tipos (un array) que para la página de eventos.
    private JsonArray Lista() => cuerpo is JsonArray lista ? lista : cuerpo!["elementos"]!.AsArray();

    // ----- Catálogo

    [When(@"^pido los tipos de evento$")]
    public Task PidoLosTipos() => Pedir("/v1/tipos");

    [When(@"^pido los eventos$")]
    public Task PidoLosEventos() => Pedir("/v1/eventos");

    [When(@"^pido los eventos en estado ""(.*)""$")]
    public Task PidoLosEventosEnEstado(string estado) => Pedir($"/v1/eventos?estado={estado}");

    [When(@"^pido el evento ""(.*)""$")]
    public async Task PidoElEvento(string nombre) => await Pedir($"/v1/eventos/{(await EventoLlamado(nombre))["id"]}");

    [When(@"^pido el evento con id ""(.*)""$")]
    public Task PidoElEventoConId(string id) => Pedir($"/v1/eventos/{id}");

    [When(@"^pido los mercados del grupo ""(.*)"" del evento ""(.*)""$")]
    public async Task PidoLosMercados(string grupo, string nombre) =>
        await Pedir($"/v1/eventos/{(await EventoLlamado(nombre))["id"]}/mercados?grupo={grupo}");

    [Then(@"^la respuesta es (\d+)$")]
    public void LaRespuestaEs(int status) => Assert.Equal(status, (int)respuesta!.StatusCode);

    [Then(@"^el código del problema es ""(.*)""$")]
    public void ElCodigoDelProblemaEs(string codigo)
    {
        Assert.Equal("application/problem+json", respuesta!.Content.Headers.ContentType?.MediaType);
        Assert.Equal(codigo, cuerpo!["codigo"]!.GetValue<string>());
    }

    [Then(@"^la lista tiene (\d+) elementos$")]
    public void LaListaTiene(int cuantos) => Assert.Equal(cuantos, Lista().Count);

    [Then(@"^aparece el tipo ""(.*)""$")]
    public void ApareceElTipo(string nombre) => Assert.Contains(Lista(), t => t!["nombre"]!.GetValue<string>() == nombre);

    [Then(@"^aparece el evento ""(.*)"" en estado ""(.*)""$")]
    public void ApareceElEvento(string nombre, string estado)
    {
        var evento = Assert.Single(Lista(), e => e!["nombre"]!.GetValue<string>() == nombre);
        Assert.Equal(estado, evento!["estado"]!.GetValue<string>());
    }

    [Then(@"^el mercado principal de ""(.*)"" es ""(.*)"" con (\d+) selecciones$")]
    public void ElMercadoPrincipalEs(string nombre, string tipo, int selecciones)
    {
        var mercado = Assert.Single(Lista(), e => e!["nombre"]!.GetValue<string>() == nombre)!["mercadoPrincipal"]!;
        Assert.Equal(tipo, mercado["tipo"]!.GetValue<string>());
        Assert.Equal(selecciones, mercado["selecciones"]!.AsArray().Count);
    }

    [Then(@"^el evento tiene el grupo de mercados ""(.*)""$")]
    public void ElEventoTieneElGrupo(string clave) =>
        Assert.Contains(cuerpo!["grupos"]!.AsArray(), g => g!["clave"]!.GetValue<string>() == clave);

    [Then(@"^entre los mercados está ""(.*)""$")]
    public void EntreLosMercadosEsta(string tipo) =>
        Assert.Contains(cuerpo!["mercados"]!.AsArray(), m => m!["tipo"]!.GetValue<string>() == tipo);

    // ----- Boletos

    [Given(@"^que anoto el saldo y los boletos del jugador$")]
    public async Task AnotoElSaldoYLosBoletos()
    {
        saldoAntes = await Saldo();
        boletosAntes = (await Boletos()).Count;
    }

    private static async Task<JsonNode> SeleccionDe(string descripcion, string evento) =>
        (await EventoLlamado(evento))["mercadoPrincipal"]!["selecciones"]!.AsArray()
            .SingleOrDefault(s => s!["descripcion"]!.GetValue<string>() == descripcion)
        ?? throw new InvalidOperationException($"«{evento}» no tiene la selección «{descripcion}» en su mercado principal.");

    // A la cuota que hay ahora mismo: lo que haría el frontal con lo que tiene en pantalla.
    [Given(@"^que elijo ""([^""]*)"" de ""([^""]*)""$")]
    public async Task Elijo(string descripcion, string evento)
    {
        var seleccion = await SeleccionDe(descripcion, evento);
        lineas.Add(new JsonObject { ["seleccionId"] = seleccion["id"]!.GetValue<string>(), ["cuota"] = seleccion["cuota"]!.GetValue<decimal>() });
    }

    [Given(@"^que elijo ""([^""]*)"" de ""([^""]*)"" a una cuota de (\d+\.\d+)$")]
    public async Task ElijoAUnaCuota(string descripcion, string evento, string cuota)
    {
        var seleccion = await SeleccionDe(descripcion, evento);
        lineas.Add(new JsonObject { ["seleccionId"] = seleccion["id"]!.GetValue<string>(), ["cuota"] = Euros(cuota) });
    }

    [When(@"^formalizo el boleto con (\d+(?:\.\d+)?) euros$")]
    public async Task FormalizoElBoleto(string importe)
    {
        respuesta = await Cliente.PostAsJsonAsync("/v1/boletos", new JsonObject { ["importe"] = Euros(importe), ["lineas"] = lineas });
        await LeerCuerpo();
    }

    [When(@"^formalizo el boleto con (\d+(?:\.\d+)?) euros por el canal ""(.*)""$")]
    public async Task FormalizoElBoletoPorElCanal(string importe, string canal)
    {
        respuesta = await Cliente.PostAsJsonAsync(
            "/v1/boletos", new JsonObject { ["importe"] = Euros(importe), ["lineas"] = lineas, ["canalDeVenta"] = canal });
        await LeerCuerpo();
    }

    [When(@"^envío un boleto ilegible$")]
    public async Task EnvioUnBoletoIlegible()
    {
        respuesta = await Cliente.PostAsync("/v1/boletos", new StringContent("{\"importe\":", Encoding.UTF8, "application/json"));
        await LeerCuerpo();
    }

    [Then(@"^el boleto es una ""(.*)"" con cuota total (\d+\.\d+)$")]
    public void ElBoletoEs(string tipo, string cuotaTotal)
    {
        Assert.Equal(tipo, cuerpo!["tipo"]!.GetValue<string>());
        Assert.Equal(Euros(cuotaTotal), cuerpo["cuotaTotal"]!.GetValue<decimal>());
    }

    [Then(@"^el boleto se vendió por el canal ""(.*)""$")]
    public void ElBoletoSeVendioPorElCanal(string canal) => Assert.Equal(canal, cuerpo!["canalDeVenta"]!.GetValue<string>());

    // Ni «web» ni ningún otro: el campo no viene, o viene vacío.
    [Then(@"^el boleto no dice por qué canal se vendió$")]
    public void ElBoletoNoDiceElCanal() => Assert.Null(cuerpo!["canalDeVenta"]);

    // Lo que devuelve formalizar podría decirlo sin haberlo guardado: se vuelve a pedir.
    [Then(@"^el primero de los boletos del jugador se vendió por el canal ""(.*)""$")]
    public async Task ElPrimeroSeVendioPorElCanal(string canal) =>
        Assert.Equal(canal, (await Boletos())[0]!["canalDeVenta"]!.GetValue<string>());

    [Then(@"^se apuestan (\d+\.\d+) euros y se pueden ganar (\d+\.\d+)$")]
    public void SeApuestanYSePuedenGanar(string apostado, string ganancia)
    {
        Assert.Equal(Euros(apostado), cuerpo!["totalApostado"]!.GetValue<decimal>());
        Assert.Equal(Euros(ganancia), cuerpo["gananciaPosible"]!.GetValue<decimal>());
    }

    [Then(@"^el saldo del jugador baja (\d+\.\d+) euros$")]
    public async Task ElSaldoBaja(string importe) => Assert.Equal(saldoAntes - Euros(importe), await Saldo());

    [Then(@"^el saldo del jugador no cambia$")]
    public async Task ElSaldoNoCambia() => Assert.Equal(saldoAntes, await Saldo());

    [Then(@"^el boleto aparece el primero entre los del jugador$")]
    public async Task ElBoletoApareceElPrimero()
    {
        var boletos = await Boletos();
        Assert.Equal(boletosAntes + 1, boletos.Count);
        Assert.Equal(cuerpo!["id"]!.GetValue<string>(), boletos[0]!["id"]!.GetValue<string>());
    }

    [Then(@"^el jugador no tiene boletos nuevos$")]
    public async Task NoTieneBoletosNuevos() => Assert.Equal(boletosAntes, (await Boletos()).Count);

    [Then(@"^la cuota vigente que se indica es (\d+\.\d+)$")]
    public void LaCuotaVigenteEs(string cuota) => Assert.Equal(Euros(cuota), cuerpo!["cuotaVigente"]!.GetValue<decimal>());
}
