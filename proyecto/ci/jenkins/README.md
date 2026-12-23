# Integración continua en local: Jenkins y SonarQube

Un Jenkins y un SonarQube en Docker, ya configurados, para ver trabajar el pipeline del
proyecto **sin subir nada a ningún servidor**. Jenkins lee el repositorio de esta misma
carpeta de trabajo y lanza el [`Jenkinsfile`](../../../Jenkinsfile) de cada rama.

No es parte del sistema: es lo que lo vigila. Y es un entorno **de formación, para una
sola máquina**: las claves están escritas en los ficheros, Jenkins corre como `root` y
tiene el socket de Docker de la máquina. Nada de esto vale tal cual para un servidor de
verdad.

**Qué no es.** Jenkins aquí no compila ni prueba nada. Llama, en orden y según la rama, a
los mismos guiones de fase que usa quien desarrolla (`proyecto/*/fases/`), y todo el
trabajo ocurre en contenedores que lanza el Docker de la máquina. Tampoco es el pipeline
de GitLab de cada componente del backend (su `.gitlab-ci.yml`): ese publica paquetes
NuGet; este prueba y empaqueta el sistema entero.

## Qué hay en la carpeta

| Fichero | Qué es |
|---|---|
| `arrancar.sh` | Lo levanta todo y deja preparado el token de SonarQube |
| `compose.yaml` | Los tres servicios, sus puertos y sus volúmenes |
| `Dockerfile` | La imagen de Jenkins: plugins, configuración y cliente de Docker |
| `jenkins.yaml` | La configuración entera de Jenkins, como código |
| `plugins.txt` | Los plugins que se instalan |
| `.env` | El token de análisis. Lo crea `arrancar.sh`; git lo ignora |

## Qué levanta

El proyecto de compose se llama `apuestas-jenkins`.

| Servicio | Imagen | Dirección | Entrar |
|---|---|---|---|
| `jenkins` | La de este `Dockerfile`, sobre `jenkins/jenkins:lts-jdk21` | <http://localhost:8081> | `admin` / `admin` |
| `sonarqube` | `sonarqube:community` | <http://localhost:9000> | `admin` / `Formacion-2026!` |
| `bbdd-sonarqube` | `postgres:17-alpine` | Sin puerto publicado | Base de datos `sonar`, usuario `sonar`, clave `sonar` |

Los dos puertos se publican **solo en `127.0.0.1`**: desde otra máquina no se llega.
Jenkins lleva las llaves del Docker de al lado, y no debe estar a la vista de la red.

| Variable | Por defecto | Qué cambia |
|---|---|---|
| `PUERTO_JENKINS` | `8081` | El puerto de Jenkins en la máquina |
| `PUERTO_SONAR` | `9000` | El puerto de SonarQube en la máquina (ojo: ver [Problemas frecuentes](#problemas-frecuentes)) |
| `JENKINS_CLAVE` | `admin` | La clave del usuario `admin` de Jenkins |
| `SONAR_CLAVE` | `Formacion-2026!` | La clave que `arrancar.sh` le pone a `admin` en SonarQube |
| `REPOSITORIO` | `../../..` (la raíz de este repositorio) | Qué carpeta se monta como repositorio |

### Volúmenes

| Volumen | Dónde se monta | Qué guarda |
|---|---|---|
| `jenkins` | `/var/jenkins_home` | Las ejecuciones, sus registros y los clones de trabajo |
| `sonarqube-datos` | `/opt/sonarqube/data` | Los índices de SonarQube |
| `sonarqube-extensiones` | `/opt/sonarqube/extensions` | Sus plugins |
| `sonarqube-bbdd` | `/var/lib/postgresql/data` | El historial de los análisis |

Y dos montajes de la máquina en Jenkins:

| Montaje | Para qué |
|---|---|
| `${REPOSITORIO:-../../..}` → `/repositorio`, **solo lectura** | El repositorio que construye |
| `/var/run/docker.sock` | Hablar con el Docker de la máquina |

A diferencia de la base de datos del sistema, la de SonarQube **sí tiene volumen**: es el
historial de los análisis, y lo que interesa de él es que dure.

### Cómo está hecho el Jenkins

- **Sin asistente de instalación ni nada que pulsar.** Todo lo que tiene está escrito:
  los plugins en `plugins.txt`, y el usuario, los permisos y el trabajo en `jenkins.yaml`
  (plugin `configuration-as-code`). Se puede tirar y volver a crear igual.
- **Solo necesita git y el cliente de Docker.** El `Dockerfile` copia el cliente (con
  `bake` y `compose`) de la imagen `docker:cli`; el motor es el de la máquina, que le
  llega por el socket.
- **Un trabajo a la vez** (`numExecutors: 1`): las pruebas levantan servicios con nombres
  fijos, y dos ejecuciones a la vez chocarían.
- **Se queda como `root`**, que es quien puede hablar con el socket. Vale para un Jenkins
  de formación en local; en uno de verdad, un agente aparte con su grupo.
- **Puede clonar de una carpeta local** (`ALLOW_LOCAL_CHECKOUT=true`) y git no rechaza el
  repositorio montado aunque sea de otro usuario (`safe.directory '*'`).

Plugins: `configuration-as-code`, `job-dsl`, `workflow-aggregator`, `git`, `timestamper`
y `pipeline-stage-view`.

## Arrancar y parar

Hace falta Docker en marcha.

```bash
# Desde la raíz del repositorio:
proyecto/ci/jenkins/arrancar.sh
```

Lo que hace, en orden:

1. Levanta `sonarqube` y `bbdd-sonarqube` y espera a que SonarQube responda `UP`. La
   primera vez tarda un par de minutos.
2. Si no hay un token válido en `.env`: cambia la clave de fábrica de `admin`
   (`admin` → `Formacion-2026!`, o la de `SONAR_CLAVE`), crea un token de análisis llamado
   `integracion-continua` y lo guarda en `ci/jenkins/.env` como `SONAR_TOKEN_LOCAL`.
3. Levanta `jenkins`, que arranca ya con el token.
4. Escribe las dos direcciones y sus claves.

**Se puede lanzar las veces que haga falta**: si el token guardado sigue valiendo, no toca
nada. Es también la forma de volver a arrancarlo después de pararlo.

Parar:

```bash
# Desde la raíz del repositorio. Se conservan el historial de Jenkins y el de SonarQube:
docker compose -f proyecto/ci/jenkins/compose.yaml down

# Borrándolo todo (los cuatro volúmenes):
docker compose -f proyecto/ci/jenkins/compose.yaml down -v
```

Después de un `down -v` el SonarQube es nuevo y el token de `.env` ya no vale;
`arrancar.sh` lo detecta y crea otro.

Con otros puertos o claves:

```bash
PUERTO_JENKINS=9081 JENKINS_CLAVE=otra proyecto/ci/jenkins/arrancar.sh
```

### Apuntar Jenkins a otro repositorio

La variable `REPOSITORIO` dice qué carpeta se monta en `/repositorio`, que es de donde
clona el trabajo (`remote('file:///repositorio')`). Por defecto, la raíz de este
repositorio.

```bash
REPOSITORIO=/ruta/a/otro/clon proyecto/ci/jenkins/arrancar.sh
```

El otro repositorio tiene que tener un `Jenkinsfile` en la raíz de sus ramas. El trabajo
se sigue llamando `apuestas`: el nombre está fijo en `jenkins.yaml`.

## El trabajo: un proyecto «multibranch»

`jenkins.yaml` crea un solo trabajo, `apuestas` («Apuestas deportivas»), de tipo
*multibranch*:

- **Un pipeline por cada rama que tenga `Jenkinsfile`.** No hay que dar de alta las ramas.
- **Cada minuto mira si hay commits nuevos** (`periodicFolderTrigger`, `1m`) y lanza la
  rama que haya cambiado.
- **Las ramas que desaparecen se limpian**, conservando las cinco últimas
  (`numToKeep(5)`).

**Jenkins ve los commits de las ramas locales, no los cambios sin commitear.** El
repositorio está montado en solo lectura y Jenkins lo clona: lo que no está en un commit
no existe para él. No hace falta hacer `push`: basta con `commit`.

### Qué hace el pipeline en cada rama

Es el esquema de ramas del curso: cada paso hacia producción exige un tipo de prueba más.

| Rama | Unitarias | Integración | Calidad | Sistema | Empaquetar | Publicar |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Rama de trabajo (cualquier otra) | Sí | | | | | |
| *Pull request* | Sí | Sí | | | | |
| `develop` | Sí | Sí | Sí, si hay `SONAR_TOKEN` | | | |
| `release*` | Sí | Sí | | Sí | Sí | |
| `main` | Sí | Sí | | Sí | Sí | Sí |

| Etapa | Qué ejecuta | Qué pasa |
|---|---|---|
| Versiones | `fases/versiones.sh --pendientes` | En todas las ramas. Informativa: enseña qué componentes tienen cambios sin aceptar y qué versión les tocaría. No acepta ninguna |
| Unitarias | `probar-cambios.sh "$(rango-de-ci.sh)" unitarias` | Solo lo que cambia |
| Integración | `probar-cambios.sh "$(rango-de-ci.sh)" integracion` | Solo lo que cambia |
| Calidad | `probar-cambios.sh "$(rango-de-ci.sh)" analizar` | Solo lo que cambia |
| Sistema | `backend/fases/probar-sistema.sh` y `frontal/fases/probar-sistema.sh` | **Enteras**: antes de entregar no se selecciona |
| Empaquetar | `backend/fases/empaquetar.sh` (con `CON_DATOS_DE_PRUEBA=false CON_SIMULADOR=false`) y `frontal/fases/empaquetar.sh` | Las imágenes que se entregan |
| Publicar | `backend/fases/publicar.sh` y `frontal/fases/publicar.sh` | Las sube al registro (`REGISTRO`) |

Cosas a saber:

- **La aceptación del cliente no es una etapa.** Lo que deja pasar de `release` a `main`
  es el *merge* a `main`, que no hace Jenkins.
- **La calidad solo en `develop`**: SonarQube Community guarda una sola rama por proyecto.
- **Lo que se entrega no lleva ni los datos de prueba ni el simulador.**
- **`VERSION`** es `ci-<número de ejecución>` en todas las ramas salvo `main`, donde es el
  tag si lo hay y, si no, el número de ejecución. Las imágenes de cada ejecución llevan
  esa etiqueta, y al acabar se borran (`post { always }`), o el disco se llena.
- **Antes de nada, el pipeline se trae todas las ramas** (`git fetch` de
  `refs/heads/*`): Jenkins solo clona la que construye, y para comparar hacen falta las
  demás.
- **Las *pull requests*** existen en el `Jenkinsfile` (`env.CHANGE_ID`, `CHANGE_TARGET`),
  pero esas variables las pone el origen de ramas de una forja (GitHub, GitLab…). Con el
  origen `git` sobre una carpeta local que configura `jenkins.yaml`, lo esperable es que
  esa fila no se dé nunca aquí.
- **Hoy el repositorio no tiene rama `develop`.** Mientras no exista, las ramas de trabajo
  se comparan con `main` y la etapa de calidad no se ejecuta en ninguna.

```mermaid
flowchart TD
    inicio(["Commit en una rama"]) --> fetch["git fetch de todas las ramas"]
    fetch --> unit["Unitarias<br/>de lo que cambia"]
    unit --> q1{"¿develop, release*, main<br/>o pull request?"}
    q1 -- no --> fin(["Fin"])
    q1 -- sí --> integ["Integración<br/>de lo que cambia"]
    integ --> q2{"¿develop<br/>y hay SONAR_TOKEN?"}
    q2 -- sí --> calidad["Calidad<br/>SonarQube, de lo que cambia"]
    q2 -- no --> q3
    calidad --> q3{"¿release* o main?"}
    q3 -- no --> fin
    q3 -- sí --> sistema["Sistema<br/>backend y consola, enteras"]
    sistema --> empaquetar["Empaquetar<br/>sin datos de prueba ni simulador"]
    empaquetar --> q4{"¿main?"}
    q4 -- no --> fin
    q4 -- sí --> publicar["Publicar<br/>al registro"]
    publicar --> fin
    fin --> limpiar["Siempre: borrar las imágenes<br/>apuestas-*:$VERSION"]
```

Si una etapa falla, las siguientes no se ejecutan; la limpieza de imágenes, sí.

## Cómo se decide qué pruebas pasar

Tres guiones, en `proyecto/fases/`. Más detalle, en [su README](../../fases/README.md).

```mermaid
flowchart LR
    rango["rango-de-ci.sh<br/>¿con qué se compara?"] --> cambios["probar-cambios.sh<br/>git diff --name-only"]
    cambios --> etiquetas["etiquetas-de-cambios.sh<br/>backend · frontal"]
    etiquetas -- "NADA" --> nada["No se pasa nada de ese bloque"]
    etiquetas -- "TODO" --> todo["La fase, sin etiquetas: todo"]
    etiquetas -- "--tag=@Uno --tag=@Otro" --> parte["La fase, con esas etiquetas"]
```

**1. `rango-de-ci.sh`: con qué se compara.** Escribe un rango de git según la rama
(`BRANCH_NAME`, que pone Jenkins):

| Rama | Rango |
|---|---|
| *Pull request* | `origin/<rama de destino>...HEAD` |
| `develop`, `release*`, `main` | `HEAD~1...HEAD`: el commit anterior |
| Rama de trabajo | `origin/develop...HEAD`, o `origin/main...HEAD` si aún no hay `develop` |

**2. `probar-cambios.sh <rango> <tipo>…`: qué ficheros cambian y qué fases lanzar.** Para
cada bloque (`backend`, `frontal`) pregunta las etiquetas y lanza
`<bloque>/fases/probar-<tipo>.sh`, o `<bloque>/fases/<tipo>.sh` si no es una prueba
(`analizar`). Si lo que toca es la integración o el sistema del frontal, antes construye
la imagen del backend (`backend/fases/empaquetar.sh`), una sola vez.

**3. `etiquetas-de-cambios.sh <bloque>`: de ficheros a componentes.** Lee rutas y escribe
una línea:

| Salida | Cuándo | Ejemplo de ruta |
|---|---|---|
| `NADA` | Ningún cambio es de ese bloque | Un `.md` de la raíz |
| `TODO` | Hay cambios que no son de un componente concreto | `proyecto/backend/docker/*`, `proyecto/*/fases/*`, `proyecto/compose*.yaml`, `proyecto/package.json`, `proyecto/contratos/Apuestas/Api/openapi.json` |
| `--tag=@Jugadores.Rest` | Un componente del backend: `backend/<Dominio>/<Componente>` | `proyecto/backend/Jugadores/Rest/src/…` |
| `--tag=@<paquete>` | Un paquete del frontal: el nombre de su `package.json`, sin el ámbito | `proyecto/frontal/Apuestas/BoletoServiciosImpl/src/mappers.ts` |

Las etiquetas son las que llevan las propias pruebas: el `Etiquetas.cs` de cada proyecto
de pruebas del backend y las `@etiquetas` de los `.feature`. Cada prueba dice a qué
componentes ejercita, y un cambio en un componente pasa las pruebas que lo nombran.

Es lo mismo en Jenkins que en la máquina. A mano:

```bash
# Desde la raíz del repositorio: las unitarias y la integración de lo que esta rama cambia respecto a main
proyecto/fases/probar-cambios.sh main...HEAD unitarias integracion

# Qué etiquetas saldrían, sin pasar nada:
git diff --name-only main...HEAD | proyecto/fases/etiquetas-de-cambios.sh backend
git diff --name-only main...HEAD | proyecto/fases/etiquetas-de-cambios.sh frontal
```

## SonarQube

En <http://localhost:9000>, con `admin` y la clave que escribe `arrancar.sh` al terminar.

El análisis se lanza con las fases de calidad:

```bash
# Desde la raíz del repositorio:
proyecto/backend/fases/analizar.sh                              # todo el backend
proyecto/backend/fases/analizar.sh --tag=@Jugadores.Dominio     # solo ese componente
proyecto/frontal/fases/analizar.sh                              # todo el frontal
```

- **Corren en un contenedor**, con la imagen de pruebas de cada bloque
  (`apuestas-backend-pruebas`, `apuestas-frontal-pruebas`). Para ese contenedor, SonarQube
  no es `localhost`: es `http://host.docker.internal:9000`, un puerto de la máquina.
- **Un proyecto de SonarQube por componente.** En el backend la clave de cada uno está en
  su `.gitlab-ci.yml` (`SONAR_PROJECT_KEY`, por ejemplo `ivan_jugadores-rest`); en el
  frontal se analizan los paquetes que tienen script `sonar`.
- **Llevan la cobertura de las unitarias.** En el backend, las pruebas se pasan dentro del
  propio análisis.
- **Si el *quality gate* no se cumple, la fase falla.** En el backend no se para en el
  primero: analiza todos los componentes y dice cuántos han fallado.
- **Un componente del backend sin código en `src/` no se analiza**: el scanner lo daría
  por error.
- **El token no se escribe en ninguna orden**: pasa al contenedor con `-e SONAR_TOKEN`,
  sin valor.

### `SONAR_DEL_ENTORNO`: a qué servidor va el análisis

Por defecto las fases van **siempre al SonarQube local**: ponen ellas la dirección y leen
el token de `ci/jenkins/.env`. Aunque en la terminal haya un `SONAR_HOST_URL` y un
`SONAR_TOKEN` de otro servidor, no los usan.

La variable existe porque **tener esas variables definidas no es pedir que se usen**. Es
fácil tenerlas en la terminal por otro proyecto, y sin esta regla un análisis de prueba
acabaría en el servidor que no era, con el token que no era. Para ir a otro servidor hay
que decirlo:

```bash
SONAR_DEL_ENTORNO=si SONAR_HOST_URL=https://sonar.ejemplo.es SONAR_TOKEN=… proyecto/backend/fases/analizar.sh
```

Dentro de Jenkins es justo ese caso: allí no hay `.env` que leer, así que `compose.yaml`
le pone `SONAR_DEL_ENTORNO: "si"`, `SONAR_HOST_URL` y `SONAR_TOKEN`.

Por el mismo motivo el token se guarda en `.env` como `SONAR_TOKEN_LOCAL`, con otro nombre
a propósito: un `SONAR_TOKEN` que hubiera en la terminal al lanzar compose, de otro
servidor, no se cuela en Jenkins.

`.env` se crea con permisos solo para su dueño y git lo ignora. No hay que commitearlo ni
copiar su contenido a ningún sitio.

## Los hooks de git

Lo que Jenkins comprueba después, comprobado antes en la máquina. Están en `.githooks/`,
en la raíz del repositorio, y **se activan una vez por clon**:

```bash
git config core.hooksPath .githooks
```

| Hook | Cuándo | Qué hace | Se salta con |
|---|---|---|---|
| `pre-commit` | Antes de cada commit | Pasa Prettier a los ficheros del frontal y de `contratos/` que entran en el commit, y los vuelve a añadir | `git commit --no-verify` |
| `pre-merge-commit` | Antes de cerrar un *merge* | Pasa las pruebas que exige la rama a la que se sube, solo de los componentes que trae el *merge* | `git merge --no-verify` |

**`pre-commit`.** Formatea `.ts`, `.tsx`, `.css`, `.mjs`, `.cjs`, `.json` y `.html` de
`proyecto/frontal/`, y `.ts` y `.json` de `proyecto/contratos/`. Lo que está en una
carpeta `generado/` no lo toca. Un fichero con cambios que **no** entran en el commit no
lo formatea (metería esos cambios también): solo lo comprueba, y si está mal, avisa y no
deja commitear. Necesita Prettier instalado: `npm ci` en `proyecto/`.

**`pre-merge-commit`.** Según la rama en la que se está:

| Se sube a | Pasa |
|---|---|
| `develop` | Unitarias e integración |
| `release*` o `main` | Además, las de sistema |
| Otra | Nada |

Usa `proyecto/fases/probar-cambios.sh "HEAD...MERGE_HEAD"`: lo que trae la otra rama desde
que se separó. Las pruebas corren en Docker, con las mismas imágenes y los mismos guiones
que usa Jenkins. Si alguna falla, el *merge* no se cierra.

Git solo llama a este hook cuando el *merge* crea un commit: hay que hacerlo con
`git merge --no-ff`.

Los `.githooks/pre-push` que hay dentro de cada componente del backend son otra cosa: son
del repositorio propio de ese componente en GitLab, no de este.

## Problemas frecuentes

**El pipeline falla en «Unitarias» y no ha fallado ninguna prueba: un fichero sin
formato.** Caso real. La fase de unitarias del frontal no pasa solo pruebas: lanza el
`verify` de cada paquete, que son tipos, lint, **formato** y pruebas con cobertura. Un
fichero que no está como lo dejaría Prettier hace fallar `format:check`, y con él la
etapa. El hook `pre-commit` lo habría evitado: lo habría formateado antes de entrar en el
commit. Arreglarlo:

```bash
# Desde proyecto/:
npm run format        # y se commitea lo que haya cambiado

# Y para que no vuelva a pasar, desde la raíz del repositorio:
git config core.hooksPath .githooks
```

**Jenkins no ve mi cambio.** Solo ve commits de ramas locales. Lo que está sin commitear, o
en el *stash*, no existe para él. Y mira cada minuto: puede tardar ese minuto en empezar.

**La rama no aparece en Jenkins.** El trabajo solo crea pipeline para las ramas que tienen
`Jenkinsfile`.

**La etapa «Calidad» no se ejecuta.** Tres motivos posibles:
- La rama no es `develop`. Solo se analiza `develop`.
- Jenkins arrancó sin token. Pasa si se levantó con `docker compose up` directamente,
  antes de que existiera `.env`. El `Jenkinsfile` salta la etapa si `SONAR_TOKEN` está
  vacío. Se arregla lanzando `proyecto/ci/jenkins/arrancar.sh`.
- No hay rama `develop` en el repositorio.

**`No hay SonarQube local preparado: lanza ci/jenkins/arrancar.sh`.** Lo dice
`analizar.sh` cuando no encuentra el token en `ci/jenkins/.env`. Hay que arrancar esto
antes de analizar.

**`No he podido crear el token: ¿es «…» la clave de admin? (SONAR_CLAVE)`.** Lo dice
`arrancar.sh` cuando la clave de `admin` de SonarQube no es la que espera, normalmente
porque se cambió a mano en la web. Se le dice cuál es:

```bash
SONAR_CLAVE='la-clave-actual' proyecto/ci/jenkins/arrancar.sh
```

**`SonarQube no ha arrancado.`** `arrancar.sh` lo intenta 120 veces, una cada tres
segundos, y si no responde enseña las últimas 30 líneas del registro del contenedor: ahí
está el motivo. SonarQube lleva un Elasticsearch dentro y la primera vez tarda.

**El puerto está ocupado.** Jenkins usa el `8081` (el `8080` es el del frontal del
sistema). Se cambia con `PUERTO_JENKINS`. Con `PUERTO_SONAR` hay que tener cuidado:
`arrancar.sh` y `compose.yaml` lo respetan, pero las fases `analizar.sh` y el
`SONAR_HOST_URL` que recibe Jenkins tienen el `9000` escrito. Con otro puerto, SonarQube
arranca pero los análisis no lo encuentran.

**La etapa «Publicar» falla en `main` con `Indica el registro en REGISTRO`.**
`publicar.sh` exige la variable `REGISTRO`, y `compose.yaml` no se la pasa a Jenkins; nada
de esta carpeta inicia tampoco sesión en un registro. En este Jenkins local, `main` llega hasta
«Empaquetar».

**`Falta BRANCH_NAME (lo pone Jenkins)`.** `rango-de-ci.sh` es para el servidor. A mano se
le da el rango directamente a `probar-cambios.sh` (por ejemplo `main...HEAD`).

**El hook de *merge* no se dispara.** El *merge* fue *fast-forward* y no creó commit. Hay
que hacerlo con `git merge --no-ff`. O el hook no está activado en este clon.

**`pre-commit: falta prettier; lanza «npm ci» en proyecto/.`** El hook necesita las
dependencias del frontal instaladas.

**`pre-commit: esos ficheros tienen cambios fuera del commit y no los formateo yo`.** Un
fichero que entra en el commit tiene además cambios sin añadir, y está sin formato. Hay
que pasarle Prettier a mano, o añadir el fichero entero.

**Las pruebas del pipeline, ¿chocan con el sistema que tengo arrancado?** No. Las fases
levantan lo que necesitan en proyectos de compose aparte (`apuestas-pruebas-backend`,
`apuestas-pruebas-frontal`), sin puertos publicados, y lo tiran al acabar.

**El disco se llena.** Cada ejecución borra sus imágenes al acabar, pero las capas quedan
en la caché de Docker (a propósito: la siguiente no tarda más). Y el volumen `jenkins`
crece con cada ejecución; `down -v` lo borra, con todo el historial.

## Lo que todavía no hay

- **Publicar desde aquí.** Ni `REGISTRO` ni sesión de Docker en el contenedor de Jenkins.
- ***Pull requests*.** El origen de ramas es una carpeta local.
- **Aviso inmediato de un commit.** Jenkins pregunta cada minuto; no hay *webhook* ni hook
  de git que lo despierte.
- **`PUERTO_SONAR` de punta a punta.** Las fases de análisis tienen el `9000` fijo.
- **Agentes.** Todo corre en el propio Jenkins, como `root` y con el socket de Docker.
- **Los informes de las pruebas en Jenkins.** El `Jenkinsfile` no publica resultados
  (JUnit) ni cobertura: lo que queda de cada ejecución es su registro.
