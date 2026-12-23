# Changelog

Todos los cambios de este proyecto, en formato
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Las versiones siguen
[SemVer](https://semver.org/lang/es/). Para un TCK, un cambio incompatible es todo lo que
obliga a cambiar a quien lo ejecuta: un método nuevo en `EntornoDePruebas`, o un escenario
que exige algo que antes no.

- Cada cambio se anota en **Unreleased**, en el mismo commit que lo introduce.
- Una entrada por línea, empezando por `- `, bajo su epígrafe: `Added`, `Changed`,
  `Deprecated`, `Removed`, `Fixed` o `Security`.
- Un cambio incompatible en `Changed` empieza por `**BREAKING**`.

## [Unreleased]

## [0.1.0] - 2026-12-23

### Added
- Lo que escribe en la consola el código probado durante un escenario se guarda, y solo se enseña (en stderr y adjunto al informe) si el escenario falla. Los avisos esperados de los escenarios que provocan errores ya no ensucian la salida.
- Escenarios de caja negra de `ServicioEventos`: consultas del catálogo y cambios en tiempo real.
- `registrarPruebas`, que recibe el Cucumber, la fábrica de la implementación (`CrearServicioEventos`) y un `EntornoDePruebas`: el backend contra el que se ejecuta.
- Escenarios de configuración: lo que se rechaza al crear el servicio.
- Escenarios de errores: petición no válida (y qué parámetro), demasiados mercados, evento que no existe, suscripción duplicada, backend que no responde y URL que no es la del backend.
- Datos de prueba (`datos/catalogo.json`).
- `EntornoRemoto`, para ejecutar el TCK como prueba de integración contra un backend desplegado, y `@controla-el-backend` en los escenarios que necesitan controlarlo: contra un entorno que no puede, se saltan.
- `Entorno.fijarHora(instante)` y `HORA_DATOS_DE_PRUEBA`: los escenarios que listan fijan la hora del backend, porque la ventana por defecto depende de ella. El entorno remoto no la puede fijar.
- Escenarios del `instante` (listado y cambios), de la ventana por defecto y los filtros `desde`, de los eventos en todos sus estados y del aplazado con fecha nueva, que no corta la suscripción.
- Escenarios de mercados cerrados y anulados: se ven con quién ganó (o sin saberlo todavía), y en tiempo real llegan el cierre, el resultado y la anulación. `EntornoDePruebas.resolverMercado`, y `resultado` opcional en las selecciones de los datos.

### Changed
- Publica `datos/catalogo.json`, que también usa el backend fake: un solo catálogo de prueba.
- Instalación desde la raíz del proyecto (npm workspaces). ESLint, Prettier y las opciones base de TypeScript vienen de `@apuestas-deportivas/configuracion-frontal`; las dependencias propias, por versión y no por `file:`.
- **BREAKING** `Entorno.cambiarEstadoEvento` admite `nuevaFechaHora`, y las implementaciones del entorno tienen que tener `fijarHora`.
- **BREAKING** `EntornoDePruebas.cambiarEstadoMercado` admite `anulado` (`EstadoMercadoDePrueba`). En los datos, el mercado del Valencia - Betis está cerrado y resuelto, y el detalle cuenta también los cerrados.
