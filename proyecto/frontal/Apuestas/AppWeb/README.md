# AppWeb

`@apuestas-deportivas/app-web`

**La aplicación web del jugador**: ver los eventos, apostar y consultar sus apuestas. React,
servida y construida con Vite.

Es donde se junta todo: los componentes del catálogo y del boleto, el estado, y los
servicios de verdad contra el backend. Aquí **se crea el store y se decide la
configuración**; las librerías no saben nada de eso.

Qué **no** es:

- No es una librería. Es `private`, no tiene `exports` y nadie depende de ella.
- No tiene componentes de apuestas propios: las tarjetas de mercado, la píldora de estado, el
  panel del boleto y el boleto sellado vienen de
  [`catalogo-componentes`](../CatalogoComponentes/README.md) y
  [`boleto-componentes`](../BoletoComponentes/README.md). Aquí solo hay páginas y el marco
  que las rodea.
- No tiene reglas de negocio ni cuentas: están en
  [`boleto-estado`](../BoletoEstado/README.md) y
  [`catalogo-estado-bueno`](../CatalogoEstadoBueno/README.md).
- No es la app de pruebas de los componentes (`npm run app` de `boleto-componentes` o de
  `catalogo-componentes`), que lleva datos de ejemplo y no necesita backend. Esta sí lo
  necesita.
- No es la consola de sala. Esa es [`AppConsola`](../AppConsola/README.md), el otro frontal,
  que reutiliza casi todo lo de aquí menos las páginas.

Carpeta `proyecto/frontal/Apuestas/AppWeb`.

## Dónde encaja

```mermaid
flowchart TD
  web["app-web<br/>(este paquete)"]

  subgraph componentes [Componentes React]
    bc["boleto-componentes"]
    cc["catalogo-componentes"]
  end
  subgraph estado [Estado, Redux]
    be["boleto-estado"]
    ce["catalogo-estado-bueno"]
  end
  subgraph servicios [Servicios]
    bsa["boleto-servicios-api"]
    bsi["boleto-servicios-impl"]
    csa["catalogo-servicios-api"]
    csi["catalogo-servicios-impl"]
  end
  config["configuracion-frontal"]
  backend(["backend<br/>REST /v1 y hub"])

  web --> bc
  web --> cc
  web --> be
  web --> ce
  web --> bsa
  web --> bsi
  web --> csa
  web --> csi
  web -. devDependencies .-> config
  bsi -- "fetch" --> backend
  csi -- "fetch y SignalR" --> backend
```

Las ocho flechas continuas son sus `dependencies` propias, tal cual están en `package.json`.
Además: `react`, `react-dom`, `react-redux`, `react-router`, `@reduxjs/toolkit` y `rxjs`.

**Nadie depende de ella.** Es el penúltimo workspace de `proyecto/package.json`: todos los
demás tienen que estar construidos antes.

No depende de `api-modelos-servidor` ni de `catalogo-modelos-servidor`: la aplicación no ve
nunca un modelo del servidor.

## Lo que hay

### Rutas

`src/rutas.tsx`. Con `createHashRouter`: las direcciones van detrás de `#`, y así la
aplicación se puede servir desde cualquier sitio sin que el servidor tenga que saber de
rutas.

| Dirección             | Página              | Qué enseña                                                             |
| --------------------- | ------------------- | ---------------------------------------------------------------------- |
| `/#/`                 | `PaginaEventos`     | El listado de eventos, cada uno con su mercado principal              |
| `/#/eventos/:eventoId` | `PaginaEvento`      | Un evento con todos sus mercados, por grupos, y cuotas en tiempo real |
| `/#/apuestas`         | `PaginaMisApuestas` | Los boletos del jugador                                                |

Las tres cuelgan de `Marco`, que es la ruta `/`. `rutas.tsx` exporta además `RUTA_APUESTAS`
(`"/apuestas"`) y `rutaDeEvento(eventoId)`, para que nadie escriba una dirección a mano.

### El marco (`src/Marco/`)

Lo que rodea a todas las páginas:

- **La cabecera**: el título, la navegación («Eventos» y «Mis apuestas», con el número de
  apuestas entre paréntesis cuando hay alguna), el nombre del jugador y su saldo («—»
  mientras no se sabe).
- **El aviso**, si hay algo que contarle al jugador (un boleto rechazado, el servidor que no
  responde), con su botón «Entendido». El texto viene de `boleto-estado`
  (`seleccionarAviso`); el botón despacha `descartarAviso`.
- **La página** que toque (`<Outlet />`).
- **El panel del boleto**, `PanelBoletoConectado`, siempre a la derecha: va con el jugador
  de una página a otra.

`useMarco` decide además **cuándo se le para porque se va con el boleto a medias**:

- Con `useBlocker`, solo si hay selecciones elegidas **y** va a «Mis apuestas». Ir de un
  evento a otro no es irse: una combinada se hace justo así. Entonces el panel recibe
  `saliendo`, y sus `onQuedarse` y `onDescartar` cancelan o dejan seguir la navegación.
- Al cerrar la pestaña o recargar, con `beforeunload`: ahí solo se puede pedir al navegador
  que pregunte.

### Las páginas (`src/paginas/`)

| Página              | Al entrar                                                                 | Qué pinta                                                                    |
| ------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `PaginaEventos`     | Despacha `solicitarListadoEventos`, y otra vez cada `refrescoListadoMs`   | Por evento: tipo, nombre (enlace), `PildoraEstadoEventoConectada` y `TarjetaMercadoConBoleto` de su mercado principal, o «Sin cuotas todavía.» |
| `PaginaEvento`      | Despacha `solicitarEvento(eventoId)` y, con el evento ya aquí, `abrirGrupo` del primero. Al salir, `cerrarEvento` | La cabecera, los grupos de mercados como botones y una `TarjetaMercadoConBoleto` por mercado del grupo abierto. «Cuotas en tiempo real» si las hay |
| `PaginaMisApuestas` | Nada: las apuestas ya se pidieron al arrancar                             | Un `BoletoSellado` por apuesta (`seleccionarGuardados`), con su fecha        |

Detalles que tienen su porqué en el código:

- En el listado, «Cargando eventos…» solo sale la primera vez: en los refrescos ya hay
  eventos que enseñar, y un «cargando» cada cinco segundos sería un parpadeo.
- En el listado las cuotas no llegan en tiempo real (eso es del evento abierto): por eso se
  vuelve a pedir cada poco.
- En la página de un evento, lo que hay en el estado puede ser todavía el evento anterior:
  hasta que llega el pedido (`detalle.id === eventoId`) no se enseña nada de aquel.

### Cómo se monta el store y se inyectan los servicios

Tres ficheros, de fuera adentro:

1. **`src/main.tsx`** importa los estilos de las dos librerías de componentes (una vez, aquí)
   y los propios, busca `<div id="raiz">` y pinta `<App />` en `StrictMode`.
2. **`src/App/App.tsx`** es el componente raíz: `<Provider store={store}>` y, dentro,
   `<RouterProvider router={enrutador} />`.
3. **`src/App/useApp.ts`** crea lo que dura lo que dure la aplicación:

   ```ts
   const [store] = useState(() =>
     crearStore({
       eventos: crearServicioEventos(configuracion.eventos),
       boletos: crearServicioBoletos(configuracion.boletos),
     }),
   );
   ```

   Los servicios son los de verdad (`catalogo-servicios-impl` y `boleto-servicios-impl`),
   creados con la configuración de este entorno. Y nada más arrancar despacha
   `solicitarJugador()` y `solicitarApuestas()`: quién es el jugador, cuánto tiene y qué
   apuestas llevaba hechas. El catálogo lo pide cada página cuando lo enseña.

**`src/store/crearStore.ts`** es el anfitrión: no tiene estado propio.

```ts
crearStore(servicios: Servicios); // { eventos: ServicioEventos; boletos: ServicioBoletos }
```

- La raíz es `combineSlices().withLazyLoadedSlices<EstadoConCatalogo & EstadoConBoleto>()`, y
  los efectos entran por `createDynamicMiddleware()`.
- Inyecta `crearModuloCatalogo(servicios.eventos)` y **después**
  `crearModuloBoleto(servicios.boletos)`: los efectos del boleto leen el catálogo para hacer
  cada línea. De cada módulo, su reducer (`raiz.inject`) y su middleware
  (`dinamicos.addMiddleware`).
- La comprobación de serializables admite `Date`: los modelos del catálogo llevan fechas.
- Exporta también el tipo `Store`.

`crearStore` recibe interfaces (`ServicioEventos`, `ServicioBoletos`), no las
implementaciones: se le puede pasar cualquier otra cosa que las cumpla.

### La configuración (`src/configuracion.ts`)

Lo único que cambia de un entorno a otro. Las librerías no deciden ninguno de estos
valores: los reciben al crearse.

| Valor                            | En desarrollo (`vite`)           | Construida                         |
| -------------------------------- | -------------------------------- | ---------------------------------- |
| `eventos.urlBase`, `boletos.urlBase` | `http://localhost:5080`      | `window.location.origin`           |
| `eventos.tiempoMaximoPeticionMs` | `8000`                           | `8000`                             |
| `eventos.esperasReconexionMs`    | `[1000, 2000, 3000, 4000]`       | `[1000, 10000, 30000, 60000]`      |
| `eventos.nivelDeRegistro`        | `"informacion"`                  | `"aviso"`                          |
| `boletos.tiempoMaximoPeticionMs` | `8000`                           | `8000`                             |
| `refrescoListadoMs`              | `5000`                           | `5000`                             |

`eventos` es una `ConfiguracionServicioEventos` (de `catalogo-servicios-api`) y `boletos`
una `ConfiguracionServicioBoletos` (de `boleto-servicios-api`). El fichero exporta la
interfaz `Configuracion` y el objeto `configuracion`.

**Cómo sabe dónde está el backend** (`urlBackend()`), por este orden:

1. Si la variable de Vite `VITE_URL_BACKEND` tiene algo, esa.
2. En desarrollo (`import.meta.env.DEV`), `http://localhost:5080`.
3. Construida, `window.location.origin`: la aplicación **no lleva escrita ninguna
   dirección**. Pide el API al mismo sitio que la sirve.

Lo tercero funciona porque en la imagen que se despliega hay un nginx
(`frontal/docker/nginx.conf.template`) que sirve los ficheros y pasa `/v1/` al backend que
diga su variable `URL_BACKEND` (por defecto `http://backend:8080`), incluido el hub, que
necesita pasar a WebSocket. Así una misma construcción vale para cualquier entorno, y no hay
CORS que configurar.

Son dos variables distintas y no hay que confundirlas:

| Variable           | De quién           | Cuándo se lee                                                |
| ------------------ | ------------------ | ------------------------------------------------------------ |
| `VITE_URL_BACKEND` | De Vite            | Al servir en desarrollo o **al construir**: queda escrita en lo construido |
| `URL_BACKEND`      | Del nginx de la imagen | Al **arrancar** el contenedor                             |

## Arrancarla en desarrollo, y contra qué backend

Necesita el backend arrancado. Sin él la página carga, pero el listado dice que no se han
podido traer los eventos y el marco avisa de que no ha podido consultar el saldo.

```bash
# Desde proyecto/

# 1. El backend, en http://localhost:5080 (con su base de datos y sus datos de prueba).
#    Las imágenes tienen que estar hechas: compose no construye nada.
backend/fases/empaquetar.sh && frontal/fases/empaquetar.sh
docker compose up -d

# 2. Los paquetes de los que depende, construidos
npm ci                 # o npm install
npm run build

# 3. La aplicación
npm run dev -w @apuestas-deportivas/app-web
```

Y se abre <http://127.0.0.1:5173/>.

- **El puerto es el 5173 y no otro** (`strictPort`): el backend solo deja entrar por CORS a
  los orígenes que tiene apuntados, y en `compose.yaml` son `http://localhost:5173` y
  `http://127.0.0.1:5173` (más los de la consola). Si el puerto está cogido, Vite falla en
  vez de coger el siguiente: mejor eso que una aplicación que arranca y no puede pedir nada.
- **Escucha en `127.0.0.1`** a propósito (`vite.config.ts`).
- **El jugador es siempre el mismo**: el backend lleva una sesión de prueba
  (`Autenticacion__JugadorDePrueba` en `compose.yaml`). No hay inicio de sesión.
- `docker compose up -d` levanta también la web ya construida, en <http://localhost:8080>,
  contra el mismo backend. Las dos conviven.
- El backend arrancado desde su proyecto, en desarrollo, también queda en
  `http://localhost:5080` (`Properties/launchSettings.json` de `Apuestas.Servidor`) y admite
  los mismos orígenes (`appsettings.Development.json`).

Contra otro backend:

```bash
VITE_URL_BACKEND=http://otra-maquina:5080 npm run dev -w @apuestas-deportivas/app-web    # bash, zsh
```

Ese backend tiene que admitir el origen de Vite en su `Cors:Origenes`.

### Construida

```bash
npm run build -w @apuestas-deportivas/app-web    # tsc --noEmit y vite build: deja dist/
npm run ver -w @apuestas-deportivas/app-web      # vite preview: sirve dist/
```

`ver` sirve lo construido, pero **no hay nginx delante**: la aplicación pide `/v1/` al
propio servidor de Vite, que no tiene API. Vale para ver que carga, no para apostar. Para
verla construida y funcionando, la imagen:

```bash
frontal/fases/empaquetar.sh     # apuestas-frontal:local
docker compose up -d            # http://localhost:8080
```

| Puerto | Qué hay                                             | Variable para cambiarlo |
| ------ | --------------------------------------------------- | ----------------------- |
| 5173   | Vite, en desarrollo (`npm run dev`)                 | No se cambia            |
| 8080   | La web construida, con su nginx (`compose.yaml`)    | `PUERTO_FRONTAL`        |
| 5080   | El backend (`compose.yaml`)                         | `PUERTO_BACKEND`        |

## Cómo está hecho

```
index.html                 el <div id="raiz"> y el script de entrada
vite.config.ts             el plugin de React y el servidor de desarrollo
src/
├── main.tsx               arranca: estilos, StrictMode y <App />
├── configuracion.ts       lo que cambia de un entorno a otro
├── rutas.tsx              el enrutador y las direcciones
├── estilos.css            lo general: el body
├── App/                   App.tsx y useApp.ts: el store y los servicios
├── store/crearStore.ts    el anfitrión de los slices
├── Marco/                 Marco.tsx, useMarco.ts, Marco.module.css
└── paginas/
    ├── Eventos/           PaginaEventos.tsx, usePaginaEventos.ts, .module.css
    ├── Evento/            PaginaEvento.tsx, usePaginaEvento.ts, .module.css
    └── MisApuestas/       PaginaMisApuestas.tsx, usePaginaMisApuestas.ts, .module.css
config/eslint.config.mjs   la configuración común y las reglas de los hooks de React
```

- **Una pieza por fichero.** Cada página y el marco son tres: el `.tsx` solo pinta, el hook
  (`use…`) tiene la lógica y habla con el store, y el `.module.css` los estilos. El `.tsx`
  no llama a `useSelector` ni a `dispatch`.
- **El store vive en un `useState` del componente raíz**, no en una constante del módulo: es
  del componente, y nace y muere con él. La función que lo crea solo se ejecuta la primera
  vez.
- **Los servicios se inyectan, no se importan.** Los módulos de estado reciben el servicio al
  crearse; solo `useApp.ts` sabe que son los de HTTP. Es lo que permite que la consola use
  los mismos paquetes de estado con otros servicios añadidos.
- **El store no tiene slices propios.** La aplicación no guarda nada suyo: todo el estado es
  de las librerías, que se inyectan (`combineSlices` con `inject`).
- **Rutas con `#`**: el nginx no necesita saber qué rutas existen.
- **La configuración es un objeto, calculado una vez** al cargar el módulo, y cada librería
  recibe su parte.
- **Los estilos de las librerías se importan una vez**, en `main.tsx`: cada una trae los
  suyos en un fichero (`…/estilos.css`).
- **TypeScript no emite nada** (`noEmit`, `moduleResolution: "Bundler"`): quien resuelve los
  imports y construye es Vite. `tsc` solo comprueba.
- **La navegación es de la aplicación, el aviso es del panel.** El panel sabe avisar de que
  hay un boleto a medias; quién sabe que el jugador se va es el enrutador, que está aquí.

## Pruebas

**No tiene.** No hay carpeta `tests/`, ni script `test`, ni Vitest o Mocha en sus
dependencias. Su `verify` es `npm run tipos && npm run lint && npm run format:check`.

Lo que sí se comprueba de ella:

- **Que compila**: `npm run build` (`tsc --noEmit && vite build`), que es también lo que
  hace `frontal/docker/codigo.Dockerfile` para dejar `dist/` en la imagen.
- **Tipos, ESLint** (con las reglas de los hooks) **y formato**, en `verify`.

Lo que ejercita sus piezas, aunque no a ella:

- Todo lo que monta tiene sus propias pruebas: los componentes, el estado y los servicios,
  cada uno en su paquete.
- Las pruebas de sistema de [`AppConsola`](../AppConsola/README.md) arrancan la consola
  entera contra el backend, con los mismos paquetes de estado, componentes y servicios. No
  pasan por las páginas, el marco, el enrutador ni el `crearStore` de aquí, que son otros.

Ninguna prueba abre esta aplicación en un navegador.

```bash
# Desde proyecto/
npm run verify -w @apuestas-deportivas/app-web      # tipos, lint y formato

# En Docker, desde proyecto/
frontal/fases/probar-unitarias.sh --tag=@app-web    # su verify, en la imagen de pruebas
```

`app-web` no está en ninguna fila de `INTEGRACIONES` ni de `SISTEMAS`
(`frontal/docker/pruebas.sh`): `probar-integracion.sh --tag=@app-web` y
`probar-sistema.sh --tag=@app-web` no pasan nada.

## Trabajar con ella

Se instala desde la raíz del proyecto, una vez para todos los paquetes (ver
[_El frontal y los contratos_](../../../README.md#el-frontal-y-los-contratos-npm-workspaces)):

```bash
# En proyecto/
npm ci                                            # o npm install
npm run build                                     # todos los paquetes, en orden; esta, la penúltima
npm run dev -w @apuestas-deportivas/app-web       # desarrollo, con el backend arrancado
npm run verify -w @apuestas-deportivas/app-web
npm run format -w @apuestas-deportivas/app-web
```

O dentro de esta carpeta, sin `-w`.

| Script         | Qué hace                                                                |
| -------------- | ----------------------------------------------------------------------- |
| `dev`          | `vite`: la sirve en `http://127.0.0.1:5173`, con recarga al guardar     |
| `build`        | `tsc --noEmit && vite build`: comprueba los tipos y deja `dist/`        |
| `ver`          | `vite preview`: sirve `dist/`                                           |
| `tipos`        | `tsc --noEmit`                                                          |
| `lint`         | ESLint con `config/eslint.config.mjs`                                   |
| `format`       | Prettier, escribiendo (`.ts`, `.tsx`, `.css`, `.html`, `.json`)         |
| `format:check` | Prettier, solo comprobando                                              |
| `verify`       | `tipos`, `lint` y `format:check`: lo que tiene que pasar antes de subir |

**Por qué hay que construir antes, y reconstruir un paquete para que esta lo vea.** La
aplicación no usa el `src/` de sus vecinos: usa su `dist/`, que es a donde apunta el
`exports` de cada `package.json` y que no está en el repositorio. Sin `npm run build` en
`proyecto/`, Vite dice «Failed to resolve import "@apuestas-deportivas/…"». Y si se cambia
el código de un paquete (un selector de `boleto-estado`, un componente), la aplicación sigue
con el de antes hasta que se reconstruye ese paquete:

```bash
npm run build -w @apuestas-deportivas/boleto-estado
```

Si el cambio es en uno del que dependen otros (un modelo de `boleto-servicios-api`), hay que
reconstruir también los que lo usan, o `npm run build` entero. Lo que está en `src/` de esta
carpeta sí se ve al guardar.

En las imágenes: `frontal/fases/construir.sh` hace la de código (con `AppWeb/dist` dentro),
`empaquetar.sh` la que se despliega (`apuestas-frontal`, solo nginx y los ficheros) y
`publicar.sh` la sube al registro.

## Lo que todavía no hay

- **Pruebas.** Ni unitarias de los hooks de las páginas y del marco, ni de `crearStore`, ni
  de `configuracion.ts`, ni una de sistema que abra la web en un navegador contra el backend.
  La consola tiene unitarias, de integración y de sistema; la web, ninguna.
- **El canal de venta.** El contrato, los modelos del frontal y los mappers ya lo llevan
  (`canalDeVenta`: `mobile` o `web`), pero esta aplicación **no dice que vende por `web`**:
  no hay dónde decirlo, porque `boleto-estado` formaliza sin canal. Los boletos que se hacen
  desde aquí llegan al servidor con `canalDeVenta: null`. Tampoco se pinta en «Mis apuestas».
- **Inicio de sesión.** El jugador es el de la sesión de prueba del servidor.
- **Una página para lo que no existe.** El enrutador no tiene ruta `*` ni `errorElement`: una
  dirección que no es ninguna de las tres no tiene página propia.
- **Refrescar «Mis apuestas».** Las apuestas se piden una vez, al arrancar; después solo
  cambian con las que se hacen en esta pestaña.
- **`npm run ver` contra un backend.** Ver arriba: sin el nginx no hay quien pase `/v1/`.
- **Configuración por entorno más allá de la dirección.** Los tiempos y el refresco están
  escritos en `configuracion.ts`; solo `VITE_URL_BACKEND` se puede cambiar desde fuera.
- **Análisis en SonarQube**: no tiene script `sonar`.
- **`rxjs` está en `dependencies` y ningún fichero de `src/` lo importa.**
