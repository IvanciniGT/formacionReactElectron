// La estructura HTML del contador con máquina de estados. Solo coloca lo que le da el hook.
//
// El contrato, como pide dia8.md antes de escribir nada:
//   nombre   <ContadorMaquinaEstados>
//   entradas titulo, limiteMaximo, incremento, intervaloDeIncrementoMs
//   salidas  onConteoIniciado, onValorActualIncrementado, onConteoFinalizado,
//            onConteoReiniciado, onConteoPausado, onConteoReanudado,
//            onConteoDestruido
import estilos from "./ContadorMaquinaEstados.module.css";
import type { ParametrosIniciarConteo } from "./Contador.MaquinaEstados";
import { useContadorMaquinaEstados } from "./useContadorMaquinaEstados";

// Las props son los parámetros de iniciarConteo más el título: lo que la máquina pide para
// empezar es exactamente lo que el componente pide desde fuera, eventos incluidos.
export interface PropsContadorMaquinaEstados extends ParametrosIniciarConteo {
  readonly titulo: string;
}

export function ContadorMaquinaEstados({ titulo, ...parametros }: PropsContadorMaquinaEstados) {
  const contador = useContadorMaquinaEstados(parametros);

  return (
    // data-estado es lo único que el CSS necesita para el color: la lógica de
    // representación depende del estado y de nada más.
    <article className={estilos.contador} data-estado={contador.estado}>
      <header className={estilos.cabecera}>
        <h2 className={estilos.titulo}>{titulo}</h2>
        <span className={estilos.estado}>{contador.estado}</span>
      </header>

      <output className={estilos.valor}>{contador.valorActual}</output>
      <progress
        className={estilos.progreso}
        value={contador.valorActual}
        max={contador.limiteMaximo}
        aria-label={`${contador.valorActual} de ${contador.limiteMaximo}`}
      />
      <p className={estilos.nota}>Hasta {contador.limiteMaximo}</p>

      <button type="button" onClick={contador.alPulsar} disabled={!contador.sePuedePulsar}>
        {contador.textoDelBoton}
      </button>
    </article>
  );
}
