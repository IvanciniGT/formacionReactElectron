// Lo que ha pasado con el papel de una apuesta, y el botón para sacarlo (otra vez). Solo
// pinta: qué decir y si el botón se puede pulsar ya viene decidido en el estado.
//
// El contrato:
//   nombre   <ResguardoDeApuesta>
//   entradas apuestaId
//   salidas  ninguna: pedir el resguardo lo apunta él en el store
import estilos from "./ResguardoDeApuesta.module.css";
import { useResguardoDeApuesta } from "./useResguardoDeApuesta";

export interface PropsResguardoDeApuesta {
  readonly apuestaId: string;
}

export function ResguardoDeApuesta({ apuestaId }: PropsResguardoDeApuesta) {
  const resguardo = useResguardoDeApuesta(apuestaId);

  return (
    <div className={estilos.resguardo} data-fase={resguardo.fase}>
      {/* <output>: quien usa un lector de pantalla se entera cuando cambia. */}
      <output className={estilos.texto}>{resguardo.texto}</output>
      {resguardo.copia !== null && (
        <p className={estilos.copia}>
          Copia: <code>{resguardo.copia}</code>
        </p>
      )}
      <button
        type="button"
        disabled={!resguardo.sePuedeEmitir}
        onClick={resguardo.onEmitir}
      >
        {resguardo.textoAccion}
      </button>
    </div>
  );
}
