// El panel del boleto: una impresora de tickets pegada al borde derecho de la pantalla, con
// el Boleto colgando de ella. Sale cuando cambian las selecciones y se esconde solo al
// rato; el jugador lo saca con la pestaña y lo esconde con la flecha. Si se va con el
// boleto a medias, sale a avisarle. Solo pinta; lo que pinta lo prepara el hook.
//
// El contrato:
//   nombre   <PanelBoleto>
//   entradas lineas, importe (las del Boleto); guardados: las apuestas hechas, la última
//            la primera. La que sigue colgando sin cortar aún no se enseña en la bandeja;
//            saliendo: el jugador intenta irse de la página
//   salidas  onQuitar, onSubirImporte, onBajarImporte, onValidar, onCortar (las del
//            Boleto);
//            onQuedarse, onDescartar: lo que responde al aviso de que se va
import { BandejaBoletos } from "../BandejaBoletos/BandejaBoletos";
import type { ApuestaGuardada } from "@apuestas-deportivas/boleto-estado";
import { Boleto, type PropsBoleto } from "../Boleto/Boleto";
import estilos from "./PanelBoleto.module.css";
import { usePanelBoleto, type AvisosPanelBoleto } from "./usePanelBoleto";

export interface PropsPanelBoleto extends PropsBoleto, AvisosPanelBoleto {
  readonly guardados?: readonly ApuestaGuardada[] | undefined;
  readonly saliendo?: boolean | undefined;
}

const SIN_GUARDADOS: readonly ApuestaGuardada[] = [];

export function PanelBoleto({
  lineas,
  importe,
  onQuitar,
  onSubirImporte,
  onBajarImporte,
  onValidar,
  onCortar,
  guardados = SIN_GUARDADOS,
  saliendo = false,
  onQuedarse,
  onDescartar,
}: PropsPanelBoleto) {
  const panel = usePanelBoleto(
    lineas.map((l) => l.seleccionId),
    saliendo,
    { onQuedarse, onDescartar },
  );

  return (
    <>
      <button
        type="button"
        className={estilos.pestana}
        data-estado={panel.estado}
        aria-expanded={!panel.oculto}
        // Escondida mientras el panel está a la vista: ya tiene su flecha.
        inert={!panel.oculto}
        onClick={panel.alMostrar}
      >
        Boleto
        {/* Con otra key, React lo crea de nuevo y el contador vuelve a saltar. */}
        <span key={panel.pendientes} className={estilos.contador}>
          {panel.pendientes}
        </span>
      </button>
      <aside
        className={estilos.panel}
        aria-label="Boleto"
        // El aspecto, y si está dentro o fuera de la pantalla, lo elige el CSS.
        data-estado={panel.estado}
        // Fuera de la pantalla sigue en el DOM: que no se llegue a él con el tabulador ni
        // lo lea un lector de pantalla.
        inert={panel.oculto}
        onPointerEnter={panel.alAtender}
        onPointerLeave={panel.alDesatender}
        onFocus={panel.alAtender}
        onBlur={panel.alDesatender}
      >
        <header className={estilos.impresora}>
          <div className={estilos.frontal}>
            <h2 className={estilos.titulo}>
              <span
                key={panel.pendientes}
                className={estilos.led}
                aria-hidden="true"
              />
              Tu boleto
            </h2>
            <button
              type="button"
              className={estilos.ocultar}
              aria-label="Ocultar el boleto"
              onClick={panel.alOcultar}
            >
              <svg
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>
          </div>
          <div className={estilos.ranura} aria-hidden="true" />
        </header>
        <div className={estilos.salida}>
          {panel.avisando && (
            <div className={estilos.aviso} role="alert">
              <strong>¿Te vas sin validar?</strong>
              <p>{panel.textoPendientes} y aún no has apostado.</p>
              <div className={estilos.respuestas}>
                <button type="button" onClick={panel.alQuedarse}>
                  Me quedo
                </button>
                <button type="button" onClick={panel.alDescartar}>
                  Tirar el boleto
                </button>
              </div>
            </div>
          )}
          <div className={estilos.boleto}>
            <Boleto
              lineas={lineas}
              importe={importe}
              onQuitar={onQuitar}
              onSubirImporte={onSubirImporte}
              onBajarImporte={onBajarImporte}
              // El panel se entera de que hay un boleto colgando, y de que se corta.
              onValidar={(apuesta) => {
                panel.alColgar();
                onValidar?.(apuesta);
              }}
              onCortar={() => {
                panel.alDescolgar();
                onCortar?.();
              }}
            />
          </div>
        </div>
        <BandejaBoletos apuestas={guardados.slice(panel.colgados)} />
      </aside>
    </>
  );
}
