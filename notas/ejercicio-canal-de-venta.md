# Ejercicio: el canal de venta del boleto, de la base de datos a la pantalla

Hay dos aplicaciones que formalizan boletos: la web del jugador y la consola de sala. El
servidor no sabe por cuál entró cada uno. Vamos a hacer que lo sepa, que lo guarde y que
se vea en pantalla.

Es un cambio pequeño a propósito: un campo. Lo que se practica es el camino entero, capa a
capa, y pasar en cada una las pruebas que le tocan.

> **Esta guía es una solución posible, no la que hay en el código.** En clase se hizo con
> otras decisiones, y esa es la que está en el repositorio. Las diferencias, en
> [Cómo quedó en clase](#cómo-quedó-en-clase), al final. El recorrido por capas, las
> pruebas de cada una y los comandos son los mismos.

- [Qué vamos a construir](#qué-vamos-a-construir)
- [Antes de empezar](#antes-de-empezar)
- **Backend**: [dominio](#1-dominio) · [servicios](#2-servicios) · [base de datos](#3-base-de-datos) · [REST](#4-rest) · [contrato](#5-el-contrato-se-regenera-solo) · [sistema](#6-pruebas-de-sistema-del-backend) · [changelog](#7-changelog)
- **Frontal**: [tipos del servidor](#8-tipos-del-servidor) · [API del servicio](#9-la-api-del-servicio) · [implementación](#10-la-implementación-del-servicio) · [estado](#11-el-estado) · [componentes](#12-los-componentes) · [aplicaciones](#13-las-dos-aplicaciones)
- **Cierre**: [todo junto](#14-todo-junto-en-docker) · [verlo funcionando](#15-verlo-funcionando) · [subirlo](#16-subirlo) · [chuleta de comprobaciones](#chuleta-de-comprobaciones)

## Qué vamos a construir

| | Antes | Después |
|---|---|---|
| `POST /v1/boletos` | `{ importe, lineas }` | `{ importe, lineas, canal }`, con `canal` opcional |
| `GET /v1/boletos` y la respuesta del `POST` | sin canal | `canal: "web" \| "sala"`, siempre |
| Tabla `apuestas.boletos` | sin columna | columna `canal` |
| Boleto guardado, abierto en la bandeja | sin nada | al pie: «Apostado en la web» o «Apostado en sala» |

Tres decisiones que conviene tener claras antes de escribir una línea:

1. **El canal es un enumerado del dominio** (`CanalVenta { Web, Sala }`), como `TipoApuesta`.
   Así lo valida la misma anotación `[Estado<…>]`, se guarda como texto y viaja como texto.
2. **En la petición es opcional; en la respuesta, obligatorio.** Un cliente que no lo manda
   es un cliente de antes de que existiera el campo, y entonces solo había web. Así el
   cambio del contrato es compatible: nadie que ya funcionaba deja de funcionar.
3. **En el frontal el canal no va en cada boleto, va en la configuración del servicio.** La
   web siempre es la web. Lo fija cada aplicación al crear el servicio, y ni el estado ni
   los componentes se enteran al enviar.

## Antes de empezar

Todo desde la raíz del repositorio, salvo que se diga otra cosa.

```bash
git switch boleto && git pull
git switch -c feature/canal-de-venta
git config core.hooksPath .githooks      # una vez por clon: formato al hacer commit

cd proyecto
npm ci                                   # dependencias del frontal
cd backend && dotnet tool restore        # trae dotnet-ef, para la migración
```

Hace falta Docker arrancado para las pruebas de integración y de sistema.

Hay dos formas de pasar pruebas, y se usan las dos:

| | Cuándo | Cómo |
|---|---|---|
| **En la máquina** | Mientras se escribe: es inmediato | `dotnet test` en la carpeta del componente; `npm run verify -w <paquete>` desde `proyecto/` |
| **En Docker, por fases** | Antes de subir: es lo que pasará Jenkins | `proyecto/backend/fases/*.sh` y `proyecto/frontal/fases/*.sh` |

---

# Backend

El orden es de dentro afuera: dominio, servicios, base de datos y REST. Cada capa solo
conoce a las de dentro, así que al cambiar una, el compilador señala la siguiente.

## 1. Dominio

`proyecto/backend/Apuestas/Dominio`

**Primero la prueba.** En `tests/Apuestas.Dominio.Pruebas/PruebasBoletoCombinada.cs`,
añadir `using Comun.Validacion;` arriba y estas dos pruebas:

```csharp
[Theory]
[InlineData(CanalVenta.Web)]
[InlineData(CanalVenta.Sala)]
public void El_boleto_recuerda_por_que_canal_entro(CanalVenta canal)
{
    var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
    var mercado = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
    var evento = UnEvento(mercado);

    var boleto = Formalizar(canal, 10m, Elegir(evento, mercado, madrid));

    Assert.Equal(canal, boleto.Canal);
}

// Lo que no es un canal no entra: lo para el validador, como al resto de los campos.
[Fact]
public void Un_canal_que_no_existe_no_formaliza()
{
    var madrid = UnaSeleccion("Gana el Madrid", 1.85m);
    var mercado = UnMercado(madrid, UnaSeleccion("Empate", 3.40m));
    var evento = UnEvento(mercado);

    var error = Assert.Throws<ObjetoInvalidoException>(
        () => Formalizar((CanalVenta)99, 10m, Elegir(evento, mercado, madrid)));

    Assert.Equal("Canal", Assert.Single(error.Errores).Campo);
}
```

No compila: no existen ni `CanalVenta` ni `boleto.Canal`. Ese es el rojo.

**El enumerado**, en `src/Apuestas.Dominio/Estados.cs`:

```csharp
// Por dónde entró el boleto: la web del jugador o la consola de una sala. Lo dice quien
// formaliza, y ya no cambia.
public enum CanalVenta { Web, Sala }
```

**El boleto**, en `src/Apuestas.Dominio/Boleto.cs`. Cuatro sitios:

```csharp
// 1. La propiedad, debajo de Tipo. La anotación es la que rechaza (CanalVenta)99.
[Estado<CanalVenta>] public CanalVenta Canal { get; }

// 2. El constructor privado: un parámetro «CanalVenta canal» detrás de «tipo», y
Canal = canal;

// 3. Formalizar: el canal detrás del jugador…
public static Boleto Formalizar(
    Guid jugadorId, CanalVenta canal, decimal importe, IReadOnlyList<SeleccionElegida> elegidas, …
// …y se lo pasa a los dos «new Boleto(…)», detrás de TipoApuesta.Combinada y de TipoApuesta.Simples.

// 4. Reconstruir: lo mismo, detrás de «tipo».
public static Boleto Reconstruir(
    Guid id, Guid jugadorId, TipoApuesta tipo, CanalVenta canal, decimal importe, …
```

**Las pruebas que ya había dejan de compilar** (siete errores `CS7036`). Es lo que tiene
que pasar: son todos los sitios que construyen un boleto. Se arreglan así:

| Fichero de `tests/Apuestas.Dominio.Pruebas/` | Cambio |
|---|---|
| `Entorno.cs` | `Formalizar(importe, …)` delega en una sobrecarga nueva `Formalizar(CanalVenta canal, decimal importe, …)`, que es la que llama a `Boleto.Formalizar(JugadorId, canal, …)`. Así las pruebas que no hablan del canal no cambian. |
| `PruebasNuncaTodasLasSelecciones.cs`, `PruebasReglasDelBoleto.cs` | `CanalVenta.Web` como segundo argumento de `Boleto.Formalizar`. |
| `PruebasBoletoReconstruido.cs` | `UnBoleto(…)` gana un parámetro `CanalVenta canal = CanalVenta.Web`; las llamadas directas a `Boleto.Reconstruir` llevan el canal detrás del tipo. |

En `Entorno.cs` queda:

```csharp
public static Boleto Formalizar(decimal importe, params SeleccionElegida[] elegidas) =>
    Formalizar(CanalVenta.Web, importe, elegidas);

public static Boleto Formalizar(CanalVenta canal, decimal importe, params SeleccionElegida[] elegidas) =>
    Boleto.Formalizar(JugadorId, canal, importe, elegidas, NadaApostado, Reloj, Validador);
```

Y en `PruebasBoletoReconstruido.cs`, además de adaptar, dos comprobaciones nuevas: que
`Reconstruir` conserva el canal (en `Conserva_lo_guardado_sin_recalcular_nada`, pasar
`CanalVenta.Sala` y afirmar `Assert.Equal(CanalVenta.Sala, boleto.Canal)`) y la invariante:

```csharp
[Fact]
public void El_canal_tiene_que_ser_web_o_sala()
{
    Assert.Empty(CamposConError(UnBoleto(canal: CanalVenta.Sala)));
    Assert.Equal(["Canal"], CamposConError(UnBoleto(canal: (CanalVenta)2)));
    Assert.Equal(["Canal"], CamposConError(UnBoleto(canal: (CanalVenta)(-1))));
}
```

**Comprobar** (en la máquina, tarda segundos):

```bash
cd proyecto/backend/Apuestas/Dominio && dotnet test
```

Tiene que decir `Superado: 172` y cobertura de líneas del 100 % (el mínimo es 90 %).

## 2. Servicios

El dominio ya pide el canal; ahora hay que traérselo.

`Apuestas/ServiciosApi/src/Apuestas.ServiciosApi/Modelos.cs`:

```csharp
// Lo que trae el jugador para formalizar: cuánto, a qué, con la cuota que vio, y por dónde.
public sealed record NuevoBoleto(decimal Importe, IReadOnlyList<LineaNueva> Lineas, CanalVenta Canal);
```

`Apuestas/Servicios/src/Apuestas.Servicios/ServicioBoletos.cs`:

```csharp
var boleto = Boleto.Formalizar(jugadorId, datos.Canal, datos.Importe, elegidas, yaApostadas, reloj, validador);
```

`Apuestas/Simulador/src/Apuestas.Simulador/SimuladorDeActividad.cs` también crea boletos
(los de los otros jugadores). Los suyos entran por la web:

```csharp
.Formalizar(jugador, new NuevoBoleto(Importes[azar.Next(Importes.Length)], lineas, CanalVenta.Web), parada);
```

Aquí el canal es obligatorio y sin valor por defecto: dentro del servidor nadie crea un
boleto sin decir por dónde. Lo de «si no viene, web» es una cortesía con los clientes HTTP
y se queda en la capa HTTP.

## 3. Base de datos

`proyecto/backend/Apuestas/RepositoriosPostgres`

**Primero la prueba**, que aquí es de integración: contra un PostgreSQL de verdad. En
`tests/…Pruebas.Integracion/PruebasRepositorioBoletos.cs`, la prueba
`Un_boleto_guardado_se_recupera_con_sus_lineas_y_sus_cuentas` guarda el boleto con
`CanalVenta.Sala` y afirma que vuelve igual:

```csharp
Assert.Equal(CanalVenta.Sala, leido.Canal);
```

Con `Sala` y no con `Web` a propósito: `Web` es el primer valor del enumerado, el que sale
cuando nadie pone nada. Una prueba con `Web` pasaría aunque la columna no se guardase.

El otro `Boleto.Reconstruir` del fichero (el de `UnBoleto`) lleva `CanalVenta.Web`.

**La fila**, en `src/…/Modelo/Entidades.cs`, clase `BoletoBd`:

```csharp
public CanalVenta Canal { get; set; }
```

**Cómo se guarda**, en `src/…/Modelo/ContextoApuestas.cs`, junto a la de `Tipo`:

```csharp
e.Property(b => b.Canal).HasConversion<string>().HasMaxLength(10);
```

Como texto: se lee en la tabla y no depende del orden de los valores en el código.

**Los mapeadores**, en `src/…/Modelo/Mapeadores.cs`: `ADominio` pasa `fila.Canal` detrás
de `fila.Tipo`, y `AFila` pone `Canal = boleto.Canal`.

**La migración.** Desde `proyecto/backend`:

```bash
dotnet ef migrations add CanalDelBoleto --project Apuestas/RepositoriosPostgres/src/Apuestas.RepositoriosPostgres
```

Crea dos ficheros en `Migraciones/` y cambia `ContextoApuestasModelSnapshot.cs`. **Hay que
abrir la migración y leerla**, porque trae esto:

```csharp
nullable: false,
defaultValue: "");
```

EF no sabe qué poner en los boletos que ya existen y propone el texto vacío, que no es
ningún canal: esas filas no se podrían volver a leer. Se corrige a mano:

```csharp
nullable: false,
// Los boletos que ya había entraron todos por la web: no existía otra cosa.
// EF propone "", que no es ningún canal y no se podría leer.
defaultValue: "Web");
```

En el entorno del curso la base de datos se crea vacía en cada arranque, así que el fallo
no se llegaría a ver. En una base de datos con boletos, sí. Las migraciones generadas se
revisan siempre.

**Comprobar** (en Docker: levanta un PostgreSQL, pasa las pruebas y lo tira):

```bash
proyecto/backend/fases/probar-integracion.sh --tag=@Apuestas.RepositoriosPostgres
```

Tiene que decir `Passed: 15`.

## 4. REST

**Lo que viaja**, en `Apuestas/RestApi/src/Apuestas.RestApi/Modelos/Boletos.cs`:

```csharp
// canal: por dónde entra. Puede no venir: quien no lo dice es un cliente de antes de que
// existiera el campo, y entonces solo había web.
public sealed record NuevoBoletoDto(decimal Importe, IReadOnlyList<NuevaLineaDto> Lineas, CanalVenta? Canal = null);

public sealed record BoletoDto(
    Guid Id, TipoApuesta Tipo, CanalVenta Canal, decimal Importe, …
```

**El controlador**, en `Apuestas/Rest/src/Apuestas.Rest/Controladores/ControladorBoletos.cs`
(añadir `using Apuestas.Dominio;`):

```csharp
var datos = new NuevoBoleto(
    nuevo.Importe, [.. (nuevo.Lineas ?? []).Select(l => new LineaNueva(l.SeleccionId, l.Cuota))], nuevo.Canal ?? CanalVenta.Web);
```

**El mapeador**, en `Apuestas/Rest/src/Apuestas.Rest/Mapeadores.cs`: `b.Canal` detrás de
`b.Tipo` al construir el `BoletoDto`.

No hay que escribir nada para que `"sala"` se convierta en `CanalVenta.Sala`, ni para que
`"telepatia"` sea un 400: los enumerados ya se leen y escriben como texto en minúsculas
(`JsonStringEnumConverter` en `RegistroRest.cs`), y lo que no se puede leer ya se responde
como `PeticionNoValida`. Eso se comprueba en el paso 6.

## 5. El contrato se regenera solo

```bash
cd proyecto/backend && dotnet build ApuestasDeportivas.slnx
git diff ../contratos/Apuestas/Api/openapi.json
```

Al compilar `Apuestas.Servidor` se arranca la aplicación sin servidor y se escribe el
OpenAPI. Nadie ha tocado ese fichero, y el diff enseña exactamente lo decidido:

```diff
+      "CanalVenta": {
+        "enum": [ "web", "sala" ]
+      },
```

- En `BoletoDto`, `canal` aparece en `required`: en la respuesta va siempre.
- En `NuevoBoletoDto`, `canal` es `oneOf: [null, CanalVenta]` y **no** está en `required`.

**Este fichero se sube con el commit.** La imagen de Docker compila con la generación
apagada: el contrato que usa el frontal es el que está en el repositorio.

## 6. Pruebas de sistema del backend

`Apuestas/Servidor/tests/Apuestas.Servidor.Pruebas.Sistema`

El servidor entero, con su base de datos, y los escenarios hablándole por HTTP. En
`Caracteristicas/Boletos.feature`, al final del escenario «Una sola selección»:

```gherkin
    # Quien no dice por dónde entra es un cliente de antes de que hubiera canales: la web.
    Y el boleto entró por el canal "web"
```

Y dos escenarios nuevos:

```gherkin
  Escenario: El boleto recuerda por qué canal entró
    Dado que elijo "Gana el Madrid" de "Real Madrid - FC Barcelona"
    Cuando formalizo el boleto con 5 euros por el canal "sala"
    Entonces la respuesta es 201
    Y el boleto entró por el canal "sala"
    Y el primero de los boletos del jugador entró por el canal "sala"

  Escenario: Un canal que no existe no llega a ser un boleto
    Dado que elijo "Gana el Madrid" de "Real Madrid - FC Barcelona"
    Cuando formalizo el boleto con 5 euros por el canal "telepatia"
    Entonces la respuesta es 400
    Y el código del problema es "PeticionNoValida"
    Y el saldo del jugador no cambia
    Y el jugador no tiene boletos nuevos
```

Ojo con la cabecera del fichero: las apuestas se acumulan de un escenario a otro, y del
fútbol nunca se apuesta a «Gana el Barça». Por eso los nuevos eligen «Gana el Madrid».

Los pasos, en `Pasos/PasosDelApi.cs`:

```csharp
[When(@"^formalizo el boleto con (\d+(?:\.\d+)?) euros por el canal ""(.*)""$")]
public async Task FormalizoElBoletoPorElCanal(string importe, string canal)
{
    respuesta = await Cliente.PostAsJsonAsync(
        "/v1/boletos", new JsonObject { ["importe"] = Euros(importe), ["lineas"] = lineas, ["canal"] = canal });
    await LeerCuerpo();
}

[Then(@"^el boleto entró por el canal ""(.*)""$")]
public void ElBoletoEntroPorElCanal(string canal) => Assert.Equal(canal, cuerpo!["canal"]!.GetValue<string>());

// Lo que devuelve formalizar podría decirlo sin haberlo guardado: se vuelve a pedir.
[Then(@"^el primero de los boletos del jugador entró por el canal ""(.*)""$")]
public async Task ElPrimeroEntroPorElCanal(string canal) =>
    Assert.Equal(canal, (await Boletos())[0]!["canal"]!.GetValue<string>());
```

Al compilar se regenera `Boletos.feature.cs`; también se sube. Saldrá cambiado además
`Catalogo.feature.cs`, aunque no se haya tocado el catálogo: el que hay en el repositorio
estaba sin regenerar desde que se le pusieron las etiquetas a `Catalogo.feature`. También
se sube.

**Comprobar** (en Docker: construye la imagen del servidor, lo arranca con su base de datos
y le pasa los escenarios desde otro contenedor):

```bash
proyecto/backend/fases/probar-sistema.sh
```

Tiene que decir `Passed: 18` (eran 16).

## 7. Changelog

Cada componente del backend lleva su `CHANGELOG.md`, y de él sale su versión. Una línea en
**Unreleased** por componente tocado, en el mismo commit:

| Componente | Epígrafe | Entrada |
|---|---|---|
| `Dominio` | Added | El canal de venta de un boleto (`CanalVenta`: web o sala). |
| `Dominio` | Changed | **BREAKING** `Boleto.Formalizar` y `Boleto.Reconstruir` piden el canal. |
| `ServiciosApi` | Changed | **BREAKING** `NuevoBoleto` lleva el canal por el que entra. |
| `Servicios` | Changed | Formalizar un boleto guarda el canal que trae. |
| `RestApi` | Added | El canal en los boletos: obligatorio al devolver, opcional al formalizar. |
| `Rest` | Added | Formalizar lee el canal de la petición (web si no viene). |
| `RepositoriosPostgres` | Added | La columna `canal` (migración `CanalDelBoleto`). |
| `Simulador` | Changed | Los boletos del simulador entran por la web. |

Fijarse en la diferencia: para quien usa las clases de C#, el dominio y los servicios
cambian de forma incompatible (una firma pide un argumento más). Para quien habla HTTP, el
cambio es compatible. Es el mismo cambio visto desde dos contratos distintos.

---

# Frontal

Desde `proyecto/`. El orden es el mismo que el de las dependencias entre paquetes:

```
api-modelos-servidor → boleto-servicios-api → boleto-servicios-impl → boleto-estado → boleto-componentes → app-web, app-consola
```

Cada paquete usa el `dist/` del anterior. **Después de tocar uno hay que construirlo**
(`npm run build -w <paquete>`) para que el siguiente lo vea.

## 8. Tipos del servidor

`frontal/Apuestas/BoletoModelosServidor` (paquete `api-modelos-servidor`)

No se escribe nada a mano en `src/generado/`: sale del `openapi.json` del paso 5.

```bash
npm run build -w @apuestas-deportivas/api-modelos-servidor
git diff frontal/Apuestas/BoletoModelosServidor/src/generado/contrato.ts
```

En el diff aparecen `CanalVenta: "web" | "sala"`, `canal` obligatorio en `BoletoDto` y
`canal?: … | null` en `NuevoBoletoDto`. Lo único manual, darle nombre en `src/index.ts`:

```ts
export type CanalVentaServidor = Esquemas["CanalVenta"];
```

## 9. La API del servicio

`frontal/Apuestas/BoletoServiciosApi`

En `src/modelos.ts`:

```ts
// Por dónde entra un boleto: la web del jugador o la consola de una sala.
export type CanalVenta = "web" | "sala";
```

y en `BoletoFormalizado`, debajo de `tipo`: `readonly canal: CanalVenta;`.

En `src/servicio-boletos.ts`, la configuración (importando `CanalVenta` de `./modelos.js`):

```ts
export interface ConfiguracionServicioBoletos {
  readonly urlBase: string;
  readonly tiempoMaximoPeticionMs: number;
  // Por dónde entran los boletos que formaliza este servicio. Es de la aplicación, no de
  // cada boleto: la web siempre es la web. Por eso va aquí y no en NuevoBoleto.
  readonly canal: CanalVenta;
}
```

`NuevoBoleto` no se toca. Esta es la tercera decisión del principio.

```bash
npm run build -w @apuestas-deportivas/boleto-servicios-api
```

## 10. La implementación del servicio

`frontal/Apuestas/BoletoServiciosImpl`

Al pasar `npm run verify -w @apuestas-deportivas/boleto-servicios-impl` ahora, TypeScript
se queja en las pruebas: a la configuración y al boleto de ejemplo les falta `canal`. Otra
vez el compilador diciendo dónde hay que ir.

**Primero las pruebas**, en `tests/unitarias/servicio-boletos-http.test.ts`:

- `CONFIGURACION` se anota con su tipo (`ConfiguracionServicioBoletos`, importado de la API)
  y lleva `canal: "sala"`.
- `BOLETO` (lo que responde el servidor) lleva `canal: "sala"`, y el boleto esperado
  también.
- La prueba del `POST` comparaba el cuerpo como texto. Ahora lleva un campo más, y mejor
  que no dependa del orden de los campos:

```ts
// Lo que se mandó, leído como lo leerá el servidor: sin depender del orden de los campos.
const cuerpoEnviado = (): unknown => {
  const cuerpo = pedir.firstCall.args[1]?.body;
  if (typeof cuerpo !== "string") throw new Error("Se esperaba JSON");
  return JSON.parse(cuerpo);
};

// en la prueba que ya había:
expect(cuerpoEnviado()).to.deep.equal({ ...NUEVO, canal: "sala" });
```

- Y una nueva, que es la que de verdad prueba la decisión:

```ts
it("el canal lo pone la configuración: el mismo boleto, desde la web, va como web (spy)", async () => {
  pedir.resolves(respuesta({ ...BOLETO, canal: "web" }, 201));

  const boleto = await crearServicioBoletos({
    ...CONFIGURACION,
    canal: "web",
  }).formalizarBoleto(NUEVO);

  expect(cuerpoEnviado()).to.include({ canal: "web" });
  expect(boleto.canal).to.equal("web");
});
```

**El código.** En `src/mappers.ts` (importar `CanalVenta` de la API):

```ts
export const aBoleto = (b: BoletoServidor): BoletoFormalizado => ({
  id: b.id,
  tipo: b.tipo,
  canal: b.canal,
  …

export const aNuevoBoletoServidor = (
  n: NuevoBoleto,
  canal: CanalVenta,
): NuevoBoletoServidor => ({
  canal,
  importe: n.importe,
  lineas: n.lineas.map((l) => ({ seleccionId: l.seleccionId, cuota: l.cuota })),
});
```

En `src/servicio-boletos-http.ts`:

```ts
body: JSON.stringify(
  aNuevoBoletoServidor(nuevo, this.configuracion.canal),
),
```

**La prueba de integración**, en `tests/integracion/servicio-boletos-http.test.ts`: la
configuración lleva `canal: "sala"` y la prueba de formalizar afirma:

```ts
// El servidor lo ha entendido y lo ha guardado: es el que se mandó, no el de por defecto.
expect(boleto.canal).to.equal("sala");
```

Esa prueba ya comparaba el boleto devuelto con el primero de la lista
(`expect(lista[0]).to.deep.equal(boleto)`), así que de paso comprueba que se guardó.

**Comprobar:**

```bash
npm run verify -w @apuestas-deportivas/boleto-servicios-impl     # 22 pasan, cobertura 100 %
```

La de integración necesita el backend nuevo levantado; se pasa en el paso 14.

## 11. El estado

`frontal/Apuestas/BoletoEstado`

Regla de la casa: los textos se escriben en el estado, no al pintar. El componente no va a
recibir `"sala"` y decidir qué decir; va a recibir «Apostado en sala» ya hecho.

`src/textos.ts` (importar `CanalVenta` de `@apuestas-deportivas/boleto-servicios-api`):

```ts
// Por dónde entró una apuesta, como se le dice al jugador.
const TEXTOS_DE_CANAL: Readonly<Record<CanalVenta, string>> = {
  web: "Apostado en la web",
  sala: "Apostado en sala",
};

export const textoDeCanal = (canal: CanalVenta) => TEXTOS_DE_CANAL[canal];
```

Con `Record<CanalVenta, string>`, el día que haya un tercer canal esto deja de compilar
hasta que alguien le ponga texto.

`src/estado.ts`, en `ApuestaGuardada`, junto al localizador:

```ts
// Por dónde entró, dicho para leerlo. Como el localizador: lo sabe el servidor.
readonly textoCanal?: string | undefined;
```

Es opcional por lo mismo que el localizador: al validar, la apuesta se guarda al instante
y el servidor confirma después. Entre medias todavía no se sabe.

`src/acciones.ts`: el contenido de `confirmarApuesta` gana `textoCanal: string`.

`src/efectos.ts` (importar `textoDeCanal`), en los dos sitios donde llega un boleto del
servidor:

```ts
// en apuestaDeServidor, debajo del localizador:
textoCanal: textoDeCanal(boleto.canal),

// al formalizar:
confirmarApuesta({
  id: apuesta.id,
  localizador: formalizado.id,
  textoCanal: textoDeCanal(formalizado.canal),
}),
```

`src/reducer.ts`, en el caso de `confirmarApuesta`:

```ts
g.id === payload.id
  ? { ...g, localizador: payload.localizador, textoCanal: payload.textoCanal }
  : g,
```

**Las pruebas**, en `tests/unitarias/efectos-servicio.test.ts`: `BOLETO` lleva
`canal: "sala"`, y se afirma el texto en los tres momentos:

- al traer las apuestas que ya tenía: `textoCanal: "Apostado en sala"`;
- al confirmar el servidor: antes `undefined`, después `"Apostado en sala"`;
- sin servicio: se queda en `undefined`.

**Otros dos paquetes construyen un `BoletoFormalizado` en sus pruebas** y dejan de compilar:
`ResguardosEstado/tests/unitarias/datos.ts` y `AppConsola/tests/unitarias/ventana/dobles.ts`.
A los dos se les añade `canal: "sala"`.

```bash
npm run build  -w @apuestas-deportivas/boleto-estado
npm run verify -w @apuestas-deportivas/boleto-estado         # 51 pasan
npm run verify -w @apuestas-deportivas/resguardos-estado     # 25 pasan
```

## 12. Los componentes

`frontal/Apuestas/BoletoComponentes`

La pantalla que cambia es el boleto guardado cuando se abre desde la bandeja.

**Primero las pruebas.** En `tests/unitarias/BoletoSellado/BoletoSellado.test.tsx`:

```tsx
it("si se sabe por dónde entró, lo dice al pie", () => {
  render(
    <BoletoSellado apuesta={guardada("1")} textoCanal="Apostado en sala" />,
  );

  expect(
    screen.getByRole("article", { name: "Boleto validado" }),
  ).toHaveTextContent("Apostado en sala");
});

it("si aún no se sabe (el servidor no ha confirmado), no dice nada de eso", () => {
  render(<BoletoSellado apuesta={guardada("1")} />);

  expect(
    screen.getByRole("article", { name: "Boleto validado" }),
  ).not.toHaveTextContent("Apostado");
});
```

En `tests/unitarias/BandejaBoletos/BandejaBoletos.test.tsx`, que la bandeja se lo pasa:

```tsx
it("el boleto abierto dice por dónde entró, si el servidor ya lo ha dicho", () => {
  render(
    <BandejaBoletos
      apuestas={[{ ...guardada("1"), textoCanal: "Apostado en sala" }]}
    />,
  );

  fireEvent.click(resguardos()[0] as HTMLElement);

  expect(
    screen.getByRole("dialog", { name: "Boleto guardado" }),
  ).toHaveTextContent("Apostado en sala");
});
```

**El código.** `src/BoletoSellado/BoletoSellado.tsx`: una entrada nueva (y se apunta en el
contrato del comentario de cabecera), y una línea debajo del código de barras:

```tsx
export interface PropsBoletoSellado {
  readonly apuesta: Apuesta;
  readonly textoCanal?: string | undefined;
}

export function BoletoSellado({ apuesta, textoCanal }: PropsBoletoSellado) {
  …
            <div className={papel.codigoBarras} aria-hidden="true" />
            {textoCanal !== undefined && (
              <p className={papel.canal}>{textoCanal}</p>
            )}
```

`src/BandejaBoletos/BandejaBoletos.tsx`:

```tsx
<BoletoSellado
  apuesta={bandeja.abierta}
  textoCanal={bandeja.abierta.textoCanal}
/>
```

`src/Boleto/Boleto.module.css`, antes del sello:

```css
/* Por dónde entró el boleto: una línea pequeña al pie, como la letra menuda de un ticket. */
.canal {
  margin: 0.375rem 0 0;
  color: var(--tinta);
  font-size: 0.75rem;
  letter-spacing: 0.04em;
  text-align: center;
  text-transform: uppercase;
}
```

El componente sigue sin saber qué es un canal: pinta un texto si se lo dan.

```bash
npm run build  -w @apuestas-deportivas/boleto-componentes
npm run verify -w @apuestas-deportivas/boleto-componentes    # 145 pasan (eran 142)
```

## 13. Las dos aplicaciones

Aquí, y solo aquí, se dice quién es quién.

`frontal/Apuestas/AppWeb/src/configuracion.ts`:

```ts
boletos: {
  urlBase: urlBackend(),
  tiempoMaximoPeticionMs: 8000,
  canal: "web",
},
```

`frontal/Apuestas/AppConsola/src/ventana/configuracion.ts`:

```ts
// Lo que se formaliza desde un puesto de sala entra por la sala.
boletos: { urlBase: urlBackend, tiempoMaximoPeticionMs: 8000, canal: "sala" },
```

Sin estas dos líneas ninguna de las dos compila: `canal` es obligatorio en la
configuración. No se puede olvidar.

Pruebas de la consola:

- `tests/unitarias/ventana/configuracion.test.ts`:

```ts
it("lo que se formaliza desde un puesto entra por el canal de sala", () => {
  expect(crearConfiguracion("http://backend").boletos.canal).toBe("sala");
});
```

- `tests/sistema/consola.test.ts`, en la prueba que apuesta de verdad, donde ya se pedían
  los boletos al servidor. Es la comprobación de punta a punta: Electron arrancado, una
  apuesta hecha con el ratón, y el servidor preguntado después.

```ts
).json()) as { id: string; canal: string }[];
expect(boletos.map((b) => b.id)).toContain(localizador);
// Y sabe que entró por la sala: lo dijo la consola al formalizar.
expect(boletos.find((b) => b.id === localizador)?.canal).toBe("sala");
```

```bash
npm run verify -w @apuestas-deportivas/app-consola           # 101 pasan (eran 100)
npm run verify                                               # el frontal entero
```

---

# Cierre

## 14. Todo junto, en Docker

Lo anterior ha sido en la máquina. Esto es lo que pasará Jenkins, con los mismos guiones.
Desde la raíz del repositorio:

```bash
proyecto/backend/fases/probar-unitarias.sh         # backend entero
proyecto/backend/fases/probar-integracion.sh       # repositorios contra PostgreSQL
proyecto/backend/fases/probar-sistema.sh           # los 18 escenarios

proyecto/frontal/fases/probar-unitarias.sh         # verify de todos los paquetes
proyecto/frontal/fases/probar-integracion.sh       # servicios contra el backend de verdad
proyecto/frontal/fases/probar-sistema.sh           # la consola arrancada, con pantalla virtual
```

Las dos últimas construyen el backend con el cambio y lo levantan para ellas: es donde se
ve que las dos mitades se entienden.

Con el cambio en un commit, hay un atajo que pasa solo lo afectado:

```bash
proyecto/fases/probar-cambios.sh boleto...HEAD unitarias integracion
```

En este ejercicio lo pasa casi todo, y con razón: se ha tocado el contrato, y del contrato
depende todo.

## 15. Verlo funcionando

```bash
proyecto/backend/fases/empaquetar.sh && proyecto/frontal/fases/empaquetar.sh
cd proyecto && docker compose up -d
```

- **Web**, en http://localhost:8080: elegir una selección, validar el boleto, abrirlo
  desde la bandeja. Al pie: «Apostado en la web».
- **Consola**: `npm run build -w @apuestas-deportivas/app-consola` y luego
  `npm run arrancar -w @apuestas-deportivas/app-consola`. Lo mismo: «Apostado en sala».
- **Lo que dice el servidor**: `curl -s http://localhost:5080/v1/boletos`. Los del
  simulador y los de la web, `"canal":"web"`; los de la consola, `"canal":"sala"`.

## 16. Subirlo

```bash
git add -A
git commit -m "Boletos: el canal de venta, del dominio a la pantalla"
git push -u origin feature/canal-de-venta
```

Qué va en el commit además del código: el `openapi.json`, `contrato.ts`, los dos ficheros
de la migración con su `ModelSnapshot`, `Boletos.feature.cs` y los `CHANGELOG.md`.

En Jenkins (http://localhost:8081), según la rama:

| Rama | Qué pasa |
|---|---|
| `feature/canal-de-venta` | Unitarias de lo que cambia |
| Pull request | Además, integración |
| `develop` | Además, calidad (SonarQube, http://localhost:9000) |
| `release*` | Además, sistema; y se empaqueta |

## Chuleta de comprobaciones

| Paso | Comando | Qué tiene que salir |
|---|---|---|
| 1 | `dotnet test` en `backend/Apuestas/Dominio` | 172 superadas |
| 3 | `backend/fases/probar-integracion.sh --tag=@Apuestas.RepositoriosPostgres` | 15 pasan |
| 5 | `git diff contratos/` | `CanalVenta`, y `canal` en los dos DTO |
| 6 | `backend/fases/probar-sistema.sh` | 18 pasan |
| 10 | `npm run verify -w @apuestas-deportivas/boleto-servicios-impl` | 22 pasan |
| 11 | `npm run verify -w @apuestas-deportivas/boleto-estado` | 51 pasan |
| 12 | `npm run verify -w @apuestas-deportivas/boleto-componentes` | 145 pasan |
| 13 | `npm run verify -w @apuestas-deportivas/app-consola` | 101 pasan |
| 13 | `npm run verify` | termina sin error |
| 14 | `frontal/fases/probar-integracion.sh` | termina sin error |
| 14 | `frontal/fases/probar-sistema.sh` | 11 pasan |

## Cómo quedó en clase

Lo que hay en el repositorio sigue el mismo camino, con estas decisiones distintas:

| | En esta guía | En el repositorio |
|---|---|---|
| Orden | De dentro afuera: dominio primero | **El contrato primero**: `RestApi`, compilar, liberar el `openapi.json`, y con él el frontal arranca en paralelo |
| Nombre del campo | `canal` | `canalDeVenta` |
| Valores en el contrato | `web`, `sala` | `mobile`, `web` |
| Dónde vive el enumerado | `Apuestas.Dominio` | `Apuestas.Invariantes.Enumerados` |
| Cuántos enumerados | Uno, compartido por todas las capas | **Dos**: el del contrato (`Apuestas.Rest.Modelos.CanalDeVenta`: `Mobile`, `Web`) y el interno (`Mobile`, `Web`, `NO_INFORMADO`) |
| Quien no informa el canal | Es la web | Queda como `NO_INFORMADO` dentro, y hacia fuera el campo no dice nada (`null`) |
| En la respuesta | Obligatorio | Opcional |
| Quién traduce | Nadie: es el mismo tipo | Los mapeadores de `Rest`: el controlador al entrar y `Mapeadores.cs` al salir |
| La migración | `defaultValue: "Web"` para las filas que ya existían | `CanalDeVentaDelBoleto`: revisar igualmente el valor por defecto que genera EF |
| En el frontal | El canal va en la configuración del servicio; cada aplicación dice el suyo | El canal va en cada `NuevoBoleto`, opcional. Hecho hasta los mappers; el estado, los componentes y las aplicaciones todavía no lo usan |

Por qué dos enumerados: el contrato es lo que se le promete a quien llama, y «no
informado» no es algo que un cliente deba poder mandar. Es un estado de dentro, para los
boletos que entran sin canal. Con un tipo para cada lado, cambiar uno no arrastra al otro;
el precio es un mapeador más.

Las pruebas que lo cubren en el repositorio:

| Nivel | Dónde | Qué comprueba |
|---|---|---|
| Unitarias | `Apuestas.Dominio.Pruebas` | El boleto guarda el canal, por las dos ramas de `Formalizar` y en `Reconstruir` |
| Integración | `PruebasRepositorioBoletos.cs` | Los tres valores se guardan y se leen; el más largo cabe en la columna |
| Sistema | `Boletos.feature` | Con `web` y con `mobile`, el canal vuelve en la respuesta y al pedir la lista; sin canal, el boleto no dice ninguno; un canal inventado, o `NO_INFORMADO`, es un 400 |
| Unitarias del frontal | `BoletoServiciosImpl/tests/unitarias` | El mapper lo copia en los dos sentidos, y sin él queda `null` |
| Integración del frontal | `BoletoServiciosImpl/tests/integracion` | El canal que se manda es el que el servidor guarda y devuelve |

## Para pensar después

- ¿Qué habría que tocar para añadir un tercer canal, «móvil»? ¿Qué deja de compilar, y qué
  no avisa?
- Si `canal` fuese obligatorio también en la petición, ¿qué le pasaría a una web desplegada
  ayer contra un servidor desplegado hoy?
- El canal lo dice el cliente. ¿Puede una web decir que es una sala? ¿Dónde habría que
  comprobarlo?
