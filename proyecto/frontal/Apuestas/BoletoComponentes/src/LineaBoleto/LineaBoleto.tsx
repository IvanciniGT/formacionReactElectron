// Una línea del boleto: una selección impresa, con su partido, su cuota y la × para
// quitarla. Solo pinta. Se imprime al aparecer: la animación es del CSS, al montarse.
//
// El contrato:
//   nombre   <LineaBoleto>
//   entradas descripcion, evento, cuota; quitable (si lleva la ×; por defecto, sí)
//   salidas  onQuitar: se ha pulsado la ×. La línea no se quita sola
import estilos from "./LineaBoleto.module.css";
import { useLineaBoleto } from "./useLineaBoleto";

export interface PropsLineaBoleto {
  readonly descripcion: string;
  readonly evento: string;
  readonly cuota: number;
  readonly quitable?: boolean | undefined;
  readonly onQuitar?: (() => void) | undefined;
}

export function LineaBoleto({
  descripcion,
  evento,
  cuota,
  quitable = true,
  onQuitar,
}: PropsLineaBoleto) {
  const linea = useLineaBoleto(cuota);

  return (
    <div className={estilos.linea}>
      <div className={estilos.texto}>
        <span className={estilos.descripcion}>{descripcion}</span>
        <span className={estilos.evento}>{evento}</span>
      </div>
      <span className={estilos.cuota}>{linea.cuota}</span>
      {quitable && (
        <button
          type="button"
          className={estilos.quitar}
          aria-label={`Quitar ${descripcion} del boleto`}
          onClick={onQuitar}
        >
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}
    </div>
  );
}
