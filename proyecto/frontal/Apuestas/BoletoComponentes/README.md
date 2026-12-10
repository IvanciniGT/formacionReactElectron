# Componentes del boleto

Los componentes React del boleto de apuesta, para las aplicaciones del jugador. No es una
aplicación: cada una los monta en la suya.

```tsx
import { Boleto } from "@apuestas-deportivas/boleto-componentes";
import "@apuestas-deportivas/boleto-componentes/estilos.css";
```

| Componente                | Qué es                                                                                                                                             |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Boleto`                  | El ticket: las selecciones impresas, el importe, la cuenta y validar manteniendo pulsado.                                                          |
| `LineaBoleto`             | Una selección impresa, con su ×. La usa el boleto.                                                                                                 |
| `PanelBoleto`             | La impresora pegada al borde derecho, con el boleto colgando y la bandeja al pie. Sale y se esconde sola, y avisa si el jugador se va sin validar. |
| `BandejaBoletos`          | Los boletos ya validados y cortados, apilados. Asoman los tres últimos; al pulsar uno se enseña entero.                                            |
| `ResguardoBoleto`         | Lo que asoma de un boleto guardado en la bandeja. Al aparecer, cae.                                                                                |
| `BoletoSellado`           | Un boleto validado, quieto, para volver a verlo.                                                                                                   |
| `PanelBoletoConectado`    | El mismo panel, con las líneas del slice «boleto» (`boleto-estado`).                                                                               |
| `TarjetaMercadoConBoleto` | La `TarjetaMercadoConectada` del catálogo, enganchada al boleto: une los slices «catalogo» y «boleto».                                             |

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

// Dentro de un <Provider> con los slices «catalogo» y «boleto» inyectados, y los efectos
// del boleto puestos como middleware:
<TarjetaMercadoConBoleto mercadoId="…" />
<PanelBoletoConectado saliendo={…} onValidar={…} onQuedarse={…} onDescartar={…} />
```

Las tarjetas y el panel no se conocen: se hablan a través del store. Al pulsar una cuota, la
tarjeta despacha `elegirSeleccionDeMercado`; un efecto de `boleto-estado` mira el catálogo,
comprueba que se puede y hace la línea (mercado, partido y cuota de ese momento); el panel la
lee y sale a imprimirla. La × del boleto despacha `quitarSeleccion`, y
la tarjeta desmarca su botón.

`saliendo` lo pone la aplicación, que es quien sabe de navegación: cuando el jugador intenta
irse con selecciones sin validar, en vez de dejarle ir lo pone a `true`, y responde a
`onQuedarse` y `onDescartar`.

## Qué hay aquí y qué no

Aquí solo hay componentes: plantillas, hooks, estilos y sus máquinas de estados, que llevan
lo que es de la pantalla (mantener pulsado, salir y esconderse, la bandeja abierta o cerrada,
los textos). Lo que es del boleto y no de pintarlo está en `boleto-estado`: los modelos (una
línea, una apuesta), las cuentas, los importes, la regla de «nunca todas», el estado y sus
efectos.

## Lo que todavía no hay

- **Enviar la apuesta al servidor.** No hay contrato de apuestas: validar apunta la apuesta
  en el store y avisa con `onValidar`, pero no la manda a ningún sitio ni puede ser
  rechazada.
- **Enganchar el aviso al enrutador y al cierre de la pestaña.** El panel sabe avisar; quién
  le dice que el jugador se va es cosa de la aplicación, que aún no existe.
- **Guardar los boletos de verdad.** La bandeja enseña los de esta sesión: están en el
  store y se pierden al recargar.
- **Móvil.** El panel es lateral; en pantallas estrechas ocupa todo el ancho.

## Ficheros

```
src/
├── Boleto/                    el ticket: tsx, hook, máquina, css y README
├── LineaBoleto/               una línea impresa: tsx, hook y css
├── PanelBoleto/               el panel: tsx, hook, máquina, css y README
├── BandejaBoletos/            la bandeja: tsx, hook, máquina y css
├── ResguardoBoleto/           lo que asoma de un boleto guardado: tsx y css
├── BoletoSellado/             un boleto validado, para volver a verlo: tsx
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
