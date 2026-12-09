# @apuestas-deportivas/catalogo-componentes

Componentes React del catálogo. **No es una aplicación**: cada aplicación los monta en la
suya. De momento están el listado de eventos, su item, la píldora de estado del evento, el botón
de una selección y la tarjeta de un mercado; el filtro vendrá después.

## Qué hay

| Componente                     | Qué es                                                                                                                   |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `ListadoEventosItem`           | Un evento: tipo, nombre, cuándo empieza (o «En directo») y las cuotas de su mercado principal. Avisa con `onAbrir(id)`   |
| `ListadoEventos`               | La lista de items, con sus estados: cargando, error, vacío. Recibe los eventos por props y avisa con `onAbrirEvento(id)` |
| `ListadoEventosConectado`      | El mismo listado, con las props sacadas del slice `catalogo` (`catalogo-estado-bueno`)                                   |
| `PildoraEstadoEvento`          | Cuándo empieza o cómo va un evento. Máquina de estados propia, un estado por texto: «Mañana a las…», cuenta atrás…       |
| `PildoraEstadoEventoConectada` | La misma píldora, por `eventoId`: busca el evento en el slice `catalogo` (el abierto o el del listado)                   |
| `BotonSeleccion`               | Una selección con su cuota: libre, elegida, bloqueada, suspendida, ganadora… Avisa con `onElegir` / `onQuitar`           |
| `TarjetaMercado`               | Un mercado con sus botones. Decide cuáles se pueden elegir: nunca todas. El boleto y lo apostado, por props              |
| `TarjetaMercadoConectada`      | La misma tarjeta, por `mercadoId`: busca el mercado en el slice `catalogo` (el evento abierto o el listado)              |

Los que no acaban en «Conectado/a» son **presentacionales**: no saben de Redux y sirven en
cualquier aplicación. Los conectados saben que hay un store, y necesitan un `<Provider>` con
el slice `catalogo` inyectado. **No piden nada ni se suscriben a nada**: el listado lo pide
quien lo use (la aplicación al arrancar, un filtro…) con `solicitarListadoEventos`, y los
cambios en tiempo real los trae el evento abierto (`solicitarEvento`). Ellos enseñan lo que
haya, y cambian cuando cambia el store.

La píldora cuenta con la hora del servidor, no con la del navegador: cada respuesta trae su
`instante`, y el slice guarda el desfase al recibirla. La conectada no pinta nada mientras no
se sabe si el evento existe (cargando, o sin pedir nada todavía); si se sabe que no está,
«No disponible».

## Una pieza por fichero

Cada componente, en su carpeta, separa la plantilla, la lógica y los estilos:

```
src/ListadoEventosItem/
├── ListadoEventosItem.tsx         la plantilla (JSX): solo coloca lo que le dan
├── useListadoEventosItem.ts       la lógica, en un hook: deja los datos listos para pintar
└── ListadoEventosItem.module.css  los estilos (CSS Modules: las clases no se pisan)
```

Los que tienen máquina de estados (la píldora, el botón y la tarjeta) siguen el esquema del contador de dia8.md:
un fichero más con la máquina, con sus pasos en orden.

```
src/PildoraEstadoEvento/
├── PildoraEstadoEvento.tsx                la plantilla; sus props son la entrada de la máquina
├── usePildoraEstadoEvento.ts              la lógica: qué transición toca con cada dato
├── PildoraEstadoEvento.MaquinaEstados.ts  Paso 0 tipos · Paso 1 estados · Paso 2 transiciones
│                                          · Paso 3 crearPildora; dentro, las cuentas
│                                          del reloj (situar, proximoCambio) y los
│                                          textos, uno por estado
├── MaquinaEstados.ts                      lo genérico de una máquina, sin nada de la
│                                          píldora: Transicion, transicionar, crearMaquina
├── PildoraEstadoEvento.module.css         el aspecto, por estado (data-estado)
├── README.md                              la máquina dibujada y cada estado con su captura
└── imagenes/
```

Cada uno tiene su README, con la máquina dibujada, el HTML que pinta, sus estados interno y
global, y cada estado con su captura:

- [PildoraEstadoEvento](src/PildoraEstadoEvento/README.md): las reglas del reloj y el desfase.
- [BotonSeleccion](src/BotonSeleccion/README.md): qué hace pulsar en cada estado, y el destello
  de la cuota.
- [TarjetaMercado](src/TarjetaMercado/README.md): la regla de «nunca todas», y la conectada.

Los estados del EVENTO (programado, enJuego…) vienen de la librería de modelos
(`catalogo-servicios-api`); los de la PÍLDORA (HOY, CUENTA_ATRAS_MINUTOS…) son del
componente: uno por cada texto que enseña.

Los colores son variables CSS con un valor por defecto (`--catalogo-directo`,
`--catalogo-sube`…): la aplicación los cambia sin tocar los componentes.

## Usarlo

```tsx
import "@apuestas-deportivas/catalogo-componentes/estilos.css"; // una vez, en la aplicación
import { ListadoEventos } from "@apuestas-deportivas/catalogo-componentes";

<ListadoEventos eventos={eventos} carga="listo" onAbrirEvento={abrir} />;
```

## Las carpetas

```
src/                       los componentes (lo único que se publica)
└── <Componente>/          uno por carpeta: plantilla, hook y estilos (y máquina, si la tiene)
tests/unitarias/           Vitest + Testing Library, sobre jsdom, una carpeta por componente
dobles/                    para probar sin backend
├── comun/
│   ├── datos.ts                 4 eventos, uno por caso, «sacados» a las 18:00 del 11/5/2030
│   ├── servicio-en-memoria.ts   un ServicioEventos con esos datos en RAM; su reloj
│   │                            empieza a esa hora y avanza
│   └── store-de-prueba.ts       un store con el slice «catalogo» inyectado
├── PildoraEstadoEvento/casos.ts un caso por estado de la píldora
├── BotonSeleccion/casos.ts      un caso por estado del botón
└── TarjetaMercado/casos.ts      un caso por estado de la tarjeta, con dos mercados de ejemplo
app-pruebas/               la app de pruebas manual: una ruta por componente
└── paginas/<Componente>/  su página, con su hook
```

## Ejecutarlo (desde `proyecto/`)

```bash
npm run app -w frontal/Apuestas/CatalogoComponentes     # la app de pruebas, en http://localhost:5173
npm test -w frontal/Apuestas/CatalogoComponentes        # unitarias
npm run verify -w frontal/Apuestas/CatalogoComponentes  # tipos, lint, formato y cobertura
npm run build -w frontal/Apuestas/CatalogoComponentes   # dist/: index.js, estilos.css y los .d.ts
```

## Por qué Vite y Vitest, y no mocha como el resto

Mocha no entiende JSX ni los `import` de `.module.css`, y la app de pruebas necesita un
servidor de desarrollo. Vite hace las dos cosas, y Vitest usa su misma configuración. El
ESLint, el Prettier y los umbrales de cobertura son los comunes del frontal.
