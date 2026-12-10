// El resguardo de un boleto guardado: lo que asoma de él en la bandeja. Dice qué apuesta
// era y cuánto se puede ganar, y al pulsarlo pide que se enseñe entero. Solo pinta. Al
// aparecer, cae: es el boleto recién cortado llegando a la bandeja (CSS, al montarse).
//
// El contrato:
//   nombre   <ResguardoBoleto>
//   entradas apuesta
//   salidas  onAbrir: se ha pulsado
import type { Apuesta } from "../Boleto/Boleto.MaquinaEstados";
import estilos from "./ResguardoBoleto.module.css";

export interface PropsResguardoBoleto {
  readonly apuesta: Apuesta;
  readonly onAbrir?: (() => void) | undefined;
}

export function ResguardoBoleto({ apuesta, onAbrir }: PropsResguardoBoleto) {
  return (
    <button
      type="button"
      className={estilos.resguardo}
      aria-label={`Ver el boleto: ${apuesta.textoTipo}, ${apuesta.etiquetaGanancia.toLowerCase()} ${apuesta.textoGanancia}`}
      onClick={onAbrir}
    >
      <span className={estilos.tipo}>{apuesta.textoTipo}</span>
      <span className={estilos.ganancia}>{apuesta.textoGanancia}</span>
    </button>
  );
}
