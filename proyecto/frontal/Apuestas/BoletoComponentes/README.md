# Componentes del boleto

Los componentes React del boleto de apuesta, para las aplicaciones del jugador. No es una
aplicación: cada una los monta en la suya.

```tsx
import { Boleto } from "@apuestas-deportivas/boleto-componentes";
import "@apuestas-deportivas/boleto-componentes/estilos.css";
```

| Componente                | Qué es                                                                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `Boleto`                  | El ticket: las selecciones impresas, el importe, la cuenta y validar manteniendo pulsado.                                      |
| `LineaBoleto`             | Una selección impresa, con su ×. La usa el boleto.                                                                             |
| `PanelBoleto`             | La impresora pegada al borde derecho, con el boleto colgando. Sale y se esconde sola, y avisa si el jugador se va sin validar. |
| `PanelBoletoConectado`    | El mismo panel, con las líneas del slice «boleto» (`boleto-estado`).                                                           |
| `TarjetaMercadoConBoleto` | La `TarjetaMercadoConectada` del catálogo, enganchada al boleto: une los slices «catalogo» y «boleto».                         |

- [Boleto](src/Boleto/README.md): la máquina de estados, las cuentas y las pruebas.
- [PanelBoleto](src/PanelBoleto/README.md): cuándo sale, cuándo se esconde y el aviso al irse.

## Cómo se montan en una aplicación

```tsx
import {
  PanelBoletoConectado,
  TarjetaMercadoConBoleto,
} from "@apuestas-deportivas/boleto-componentes";
import "@apuestas-deportivas/boleto-componentes/estilos.css";
import "@apuestas-deportivas/catalogo-componentes/estilos.css";

// Dentro de un <Provider> con los slices «catalogo» y «boleto» inyectados:
<TarjetaMercadoConBoleto mercadoId="…" />
<PanelBoletoConectado saliendo={…} onValidar={…} onQuedarse={…} onDescartar={…} />
```

Las tarjetas y el panel no se conocen: se hablan a través del store. Al pulsar una cuota, la
tarjeta despacha `elegirSeleccion` con la línea ya hecha (mercado, partido y cuota de ese
momento); el panel la lee y sale a imprimirla. La × del boleto despacha `quitarSeleccion`, y
la tarjeta desmarca su botón.

`saliendo` lo pone la aplicación, que es quien sabe de navegación: cuando el jugador intenta
irse con selecciones sin validar, en vez de dejarle ir lo pone a `true`, y responde a
`onQuedarse` y `onDescartar`.

## Lo que todavía no hay

- **Enviar la apuesta al servidor.** No hay contrato de apuestas: validar apunta la apuesta
  en el store y avisa con `onValidar`, pero no la manda a ningún sitio ni puede ser
  rechazada.
- **Enganchar el aviso al enrutador y al cierre de la pestaña.** El panel sabe avisar; quién
  le dice que el jugador se va es cosa de la aplicación, que aún no existe.
- **Móvil.** El panel es lateral; en pantallas estrechas ocupa todo el ancho.

## Ficheros

```
src/
├── Boleto/                    el ticket: tsx, hook, máquina, css y README
├── LineaBoleto/               una línea impresa: tsx, hook y css
├── PanelBoleto/               el panel: tsx, hook, máquina, css y README
├── PanelBoletoConectado/      el panel con el store: tsx y hook
├── TarjetaMercadoConBoleto/   la tarjeta del catálogo con el boleto: tsx y hook
└── index.ts
dobles/                        partidos de ejemplo y un store con los dos slices
app-pruebas/                   npm run app: todo junto; en /#suelto, el boleto solo
tests/unitarias/               las máquinas sin React, y los componentes con relojes falsos
```

## Tareas

| Tarea            | Qué hace                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `npm run app`    | La app de pruebas, en el navegador.                                                                                           |
| `npm test`       | Las pruebas.                                                                                                                  |
| `npm run verify` | Tipos, lint, formato y cobertura (mínimo, 90 %).                                                                              |
| `npm run build`  | La librería (`dist/`). Antes hay que construir los paquetes de los que depende (`npm run build` en la raíz lo hace en orden). |
