// La bandeja de los boletos guardados: los ya validados y cortados, apilados al pie del
// panel. Asoman los últimos; al pulsar uno, sube y se enseña entero, con su sello. Solo
// pinta; lo que pinta lo prepara el hook.
//
// El contrato:
//   nombre   <BandejaBoletos>
//   entradas apuestas: los boletos guardados, el último el primero
//   salidas  ninguna: abrir y cerrar uno es cosa suya
import { BoletoSellado } from "../BoletoSellado/BoletoSellado";
import { ResguardoBoleto } from "../ResguardoBoleto/ResguardoBoleto";
import type { ApuestaGuardada } from "@apuestas-deportivas/boleto-estado";
import estilos from "./BandejaBoletos.module.css";
import { useBandejaBoletos } from "./useBandejaBoletos";

export interface PropsBandejaBoletos {
  readonly apuestas: readonly ApuestaGuardada[];
}

export function BandejaBoletos({ apuestas }: PropsBandejaBoletos) {
  const bandeja = useBandejaBoletos(apuestas);

  if (bandeja.vacia) return null;

  return (
    <section
      className={estilos.bandeja}
      aria-label="Boletos guardados"
      data-estado={bandeja.estado}
    >
      {/* Con otra key, el título se crea de nuevo y salta: ha caído otro boleto. */}
      <h3 key={bandeja.titulo} className={estilos.titulo}>
        {bandeja.titulo}
      </h3>
      <ul className={estilos.taco}>
        {bandeja.aLaVista.map((apuesta) => (
          <li key={apuesta.id}>
            <ResguardoBoleto
              apuesta={apuesta}
              onAbrir={() => {
                bandeja.alAbrir(apuesta.id);
              }}
            />
          </li>
        ))}
      </ul>
      {bandeja.textoDebajo !== "" && (
        <p className={estilos.debajo}>{bandeja.textoDebajo}</p>
      )}
      {bandeja.abierta !== null && (
        <div
          className={estilos.visor}
          role="dialog"
          aria-label="Boleto guardado"
        >
          <BoletoSellado apuesta={bandeja.abierta} />
          <button
            type="button"
            className={estilos.guardar}
            onClick={bandeja.alCerrar}
          >
            Volver a guardarlo
          </button>
        </div>
      )}
    </section>
  );
}
