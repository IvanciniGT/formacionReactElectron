# Apuestas · contrato del API (generado)

`openapi.json` describe **todo lo que el servidor expone por HTTP**: el catálogo, los
boletos y el jugador. No lo escribe nadie: lo **genera el backend al compilar**, a partir
de sus controladores y sus modelos. De él salen los tipos de TypeScript con los que el
frontal habla de boletos y de jugador.

| | |
|---|---|
| Fichero | [`openapi.json`](openapi.json), el único de la carpeta |
| Formato | OpenAPI `3.1.1`, en JSON |
| `info.title` | `Apuestas.Servidor \| v1` |
| `info.version` | La de `Apuestas.RestApi`, calculada al compilar: ver [La versión](#la-versión) |
| Lo genera | `backend/Apuestas/Servidor/src/Apuestas.Servidor/Apuestas.Servidor.csproj` |
| Lo consume | `@apuestas-deportivas/api-modelos-servidor` (`frontal/Apuestas/BoletoModelosServidor`) |

**No se edita a mano.** Lo que se escriba aquí se pierde en la siguiente compilación del
backend. Para cambiar el contrato se cambia el código de C# (un DTO, una ruta, un atributo
del controlador) y se compila.

**Qué no es.** No es un paquete: no tiene `package.json`, ni versión propia, ni
`CHANGELOG`. No describe el canal en tiempo real (el hub de SignalR): eso está en
`asyncapi.yaml`, en el contrato del catálogo. Y no es *contract-first*: aquí el contrato
va detrás del código, al revés que en el del catálogo.

## Hay dos contratos

| | [`contratos/Apuestas/Catalogo`](../Catalogo/README.md) | `contratos/Apuestas/Api` (este) |
|---|---|---|
| Ficheros | `openapi.yaml` y `asyncapi.yaml` | `openapi.json` |
| De dónde sale | **Escrito a mano**, antes que la implementación | **Generado** por el backend al compilar |
| Qué describe | El catálogo: tipos, eventos, mercados, cuotas, y el canal en tiempo real | Todo lo que sirve el servidor: catálogo, boletos y jugador. Solo REST |
| Es un paquete npm | Sí: `@apuestas-deportivas/catalogo-contrato`, con su `CHANGELOG.md` y su `npm run validar` | No |
| Quién lo usa en el frontal | `@apuestas-deportivas/catalogo-modelos-servidor` (`CatalogoModelosServidor`) | `@apuestas-deportivas/api-modelos-servidor` (`BoletoModelosServidor`) |
| Y de ahí | `CatalogoServiciosImpl`, `CatalogoBackendFake`, `CatalogoServiciosApi` | `BoletoServiciosImpl` |
| Restricciones de los campos | Sí: longitudes, `x-invariante`, `x-decimales`, ejemplos | No: solo tipos y qué es obligatorio |
| Importes y cuotas | `format: decimal` | `format: double` |

**Las rutas del catálogo están en los dos.** El generado describe lo que el servidor
sirve, y el servidor sirve el catálogo: las cinco operaciones (`listarTipos`,
`listarEventos`, `obtenerEvento`, `listarMercados`, `obtenerCambiosDeCuotas`) aparecen
aquí con el mismo `operationId` y la misma ruta que en `openapi.yaml`. Pero el frontal
**no** usa esta copia para el catálogo: sus tipos salen del escrito a mano. De este
fichero el frontal solo coge los esquemas de boletos, jugador y problema.

Que las dos descripciones del catálogo digan lo mismo no lo comprueba nada que salga de
esta carpeta.

## El flujo

```mermaid
flowchart TD
    dto["DTO y rutas en C#<br/>Apuestas.RestApi · Jugadores.RestApi"] --> ctrl["Controladores<br/>Apuestas.Rest · Jugadores.Rest"]
    ctrl --> servidor["Apuestas.Servidor<br/>AddOpenApi()"]
    servidor -- "dotnet build ApuestasDeportivas.slnx" --> json[("contratos/Apuestas/Api/<br/>openapi.json")]
    json -- "npm run build -w @apuestas-deportivas/api-modelos-servidor<br/>(openapi-typescript)" --> ts["BoletoModelosServidor/<br/>src/generado/contrato.ts"]
    ts --> indice["src/index.ts<br/>JugadorServidor, BoletoServidor,<br/>LineaBoletoServidor, NuevoBoletoServidor,<br/>ProblemaServidor"]
    indice --> mappers["BoletoServiciosImpl/<br/>src/mappers.ts"]
    propios["Modelos del frontal<br/>boleto-servicios-api"] --> mappers
    servidor -. "en ejecución" .-> servido["GET /openapi/v1.json"]
```

Los **mappers** son el único sitio del frontal donde se conocen a la vez el modelo del
servidor y el propio. Un cambio del contrato que afecte al frontal deja de compilar ahí, y
solo ahí.

## Cómo se regenera

```bash
cd proyecto/backend && dotnet build ApuestasDeportivas.slnx
```

Con eso basta. En `Apuestas.Servidor.csproj`:

| Propiedad | Valor | Para qué |
|---|---|---|
| `OpenApiGenerateDocuments` | `true` | Generar el documento al compilar |
| `OpenApiDocumentsDirectory` | `$(RaizBackend)../contratos/Apuestas/Api` | Dejarlo en esta carpeta |
| `OpenApiGenerateDocumentsOptions` | `--file-name openapi` | Que se llame `openapi.json` |

Lo hace el paquete `Microsoft.Extensions.ApiDescription.Server`, que arranca el propio
servidor sin escuchar en ningún puerto y le pide el documento. Tres cosas del código
existen por eso:

- **`Program.cs` sabe cuándo lo están arrancando para esto.** Mira si el ensamblado de
  entrada es `GetDocument.Insider` y, si lo es, no migra la base de datos, no carga los
  datos de prueba ni el simulador, y acepta una cadena de conexión de mentira
  (`Host=sin-base-de-datos`). Si exigiera la de verdad, compilar dependería de en qué
  entorno se compila.
- **El target `RegenerarElContratoSiempre`.** El generador solo se vuelve a ejecutar si
  cambia el ensamblado del servidor, y el API vive en otros (`Apuestas.Rest`,
  `Jugadores.Rest`): se cambiaba un modelo y el contrato se quedaba como estaba, sin
  avisar. El target borra la marca (`Apuestas.Servidor.OpenApiFiles.cache`) antes de
  `GenerateOpenApiDocuments`, para que se genere en cada compilación.
- **Los enumerados viajan como texto** porque `AgregarRestDeApuestas` y
  `AgregarRestDeJugadores` lo configuran también para el generador: por eso el contrato
  dice `mobile` y `web`, y no `0` y `1`.

El mismo documento lo sirve el servidor arrancado, en `GET /openapi/v1.json`
(`MapOpenApi`).

### Por qué hay que commitearlo

**La imagen de Docker no lo genera.** `backend/docker/codigo.Dockerfile` compila con
`-p:OpenApiGenerateDocuments=false`: generar el contrato es cosa de la compilación de
desarrollo. Y la imagen del frontal copia `contratos/` tal como está en el repositorio
(`frontal/docker/codigo.Dockerfile`) y genera sus tipos de ahí.

Así que el contrato que cuenta para el frontal, para Jenkins y para cualquiera que clone
es **el que está en git**. Si se cambia un DTO y no se commitea el `openapi.json`
regenerado, el backend y el frontal compilan cada uno por su lado contra cosas distintas,
y nada lo avisa hasta las pruebas de integración.

Lo mismo vale para `frontal/Apuestas/BoletoModelosServidor/src/generado/contrato.ts`: está
en git y se commitea con el cambio.

## Cómo ver un cambio

Después de compilar, el contrato cambiado es un fichero modificado más:

```bash
# Desde proyecto/backend:
git diff ../contratos/Apuestas/Api/openapi.json
```

Ese `diff` **es** el cambio del API: lo que se va a liberar, dicho sin C#. Conviene leerlo
antes de commitear. Si aparece algo que no se esperaba (un campo que pasa a `required`, un
tipo que cambia), es que el cambio del código tocaba más de lo que parecía.

Y lo que le llega al frontal:

```bash
# Desde proyecto/:
npm run build -w @apuestas-deportivas/api-modelos-servidor
git diff frontal/Apuestas/BoletoModelosServidor/src/generado/contrato.ts
```

## Cómo lo consume el frontal

El paquete `@apuestas-deportivas/api-modelos-servidor` tiene un script `generar`:

```bash
openapi-typescript ../../../contratos/Apuestas/Api/openapi.json --immutable -o src/generado/contrato.ts && prettier --write src/generado/contrato.ts
```

`build` lo lanza antes de compilar (`prebuild`), y `tipos` también. Desde `proyecto/`:

```bash
npm run build -w @apuestas-deportivas/api-modelos-servidor
```

`src/index.ts` da nombre propio a los cinco esquemas que usa el frontal:

| Tipo en TypeScript | Esquema del contrato |
|---|---|
| `JugadorServidor` | `JugadorDto` |
| `BoletoServidor` | `BoletoDto` |
| `LineaBoletoServidor` | `LineaBoletoDto` |
| `NuevoBoletoServidor` | `NuevoBoletoDto` |
| `ProblemaServidor` | `ProblemaDto` |

Los demás esquemas (los del catálogo) se generan también en `contrato.ts`, pero nadie los
importa. Más detalle, en el
[README de ese paquete](../../../frontal/Apuestas/BoletoModelosServidor/README.md).

### Un cambio aquí pasa todas las pruebas del frontal

`proyecto/fases/etiquetas-de-cambios.sh` decide qué pruebas pasar según qué ficheros
cambian. Para `proyecto/contratos/*/*/*` busca el `package.json` de la carpeta, y esta no
tiene: no es un paquete, y lo usan varios. El resultado para el bloque `frontal` es
`TODO`, es decir, **todas** las pruebas del frontal, sin seleccionar por etiquetas.

```bash
# Desde la raíz del repositorio:
echo proyecto/contratos/Apuestas/Api/openapi.json | proyecto/fases/etiquetas-de-cambios.sh frontal
# TODO
```

Para el bloque `backend` este fichero no cuenta: lo que hace pasar las pruebas del backend
es el cambio en el componente de C# que lo provocó.

## Qué contiene hoy

### Rutas

| Método y ruta | `operationId` | Etiqueta | Qué hace | Respuestas |
|---|---|---|---|---|
| `GET /v1/tipos` | `listarTipos` | Catálogo | Los tipos de evento, para filtrar la lista | `200` |
| `GET /v1/eventos` | `listarEventos` | Catálogo | Los eventos, con su mercado principal, ordenados por comienzo | `200`, `400` |
| `GET /v1/eventos/{eventoId}` | `obtenerEvento` | Catálogo | Un evento, con su mercado principal y sus grupos de mercados | `200`, `404` |
| `GET /v1/eventos/{eventoId}/mercados` | `listarMercados` | Catálogo | Los mercados de un grupo del evento, con sus selecciones y cuotas | `200`, `400`, `404` |
| `GET /v1/eventos/{eventoId}/cuotas` | `obtenerCambiosDeCuotas` | Cuotas | Lo que ha cambiado en las cuotas y en los mercados desde una marca | `200`, `400`, `404` |
| `GET /v1/boletos` | `listarBoletos` | Boletos | Los boletos del jugador, el último el primero | `200`, `401` |
| `POST /v1/boletos` | `formalizarBoleto` | Boletos | Formaliza un boleto: comprueba, cobra y guarda | `201`, `400`, `401`, `403`, `409`, `422` |
| `GET /v1/jugador` | `obtenerJugador` | Jugador | El jugador que hace la petición: quién es y cuánto saldo tiene | `200`, `401`, `404` |

Parámetros de consulta:

| Ruta | Parámetros |
|---|---|
| `GET /v1/eventos` | `tipo`, `estado`, `desde`, `hasta`, `pagina`, `tamano` |
| `GET /v1/eventos/{eventoId}/mercados` | `grupo` |
| `GET /v1/eventos/{eventoId}/cuotas` | `mercados`, `desde` |

`/salud` no aparece: está excluida a propósito (`ExcludeFromDescription`).

### Esquemas

Boletos y jugador, que son los que usa el frontal:

| Esquema | Qué es | Obligatorios | Opcionales |
|---|---|---|---|
| `NuevoBoletoDto` | Lo que manda el jugador para formalizar | `importe`, `lineas` | `canalDeVenta` |
| `NuevaLineaDto` | Una selección, con la cuota que el jugador vio | `seleccionId`, `cuota` | |
| `BoletoDto` | El boleto formalizado | `id`, `tipo`, `importe`, `cuotaTotal`, `totalApostado`, `gananciaPosible`, `formalizadoEn`, `lineas` | `canalDeVenta` |
| `LineaBoletoDto` | Una línea del boleto, con la cuota aceptada | `seleccionId`, `mercadoId`, `eventoId`, `descripcion`, `evento`, `cuota` | |
| `JugadorDto` | Quién es el jugador y cuánto tiene | `id`, `nombre`, `apellidos`, `estado`, `saldo` | |
| `ProblemaDto` | Un error, con su código | `type`, `title`, `status`, `codigo` | `detail`, `parametro`, `eventoId`, `mercadoId`, `seleccionId`, `cuotaVigente`, `errores` |
| `ErrorDeCampoDto` | Un campo que no vale, dentro de `errores` | `campo`, `mensaje` | |
| `ProblemDetails` | El problema de serie de ASP.NET Core, sin `codigo` | | `type`, `title`, `status`, `detail`, `instance` |

Catálogo:

| Esquema | Qué es |
|---|---|
| `TipoEventoDto` | Un tipo de evento: `id`, `nombre` |
| `PaginaEventosDto` | Una página de eventos: `elementos`, `pagina`, `tamano`, `total`, `marca`, `instante` |
| `EventoResumenDto` | Un evento en la lista, con su `mercadoPrincipal` |
| `EventoDetalleDto` | Lo mismo, más `grupos`, `marca` e `instante` |
| `GrupoMercadosDto` | Una pestaña de mercados: `clave`, `nombre`, `numeroMercados` |
| `MercadosDeGrupoDto` | Los mercados de un grupo: `marca`, `instante`, `mercados` |
| `MercadoDto` | Un mercado con sus `selecciones` |
| `SeleccionDto` | Una selección: `cuota`, `cuotaInicial`, `tendencia`, `resultado` |
| `CambiosDeCuotasDto` | Los cambios desde una marca: `marca`, `instante`, `cuotas`, `mercados` |
| `CambioDeCuotaDto` | Una cuota que ha cambiado |
| `CambioDeMercadoDto` | Un mercado que ha cambiado de estado, con sus `resultados` si los hay |
| `CambioDeResultadoDto` | El resultado de una selección |

Enumerados, todos como texto:

| Esquema | Valores |
|---|---|
| `CanalDeVenta` | `mobile`, `web` (y `null`) |
| `TipoApuesta` | `combinada`, `simples` |
| `EstadoJugador` | `pendienteVerificacion`, `activo`, `bloqueado` |
| `EstadoEvento` | `programado`, `enJuego`, `interrumpido`, `finalizado`, `aplazado`, `cancelado` |
| `EstadoMercado` | `abierto`, `suspendido`, `cerrado`, `anulado` |
| `Tendencia` | `igual`, `sube`, `baja` |
| `ResultadoSeleccion` | `ganadora`, `perdedora`, `anulada` (y `null`) |

Son 27 esquemas y 8 operaciones. Esta tabla es una foto: la verdad es el fichero.

## La versión

**`info.version` es la versión de `Apuestas.RestApi`**, el componente que tiene los DTO y
las rutas: es el API. No la escribe nadie. Sale de su `CHANGELOG.md`
(`backend/Apuestas/RestApi/CHANGELOG.md`) y de sus tags de git, y la pone la compilación
del servidor:

```bash
proyecto/fases/version.sh -C proyecto/backend/Apuestas/RestApi ultima      # la última aceptada
proyecto/fases/version.sh -C proyecto/backend/Apuestas/RestApi calcular    # la que dirá el contrato
```

Es la última aceptada (el tag `Apuestas.RestApi/vX.Y.Z`) más lo que haya en **Unreleased**:

| Lo que hay en Unreleased | Nivel | Ejemplo desde 1.1.1 |
|---|---|---|
| `Removed`, o un `**BREAKING**` | major | 2.0.0 |
| `Added`, `Changed` o `Deprecated` | minor | 1.2.0 |
| `Fixed` o `Security` | patch | 1.1.2 |
| Nada | | 1.1.1 |

Por eso el contrato dice la versión **que viene**: en cuanto se anota un cambio y se
compila, `info.version` ya es la siguiente, y el `git diff` del `openapi.json` enseña a la
vez qué cambia y a qué versión lleva. Al aceptar la versión
(`proyecto/fases/versionar.sh`) el número no se mueve: pasa de «la que viene» a «la
aceptada».

Cómo llega hasta el fichero: el `.csproj` del servidor averigua la versión antes de
compilar (target `AveriguarLaVersionDelContrato`), la apunta en el ensamblado y
`Program.cs` la pone en el documento. Si no puede calcularla (un Windows sin `sh`, una
copia sin git), deja la que ya dice el contrato del repositorio. En la imagen de Docker se
le pasa desde fuera, leída de este mismo fichero.

Mientras una versión sea `0.x`, el cálculo baja un escalón: un major sube la minor, y un
minor sube el patch. `Apuestas.RestApi` está en 1.x, así que no le afecta.

La parte de jugadores del API tiene su propio changelog, el de `Jugadores.RestApi`, y su
propia versión; `info.version` solo refleja la de `Apuestas.RestApi`.

### Compatible o incompatible

La pregunta es siempre la misma: **¿sigue funcionando, sin tocarlo, un cliente que se hizo
contra la versión anterior?**

| Cambio | ¿Compatible? | Nivel | Por qué |
|---|---|---|---|
| Un campo **opcional** nuevo en lo que se manda | Sí | minor | Quien no lo manda sigue pudiendo llamar |
| Un campo nuevo en lo que se recibe | Sí | minor | Quien no lo conoce no lo lee |
| Una operación nueva | Sí | minor | Nadie la llamaba |
| Un campo **obligatorio** nuevo en lo que se manda | No | major | Las peticiones de antes pasan a ser rechazadas |
| Quitar o renombrar un campo, o cambiarle el tipo | No | major | Quien lo leía se queda sin él |
| Quitar una operación o cambiarle la ruta | No | major | Quien la llamaba recibe un `404` |

### El ejemplo real: `canalDeVenta`

El campo que dice por qué canal se vende un boleto se añadió **opcional**, en los dos
modelos:

```csharp
public sealed record NuevoBoletoDto(decimal Importe, IReadOnlyList<NuevaLineaDto> Lineas, CanalDeVenta? canalDeVenta = null);

public enum CanalDeVenta { Mobile, Web }
```

En el contrato eso se ve en que `canalDeVenta` **no está en `required`**, ni en
`NuevoBoletoDto` ni en `BoletoDto`, y en que admite `null`:

```json
"NuevoBoletoDto": {
  "required": ["importe", "lineas"],
  "properties": {
    "canalDeVenta": { "oneOf": [{ "type": "null" }, { "$ref": "#/components/schemas/CanalDeVenta" }] }
  }
}
```

```json
"CanalDeVenta": { "enum": ["mobile", "web", null] }
```

(Recortado: en el fichero están además las demás propiedades.)

Y en el frontal, después de regenerar:

```ts
readonly canalDeVenta?: null | components["schemas"]["CanalDeVenta"];   // "mobile" | "web" | null
```

Es un cambio **compatible**, minor, y está anotado como `Added` en el CHANGELOG de
`Apuestas.RestApi`. Que es compatible no es una opinión: lo prueban los escenarios de
`Boletos.feature`.

| Escenario | Qué demuestra |
|---|---|
| «Una sola selección» | Un cliente de antes, que no dice canal, sigue formalizando (`201`), y «el boleto no dice por qué canal se vendió» |
| «El boleto recuerda por qué canal se vendió» | Con `web` y con `mobile`, el boleto lo devuelve |
| «Un canal que no existe no llega a ser un boleto» | `telepatia` da `400`, código `PeticionNoValida` |

Si el campo se hubiera añadido **obligatorio** (`CanalDeVenta canalDeVenta`, sin `?` ni
valor por defecto), habría entrado en `required`, las peticiones de todos los clientes
existentes habrían empezado a fallar, y eso es un major: `**BREAKING**` en el CHANGELOG.

## Lo que todavía no hay

- **Una sola versión para dos API.** `info.version` es la de `Apuestas.RestApi`; un cambio
  solo en `Jugadores.RestApi` cambia el contrato sin mover ese número.
- **Nada comprueba que el `openapi.json` del repositorio está al día.** Si se cambia un DTO
  y no se commitea el contrato regenerado, ninguna etapa lo detecta: la imagen compila con
  la generación apagada. La única comprobación es regenerar y mirar `git diff`.
- **Nada compara el contrato con el de la versión anterior.** Que un cambio sea compatible
  lo decide quien escribe el CHANGELOG. (El job `compatibilidad` del pipeline de GitLab
  compara el API público de C# del paquete, no este fichero, y no se aplica en `0.x`.)
- **Los decimales salen como `double`.** Importes y cuotas son `decimal` en C#, y el
  generador los describe como `number` con `format: double`. El contrato escrito a mano
  dice `format: decimal` precisamente para evitarlo.
- **Sin restricciones de los campos.** Ni longitudes, ni mínimos, ni los decimales de una
  cuota: las invariantes del dominio no llegan al contrato generado.
- **Sin seguridad declarada.** No hay `securitySchemes`: que `/v1/boletos` y `/v1/jugador`
  piden jugador solo se deduce de que declaran un `401`.
- **El `404` de `/v1/jugador` está descrito de menos.** El contrato dice `ProblemDetails`,
  y la respuesta real lleva además `codigo` (`JugadorNoEncontrado`).
- **Dos descripciones del catálogo sin nada que las compare**: la de aquí y la de
  `contratos/Apuestas/Catalogo/openapi.yaml`.
- **Formato del fichero.** `openapi.json` no pasa `prettier --check` tal como lo escribe el
  generador, y el hook `.githooks/pre-commit` formatea los `.json` de `proyecto/contratos/`
  que entran en un commit. Con el hook activo, lo previsible es que el fichero commiteado
  (formateado) y el recién generado dejen de coincidir, y que cada `dotnet build` lo deje
  como modificado sin que haya cambiado el API.
