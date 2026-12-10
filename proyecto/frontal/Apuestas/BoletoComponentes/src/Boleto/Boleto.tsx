// El boleto de apuesta: un ticket con las selecciones impresas, el importe, lo que se
// apuesta y lo que se puede ganar, y el botón de validar, que hay que mantener pulsado.
// Solo pinta; lo que pinta lo prepara el hook.
//
// El contrato:
//   nombre   <Boleto>
//   entradas lineas: las selecciones elegidas, todas las que hay ahora. Se eligen fuera
//            (en las tarjetas de mercado): el boleto no las añade ni las quita
//            importe: cuánto se apuesta. Tampoco lo cambia él
//   salidas  onQuitar(seleccionId): se ha pulsado la × de una línea
//            onSubirImporte, onBajarImporte: se ha pulsado + o −
//            onValidar(apuesta): se ha validado, y esto es lo que se apuesta
//            onCortar: el validado se ha cortado; queda un boleto nuevo
import { IMPORTE_INICIAL } from "@apuestas-deportivas/boleto-estado";
import { LineaBoleto } from "../LineaBoleto/LineaBoleto";
import type { DatosLinea } from "./Boleto.MaquinaEstados";
import estilos from "./Boleto.module.css";
import { useBoleto, type AvisosBoleto } from "./useBoleto";

export interface PropsBoleto extends AvisosBoleto {
  readonly lineas: readonly DatosLinea[];
  // Cuánto se apuesta. Lo lleva quien usa el boleto; sin él, el del principio.
  readonly importe?: number | undefined;
}

export function Boleto({
  lineas,
  importe = IMPORTE_INICIAL,
  onQuitar,
  onSubirImporte,
  onBajarImporte,
  onValidar,
  onCortar,
}: PropsBoleto) {
  const boleto = useBoleto(
    { lineas, importe },
    { onQuitar, onSubirImporte, onBajarImporte, onValidar, onCortar },
  );

  return (
    <article
      className={estilos.boleto}
      aria-label="Boleto de apuesta"
      // El aspecto lo elige el CSS por el estado y el tipo de apuesta.
      data-estado={boleto.estado}
      data-tipo={boleto.tipo ?? "ninguno"}
    >
      <div className={estilos.caida}>
        {/* Después de un corte: la cuchilla cruza el papel. Con otra key, vuelve a pasar. */}
        {boleto.cortes > 0 && (
          <span
            key={`cuchilla-${boleto.cortes}`}
            className={estilos.cuchilla}
            aria-hidden="true"
          />
        )}
        <div
          // Cada corte deja papel nuevo: con otra key, React crea el ticket de nuevo, y
          // sale de la ranura.
          key={`papel-${boleto.cortes}`}
          className={estilos.ticket}
          // Cambia con cada línea que entra o sale: el papel da un tirón.
          data-tiron={boleto.lineas.length % 2}
        >
          <div className={estilos.papel}>
            <p className={estilos.cabecera}>Boleto</p>
            <hr className={estilos.corte} />
            {boleto.vacio ? (
              <p className={estilos.vacio}>
                Pulsa una cuota y sale impresa aquí.
              </p>
            ) : (
              <ul className={estilos.lineas}>
                {boleto.lineas.map((linea) => (
                  <li key={linea.seleccionId}>
                    <LineaBoleto
                      descripcion={linea.descripcion}
                      evento={linea.evento}
                      cuota={linea.cuota}
                      quitable={boleto.quitable}
                      onQuitar={() => {
                        boleto.alQuitar(linea.seleccionId);
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
            <hr className={estilos.corte} />
            <dl className={estilos.cuenta}>
              <div>
                <dt>{boleto.textoTipo}</dt>
                <dd>{boleto.cuotaTotal}</dd>
                {boleto.tipo === "simples" && (
                  <dd className={estilos.nota}>
                    Dos del mismo mercado no se combinan: van sueltas, cada una
                    con su importe.
                  </dd>
                )}
              </div>
              <div>
                <dt>Importe</dt>
                <dd className={estilos.importe}>
                  <button
                    type="button"
                    aria-label="Menos importe"
                    disabled={!boleto.puedeBajar}
                    onClick={boleto.alBajar}
                  >
                    −
                  </button>
                  <span>{boleto.importe}</span>
                  <button
                    type="button"
                    aria-label="Más importe"
                    disabled={!boleto.puedeSubir}
                    onClick={boleto.alSubir}
                  >
                    +
                  </button>
                </dd>
              </div>
              <div>
                <dt>Total apostado</dt>
                <dd>{boleto.totalApostado}</dd>
              </div>
              <div className={estilos.ganancia}>
                <dt>{boleto.etiquetaGanancia}</dt>
                {/* Con otra key, React crea el elemento de nuevo y el subrayado vuelve a
                    pasar: un trazo por cada cifra nueva. */}
                <dd key={boleto.ganancia}>{boleto.ganancia}</dd>
              </div>
            </dl>
            {boleto.validado && (
              <div className={estilos.codigoBarras} aria-hidden="true" />
            )}
            {boleto.sello !== null && (
              <strong className={estilos.sello} data-fase={boleto.sello}>
                Validado
              </strong>
            )}
          </div>
          <div className={estilos.dientes} aria-hidden="true" />
        </div>
      </div>
      {boleto.validado ? (
        <button
          type="button"
          className={estilos.cortar}
          onClick={boleto.alCortar}
        >
          Cortar y pedir otro
        </button>
      ) : (
        <button
          type="button"
          className={estilos.validar}
          disabled={!boleto.validable}
          onPointerDown={boleto.alPulsar}
          onPointerUp={boleto.alSoltar}
          onPointerLeave={boleto.alSoltar}
          onPointerCancel={boleto.alSoltar}
          onKeyDown={(evento) => {
            if (evento.key === "Enter" || evento.key === " ") {
              evento.preventDefault();
              boleto.alValidarYa();
            }
          }}
        >
          <span className={estilos.carga} aria-hidden="true" />
          <span className={estilos.textoValidar}>{boleto.textoValidar}</span>
        </button>
      )}
    </article>
  );
}
