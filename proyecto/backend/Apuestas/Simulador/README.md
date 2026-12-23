# Apuestas.Simulador

Da vida a un servidor de pruebas: mueve las cuotas y suspende mercados como haría un
operador, y hace apuestas como harían otros jugadores. Sirve para ver el tiempo real
funcionando sin tener que provocarlo a mano.

- Paquete NuGet: `Apuestas.Simulador`.
- Espacio de nombres: `Apuestas.Simulador`. El registro en el contenedor
  (`RegistroSimulador`) está en `Microsoft.Extensions.DependencyInjection`.

## Lo que no es

- **No es parte del servidor.** Se añade al construirlo, o no. Un servidor compilado sin
  él no lleva ni una línea de su código.
- **No toca la base de datos por detrás.** Todo lo hace a través de los mismos servicios
  que usarían un operador y un jugador. No referencia ningún repositorio.
- **No es una prueba.** No comprueba nada: provoca actividad. Y es aleatorio, así que con
  él en marcha no hay resultado que se pueda esperar.
- **No es para producción.** Registra jugadores inventados, les deposita dinero y apuesta
  con él.

## Dónde encaja

```mermaid
flowchart TD
    Servidor["Apuestas.Servidor"] -. "solo con -p:ConSimulador=true" .-> Simulador["Apuestas.Simulador"]
    Simulador --> AServiciosApi["Apuestas.ServiciosApi<br/>(IServicioCatalogo, IServicioOperacion,<br/>IServicioBoletos)"]
    Simulador --> ADominio["Apuestas.Dominio"]
    Simulador --> JServiciosApi["Jugadores.ServiciosApi<br/>(IServicioJugadores)"]
    Simulador --> JDominio["Jugadores.Dominio"]
    Simulador --> AspNet["Microsoft.AspNetCore.App<br/>(FrameworkReference)"]
    ADominio -.-> Invariantes["Apuestas.Invariantes<br/>(CanalDeVenta)"]
```

Son las referencias del `.csproj`. Depende de las **interfaces** de los servicios de los
dos dominios, no de sus implementaciones: las recibe del contenedor del servidor.

El único que lo referencia es `Apuestas.Servidor`, y con una condición: la referencia solo
existe si se compila con `-p:ConSimulador=true`.

## Lo que hace

Es un servicio en segundo plano (`SimuladorDeActividad`, un `BackgroundService`). Al
arrancar crea sus jugadores y luego repite dos cosas, cada una a su ritmo.

### Crea sus jugadores

Tantos como diga `Simulador:Jugadores`. Por el mismo camino que uno de verdad, con
`IServicioJugadores`: se registran, suben su documento, se les valida y depositan.

| | |
|---|---|
| Nombre | `Simulado`, apellidos `Jugador De Prueba` |
| Correo | `simulado-1@ejemplo.es`, `simulado-2@ejemplo.es`… |
| Documento | Un DNI con su letra bien calculada, a partir de `10000001` |
| Nacimiento | 1 de enero de 1990 |
| Depósito | 100 000 |

**Siempre son los mismos.** Antes de registrar a uno lo busca por su correo
(`BuscarPorEmail`), y si ya existe lo reutiliza. Si no, cada arranque dejaría otros tantos
jugadores en la base de datos.

### Mueve el catálogo

Cada `Simulador:CuotasCadaMs`, elige al azar un evento que admita apuestas y hace **una**
de estas tres cosas:

1. Si el evento tiene algún mercado suspendido, una de cada tres veces **reabre** uno
   (`IServicioOperacion.ReabrirMercado`).
2. Si no, elige un mercado abierto. Si no es el principal, una de cada veinte veces lo
   **suspende** (`SuspenderMercado`). El principal no se suspende nunca: es el que se ve
   en la lista, y la dejaría apagada.
3. Si no, **mueve la cuota** de una de sus selecciones (`CambiarCuota`): hasta un 6 %
   hacia arriba o hacia abajo, redondeada a dos decimales y nunca por debajo de 1,01. Si
   después de redondear queda igual, no hace nada.

### Apuesta

Cada `Simulador:ApuestasCadaMs`, uno de sus jugadores formaliza un boleto
(`IServicioBoletos.Formalizar`):

- De **una a tres selecciones, cada una de un evento distinto**. De cada evento, la
  primera selección de uno de sus mercados que admiten apuestas.
- A la cuota que tiene la selección en ese momento.
- Con un importe de 1, 2, 5, 10 o 20.
- Por el canal `CanalDeVenta.Web` (el enumerado de `Apuestas.Invariantes.Enumerados`).
  Está escrito así en el código, no es configurable.

Si no puede apostar —la cuota se movió entretanto, el mercado se suspendió, ya había
apostado a las demás selecciones, se quedó sin saldo—, no apuesta y sigue. Es lo normal
entre jugadores de verdad.

## Cuándo se compila dentro

El simulador no se activa: **se añade**. En el `.csproj` del servidor, la propiedad
`ConSimulador` añade la referencia a este proyecto y define el símbolo `SIMULADOR`, que es
lo que hace que `Program.cs` llame a `AgregarSimulador`.

| Cómo se construye | Qué hay que decir | Si no se dice |
|---|---|---|
| Con `dotnet` | `-p:ConSimulador=true` | No se añade. |
| Con las fases de Docker (`backend/fases/*.sh`) | La variable de entorno `CON_SIMULADOR` | `true`: se añade. |
| Con `codigo.Dockerfile` a mano, sin `docker-bake.hcl` | El argumento `CON_SIMULADOR` | `false`: no se añade. |

Así que **la imagen que hacen las fases lo lleva, salvo que se pida lo contrario**. Para
una imagen que se entrega, desde `proyecto/`:

```bash
CON_DATOS_DE_PRUEBA=false CON_SIMULADOR=false VERSION=1.2.3 backend/fases/empaquetar.sh
```

Lo normal es compilarlo junto con [`Apuestas.DatosDePrueba`](../DatosDePrueba/README.md):
el simulador necesita un catálogo que mover, y él no crea ninguno.

## Cómo se activa

Compilado dentro, **está en marcha si no se dice otra cosa**. Se configura en la sección
`Simulador`:

| Clave | Variable de entorno | Qué es | Por defecto |
|---|---|---|---|
| `Simulador:Activo` | `Simulador__Activo` | `false` lo deja quieto sin reconstruir nada. | `true` |
| `Simulador:CuotasCadaMs` | `Simulador__CuotasCadaMs` | Cada cuántos milisegundos mueve el catálogo. | `3000` |
| `Simulador:ApuestasCadaMs` | `Simulador__ApuestasCadaMs` | Cada cuántos milisegundos apuesta. | `8000` |
| `Simulador:Jugadores` | `Simulador__Jugadores` | Cuántos jugadores simulados hay. | `3` |

Con `Jugadores` a `0` mueve el catálogo y no apuesta.

En el `compose.yaml` del proyecto, `Simulador__Activo` sale de la variable
`SIMULADOR_ACTIVO`:

```bash
docker compose up -d                           # con el simulador en marcha
SIMULADOR_ACTIVO=false docker compose up -d    # el servidor lo lleva, pero quieto
```

`Simulador:Activo` se lee una vez, al arrancar: decide si el servicio en segundo plano se
registra o no. Para cambiarlo hay que reiniciar el servidor.

## Cómo está hecho

| Fichero | Qué hay |
|---|---|
| `SimuladorDeActividad.cs` | Todo lo que hace. |
| `OpcionesDelSimulador.cs` | La sección `Simulador`: `CuotasCadaMs`, `ApuestasCadaMs` y `Jugadores`. |
| `RegistroSimulador.cs` | `AgregarSimulador(IConfiguration)`. |

**Por los servicios, no por la base de datos.** Lo que provoca recorre el mismo camino que
lo de verdad: se valida, se guarda, se apunta con su marca y se anuncia por el hub. Si el
simulador escribiera en las tablas, las cuotas cambiarían pero nadie que estuviera mirando
se enteraría.

**Un ámbito por vuelta.** Los servicios son de ámbito (*scoped*) y el simulador vive lo
que el servidor. En cada vuelta abre un ámbito nuevo, como una petición.

**Una vuelta falla y la siguiente sigue.** Cualquier excepción de una vuelta se apunta
como aviso (`LogWarning`) y no se propaga. Un simulador que se muere al primer tropiezo
deja el servidor sin vida sin que nadie se entere.

**No poder apostar no es un fallo.** `InvalidOperationException` (las reglas del dominio)
y `CobroRechazadoException` se apuntan a nivel de depuración y ya.

**Se registra después de los datos de prueba.** `Program.cs` llama a `AgregarDatosDePrueba`
antes que a `AgregarSimulador`: el simulador necesita un catálogo que mover.

**Usa el reloj del servidor sin saberlo.** Pide los eventos con `ListarEventos`, que por
defecto da los de un mes alrededor de «ahora». Con los datos de prueba, «ahora» es 2030 y
los partidos están ahí. Con el reloj de verdad y esos mismos datos, no encontraría ningún
evento y no haría nada.

**`Activo` no está en `OpcionesDelSimulador`.** Lo lee `AgregarSimulador` directamente de
la configuración, porque no es un ajuste de cómo trabaja el simulador: decide si el
servicio se registra o no.

## Pruebas

**No tiene pruebas propias**: no hay carpeta `tests/`.

**Y nada de fuera lo ejercita.** Las pruebas de sistema del servidor corren con el
simulador parado (`backend/fases/probar-sistema.sh` exporta `SIMULADOR_ACTIVO=false`),
porque con las cuotas moviéndose solas no hay resultado que esperar. Ningún `.feature`
lleva la etiqueta `@Apuestas.Simulador`, así que esto no pasa ninguna prueba:

```bash
backend/fases/probar-sistema.sh --tag=@Apuestas.Simulador
# Ninguna prueba de este tipo lleva esas etiquetas: nada que pasar.
```

Lo único que esas pruebas comprueban de él, de rebote, es que compilado dentro y con
`Simulador:Activo` a `false` el servidor arranca.

Hoy la única forma de saber que funciona es arrancarlo y mirar: las cuotas se mueven en
la aplicación y en el registro del servidor aparece «Simulador en marcha, con 3
jugadores.».

## Trabajar con él

```bash
# Todo el backend, desde proyecto/backend
dotnet build ApuestasDeportivas.slnx

# Solo este componente, desde su carpeta
dotnet build Apuestas.Simulador.slnx
```

`ApuestasDeportivas.slnx` lo incluye, así que se compila siempre, aunque el servidor no lo
lleve. Que compile no quiere decir que esté dentro: eso lo decide `-p:ConSimulador=true`.

**Referencias en local y en CI.** Cada dependencia propia está dos veces en el `.csproj`:
como `ProjectReference`, si `UsarFuentesLocales` es `true` y el fuente está al lado, y
como `PackageReference` con versión exacta (`[0.1.0-desa.1]` para `Apuestas.ServiciosApi`,
`Apuestas.Dominio`, `Jugadores.ServiciosApi` y `Jugadores.Dominio`) en otro caso.
`Directory.Build.props` pone `UsarFuentesLocales` a `true` salvo que `CI` valga `true`.
Para compilar como el CI: `dotnet build -p:UsarFuentesLocales=false`, con el registro
NuGet de GitLab configurado (ver
[Restaurar en local](../Dominio/README.md#restaurar-en-local)).

**Versiones.** Se calculan con `proyecto/fases/version.sh` a partir del último tag y
de **Unreleased** en [`CHANGELOG.md`](CHANGELOG.md). Para ver qué versión saldría:
`sh ../../../fases/version.sh calcular`. Las reglas, en el
[README de `Apuestas.Dominio`](../Dominio/README.md#ramas-versiones-y-publicación).

## Lo que todavía no hay

- **Ninguna prueba, ni propia ni ajena.** `.gitlab/pruebas.sh unitarias` falla cuando hay
  código en `src/` y ningún proyecto `tests/*.Pruebas`: el pipeline y el hook `pre-push`
  de este componente no pasarían tal como está.
- **Azar que se pueda fijar.** Usa `Random.Shared`: no hay semilla, así que no se puede
  repetir una secuencia ni escribir una prueba que espere algo concreto.
- **El servidor lo consume solo como proyecto.** La referencia desde `Apuestas.Servidor`
  no tiene la alternativa por paquete que tienen las demás.
- **Resultados.** No cierra mercados ni da selecciones por ganadoras: los boletos que
  hace no se liquidan nunca.
- **Canal de venta variado.** Todos sus boletos son `Web`.
- **Opciones sin validar.** Un `CuotasCadaMs` de `0` o negativo no se comprueba al
  arrancar.
