# Apuestas deportivas

Proyecto del curso *Arquitectura frontend profesional con TypeScript, React y
Electron*. Junta todos los componentes, para tenerlo todo de una vez y abrirlo
junto.

**Por ahora, todos viven en este mismo repo**, como carpetas normales. Cada uno
volverá a ser un repo propio, con su versión, sus pruebas y sus pipelines, y este
pasará a juntarlos como submódulos. Entonces, en el CI se consumirán entre ellos
como paquetes (NuGet o npm) con versión; en local, cada componente usa el código
de sus vecinos directamente, sin publicar nada, y así sigue funcionando hoy: lo
explica el README de cada uno.

## Componentes

| Carpeta | Repo | Qué es |
|---|---|---|
| `backend/Comun/Validacion` | [`comun-validacion`](https://gitlab.ivanosuna.com/apuestas-deportivas/comun-validacion) | Validación inyectable por DI, para cualquier capa y dominio. |
| `backend/Apuestas/Invariantes` | [`apuestas-invariantes`](https://gitlab.ivanosuna.com/apuestas-deportivas/apuestas-invariantes) | Anotaciones de validación de los campos del dominio. |
| `backend/Apuestas/Dominio` | [`apuestas-dominio`](https://gitlab.ivanosuna.com/apuestas-deportivas/apuestas-dominio) | Modelos del dominio. |
| `contratos/Apuestas/Catalogo` | | El contrato del catálogo: `openapi.yaml` y `asyncapi.yaml`. |
| `frontal/Comun/Configuracion` | | ESLint, Prettier, TypeScript, Mocha y c8 comunes a los paquetes del frontal, y las tareas de cobertura y SonarQube. |
| `frontal/Comun/MaquinaEstados` | | Lo genérico de las máquinas de estados de los componentes: la forma de una transición y la lógica que las ejecuta. |
| `frontal/Apuestas/Catalogo*` | | Del catálogo: tipos del servidor, API, implementación, backend fake, TCK, el estado (Redux) y sus componentes React. |
| `frontal/Apuestas/Boleto*` | | Del boleto de apuesta: tipos del servidor, API e implementación del servicio, el estado (el slice «boleto» de Redux) y sus componentes React (el ticket, el panel lateral y la bandeja). |
| `frontal/Apuestas/Resguardos*` | | Del resguardo en papel de una apuesta: la API del servicio, un fake y el estado (el slice «resguardos»). Sin React ni Electron. |
| `frontal/Apuestas/AppWeb` | | La aplicación web del jugador (React). |
| `frontal/Apuestas/AppConsola` | | La consola de sala (Electron): los mismos servicios, estado y componentes que la web, más imprimir y guardar el resguardo. Ver su [README](frontal/Apuestas/AppConsola/README.md). |

`backend/ApuestasDeportivas.slnx` abre todos los proyectos juntos en el IDE.

## Clonar

```bash
git clone https://gitlab.ivanosuna.com/apuestas-deportivas/proyecto.git
```

Con todo clonado desde aquí no hace falta ninguna credencial: se usan los
proyectos vecinos. Solo hace falta para compilar como el CI
(`-p:UsarFuentesLocales=false`) o un componente clonado suelto.

## El frontal y los contratos (npm workspaces)

Los paquetes npm se juntan como *workspaces* en el `package.json` de esta carpeta, igual
que `ApuestasDeportivas.slnx` junta los proyectos del backend. Una sola instalación para
todos, y cada paquete usa el código de sus vecinos enlazado, sin publicar nada.

```bash
npm install          # todos los paquetes, con un solo package-lock.json aquí
npm run verify       # construye en orden y pasa el verify de cada paquete
```

### Ponerlo en marcha desde cero

Con el repositorio recién clonado, desde esta carpeta (`proyecto/`):

```bash
npm install          # una vez: instala todo y enlaza los paquetes entre sí
npm run build        # construye los paquetes en orden: cada uno usa el dist/ de sus vecinos
npm run app -w @apuestas-deportivas/boleto-componentes
```

Lo último arranca la app de pruebas del boleto (los mercados y el panel del boleto, con el
store): abre la dirección que dice Vite, normalmente <http://localhost:5173/>. La del
catálogo, con una página por componente, es
`npm run app -w @apuestas-deportivas/catalogo-componentes`.

No hace falta backend ni ninguna credencial: las apps de pruebas llevan sus datos de ejemplo.
Probado con Node 24 y npm 11.

Si se cambia el código de un paquete del que depende otro (los de estado, la máquina de
estados), hay que volver a construirlo para que el otro lo vea: `npm run build`, o
`npm run build -w <paquete>`.

Desde aquí, para uno solo: `npm run test -w frontal/Apuestas/CatalogoServiciosApi`. O
entrando en su carpeta, como siempre: `npm` sube a buscar los workspaces.

| Script | Qué hace |
|---|---|
| `build` | Construye los paquetes que lo necesitan, en orden |
| `verify` | `build`, y el `verify` de todos: lo que tiene que pasar antes de subir |
| `format` | Prettier en todos |
| `sonar` | SonarQube en los que lo tienen; antes, `verify`, que deja la cobertura. El token, en `SONAR_TOKEN` |

**Los workspaces van en orden de dependencias y sin comodines**, a propósito: npm ejecuta
los scripts de `--workspaces` en el orden en que están escritos, y cada paquete necesita
construidos los anteriores. Un paquete nuevo se añade en su sitio de la lista.

**Cada paquete sigue declarando sus herramientas** (`typescript`, `mocha`…) en sus
`devDependencies`, aunque npm las instale una sola vez aquí: así cada uno puede vivir en su
propio repo el día que se separe, como los del backend. Lo que es configuración, y no
herramienta, está en [`frontal/Comun/Configuracion`](frontal/Comun/Configuracion/README.md).
Para subir una herramienta, se cambia su versión en los `package.json` que la usan y
`npm install` aquí; `npm ls typescript` dice si alguno se ha quedado atrás.

**En Windows** funciona igual: los scripts no usan nada propio de bash, y el
`.gitattributes` del repo hace que git descargue con saltos de línea LF, que es lo que pide
Prettier.

